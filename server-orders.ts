import 'server-only'
import { randomBytes, randomUUID } from 'node:crypto'
import { quote, type OrderLine, type OrderView, type DeliveryState, type PaymentState } from '@/lib/shop'
import { validCPF, validEmail } from '@/lib/checkout'
import { db } from './db'
import { fetchPayment, createPayment } from './mercadopago'
import {
  Mismatch,
  validatePayment,
  acceptTransition,
  deliveryFor,
  type Expected,
  type MPResponse,
} from './payment'
import { settings, StoreError } from './settings'
import { mirrorSale } from './sales'

interface Row extends Expected {
  verification_hold: boolean
  id: string
  owner_hash: string
  buyer_email: string
  items: OrderLine[]
  payment_status: PaymentState | 'creating'
  delivery_status: DeliveryState
  paid_cents: number | null
  is_test: boolean
  pix_code: string | null
  pix_image: string | null
  expires_at: Date | null
  provider_updated_at: Date | null
  created_at: Date
}
export const isReference = (s: string) => /^MX-[A-F0-9]{12}$/.test(s)

export function validateCheckout(input: Record<string, unknown>) {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  const cpf = typeof input.cpf === 'string' ? input.cpf : ''
  const attempt = input.checkoutId
  if (
    !validEmail(email) ||
    !validCPF(cpf) ||
    input.accepted !== true ||
    typeof attempt !== 'string' ||
    !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(attempt)
  )
    throw new StoreError(400, 'Confira o e-mail, o CPF e o aceite dos termos.')
  let cart
  try {
    cart = quote(input.items)
  } catch {
    throw new StoreError(400, 'Há um produto, plano ou quantidade inválida. Revise o carrinho.')
  }
  if (input.total !== cart.total)
    throw new StoreError(409, 'Os preços mudaram. Atualize a página e confira o novo total.', true)
  return { email, cpf, attempt, cart }
}

// Persistir o retrato do pedido e reservar a cobrança antes de acessar o provedor.
export async function checkout(input: Record<string, unknown>, owner: string) {
  const { collector } = settings()
  const { email, cpf, attempt, cart } = validateCheckout(input)
  const reference = 'MX-' + randomBytes(6).toString('hex').toUpperCase()
  await db().query(
    `INSERT INTO orders (id, reference, checkout_id, owner_hash, buyer_email, items, total_cents, collector_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (checkout_id) DO NOTHING`,
    [randomUUID(), reference, attempt, owner, email, JSON.stringify(cart.lines), cart.total, collector],
  )
  const order = (
    await db().query<Row>(
      `SELECT * FROM orders WHERE checkout_id=$1 AND owner_hash=$2 AND buyer_email=$3
    AND items=$4::jsonb AND total_cents=$5 AND collector_id=$6`,
      [attempt, owner, email, JSON.stringify(cart.lines), cart.total, collector],
    )
  ).rows[0]
  if (!order)
    throw new StoreError(
      409,
      'Os dados desta compra mudaram. Confira o pedido antes de tentar novamente.',
      true,
    )
  if (order.payment_status !== 'creating') return order.reference
  if (Date.now() - order.created_at.getTime() > 30 * 60000)
    throw new StoreError(
      409,
      'A tentativa anterior não pôde ser concluída. Confira com o suporte antes de tentar novamente.',
      true,
    )
  const reserved = await db().query(
    `UPDATE orders SET create_lock_until=now()+interval '20 seconds'
    WHERE id=$1 AND payment_status='creating' AND (create_lock_until IS NULL OR create_lock_until<now())`,
    [order.id],
  )
  if (!reserved.rowCount)
    throw new StoreError(409, 'O Pix já está sendo gerado. Aguarde alguns segundos e tente novamente.')
  try {
    const result = await createPayment(order, cpf)
    validatePayment(result, order, collector)
    // Mesmo uma resposta imediata de aprovação é relida no endpoint de consulta.
    const checked = result.status === 'approved' ? await fetchPayment(String(result.id)) : result
    await applyPayment(checked, 'create', order.reference)
    return order.reference
  } catch (error) {
    if (error instanceof StoreError && error.reset) {
      await db().query(
        "UPDATE orders SET payment_status='rejected',updated_at=now() WHERE id=$1 AND payment_status='creating'",
        [order.id],
      )
    }
    throw error
  }
}

// POST, polling e webhooks passam pela mesma transação. Nenhuma chamada externa sob bloqueio.
export async function applyPayment(
  payment: MPResponse,
  source: 'webhook' | 'create' | 'poll',
  expectedRef?: string,
) {
  const ref = payment.external_reference
  if (expectedRef && expectedRef !== ref) throw new Mismatch()
  if (typeof ref !== 'string' || !isReference(ref)) return
  const conn = await db().connect()
  let confirmed: { row: Row; next: ReturnType<typeof validatePayment> } | undefined
  try {
    await conn.query('BEGIN')
    const row = (await conn.query<Row>('SELECT * FROM orders WHERE reference=$1 FOR UPDATE', [ref])).rows[0]
    if (!row) {
      await conn.query('ROLLBACK')
      return
    }
    const next = validatePayment(payment, row, settings().collector)
    if ((row.payment_id && row.is_test !== next.test) || (!next.test && settings().token.startsWith('TEST-')))
      throw new Mismatch()
    if (!acceptTransition(row.payment_status, next.status, row.provider_updated_at, next.updated)) {
      await conn.query('ROLLBACK')
      return
    }
    const event = await conn.query(
      `INSERT INTO payment_events(order_id,payment_id,provider_updated_at,status,source)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
      [row.id, next.id, next.updated, next.status, source],
    )
    if (event.rowCount || row.verification_hold || (!row.pix_code && next.code)) {
      const waiting = next.status === 'pending'
      const approved = next.status === 'approved'
      const delivery = deliveryFor(row.delivery_status, next.status, next.test)
      await conn.query(
        `UPDATE orders SET payment_id=$2,payment_status=$3,delivery_status=$4,
        paid_cents=COALESCE($5,paid_cents),approved_at=COALESCE(approved_at,$6),
        expires_at=COALESCE($7,expires_at),pix_code=$8,pix_image=$9,provider_updated_at=$10,
        updated_at=now(),is_test=$11,create_lock_until=null, verification_hold=false WHERE id=$1`,
        [
          row.id,
          next.id,
          next.status,
          delivery,
          approved ? row.total_cents : null,
          approved ? next.approved : null,
          next.expires,
          waiting ? next.code || row.pix_code : null,
          waiting ? next.image || row.pix_image : null,
          next.updated,
          next.test,
        ],
      )
    }
    await conn.query('COMMIT')
    confirmed = { row, next }
  } catch (error) {
    await conn.query('ROLLBACK')
    if (error instanceof Mismatch) {
      await conn.query(
        "UPDATE orders SET verification_hold=true WHERE payment_id=$1 AND payment_status NOT IN ('refunded','rejected','cancelled')",
        [String(payment.id)],
      )
    }
    throw error
  } finally {
    conn.release()
  }
  if (confirmed)
    await mirrorSale(ref, confirmed.row.collector_id, confirmed.row.items, confirmed.next, source)
}
export async function onPaymentEvent(paymentId: string) {
  const payment = await fetchPayment(paymentId)
  const current = (
    await db().query<{ reference: string }>('SELECT reference FROM orders WHERE payment_id=$1', [paymentId])
  ).rows[0]
  if (current && current.reference !== payment.external_reference) {
    await db().query('UPDATE orders SET verification_hold=true WHERE payment_id=$1', [paymentId])
    throw new Mismatch()
  }
  await applyPayment(payment, 'webhook', current?.reference)
}
async function owned(ref: string, owner: string) {
  const order = (
    await db().query<Row>('SELECT * FROM orders WHERE reference=$1 AND owner_hash=$2', [ref, owner])
  ).rows[0]
  if (!order || order.payment_status === 'creating')
    throw new StoreError(404, 'Abra o pedido no navegador usado na compra ou fale com o suporte.')
  return order
}
export async function getOrder(ref: string, owner: string): Promise<OrderView> {
  let row = await owned(ref, owner)
  if (row.payment_id && !['refunded', 'rejected', 'cancelled'].includes(row.payment_status)) {
    const lease = await db().query(
      `UPDATE orders SET next_check_at=now()+interval '5 seconds'
      WHERE id=$1 AND (next_check_at IS NULL OR next_check_at<=now())`,
      [row.id],
    )
    if (lease.rowCount) {
      try {
        const payment = await fetchPayment(row.payment_id)
        await applyPayment(payment, 'poll', ref)
        row = await owned(ref, owner)
      } catch (error) {
        if (error instanceof Mismatch) {
          await db().query('UPDATE orders SET verification_hold=true WHERE id=$1', [row.id])
          throw error
        }
        if (error instanceof StoreError && error.code === 429) {
          await db().query("UPDATE orders SET next_check_at=now()+interval '60 seconds' WHERE id=$1", [
            row.id,
          ])
        }
        if (row.payment_status === 'approved' || !row.pix_code) throw error
        // O QR já emitido pode ser usado enquanto o provedor estiver temporariamente indisponível.
      }
    }
  }
  if (row.verification_hold) throw new Mismatch()
  const now = Date.now()
  const payment =
    row.payment_status === 'pending' && row.expires_at && +row.expires_at <= now
      ? 'expired'
      : row.payment_status
  if (payment === 'creating') throw new StoreError(409, 'O Pix ainda está sendo gerado.')
  const pending = payment === 'pending'
  return {
    reference: row.reference,
    lines: row.items,
    total: payment === 'approved' ? row.paid_cents! : row.total_cents,
    payment,
    delivery: row.delivery_status,
    expiresAt: row.expires_at?.toISOString() ?? null,
    pix: pending ? row.pix_code : null,
    qrImage: pending ? row.pix_image : null,
    test: row.is_test,
    serverTime: now,
  }
}

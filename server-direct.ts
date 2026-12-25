import 'server-only'
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { type OrderLine, type OrderView, totalOf } from '@/lib/shop'
import { accessToken, StoreError } from './settings'
import { hash } from './db'
import { validateCheckout } from './orders'
import { createPayment, fetchPayment, merchantId } from './mercadopago'
import { deliveryFor, Mismatch, validatePayment } from './payment'
import { json } from './http'
import { mirrorSale } from './sales'

// O cookie guarda o vínculo com a compra e os preços originais. Nunca autoriza a entrega.
// O status e o valor efetivamente pago sempre vêm de uma consulta ao Mercado Pago.
const lifetime = 60 * 60 * 24 * 60
type LineSnapshot = [string, string, number, string, string, number]
type Receipt = {
  ref: string
  id: string
  seller: string
  test: boolean
  items: LineSnapshot[]
  until: number
  expires: string | null
  pix?: string
}
const cookieName = (reference: string) => 'mx_pix_' + reference
export const hasReceipt = (req: NextRequest, reference: string) => req.cookies.has(cookieName(reference))

function signature(payload: string, owner: string) {
  const key = hkdfSync('sha256', accessToken(), owner, 'mestrexit/pix/receipt/v1', 32)
  return createHmac('sha256', Buffer.from(key)).update(payload).digest()
}
function pack(receipt: Receipt, owner: string) {
  const data = Buffer.from(JSON.stringify(receipt)).toString('base64url')
  return data + '.' + signature(data, owner).toString('base64url')
}
function readReceipt(req: NextRequest, reference: string, owner: string): Receipt {
  const value = req.cookies.get(cookieName(reference))?.value || ''
  const [payload, tag, extra] = value.split('.')
  const invalid = new StoreError(
    403,
    'Abra o pedido no navegador usado na compra ou fale com a loja. Se já pagou, não pague de novo.',
  )
  if (!payload || !tag || extra !== undefined || value.length > 3800 || !/^[\w-]{43}$/.test(tag))
    throw invalid
  const expected = signature(payload, owner).toString('base64url')
  if (!timingSafeEqual(Buffer.from(tag), Buffer.from(expected))) throw invalid
  const receipt: Receipt = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  if (receipt.ref !== reference || receipt.until <= Date.now()) throw invalid
  const seller = process.env.MERCADO_PAGO_COLLECTOR_ID?.trim()
  if (seller && seller !== receipt.seller) throw new Mismatch()
  return receipt
}

export async function createDirect(input: Record<string, unknown>, owner: string, origin: string) {
  const { cart, attempt, email, cpf } = validateCheckout(input)
  const items: LineSnapshot[] = cart.lines.map((p) => [
    p.productId,
    p.planId,
    p.quantity,
    p.name,
    p.duration,
    p.cents,
  ])
  // O mesmo clique repetido chega ao provedor com a mesma chave, inclusive em outra instância.
  const digest = hash('checkout/v1/' + owner + '/' + attempt)
  const id = [
    digest.slice(0, 8),
    digest.slice(8, 12),
    '4' + digest.slice(13, 16),
    '8' + digest.slice(17, 20),
    digest.slice(20, 32),
  ].join('-')
  const reference =
    'MX-' +
    hash(digest + JSON.stringify(items))
      .slice(0, 12)
      .toUpperCase()
  const collector = await merchantId()
  const receipt: Receipt = {
    ref: reference,
    id: '',
    seller: collector,
    test: false,
    items,
    until: Date.now() + lifetime * 1000,
    expires: null,
  }
  if (pack(receipt, owner).length > 3600)
    throw new StoreError(400, 'Separe os itens em duas compras para concluir o pedido.')
  const result = await createPayment(
    { id, reference, total_cents: cart.total, buyer_email: email, lines: cart.lines },
    cpf,
  )
  const expected = { reference, total_cents: cart.total, payment_id: null, collector_id: collector }
  let checked = validatePayment(result, expected, collector)
  if (checked.status === 'approved') {
    const current = await fetchPayment(checked.id)
    checked = validatePayment(current, { ...expected, payment_id: checked.id }, collector)
  }
  if (!checked.test && accessToken().startsWith('TEST-')) throw new Mismatch()
  await mirrorSale(reference, collector, cart.lines, checked, 'create')
  receipt.id = checked.id
  receipt.test = checked.test
  receipt.expires = checked.expires?.toISOString() ?? null
  // Alguns retornos da consulta omitem o código Pix entregue na emissão.
  if (checked.code) receipt.pix = checked.code
  let packed = pack(receipt, owner)
  if (packed.length > 3800) {
    delete receipt.pix
    packed = pack(receipt, owner)
  }
  const response = json({ reference }, 201)
  response.cookies.set(cookieName(reference), packed, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/api/pedidos/' + reference,
    maxAge: lifetime,
    secure: origin.startsWith('https:'),
  })
  return response
}

export async function getDirect(req: NextRequest, reference: string, owner: string): Promise<OrderView> {
  const receipt = readReceipt(req, reference, owner)
  const lines: OrderLine[] = receipt.items.map(([productId, planId, quantity, name, duration, cents]) => ({
    productId,
    planId,
    quantity,
    name,
    duration,
    cents,
  }))
  const total = totalOf(lines)
  const payment = await fetchPayment(receipt.id)
  const checked = validatePayment(
    payment,
    {
      reference,
      payment_id: receipt.id,
      collector_id: receipt.seller,
      total_cents: total,
    },
    receipt.seller,
  )
  if (receipt.test !== checked.test) throw new Mismatch()
  await mirrorSale(reference, receipt.seller, lines, checked, 'poll')
  const expiresAt = checked.expires?.toISOString() ?? receipt.expires
  const serverTime = Date.now()
  const status =
    checked.status === 'pending' && expiresAt && Date.parse(expiresAt) <= serverTime
      ? 'expired'
      : checked.status
  return {
    reference,
    lines,
    total,
    payment: status,
    delivery: deliveryFor('blocked', status, checked.test),
    expiresAt,
    test: checked.test,
    serverTime,
    pix: status === 'pending' ? checked.code || receipt.pix || null : null,
    qrImage: status === 'pending' && checked.code ? checked.image : null,
  }
}

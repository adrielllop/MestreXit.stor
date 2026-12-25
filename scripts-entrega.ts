/** Comando local para a equipe. Não há rota HTTP para marcar uma entrega. */
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import pg from 'pg'
import { validatePayment, type MPResponse } from '../src/server/payment'
import { money, type OrderLine } from '../src/lib/shop'

class Guidance extends Error {}
async function run() {
  for (const file of ['.env.local', '.env']) if (existsSync(file)) loadEnvFile(file)
  const [action, reference, operator] = process.argv.slice(2)
  if (
    !['consultar', 'reservar', 'confirmar'].includes(action) ||
    !/^MX-[A-F0-9]{12}$/.test(reference || '') ||
    (action !== 'consultar' && !/^[A-Za-z0-9_.-]{2,40}$/.test(operator || ''))
  )
    throw new Guidance(
      'Use npm run entrega -- consultar MX-XXXXXXXXXXXX ou reservar/confirmar com a referência e um identificador de atendente.',
    )
  const {
    DATABASE_URL: connectionString,
    MERCADO_PAGO_ACCESS_TOKEN: token,
    MERCADO_PAGO_COLLECTOR_ID: collector,
  } = process.env
  if (!connectionString || !token || !collector)
    throw new Guidance('Configure banco, Access Token e ID da conta recebedora.')
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 6000 })
  try {
    await client.connect()
    const row = (
      await client.query(
        'SELECT id,reference,total_cents,paid_cents,items,collector_id,payment_id,payment_status,is_test,verification_hold,delivery_status,delivery_operator,delivery_claimed_at,approved_at,delivered_at FROM orders WHERE reference=$1',
        [reference],
      )
    ).rows[0]
    if (!row) throw new Guidance('Pedido não encontrado.')
    console.log(
      'Pedido',
      row.reference,
      '• Pix',
      row.payment_id || 'sem ID',
      '•',
      money(row.total_cents),
    )
    for (const item of row.items as OrderLine[])
      console.log(item.quantity + ' × ' + item.name + ' — ' + item.duration)
    console.table([
      {
        pagamento: row.payment_status,
        entrega: row.delivery_status,
        aprovado: row.approved_at,
        atendente: row.delivery_operator,
        reserva: row.delivery_claimed_at,
        entregue: row.delivered_at,
        teste: row.is_test,
        divergencia: row.verification_hold,
      },
    ])
    if (action === 'consultar') {
      console.table(
        (
          await client.query(
            'SELECT status,source,provider_updated_at,received_at FROM payment_events WHERE order_id=$1 ORDER BY event_id',
            [row.id],
          )
        ).rows,
      )
    }
    if (!row.payment_id || !/^\d+$/.test(row.payment_id))
      throw new Guidance('Não há pagamento consultável. Não libere a licença.')
    const response = await fetch('https://api.mercadopago.com/v1/payments/' + row.payment_id, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal: AbortSignal.timeout(8500),
    })
    if (!response.ok) throw new Guidance('Não foi possível confirmar o pagamento no Mercado Pago.')
    const check = validatePayment((await response.json()) as MPResponse, row, collector)
    console.log('Consulta atual no Mercado Pago', check.status)
    if (action === 'consultar') return
    if (
      token.startsWith('TEST-') ||
      check.test ||
      check.status !== 'approved' ||
      row.collector_id !== collector
    )
      throw new Guidance('Este pagamento não permite a entrega.')
    const command =
      action === 'reservar'
        ? 'delivery_claimed_at=now(),delivery_operator=$2'
        : "delivered_at=now(),delivery_status='sent'"
    const condition =
      action === 'reservar'
        ? 'delivery_claimed_at IS NULL'
        : 'delivery_claimed_at IS NOT NULL AND delivery_operator=$2'
    const update = await client.query(
      'UPDATE orders SET ' +
        command +
        ', updated_at=now() WHERE id=$1 AND ' +
        condition +
        " AND payment_id=$3 AND payment_status='approved' AND paid_cents=total_cents AND total_cents=$4 AND NOT is_test AND NOT verification_hold AND delivery_status='waiting' AND delivered_at IS NULL RETURNING reference",
      [row.id, operator, check.id, row.total_cents],
    )
    if (update.rowCount !== 1)
      throw new Guidance(
        'A operação não foi autorizada. Confira o status, a reserva e o histórico. Não repita o envio.',
      )
    console.log(
      action === 'reservar'
        ? 'Reserva registrada. Confira o comprador e o histórico antes de enviar as licenças.'
        : 'Entrega registrada. Não envie as licenças novamente.',
    )
  } finally {
    await client.end()
  }
}
run().catch((error) => {
  console.error(
    error instanceof Guidance
      ? error.message
      : 'Falha de conferência. Verifique a configuração e os dados do Pix antes de prosseguir.',
  )
  process.exitCode = 1
})

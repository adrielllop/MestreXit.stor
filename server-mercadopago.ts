import 'server-only'
import { store } from '@/config/store'
import { StoreError, settings } from './settings'
import { Mismatch, type MPResponse } from './payment'

const api = 'https://api.mercadopago.com/v1/payments'
async function send(path: string, body?: object, idempotency?: string): Promise<MPResponse> {
  const { token } = settings()
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(8500),
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(idempotency ? { 'X-Idempotency-Key': idempotency } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 429)
    throw new StoreError(429, 'O Mercado Pago está recebendo muitas consultas. Tente novamente em um minuto.')
  if (body && [400, 422].includes(response.status))
    throw new StoreError(
      422,
      'O Mercado Pago não aceitou a solicitação. Confira o e-mail e o CPF. Se persistir, fale com o suporte.',
      true,
    )
  if (response.status === 401 || response.status === 403) {
    console.error(
      '[Pix] O Mercado Pago recusou a autorização. Confira MERCADO_PAGO_ACCESS_TOKEN e a conta recebedora.',
    )
    throw new StoreError(503, 'O Pix está indisponível na conta da loja. Entre em contato com o suporte.')
  }
  if (!response.ok)
    throw new StoreError(502, 'O Mercado Pago não respondeu como esperado. Tente novamente em instantes.')
  const result = (await response.json()) as MPResponse
  if (result.live_mode === false && process.env.VERCEL_ENV === 'production')
    throw new Mismatch('Cobrança de teste em produção.')
  return result
}
export async function fetchPayment(id: string) {
  if (!/^[1-9]\d{0,19}$/.test(id)) throw new Mismatch()
  const payment = await send('/' + id)
  if (String(payment.id) !== id) throw new Mismatch('ID do pagamento divergente.')
  return payment
}
export function createPayment(
  order: { id: string; reference: string; total_cents: number; buyer_email: string },
  cpf: string,
) {
  return send(
    '',
    {
      description: store.name + ' • Pedido ' + order.reference,
      payment_method_id: 'pix',
      external_reference: order.reference,
      transaction_amount: order.total_cents / 100,
      payer: { email: order.buyer_email, identification: { type: 'CPF', number: cpf } },
    },
    order.id,
  )
}

import { createHmac, timingSafeEqual } from 'node:crypto'
import type { PaymentState, DeliveryState } from '@/lib/shop'

export interface MPResponse {
  id: number | string
  external_reference: string
  collector_id: number | string
  currency_id: string
  payment_method_id: string
  live_mode: boolean
  transaction_amount: number | string
  transaction_amount_refunded?: number | string
  transaction_details?: { total_paid_amount?: number | string }
  status: string
  status_detail?: string
  date_approved?: string
  date_last_updated: string
  date_of_expiration?: string
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } }
}
export interface Expected {
  reference: string
  total_cents: number
  collector_id: string
  payment_id: string | null
}
export class Mismatch extends Error {}
const date = (value?: string) => (value && Number.isFinite(Date.parse(value)) ? new Date(value) : null)
function cents(n: unknown) {
  if (typeof n === 'string') {
    if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(n)) return -1
    const [whole, fraction = ''] = n.split('.')
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  }
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return -1
  const rounded = Math.round(n * 100)
  return Number.isSafeInteger(rounded) && Math.abs(rounded - n * 100) < 1e-6 ? rounded : -1
}
export function validatePayment(p: MPResponse, expected: Expected, collector: string, now = Date.now()) {
  const id = String(p.id)
  const updated = date(p.date_last_updated)
  if (
    !updated ||
    !/^[1-9]\d{0,19}$/.test(id) ||
    (typeof p.id === 'number' && !Number.isSafeInteger(p.id)) ||
    (expected.payment_id !== null && expected.payment_id !== id) ||
    p.external_reference !== expected.reference ||
    String(p.collector_id) !== collector ||
    collector !== expected.collector_id ||
    p.currency_id !== 'BRL' ||
    p.payment_method_id !== 'pix' ||
    typeof p.live_mode !== 'boolean' ||
    cents(p.transaction_amount) !== expected.total_cents
  )
    throw new Mismatch('Dados do Pix divergentes.')
  const approved = date(p.date_approved)
  const expires = date(p.date_of_expiration)
  const refund = cents(p.transaction_amount_refunded ?? 0)
  let status: PaymentState = 'review'
  if (
    ['refunded', 'charged_back'].includes(p.status) ||
    refund > 0 ||
    p.status_detail === 'partially_refunded'
  )
    status = 'refunded'
  else if (p.status === 'approved') {
    if (
      !approved ||
      p.status_detail !== 'accredited' ||
      refund !== 0 ||
      cents(p.transaction_details?.total_paid_amount) !== expected.total_cents
    )
      throw new Mismatch('Confirmação ou valor pago divergente.')
    status = 'approved'
  } else if (p.status === 'rejected') status = 'rejected'
  else if (
    p.status === 'expired' ||
    p.status_detail?.includes('expired') ||
    p.status_detail === 'cancelled_due_to_expiration'
  )
    status = 'expired'
  else if (p.status === 'cancelled' || p.status === 'canceled')
    status = expires && +expires <= now ? 'expired' : 'cancelled'
  else if (p.status === 'pending') status = expires && +expires <= now ? 'expired' : 'pending'
  const data = p.point_of_interaction?.transaction_data
  const code = data?.qr_code
  const image = data?.qr_code_base64
  return {
    id,
    status,
    approved,
    expires,
    updated,
    test: !p.live_mode,
    code: status === 'pending' && typeof code === 'string' && code.length < 8192 ? code : null,
    image:
      status === 'pending' &&
      typeof image === 'string' &&
      image.length < 500000 &&
      /^[A-Za-z0-9+/=]+$/.test(image)
        ? image
        : null,
  }
}
export function deliveryFor(
  previous: DeliveryState,
  status: PaymentState,
  test: boolean,
): DeliveryState {
  if (previous === 'sent') return 'sent'
  return status === 'approved' && !test ? 'waiting' : 'blocked'
}
export function acceptTransition(
  current: PaymentState | 'creating',
  to: PaymentState,
  old: Date | null,
  changed: Date,
) {
  if (old && +old > +changed) return false
  if (current === 'refunded' && to !== 'refunded') return false
  if (current === 'approved' && ['pending', 'expired', 'rejected', 'cancelled'].includes(to))
    return false
  if (['expired', 'cancelled', 'rejected'].includes(current) && to === 'pending') return false
  return true
}

// Manifesto de assinatura Webhooks do Mercado Pago. A origem do ID é a query assinada.
export function validSignature(
  dataId: string,
  requestId: string,
  header: string,
  secret: string,
  now = Date.now(),
) {
  if (
    !secret ||
    !/^[1-9]\d{0,19}$/.test(dataId) ||
    !/^[a-zA-Z0-9._:-]{1,160}$/.test(requestId) ||
    header.length > 1024
  )
    return false
  const parts = header.split(',').map((part) => part.trim().split('='))
  const times = parts.filter(([key]) => key === 'ts')
  if (times.length !== 1) return false
  const ts = times[0][1]
  if (!/^(\d{10}|\d{13})$/.test(ts)) return false
  const timestamp = Number(ts) * (ts.length === 10 ? 1000 : 1)
  if (Math.abs(now - timestamp) > 5 * 60_000) return false
  const manifest = 'id:' + dataId + ';request-id:' + requestId + ';ts:' + ts + ';'
  const expected = createHmac('sha256', secret).update(manifest).digest()
  return parts.some(
    ([key, value]) =>
      key === 'v1' &&
      /^[a-f0-9]{64}$/i.test(value) &&
      timingSafeEqual(expected, Buffer.from(value, 'hex')),
  )
}

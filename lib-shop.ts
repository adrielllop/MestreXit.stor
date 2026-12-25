import { productById } from '@/config/products'
import { store } from '@/config/store'

export interface CartItem {
  productId: string
  planId: string
  quantity: number
}
export interface OrderLine extends CartItem {
  name: string
  duration: string
  cents: number
}
export type PaymentState =
  'pending' | 'approved' | 'expired' | 'cancelled' | 'rejected' | 'refunded' | 'review'
export type DeliveryState = 'blocked' | 'waiting' | 'sent'
export interface OrderView {
  reference: string
  lines: OrderLine[]
  total: number
  payment: PaymentState
  delivery: DeliveryState
  expiresAt: string | null
  pix: string | null
  qrImage: string | null
  test: boolean
  serverTime: number
}
export const maxQty = 99
export const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replaceAll('\u00a0', ' ')
export const totalOf = (lines: OrderLine[]) =>
  lines.reduce((sum, line) => sum + line.cents * line.quantity, 0)
export const countOf = (lines: CartItem[]) => lines.reduce((n, x) => n + x.quantity, 0)
export const keyOf = (item: CartItem) => item.productId + ':' + item.planId
export function resolveItem(item: CartItem): OrderLine | undefined {
  if (
    !item ||
    typeof item.productId !== 'string' ||
    typeof item.planId !== 'string' ||
    !Number.isSafeInteger(item.quantity) ||
    item.quantity < 1 ||
    item.quantity > maxQty
  )
    return
  const p = productById(item.productId)
  const plan = p?.plans.find((option) => option.id === item.planId)
  if (!p?.available || !plan) return
  return {
    productId: p.id,
    planId: plan.id,
    quantity: item.quantity,
    name: p.name,
    duration: plan.duration,
    cents: plan.cents,
  }
}
export function quote(items: unknown) {
  if (!Array.isArray(items) || !items.length || items.length > 100) throw new Error('Carrinho inválido')
  const lines: OrderLine[] = []
  for (const item of items) {
    const line = resolveItem(item)
    if (!line) throw new Error('Item inválido')
    const current = lines.find((l) => keyOf(l) === keyOf(line))
    if (current) {
      current.quantity += line.quantity
      if (current.quantity > maxQty) throw new Error('Quantidade inválida')
    } else lines.push(line)
  }
  return { lines, total: totalOf(lines) }
}
export function requestMessage(
  order: Pick<OrderView, 'payment' | 'delivery' | 'lines' | 'reference' | 'total' | 'test'>,
) {
  if (order.payment !== 'approved' || order.delivery !== 'waiting' || order.test) return null
  const first = order.lines[0]
  if (!first) return null
  const count = countOf(order.lines)
  const plural = count > 1
  const purchase = plural
    ? count + ' licenças na loja'
    : 'o plano de ' + first.duration + ' do ' + first.name
  const items = plural
    ? order.lines.map((l) => l.quantity + ' × ' + l.name + ' — ' + l.duration)
    : []
  return [
    store.greeting + purchase + '. Meu Pix foi aprovado.',
    '',
    'Pedido #' + order.reference,
    ...items,
    'Total pago de ' + money(order.total),
    '',
    store.closing + (plural ? 'as keys' : 'a key') + ' por aqui? Obrigado!',
  ].join('\n')
}
export const requestUrl = (message: string) => store.whatsapp + '?text=' + encodeURIComponent(message)

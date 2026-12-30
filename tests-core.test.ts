import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { products, minimum, bestValue } from '../src/config/products'
import { quote, requestMessage, requestUrl, type OrderView } from '../src/lib/shop'
import { formatCPF, validCPF, validEmail } from '../src/lib/checkout'
import {
  validatePayment,
  acceptTransition,
  deliveryFor,
  Mismatch,
  validSignature,
  type MPResponse,
} from '../src/server/payment'

test('5 produtos, 2 plataformas, 19 durações e preços exatos', () => {
  assert.equal(products.length, 5)
  assert.deepEqual(
    products.map((p) => p.category),
    ['Android', 'Android', 'iOS', 'iOS', 'Android'],
  )
  assert.deepEqual(
    products.map((p) => p.id),
    ['proxy-remote-android', 'proxy-menu-android', 'ios-externo', 'remote-ios', 'apk-mod-rage'],
  )
  assert.equal(products.flatMap((p) => p.plans).length, 19)
  const extended = [
    [1, 499],
    [24, 899],
    [72, 1399],
    [168, 1799],
    [360, 2499],
    [720, 3299],
  ]
  assert.deepEqual(
    products.map((p) => p.plans.map((t) => [t.hours, t.cents])),
    [
      extended,
      [
        [24, 1399],
        [168, 2499],
        [720, 4999],
      ],
      [
        [24, 899],
        [168, 1799],
        [720, 3299],
      ],
      [
        [3, 899],
        [24, 1799],
        [168, 4999],
      ],
      [
        [24, 1000],
        [168, 2500],
        [360, 3000],
        [720, 5000],
      ],
    ],
  )
  assert.deepEqual(products.map(minimum), [499, 1399, 899, 899, 1000])
  assert.deepEqual(
    products.map((p) => bestValue(p).hours),
    [720, 720, 720, 168, 720],
  )
  for (const p of products) {
    const png = readFileSync('public' + p.image)
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16), png.readUInt32BE(20))
  }
})
const item = { productId: products[0].id, planId: '1h', quantity: 1 }
const a = quote([item])
const multi = quote([
  item,
  item,
  { ...item, planId: '24h' },
  { productId: products[3].id, planId: '3h', quantity: 1 },
])
test('o servidor recalcula valores, agrupa iguais e separa períodos', () => {
  assert.equal(multi.lines.length, 3)
  assert.equal(multi.total, 2796)
  assert.equal(quote([{ ...item, cents: 1 }]).total, 499)
  for (const quantity of [0, -1, 1.1, 100, '1', null])
    assert.throws(() => quote([{ ...item, quantity }]))
  assert.throws(() => quote([{ ...item, planId: '4h' }]))
  assert.throws(() => quote([{ ...item, productId: 'inexistente' }]))
  assert.throws(() => quote([item, { ...item, quantity: 99 }]))
  assert.throws(() => quote([]))
})
test('contato do pagador e máscara de digitação', () => {
  assert.equal(formatCPF('00000000000'), '000.000.000-00')
  assert.ok(!validCPF('00000000000'))
  assert.ok(!validCPF('123'))
  assert.ok(validEmail('exemplo@example.invalid'))
  assert.ok(!validEmail('incompleto@'))
})
const paid: OrderView = {
  ...a,
  reference: 'MX-000000000001',
  delivery: 'waiting',
  payment: 'approved',
  expiresAt: null,
  qrImage: null,
  pix: null,
  test: false,
  serverTime: 0,
}
test('retirada de uma key com a mensagem completa e codificação sem perdas', () => {
  const message = requestMessage(paid)!
  assert.equal(
    message,
    'Olá, MestreXit Stor! Acabei de adquirir o plano de 1 hora do Proxy Remote Android. Meu Pix foi aprovado.\n\nPedido #MX-000000000001\nTotal pago de R$ 4,99\n\nPode conferir meu pedido e me enviar a key por aqui? Obrigado!',
  )
  const url = new URL(requestUrl(message))
  assert.equal(url.origin + url.pathname, 'https://wa.me/5564999160771')
  assert.equal(url.searchParams.get('text'), message)
})
test('a mensagem de cada plano usa o nome e a duração da compra', () => {
  for (const product of products) {
    for (const plan of product.plans) {
      const cart = quote([{ productId: product.id, planId: plan.id, quantity: 1 }])
      const text = requestMessage({ ...paid, ...cart })!
      assert.ok(text.includes('Acabei de adquirir o plano de ' + plan.duration + ' do ' + product.name))
      assert.ok(text.includes(paid.reference))
      assert.equal(new URL(requestUrl(text)).searchParams.get('text'), text)
    }
  }
})
test('vários planos e keys usam plural sem enviar campos privados', () => {
  const order = { ...paid, ...multi, email: 'a@example.invalid', cpf: '00000000000', token: 'privado' }
  const message = requestMessage(order)!
  assert.ok(message.includes('Acabei de adquirir 4 licenças'))
  assert.ok(
    message.includes(
      '2 × Proxy Remote Android — 1 hora\n1 × Proxy Remote Android — 1 dia\n1 × Remote iOS — 3 horas\nTotal pago de R$ 27,96',
    ),
  )
  assert.match(message, /enviar as keys/)
  assert.doesNotMatch(message, /privado|@|http|00000000000\b/)
})
test('retirada bloqueada fora de aprovação real ainda não entregue', () => {
  for (const payment of ['expired', 'pending', 'cancelled', 'rejected', 'refunded', 'review'] as const)
    assert.equal(requestMessage({ ...paid, payment }), null)
  assert.equal(requestMessage({ ...paid, test: true }), null)
  assert.equal(requestMessage({ ...paid, lines: [] }), null)
  assert.equal(requestMessage({ ...paid, delivery: 'sent' }), null)
  assert.equal(requestMessage({ ...paid, delivery: 'blocked' }), null)
})
const now = Date.now()
const expected = { reference: paid.reference, total_cents: 499, collector_id: '135', payment_id: '189' }
const response: MPResponse = {
  id: 189,
  live_mode: true,
  collector_id: 135,
  currency_id: 'BRL',
  transaction_amount: 4.99,
  external_reference: paid.reference,
  payment_method_id: 'pix',
  status: 'approved',
  status_detail: 'accredited',
  date_approved: new Date(now).toISOString(),
  date_last_updated: new Date(now).toISOString(),
  transaction_details: { total_paid_amount: 4.99 },
}
function check(p: Partial<MPResponse>) {
  return validatePayment({ ...response, ...p }, expected, '135', now)
}
test('aprovação só com conta, ID, valor, moeda, método e referência conferidos', () => {
  assert.equal(check({}).status, 'approved')
  assert.equal(
    check({ transaction_amount: '4.99', transaction_details: { total_paid_amount: '4.99' } }).status,
    'approved',
  )
  assert.throws(() => check({ transaction_amount: '4.999' }), Mismatch)
  for (const bad of [
    { collector_id: 300 },
    { id: 25 },
    { transaction_amount: 1 },
    { currency_id: 'USD' },
    { payment_method_id: 'card' },
    { date_approved: undefined },
    { transaction_details: { total_paid_amount: 3.99 } },
    { status_detail: 'pending' },
    { external_reference: 'outro' },
  ])
    assert.throws(() => check(bad), Mismatch)
})
test('cancelamento, prazo, análise, estorno e reembolso parcial', () => {
  const past = new Date(now - 1000).toISOString()
  assert.equal(check({ status: 'pending', date_of_expiration: past }).status, 'expired')
  assert.equal(check({ status: 'cancelled', date_of_expiration: past }).status, 'expired')
  assert.equal(check({ status: 'cancelled' }).status, 'cancelled')
  assert.equal(check({ status: 'rejected' }).status, 'rejected')
  assert.equal(check({ status: 'in_process' }).status, 'review')
  assert.equal(check({ status: 'refunded' }).status, 'refunded')
  assert.equal(check({ status: 'charged_back' }).status, 'refunded')
  assert.equal(check({ transaction_amount_refunded: 0.01 }).status, 'refunded')
})
test('eventos antigos e repetidos não reabrem a entrega', () => {
  assert.equal(deliveryFor('sent', 'approved', false), 'sent')
  assert.equal(deliveryFor('blocked', 'approved', false), 'waiting')
  assert.equal(deliveryFor('blocked', 'approved', true), 'blocked')
  assert.equal(deliveryFor('waiting', 'refunded', false), 'blocked')
  assert.equal(acceptTransition('refunded', 'approved', null, new Date()), false)
  assert.equal(acceptTransition('approved', 'pending', null, new Date()), false)
  assert.equal(acceptTransition('pending', 'approved', new Date(now), new Date(now - 1)), false)
})
test('webhook aceita assinatura para o recurso, a requisição e o horário correspondentes', () => {
  const secret = randomBytes(32).toString('hex')
  for (const ts of [now, Math.floor(now / 1000)]) {
    const mac = createHmac('sha256', secret)
      .update('id:189;request-id:exemplo;ts:' + ts + ';')
      .digest('hex')
    const signature = 'ts=' + ts + ',v1=' + mac
    assert.ok(validSignature('189', 'exemplo', signature, secret, now))
    assert.ok(!validSignature('189', 'exemplo', signature, secret, now + 360000))
    assert.ok(!validSignature('189', 'outro', signature, secret, now))
    assert.ok(!validSignature('190', 'exemplo', signature, secret, now))
    assert.ok(!validSignature('189', 'exemplo', '', secret, now))
  }
})

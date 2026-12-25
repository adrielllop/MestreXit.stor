import 'server-only'
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes } from 'node:crypto'
import { productById } from '@/config/products'
import { totalOf, type OrderLine, type PaymentState } from '@/lib/shop'
import { acceptTransition, Mismatch, validatePayment, type MPResponse } from './payment'
import { fetchPayment } from './mercadopago'
import { accessToken, StoreError } from './settings'

const referencePattern = /^MX-[A-F0-9]{12}$/
const validId = /^[1-9]\d{0,19}$/
type Verified = ReturnType<typeof validatePayment>
type Sale = {
  reference: string
  seller: string
  paymentId: string
  status: PaymentState
  totalCents: number
  paidAt: number | null
  updatedAt: number
  lines: (OrderLine & { platform: string })[]
}
// Apenas o espaço de eventos da loja é público. Os registros são autenticados
// pelo servidor, com uma chave independente derivada do token privado já configurado.
const root = 'https://mestrexitstor-default-rtdb.firebaseio.com/mestrexit/publico/'
const records = root + 'eventos/'
const orderId = (ref: string) =>
  'VD-' + createHash('sha256').update('mestrexit/painel/' + ref).digest('hex').slice(0,16).toUpperCase()
const publicId = /^VD-[A-F0-9]{16}$/
const eventId = /^[A-Za-z0-9_-]{43}$/
function keys() {
  const token = accessToken()
  return {
    encryption: Buffer.from(hkdfSync('sha256',token,'mestrexit/v2','firebase/payload',32)),
    identity: Buffer.from(hkdfSync('sha256',token,'mestrexit/v2','firebase/event',32)),
  }
}
type Keys = ReturnType<typeof keys>
function seal(sale: Sale, key: Keys, address: string) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm',key.encryption,nonce)
  cipher.setAAD(Buffer.from(address))
  const bytes = Buffer.concat([cipher.update(JSON.stringify(sale),'utf8'),cipher.final()])
  return Buffer.concat([nonce,cipher.getAuthTag(),bytes]).toString('base64url')
}
function open(value: unknown, key: Keys, address: string): Sale | null {
  if (typeof value !== 'string' || value.length < 60 || value.length > 24000) return null
  try {
    const blob = Buffer.from(value,'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key.encryption, blob.subarray(0,12))
    decipher.setAAD(Buffer.from(address))
    decipher.setAuthTag(blob.subarray(12,28))
    return JSON.parse(Buffer.concat([decipher.update(blob.subarray(28)),decipher.final()]).toString('utf8'))
  } catch {
    return null
  }
}
function latest(code: string, events: unknown, key: Keys) {
  if (!publicId.test(code) || !events || typeof events !== 'object') return null
  const valid: Sale[] = []
  for (const [id,value] of Object.entries(events)) {
    if (!eventId.test(id)) continue
    const row = open(value,key,code+'/'+id)
    if (row && orderId(row.reference) === code) valid.push(row)
  }
  valid.sort((a,b)=>a.updatedAt-b.updatedAt)
  let state: Sale | null = null
  for(const row of valid) {
    if (!state || acceptTransition(state.status,row.status,new Date(state.updatedAt),new Date(row.updatedAt)))
      state = row
  }
  return state
}
async function readEvents(url: string) {
  const res = await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4800)})
  if (!res.ok) throw new Error('Firebase indisponível')
  return await res.json() as Record<string,unknown> | null
}

// Cada transição tem um endereço próprio. Repetições não duplicam a venda.
// A conta do comprador e o checkout nunca usam a base pública como prova de pagamento.
async function transaction(reference: string, change: (old: Sale | null) => Sale | null) {
  if (!referencePattern.test(reference)) throw new Mismatch()
  const key = keys()
  const code = orderId(reference)
  const url = records + code
  const old = latest(code,await readEvents(url+'.json'),key)
  const sale = change(old)
  if (!sale) return
  const id = createHmac('sha256',key.identity)
    .update([code,sale.paymentId,sale.status,sale.updatedAt].join('/')).digest('base64url')
  const payload = seal(sale,key,code+'/'+id)
  const saved = await fetch(url+'/'+id+'.json',{
    method:'PUT', headers:{'Content-Type':'application/json','If-Match':'null_etag'},
    body:JSON.stringify(payload),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4200),
  })
  if(!saved.ok) {
    const repeated = latest(code,await readEvents(url+'.json'),key)
    if(!repeated || repeated.paymentId!==sale.paymentId ||
      (repeated.status!==sale.status && repeated.status!=='refunded') || repeated.updatedAt<sale.updatedAt)
      throw new Error('Falha ao registrar evento')
  }
  if(sale.status === 'approved' || old?.status === 'approved' || sale.status === 'refunded') {
    // O aviso não contém o número do pedido. A consulta periódica cobre falhas no aviso.
    try {
      await fetch(root+'aviso.json', {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({'.sv':'timestamp'}), redirect:'error',cache:'no-store',
        signal:AbortSignal.timeout(1600),
      })
    } catch { /* A venda já foi gravada. */ }
  }
}

// Projeção pública somente dos campos necessários para visualizar os produtos vendidos.
export async function publicSales() {
  const key = keys()
  const all = await readEvents(root+'eventos.json')
  const result: Record<string,unknown> = {}
  for (const [code,events] of Object.entries(all || {})) {
    const sale = latest(code,events,key)
    if (sale?.status !== 'approved' || !sale.paidAt || totalOf(sale.lines)!==sale.totalCents) continue
    result[code] = {
      reference: code, status: 'approved', paidAt:sale.paidAt, totalCents:sale.totalCents,
      lines: sale.lines.map(({productId,name,quantity,duration,platform,cents}) =>
        ({productId,name,quantity,duration,platform,cents})),
    }
  }
  return result
}

function merge(
  old: Sale | null, reference: string, seller: string,
  lines: OrderLine[], payment: Verified,
): Sale | null {
  if (payment.test) return null
  const totalCents = totalOf(lines)
  if (!validId.test(seller) || !validId.test(payment.id) || !lines.length || totalCents <= 0)
    throw new Mismatch()
  if (old) {
    if (old.seller !== seller || old.paymentId !== payment.id || old.totalCents !== totalCents)
      throw new Mismatch()
    if (!acceptTransition(old.status, payment.status, new Date(old.updatedAt), payment.updated))
      return null
    if (old.status === payment.status && old.updatedAt >= payment.updated.getTime()) return null
  }
  // Lista explícita de campos. Não gravar dados do pagador, QR, links ou chaves de acesso.
  return {
    reference, seller, paymentId: payment.id, totalCents, status: payment.status,
    paidAt: payment.approved?.getTime() ?? old?.paidAt ?? null,
    updatedAt: payment.updated.getTime(),
    lines: old?.lines ?? lines.map(({ productId, planId, quantity, name, duration, cents }) => ({
      productId, planId, quantity, name, duration, cents,
      platform: productById(productId)?.platform || 'Outra',
    })),
  }
}

// Consultas repetidas na mesma instância não precisam reler o mesmo estado a cada 6 s.
const recent = new Map<string, number>()
export async function mirrorSale(
  reference: string, seller: string, lines: OrderLine[], checked: Verified,
  source: 'poll' | 'create' | 'webhook',
) {
  if (checked.test || accessToken().startsWith('TEST-')) return
  const key = [reference, checked.id, seller, checked.status, +checked.updated].join('/')
  if (source === 'poll' && (recent.get(key) || 0) > Date.now()) return
  try {
    await transaction(reference, old => merge(old, reference, seller, lines, checked))
    if (recent.size > 3000) recent.clear()
    recent.set(key, Date.now() + 90_000)
  } catch {
    // O Pix já emitido continua consultável mesmo durante uma falha de sincronização.
    console.error('[Vendas] Confira as regras públicas e a conexão com o Firebase. Pedido', reference)
    if (source === 'webhook') throw new StoreError(503, 'Sincronização temporariamente indisponível.')
  }
}

// No modo sem PostgreSQL, o retrato criado pelo servidor na emissão permite confirmar
// mesmo com o navegador fechado. O corpo da notificação nunca fornece preço ou itens.
export async function onDirectPaymentEvent(id: string) {
  const payment: MPResponse = await fetchPayment(id)
  if (!payment.live_mode || !referencePattern.test(payment.external_reference)) return
  const ref = payment.external_reference
  try {
    await transaction(ref, old => {
      // A notificação pode chegar antes da resposta de criação. Peça nova tentativa.
      if (!old) throw new Error('Aguardando registro do pedido')
      const seller = process.env.MERCADO_PAGO_COLLECTOR_ID?.trim() || old.seller
      if (totalOf(old.lines) !== old.totalCents) throw new Mismatch()
      const checked = validatePayment(payment, {
        reference: ref, collector_id: old.seller, payment_id: old.paymentId, total_cents: old.totalCents,
      }, seller)
      return merge(old, ref, seller, old.lines, checked)
    })
  } catch (error) {
    if (error instanceof Mismatch) throw error
    console.error('[Vendas] Aguardando sincronização do pedido', ref)
    throw new StoreError(503, 'Tente enviar a notificação novamente.')
  }
}

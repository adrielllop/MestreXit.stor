import 'server-only'
import { randomBytes } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { checkDatabase, hash } from './db'
import { Mismatch } from './payment'
import { siteUrl } from '@/config/store'
import { accessToken, settings, StoreError, usesDatabase } from './settings'

const cookie = 'mx_customer'
const noStore = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Robots-Tag': 'noindex, nofollow' }
export function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: noStore })
}
export function fail(error: unknown) {
  if (error instanceof StoreError) {
    const result = json({ message: error.message, reset: error.reset }, error.code)
    if (error.code === 429) result.headers.set('Retry-After', '60')
    return result
  }
  if (error instanceof Mismatch) {
    console.error('Validação do pagamento falhou. A liberação foi bloqueada.')
    return json(
      { message: 'Não foi possível conferir este Pix. Fale com o suporte antes de pagar novamente.' },
      409,
    )
  }
  console.error('Falha na consulta ao banco ou ao provedor de pagamentos.')
  return json(
    { message: 'Serviço temporariamente indisponível. Aguarde alguns segundos e tente novamente.' },
    503,
  )
}
function session(req: NextRequest) {
  const key = req.cookies.get(cookie)?.value
  return key && /^[a-f0-9]{64}$/.test(key) ? key : null
}
export function checkoutOrigin(req: NextRequest) {
  if (usesDatabase()) return settings().url
  accessToken()
  const custom = siteUrl()
  if (custom && (custom.startsWith('https:') || process.env.VERCEL_ENV !== 'production')) return custom
  if (process.env.NEXT_PUBLIC_SITE_URL?.trim())
    throw new StoreError(503, 'Confira o endereço de pagamento da loja.')
  const host = req.headers.get('host')?.toLowerCase()
  if (!host || !/^[a-z0-9.-]+(?::\d{1,5})?$/.test(host))
    throw new StoreError(400, 'Endereço da loja inválido.')
  // O endereço da requisição serve só para comparar a origem. O destino da API é fixo.
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && !process.env.VERCEL
  return (local && req.nextUrl.protocol === 'http:' ? 'http://' : 'https://') + host
}
export async function startSession(req: NextRequest) {
  const url = checkoutOrigin(req)
  if (usesDatabase()) await checkDatabase()
  const response = json({ enabled: true, site: url })
  response.cookies.set(cookie, session(req) ?? randomBytes(32).toString('hex'), {
    path: '/api/pedidos',
    httpOnly: true,
    sameSite: 'lax',
    secure: url.startsWith('https:'),
    maxAge: 60 * 60 * 24 * 60,
  })
  return response
}
export function ownerHash(req: NextRequest) {
  const key = session(req)
  if (!key) throw new StoreError(403, 'Use o mesmo navegador da compra, com os cookies habilitados.')
  return hash(key)
}
export async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    throw new StoreError(415, 'Formato inválido.')
  if (Number(req.headers.get('content-length')) > 16384) throw new StoreError(413, 'Pedido muito grande.')
  const reader = req.body?.getReader()
  if (!reader) throw new StoreError(400, 'Dados ausentes.')
  const chunks: Uint8Array[] = []
  let length = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    length += value.byteLength
    if (length > 16384) {
      await reader.cancel()
      throw new StoreError(413, 'Pedido muito grande.')
    }
    chunks.push(value)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (value && !Array.isArray(value) && typeof value === 'object') return value
  } catch {
    /* Resposta de validação abaixo. */
  }
  throw new StoreError(400, 'Dados inválidos.')
}

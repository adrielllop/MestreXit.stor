import 'server-only'
import { siteUrl } from '@/config/store'
import { unavailable } from '@/lib/checkout'
export class StoreError extends Error {
  constructor(
    public code: number,
    message: string,
    public reset = false,
  ) {
    super(message)
  }
}
// Sem banco, a consulta do pedido vai diretamente à conta do Mercado Pago.
export const usesDatabase = () => Boolean(process.env.DATABASE_URL?.trim())
export function accessToken() {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim() ?? ''
  if (!token || /\s/.test(token) || (process.env.VERCEL_ENV === 'production' && token.startsWith('TEST-'))) {
    console.error('[Pix] Confira MERCADO_PAGO_ACCESS_TOKEN no ambiente publicado.')
    throw new StoreError(503, unavailable)
  }
  return token
}
export function settings() {
  const token = accessToken()
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim() ?? ''
  const collector = process.env.MERCADO_PAGO_COLLECTOR_ID?.trim() ?? ''
  const connection = process.env.DATABASE_URL?.trim() ?? ''
  const url = siteUrl()
  const production = process.env.VERCEL_ENV === 'production'
  const issues: string[] = []
  if (!secret) issues.push('MERCADO_PAGO_WEBHOOK_SECRET')
  if (!/^[1-9]\d{0,19}$/.test(collector)) issues.push('MERCADO_PAGO_COLLECTOR_ID')
  if (!/^postgres(ql)?:\/\//.test(connection)) issues.push('DATABASE_URL')
  if (!url || (production && !url.startsWith('https:'))) issues.push('NEXT_PUBLIC_SITE_URL')
  if (!url || issues.length) {
    // Apenas nomes de variáveis no log privado. Nunca registrar valores ou dados do pagador.
    console.error(
      '[Pix] Confira as variáveis ausentes ou inválidas no ambiente publicado.',
      issues.join(', '),
    )
    throw new StoreError(503, unavailable)
  }
  return { token, secret, collector, connection, url }
}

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
export function settings() {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim() ?? ''
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim() ?? ''
  const collector = process.env.MERCADO_PAGO_COLLECTOR_ID?.trim() ?? ''
  const connection = process.env.DATABASE_URL?.trim() ?? ''
  const url = siteUrl()
  const production = process.env.VERCEL_ENV === 'production'
  const issues: string[] = []
  if (!token || /\s/.test(token) || (production && token.startsWith('TEST-')))
    issues.push('MERCADO_PAGO_ACCESS_TOKEN')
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

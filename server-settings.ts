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
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim()
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim()
  const collector = process.env.MERCADO_PAGO_COLLECTOR_ID?.trim()
  const connection = process.env.DATABASE_URL?.trim()
  const url = siteUrl()
  if (
    !token ||
    !secret ||
    !collector ||
    !/^[1-9]\d{0,19}$/.test(collector) ||
    !connection ||
    !/^postgres(ql)?:\/\//.test(connection) ||
    !url ||
    (process.env.VERCEL_ENV === 'production' && (token.startsWith('TEST-') || !url.startsWith('https:')))
  )
    throw new StoreError(503, unavailable)
  return { token, secret, collector, connection, url }
}

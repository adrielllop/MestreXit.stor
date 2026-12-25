import type { NextRequest } from 'next/server'
import { fail, json } from '@/server/http'
import { settings, usesDatabase } from '@/server/settings'
import { onPaymentEvent } from '@/server/orders'
import { validSignature } from '@/server/payment'
export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    if (!usesDatabase()) return json({ received: false }, 404)
    const { secret } = settings()
    const query = req.nextUrl.searchParams
    const ids = query.getAll('data.id')
    if (
      ids.length !== 1 ||
      !validSignature(
        ids[0],
        req.headers.get('x-request-id') || '',
        req.headers.get('x-signature') || '',
        secret,
      )
    )
      return json({ received: false }, 401)
    if (query.has('type') && query.get('type') !== 'payment') return json({ received: true })
    // Não usamos status, valor ou URLs do corpo da notificação.
    await onPaymentEvent(ids[0])
    return json({ received: true })
  } catch (error) {
    return fail(error)
  }
}

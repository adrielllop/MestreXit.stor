import type { NextRequest } from 'next/server'
import { checkoutOrigin, fail, json, ownerHash, readBody, startSession } from '@/server/http'
import { rateLimit } from '@/server/db'
import { usesDatabase, StoreError } from '@/server/settings'
import { createDirect } from '@/server/direct'
import { checkout } from '@/server/orders'
export const runtime = 'nodejs'
export async function GET(req: NextRequest) {
  try {
    return await startSession(req)
  } catch (error) {
    return fail(error)
  }
}
export async function POST(req: NextRequest) {
  try {
    const origin = checkoutOrigin(req)
    if (req.headers.get('origin') !== origin) {
      console.error('[Pix] O domínio da compra não coincide com NEXT_PUBLIC_SITE_URL.')
      throw new StoreError(403, 'Abra a loja pelo endereço oficial para concluir o pagamento.')
    }
    const owner = ownerHash(req)
    await rateLimit('checkout:' + owner, 8)
    const ip = req.headers.get('x-real-ip')
    if (process.env.VERCEL && ip) await rateLimit('checkout-ip:' + ip, 30)
    const input = await readBody(req)
    if (!usesDatabase()) return await createDirect(input, owner, origin)
    const reference = await checkout(input, owner)
    return json({ reference }, 201)
  } catch (error) {
    return fail(error)
  }
}

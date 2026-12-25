import type { NextRequest } from 'next/server'
import { fail, json, ownerHash, readBody, startSession } from '@/server/http'
import { rateLimit } from '@/server/db'
import { settings, StoreError } from '@/server/settings'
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
    if (req.headers.get('origin') !== settings().url) {
      console.error('[Pix] O domínio da compra não coincide com NEXT_PUBLIC_SITE_URL.')
      throw new StoreError(403, 'Abra a loja pelo endereço oficial para concluir o pagamento.')
    }
    const owner = ownerHash(req)
    await rateLimit('checkout:' + owner, 8)
    const ip = req.headers.get('x-real-ip')
    if (process.env.VERCEL && ip) await rateLimit('checkout-ip:' + ip, 30)
    const reference = await checkout(await readBody(req), owner)
    return json({ reference }, 201)
  } catch (error) {
    return fail(error)
  }
}

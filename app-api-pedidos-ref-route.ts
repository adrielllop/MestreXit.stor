import type { NextRequest } from 'next/server'
import { fail, json, ownerHash } from '@/server/http'
import { getOrder, isReference } from '@/server/orders'
import { rateLimit } from '@/server/db'
import { settings, StoreError } from '@/server/settings'
export const runtime = 'nodejs'
export async function GET(req: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  try {
    const { ref } = await params
    if (!isReference(ref)) throw new StoreError(404, 'Pedido não encontrado.')
    const owner = ownerHash(req)
    settings()
    await rateLimit('status:' + owner, 60)
    return json(await getOrder(ref, owner))
  } catch (error) {
    return fail(error)
  }
}

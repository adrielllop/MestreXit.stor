import type { NextRequest } from 'next/server'
import { fail, json, ownerHash } from '@/server/http'
import { getOrder, isReference } from '@/server/orders'
import { rateLimit } from '@/server/db'
import { StoreError, usesDatabase } from '@/server/settings'
import { getDirect, hasReceipt } from '@/server/direct'
import QRCode from 'qrcode'
export const runtime = 'nodejs'
export async function GET(req: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  try {
    const { ref } = await params
    if (!isReference(ref)) throw new StoreError(404, 'Pedido não encontrado.')
    const owner = ownerHash(req)
    await rateLimit('status:' + owner, 60)
    const order =
      !usesDatabase() || hasReceipt(req, ref) ? await getDirect(req, ref, owner) : await getOrder(ref, owner)
    if (order.payment === 'pending' && order.pix && !order.qrImage) {
      try {
        const png = await QRCode.toBuffer(order.pix, { type: 'png', margin: 4, width: 640 })
        order.qrImage = png.toString('base64')
      } catch {
        // Mesmo sem o PNG, o código original continua disponível para copiar.
        console.error('[Pix] Não foi possível desenhar o QR Code localmente.')
      }
    }
    return json(order)
  } catch (error) {
    return fail(error)
  }
}

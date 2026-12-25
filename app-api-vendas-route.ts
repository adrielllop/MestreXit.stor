import { publicSales } from '@/server/sales'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
}
export async function GET() {
  try {
    return Response.json({ vendas: await publicSales() }, { headers })
  } catch {
    console.error('[Vendas] Verifique as regras de /mestrexit/publico e a conexão com o Firebase.')
    return Response.json({ message: 'Consulta de vendas indisponível.' }, { status: 503, headers })
  }
}

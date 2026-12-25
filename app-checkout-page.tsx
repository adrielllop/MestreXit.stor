import { Checkout } from '@/components/Checkout'
export const metadata = { title: 'Finalizar compra', robots: { index: false, follow: false } }
export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ produto?: string; plano?: string }>
}) {
  const query = await searchParams
  return <Checkout productId={query.produto} planId={query.plano} />
}

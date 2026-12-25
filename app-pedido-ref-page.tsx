import { notFound } from 'next/navigation'
import { Order } from '@/components/Order'
import { isReference } from '@/server/orders'
export const metadata = {
  title: 'Acompanhar pedido',
  robots: { index: false, follow: false, nocache: true },
}
export default async function OrderPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params
  if (!isReference(ref)) notFound()
  return <Order reference={ref} key={ref} />
}

import { notFound } from 'next/navigation'
import { productById, products } from '@/config/products'
import { store, siteUrl } from '@/config/store'
import { ProductScreen } from '@/components/ProductScreen'

type Props = { params: Promise<{ id: string }> }
export function generateStaticParams() {
  return products.map(({ id }) => ({ id }))
}
export async function generateMetadata({ params }: Props) {
  const p = productById((await params).id)
  if (!p) return {}
  const url = siteUrl()
  return {
    title: p.name,
    description: p.description,
    openGraph: {
      title: p.name + ' | ' + store.name,
      description: p.description,
      images: url ? [url + p.image] : [],
    },
  }
}
export default async function ProductPage({ params }: Props) {
  const product = productById((await params).id)
  if (!product) notFound()
  return <ProductScreen product={product} />
}

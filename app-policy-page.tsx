import { notFound } from 'next/navigation'
import { policies } from '@/config/store'
import { PolicyScreen } from '@/components/PolicyScreen'

type Props = { params: Promise<{ policy: string }> }
function getSlug(slug: string) {
  if (!Object.hasOwn(policies, slug)) notFound()
  return slug as keyof typeof policies
}
export function generateStaticParams() {
  return Object.keys(policies).map((policy) => ({ policy }))
}
export async function generateMetadata({ params }: Props) {
  return { title: policies[getSlug((await params).policy)] }
}
export default async function Policy({ params }: Props) {
  const slug = getSlug((await params).policy)
  return <PolicyScreen slug={slug} />
}

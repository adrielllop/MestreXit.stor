import type { MetadataRoute } from 'next'
import { siteUrl } from '@/config/store'
import { products } from '@/config/products'
export default function sitemap(): MetadataRoute.Sitemap {
  const url = siteUrl()
  return url ? [{ url }, ...products.map((p) => ({ url: url + '/produto/' + p.id }))] : []
}

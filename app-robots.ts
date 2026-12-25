import type { MetadataRoute } from 'next'
import { siteUrl } from '@/config/store'
export default function robots(): MetadataRoute.Robots {
  const url = siteUrl()
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/pedido/', '/checkout'] },
    sitemap: url ? url + '/sitemap.xml' : undefined,
  }
}

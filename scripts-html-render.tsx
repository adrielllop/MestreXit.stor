import { renderToString } from 'react-dom/server'
import { setImage } from './image'
import { PortableStore } from './app'
import { store } from '@/config/store'
import { products } from '@/config/products'
export const files = Array.from(new Set([store.logo, ...products.map((p) => p.image)]))
export const theme = Object.entries(store.colors)
  .map(([key, color]) => '--' + key + ':' + color)
  .join(';')
export const title = store.name + ' | Licenças para Android e iOS'
export const description = store.description + ' ' + store.notice
export function markup(assets: Record<string, string>) {
  for (const [path, data] of Object.entries(assets)) setImage(path, data)
  return renderToString(<PortableStore />)
}

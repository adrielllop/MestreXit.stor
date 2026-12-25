import { useEffect } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Shell'
import { Shop } from '@/components/Cart'
import { ProductScreen } from '@/components/ProductScreen'
import { PolicyScreen } from '@/components/PolicyScreen'
import { Checkout } from '@/components/Checkout'
import { Order } from '@/components/Order'
import { store, policies } from '@/config/store'
import { productById } from '@/config/products'
import Home from '@/app/page'
import NotFound from '@/app/not-found'
import { pathFor, useRoute } from './navigation'
function Route({ hash }: { hash: string }) {
  const path = pathFor(hash)
  const params = new URLSearchParams(hash.split('?')[1] || '')
  const slug = path.slice(1)
  if (path === '/') return <Home />
  if (path === '/checkout')
    return (
      <Checkout
        key={hash}
        productId={params.get('produto') ?? undefined}
        planId={params.get('plano') ?? undefined}
      />
    )
  if (path.startsWith('/produto/')) {
    const product = productById(path.slice('/produto/'.length))
    if (product) return <ProductScreen key={product.id} product={product} />
  }
  if (Object.hasOwn(policies, slug)) return <PolicyScreen slug={slug as keyof typeof policies} />
  if (/^\/pedido\/MX-[A-F0-9]{12}$/.test(path) && ['https:', 'http:'].includes(location.protocol))
    return <Order key={path} reference={path.slice(8)} />
  return <NotFound />
}
export function PortableStore() {
  const hash = useRoute()
  useEffect(() => {
    const path = pathFor(hash)
    const heading =
      path === '/' ? 'Licenças para Android e iOS' : document.querySelector('main h1')?.textContent?.trim()
    document.title = heading ? store.name + ' | ' + heading : store.name
    const frame = requestAnimationFrame(() => {
      if (['#produtos', '#produtos-android', '#produtos-ios', '#duvidas', '#conteudo'].includes(hash)) {
        document.getElementById(hash.slice(1))?.scrollIntoView()
      } else if (hash) window.scrollTo({ top: 0, behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash])
  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Shop>
        <Header />
        <main id="conteudo">
          <Route hash={hash} />
        </main>
        <Footer />
      </Shop>
    </>
  )
}

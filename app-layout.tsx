import type { Metadata, Viewport } from 'next'
import type { CSSProperties } from 'react'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/rajdhani/latin-600.css'
import '@fontsource/rajdhani/latin-700.css'
import '@fontsource/orbitron/latin-700.css'
import './globals.css'
import { store, siteUrl } from '@/config/store'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Shell'
import { Shop } from '@/components/Cart'

const base = siteUrl()
export const metadata: Metadata = {
  metadataBase: base ? new URL(base) : undefined,
  title: { default: store.name + ' | Licenças para Android e iOS', template: '%s | ' + store.name },
  description: store.description + ' ' + store.notice,
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: store.name + ' • ' + store.slogan,
    description: store.description,
    siteName: store.name,
    images: base
      ? [{ url: base + store.shareImage, width: 2172, height: 724, alt: store.name + ' • Xitar é arte' }]
      : [],
  },
  twitter: {
    card: 'summary_large_image',
    title: store.name,
    description: store.description,
    images: base ? [base + store.shareImage] : [],
  },
}
export const viewport: Viewport = { themeColor: store.colors.base }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const style = Object.fromEntries(
    Object.entries(store.colors).map(([key, value]) => ['--' + key, value]),
  ) as CSSProperties
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" style={style}>
      <body>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <Shop>
          <Header />
          <main id="conteudo">{children}</main>
          <Footer />
        </Shop>
      </body>
    </html>
  )
}

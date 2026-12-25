'use client'
import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Menu, Search, ShoppingCart, Package, ReceiptText, X } from 'lucide-react'
import { Brand, DownloadLink, Support } from './Elements'
import { useShop } from './Cart'
import { countOf } from '@/lib/shop'
import { Dialog } from './Dialog'

export function Header() {
  const { lines, search, query, show, last } = useShop()
  const input = useRef<HTMLInputElement>(null)
  const [mobile, setMobile] = useState(false)
  const [menu, setMenu] = useState(false)
  const router = useRouter()
  const home = usePathname() === '/'
  const count = countOf(lines)
  function focus() {
    if (window.innerWidth <= 960) setMobile(true)
    requestAnimationFrame(() => input.current?.focus())
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobile(false)
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !document.querySelector('dialog[open]') &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as Element).tagName)
      ) {
        e.preventDefault()
        focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const products = (
    <Link
      className={'nav-link' + (home ? ' current' : '')}
      href="/#produtos"
      onClick={() => {
        setMenu(false)
        setMobile(false)
        query('')
      }}
    >
      <Package size={18} />
      Produtos
    </Link>
  )
  const recent = last && (
    <Link className="nav-link" href={'/pedido/' + last} onClick={() => setMenu(false)}>
      <ReceiptText size={18} />
      Meu pedido
    </Link>
  )
  return (
    <header className="top">
      <div className="wrap top-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Principal">
          {products}
          <DownloadLink className="nav-link" arrow />
          {recent}
        </nav>
        <div className="top-actions">
          <form
            className={'searchbox' + (mobile ? ' opened' : '')}
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              setMobile(false)
              input.current?.blur()
              if (home) document.getElementById('produtos')?.scrollIntoView()
              else router.push('/#produtos')
            }}
          >
            <Search size={18} />
            <input
              ref={input}
              aria-label="Buscar produtos"
              type="search"
              placeholder="Buscar produtos..."
              value={search}
              onChange={(e) => {
                query(e.target.value)
                if (home) document.getElementById('produtos')?.scrollIntoView()
              }}
            />
            {search ? (
              <button
                type="button"
                aria-label="Limpar pesquisa"
                onClick={() => {
                  query('')
                  input.current?.focus()
                }}
              >
                <X size={16} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
            <button className="mobile-close" type="button" onClick={() => setMobile(false)}>
              Fechar
            </button>
          </form>
          <button
            aria-label="Abrir pesquisa"
            className="icon compact"
            onClick={() => {
              if (mobile) setMobile(false)
              else focus()
            }}
          >
            <Search size={20} />
          </button>
          <button
            type="button"
            className="cart-btn"
            onClick={() => {
              setMobile(false)
              show()
            }}
            aria-label={'Carrinho, ' + count + ' ' + (count === 1 ? 'item' : 'itens')}
          >
            <ShoppingCart size={20} />
            <span>Carrinho</span>
            <b>{count}</b>
          </button>
          <button
            className="compact icon"
            aria-label="Menu"
            onClick={() => {
              setMobile(false)
              setMenu(true)
            }}
          >
            <Menu />
          </button>
        </div>
      </div>
      {menu && (
        <Dialog title="Menu" close={() => setMenu(false)}>
          <nav className="mobile-nav">
            {products}
            <DownloadLink className="nav-link" arrow />
            {recent}
            <Support />
          </nav>
        </Dialog>
      )}
    </header>
  )
}

'use client'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { productById } from '@/config/products'
import { countOf, keyOf, maxQty, money, quote, totalOf, type CartItem, type OrderLine } from '@/lib/shop'
import { Dialog } from './Dialog'
import { WhatsApp } from './Elements'
const storageKey = 'mestrexit.cart.v1'
const lastKey = 'mestrexit.last.v1'
const events = 'mx-update'
const memory = new Map<string, string>()
function read(key: string) {
  try {
    return window.localStorage.getItem(key) || ''
  } catch {
    return memory.get(key) || ''
  }
}
function save(key: string, value: string) {
  memory.set(key, value)
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* Navegação com armazenamento restrito. */
  }
  window.dispatchEvent(new Event(events))
}
function subscribe(fn: () => void) {
  window.addEventListener('storage', fn)
  window.addEventListener(events, fn)
  return () => {
    window.removeEventListener('storage', fn)
    window.removeEventListener(events, fn)
  }
}
function loadCart(raw: string) {
  if (!raw) return []
  try {
    return quote(JSON.parse(raw)).lines
  } catch {
    return []
  }
}
function persist(lines: CartItem[]) {
  save(
    storageKey,
    JSON.stringify(lines.map(({ productId, planId, quantity }) => ({ productId, planId, quantity }))),
  )
}
interface ShopState {
  lines: OrderLine[]
  ready: boolean
  last: string
  search: string
  query: (v: string) => void
  show: () => void
  add: (item: CartItem) => void
  setQty: (line: CartItem, n: number) => void
  ordered: (reference: string, cart?: OrderLine[]) => void
}
const Context = createContext<ShopState | null>(null)
export function useShop() {
  return useContext(Context)!
}
export function Shop({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false)
  const [search, query] = useState('')
  const raw = useSyncExternalStore(
    subscribe,
    () => read(storageKey),
    () => null,
  )
  const saved = useSyncExternalStore(
    subscribe,
    () => read(lastKey),
    () => '',
  )
  const last = /^MX-[A-F0-9]{12}$/.test(saved) ? saved : ''
  const lines = loadCart(raw || '')
  function setQty(line: CartItem, n: number) {
    const next = loadCart(read(storageKey))
      .filter((row) => keyOf(row) !== keyOf(line) || n > 0)
      .map((row) => (keyOf(row) === keyOf(line) ? { ...row, quantity: Math.min(n, maxQty) } : row))
    persist(next)
  }
  function add(item: CartItem) {
    const items = loadCart(read(storageKey))
    const same = items.find((row) => keyOf(row) === keyOf(item))
    if (same) setQty(same, same.quantity + item.quantity)
    else persist([...items, item])
    setVisible(true)
  }
  function ordered(ref: string, cart?: OrderLine[]) {
    save(lastKey, ref)
    if (cart && JSON.stringify(loadCart(read(storageKey))) === JSON.stringify(cart)) persist([])
  }
  return (
    <Context.Provider
      value={{
        lines,
        ready: raw !== null,
        last,
        search,
        query,
        show: () => setVisible(true),
        add,
        setQty,
        ordered,
      }}
    >
      {children}
      {visible && <Basket close={() => setVisible(false)} />}
    </Context.Provider>
  )
}
function Basket({ close }: { close: () => void }) {
  const { lines, setQty } = useShop()
  useEffect(() => {
    function back() {
      close()
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [close])
  const count = countOf(lines)
  return (
    <Dialog title="Meu carrinho" close={close} drawer>
      {!count ? (
        <div className="empty">
          <ShoppingCart />
          <h3>Seu carrinho está vazio</h3>
          <Link className="btn primary" href="/#produtos" onClick={close}>
            Explorar produtos
          </Link>
        </div>
      ) : (
        <>
          <div className="basket-items">
            {lines.map((line) => (
              <div className="basket-item" key={keyOf(line)}>
                <Image width={75} height={75} src={productById(line.productId)!.image} alt="" />
                <div className="min-w-0 flex-1">
                  <h3>{line.name}</h3>
                  <p>
                    {line.duration} • {money(line.cents)} por key
                  </p>
                  <div className="qty-bar">
                    <div className="qty">
                      <button
                        aria-label="Diminuir quantidade"
                        disabled={line.quantity <= 1}
                        onClick={() => setQty(line, line.quantity - 1)}
                      >
                        <Minus size={15} />
                      </button>
                      <span>{line.quantity}</span>
                      <button
                        aria-label="Aumentar quantidade"
                        disabled={line.quantity >= maxQty}
                        onClick={() => setQty(line, line.quantity + 1)}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    <strong>{money(line.quantity * line.cents)}</strong>
                  </div>
                </div>
                <button
                  className="icon remove"
                  aria-label={'Remover ' + line.name + ' ' + line.duration}
                  onClick={() => setQty(line, 0)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <div className="basket-end">
            <div className="total">
              <b>Total</b>
              <strong>{money(totalOf(lines))}</strong>
            </div>
            <p>
              {count} {count === 1 ? 'key' : 'keys'} • 1 dispositivo por key
            </p>
            <div className="notice">
              <WhatsApp />
              Entrega manual pelo WhatsApp após a confirmação automática do Pix.
            </div>
            <Link href="/checkout" className="btn primary w-full" onClick={close}>
              Finalizar compra <ArrowRight size={18} />
            </Link>
            <button className="btn plain w-full" onClick={close}>
              Continuar comprando
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}

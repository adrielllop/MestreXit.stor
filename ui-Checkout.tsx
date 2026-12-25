'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Info, LockKeyhole, LoaderCircle, ShoppingBag } from 'lucide-react'
import { useShop } from './Cart'
import { Pix, Slashes, Support } from './Elements'
import { BackToShop, OrderSummary } from './OrderUI'
import { formatCPF, validEmail, validCPF } from '@/lib/checkout'
import { resolveItem, totalOf, keyOf } from '@/lib/shop'
import { store } from '@/config/store'

export function Checkout({ productId, planId }: { productId?: string; planId?: string }) {
  const { lines: cart, ready, ordered, show, last } = useShop()
  const router = useRouter()
  const [availability, setAvailability] = useState<'checking' | 'ready' | 'unavailable'>('checking')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [cpf, setCPF] = useState('')
  const [working, setWorking] = useState(false)
  const [accepted, accept] = useState(false)
  const lock = useRef(false)
  const fallback = useRef('')
  const direct = productId !== undefined || planId !== undefined
  const selected = productId && planId && resolveItem({ productId, planId, quantity: 1 })
  const lines = direct ? (selected ? [selected] : []) : cart
  const total = totalOf(lines)
  useEffect(() => {
    let active = true
    async function start() {
      try {
        if (!['http:', 'https:'].includes(window.location.protocol)) {
          if (active) {
            setAvailability('unavailable')
            setReason(
              'Você abriu uma cópia local da loja. Para gerar e confirmar um Pix, acesse a loja online com o servidor de pagamentos configurado.',
            )
          }
          return
        }
        const response = await fetch('/api/pedidos', { cache: 'no-store' })
        if (!response.headers.get('content-type')?.includes('application/json')) {
          if (active) {
            setAvailability('unavailable')
            setReason(
              'Este endereço não está conectado ao servidor de pagamentos. Você pode conferir os itens e falar com a loja.',
            )
          }
          return
        }
        const result = await response.json()
        if (!active) return
        setAvailability(result.enabled ? 'ready' : 'unavailable')
        setReason(result.message || '')
      } catch {
        if (active) {
          setAvailability('unavailable')
          setReason('Não foi possível conectar à loja. Atualize a página para tentar novamente.')
        }
      }
    }
    void start()
    return () => {
      active = false
    }
  }, [])
  async function pay(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (lock.current || availability !== 'ready' || !accepted || !lines.length) return
    const email = String(new FormData(e.currentTarget).get('email') || '').trim()
    if (!validEmail(email) || !validCPF(cpf)) return setError('Confira o e-mail e os 11 dígitos do CPF.')
    setError('')
    setWorking(true)
    lock.current = true
    // A tentativa sobrevive à recarga da aba, sem gravar dados do pagador no navegador.
    const key = 'mx.intent.' + lines.map((l) => keyOf(l) + '.' + l.quantity).join('-') + '.' + total
    let checkoutId = fallback.current || crypto.randomUUID()
    try {
      checkoutId = sessionStorage.getItem(key) || checkoutId
      sessionStorage.setItem(key, checkoutId)
    } catch {}
    fallback.current = checkoutId
    function clearAttempt() {
      fallback.current = ''
      try {
        sessionStorage.removeItem(key)
      } catch {}
    }
    try {
      const response = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          cpf,
          accepted,
          checkoutId,
          total,
          items: lines.map(({ productId, planId, quantity }) => ({ productId, planId, quantity })),
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.reference) {
        if (result.reset) clearAttempt()
        setError(result.message || 'Não foi possível gerar o Pix. Tente de novo.')
      } else {
        clearAttempt()
        ordered(result.reference, direct ? undefined : lines)
        router.replace('/pedido/' + result.reference)
        return
      }
    } catch {
      setError('A conexão foi interrompida. Aguarde alguns segundos e tente novamente nesta aba.')
    }
    lock.current = false
    setWorking(false)
  }
  if (!ready || (working && !lines.length))
    return <div className="wrap payment-skeleton" role="status" aria-label="Preparando compra" />
  if (!lines.length)
    return (
      <section className="page wrap empty">
        <ShoppingBag />
        <h1 className="section-title">{direct ? 'Plano indisponível' : 'Seu carrinho está vazio'}</h1>
        {last && (
          <Link className="btn primary" href={'/pedido/' + last}>
            Ver meu pedido
          </Link>
        )}
        <BackToShop />
      </section>
    )
  return (
    <div className="wrap page payment-page">
      <Link className="back" href={selected ? '/produto/' + selected.productId : '/#produtos'}>
        <ArrowLeft size={17} />
        Continuar comprando
      </Link>
      <h1 className="section-title">
        <Slashes />
        Finalizar <em>compra</em>
      </h1>
      <div className="payment-grid checkout-grid">
        <OrderSummary lines={lines} total={total} edit={direct ? undefined : show} />
        <form className="order-box buyer" onSubmit={pay}>
          <h2>
            <Pix />
            Pagamento via Pix
          </h2>
          <p>Use os dados do pagador para gerar o Pix no Mercado Pago.</p>
          {availability === 'unavailable' && (
            <div className="warning" role="alert">
              {reason} <Support>Falar com o suporte</Support>
            </div>
          )}
          <fieldset disabled={availability !== 'ready' || working}>
            <label>
              E-mail
              <input
                type="email"
                name="email"
                autoComplete="email"
                maxLength={254}
                required
                placeholder="seu@email.com"
              />
            </label>
            <label>
              CPF do pagador
              <input
                type="text"
                name="cpf"
                value={formatCPF(cpf)}
                inputMode="numeric"
                placeholder="000.000.000-00"
                onChange={(e) => setCPF(e.target.value.replace(/\D/g, '').slice(0, 11))}
                autoComplete="off"
                maxLength={14}
                required
              />
            </label>
            <div className="notice">
              <Info size={19} />
              <span>{store.checkoutNotice}</span>
            </div>
            <label className="consent">
              <input
                type="checkbox"
                required
                checked={accepted}
                onChange={(e) => accept(e.target.checked)}
              />
              <span>
                Li e aceito os{' '}
                <Link href="/termos" target="_blank">
                  termos de uso
                </Link>{' '}
                e li a{' '}
                <Link href="/privacidade" target="_blank">
                  política de privacidade
                </Link>
                .
              </span>
            </label>
            {error && (
              <div className="warning" role="alert">
                {error}
              </div>
            )}
            <button
              className="btn primary w-full"
              type="submit"
              disabled={!accepted || working || availability !== 'ready'}
            >
              {working ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Gerando Pix...
                </>
              ) : (
                <>
                  <Pix size={20} />
                  Gerar Pix
                </>
              )}
            </button>
          </fieldset>
          <small>
            <LockKeyhole size={14} />O Pix será processado pelo Mercado Pago.
          </small>
        </form>
      </div>
    </div>
  )
}

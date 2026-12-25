'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Info, LockKeyhole, LoaderCircle, RefreshCw, ShoppingBag } from 'lucide-react'
import { useShop } from './Cart'
import { Pix, Slashes, Support } from './Elements'
import { BackToShop, OrderSummary } from './OrderUI'
import { formatCPF, validEmail, validCPF } from '@/lib/checkout'
import { resolveItem, totalOf, keyOf } from '@/lib/shop'
import { store } from '@/config/store'

export function Checkout({ productId, planId }: { productId?: string; planId?: string }) {
  const { lines: cart, ready, ordered, show, last } = useShop()
  const router = useRouter()
  const [availability, setAvailability] = useState<'checking' | 'ready' | 'unavailable' | 'local'>('checking')
  const [attempt, retry] = useState(0)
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
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 12000)
    async function start() {
      try {
        if (!['http:', 'https:'].includes(window.location.protocol)) {
          setAvailability('local')
          setReason(
            'Você abriu uma cópia local. Use dados fictícios para testar o formulário. Para pagar, abra a loja online.',
          )
          return
        }
        const response = await fetch('/api/pedidos', {
          cache: 'no-store',
          redirect: 'error',
          signal: controller.signal,
        })
        if (!active) return
        if (!response.headers.get('content-type')?.includes('application/json')) {
          setAvailability('unavailable')
          setReason('Este endereço não está conectado ao servidor de pagamentos da loja.')
          return
        }
        const result = await response.json()
        if (!active) return
        if (!response.ok || result?.enabled !== true) {
          setAvailability('unavailable')
          setReason(
            typeof result?.message === 'string' ? result.message : 'O Pix está indisponível no momento.',
          )
          return
        }
        if (result.site && result.site !== window.location.origin) {
          setAvailability('unavailable')
          setReason(
            'O endereço desta página é diferente do endereço de pagamento da loja. Confirme o link com o suporte.',
          )
          return
        }
        setAvailability('ready')
        setReason('')
      } catch {
        if (active) {
          setAvailability('unavailable')
          setReason('Não foi possível verificar o Pix. Confira a conexão e tente novamente.')
        }
      } finally {
        window.clearTimeout(timeout)
      }
    }
    void start()
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [attempt])
  function checkAgain() {
    setAvailability('checking')
    setReason('')
    retry((n) => n + 1)
  }
  async function pay(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (lock.current || availability !== 'ready' || !accepted || !lines.length) return
    const email = String(new FormData(e.currentTarget).get('email') || '').trim()
    if (!validEmail(email)) {
      e.currentTarget.querySelector<HTMLInputElement>('[name=email]')?.focus()
      return setError('Confira o e-mail do pagador.')
    }
    if (!validCPF(cpf)) {
      e.currentTarget.querySelector<HTMLInputElement>('[name=cpf]')?.focus()
      return setError('Confira os 11 dígitos do CPF do pagador.')
    }
    if (!window.crypto?.randomUUID) {
      return setError('Abra a loja em um navegador atualizado pelo endereço HTTPS para gerar o Pix.')
    }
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
        redirect: 'error',
        signal: AbortSignal.timeout(35000),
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
        <form className="order-box buyer" method="post" onSubmit={pay}>
          <h2>
            <Pix />
            Pagamento via Pix
          </h2>
          <p>{availability === 'local' ? reason : 'Informe os dados de quem vai pagar o Pix.'}</p>
          <fieldset disabled={working} onChange={() => setError('')}>
            <label>
              E-mail do pagador
              <input
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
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
                enterKeyHint="done"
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
              <input type="checkbox" required checked={accepted} onChange={(e) => accept(e.target.checked)} />
              <span>
                Aceito os{' '}
                <Link href="/termos" target="_blank" rel="noopener noreferrer">
                  termos de uso
                </Link>{' '}
                e li a{' '}
                <Link href="/privacidade" target="_blank" rel="noopener noreferrer">
                  política de privacidade
                </Link>{' '}
                e a{' '}
                <Link href="/reembolso" target="_blank" rel="noopener noreferrer">
                  política de reembolso
                </Link>
                .
              </span>
            </label>
            {availability === 'unavailable' && (
              <div className="warning checkout-warning" role="alert">
                <p>{reason}</p>
                <div className="checkout-retry">
                  <button type="button" onClick={checkAgain}>
                    <RefreshCw size={15} aria-hidden /> Tentar novamente
                  </button>
                  <Support>Falar com o suporte</Support>
                </div>
              </div>
            )}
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
                  Gerando pagamento...
                </>
              ) : availability === 'checking' ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Verificando Pix...
                </>
              ) : (
                <>
                  <Pix size={20} />
                  Gerar pagamento
                </>
              )}
            </button>
          </fieldset>
          <small>
            <LockKeyhole size={14} />
            {availability === 'local'
              ? 'Esta cópia local não envia dados nem gera cobranças.'
              : 'Pagamento via Mercado Pago. O CPF não fica salvo no pedido.'}
          </small>
        </form>
      </div>
    </div>
  )
}

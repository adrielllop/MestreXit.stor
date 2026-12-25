'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { BadgeCheck, ChevronDown, Clock3, RefreshCw, AlertCircle, Download } from 'lucide-react'
import { OrderSummary, BackToShop, Copy } from './OrderUI'
import { Pix, Slashes, Support, WhatsApp } from './Elements'
import { store } from '@/config/store'
import { countOf, money, requestMessage, requestUrl, type OrderView } from '@/lib/shop'

const situations = {
  expired: [
    'Pix expirado',
    'Este código venceu. Verifique se houve débito no banco antes de iniciar outra compra.',
  ],
  cancelled: ['Pix cancelado', 'Este Pix foi cancelado. Volte ao catálogo para iniciar outra compra.'],
  rejected: [
    'Pagamento recusado',
    'O Mercado Pago recusou esta cobrança. Confira os dados do pagador antes de tentar novamente.',
  ],
  refunded: [
    'Pagamento reembolsado',
    'Houve um estorno ou reembolso. A retirada está indisponível. Consulte o suporte se tiver dúvidas.',
  ],
  review: [
    'Pagamento em análise',
    'Estamos aguardando uma atualização do Mercado Pago. Não efetue outro Pix para este pedido.',
  ],
}
export function Order({ reference }: { reference: string }) {
  const [order, setOrder] = useState<OrderView>()
  const [issue, setIssue] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const lock = useRef(false)
  const latest = useRef<OrderView['payment'] | undefined>(undefined)
  const verify = useCallback(
    async (manual = false) => {
      if (lock.current) return
      lock.current = true
      if (manual) {
        setBusy(true)
        setNote('')
      }
      try {
        const res = await fetch('/api/pedidos/' + reference, {
          cache: 'no-store',
          signal: AbortSignal.timeout(14000),
        })
        const result = await res.json()
        if (res.ok) {
          setOrder(result)
          latest.current = result.payment
          setIssue('')
          if (manual) setNote('Consulta concluída.')
        } else {
          setIssue(result.message || 'Não foi possível consultar o pedido.')
          if ([403, 404].includes(res.status)) latest.current = 'cancelled'
        }
      } catch {
        setIssue('A conexão foi interrompida. Verifique novamente antes de pagar.')
      } finally {
        lock.current = false
        setBusy(false)
      }
    },
    [reference],
  )
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    let active = true
    async function poll() {
      if (document.visibilityState === 'visible') await verify()
      if (!active) return
      const status = latest.current
      if (status && ['refunded', 'cancelled', 'rejected'].includes(status)) return
      timeout = setTimeout(poll, !status || status === 'pending' ? 6000 : status === 'review' ? 12000 : 35000)
    }
    const resume = () => {
      if (document.visibilityState === 'visible') void verify()
    }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    window.addEventListener('focus', resume)
    void poll()
    return () => {
      active = false
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('focus', resume)
    }
  }, [verify])
  const claim = useRef<HTMLAnchorElement>(null)
  const message = order && !issue ? requestMessage(order) : null
  useEffect(() => {
    if (!message || !claim.current) return
    // Ao voltar do banco, o cliente pode estar na parte de baixo do QR Code.
    const rect = claim.current.getBoundingClientRect()
    const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
    if (rect.top < header || rect.bottom > window.innerHeight)
      claim.current.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [message])
  if (!order && !issue)
    return <div className="wrap payment-skeleton" role="status" aria-label="Consultando pedido" />
  const paid = order?.payment === 'approved'
  return (
    <div className="wrap page payment-page">
      <div className="eyebrow">
        <Slashes />
        Meu pedido
      </div>
      <div className={'payment-grid ' + (!order ? 'single' : '')}>
        <section className="order-box payment-status" aria-live="polite">
          {order?.test && <div className="warning">Ambiente de teste • Sem entrega de licença.</div>}
          {issue ? (
            <>
              <AlertCircle />
              <h1>Não foi possível conferir o pedido</h1>
              <p role="alert">{issue}</p>
            </>
          ) : order?.payment === 'pending' ? (
            <Pending order={order} verify={verify} />
          ) : order && paid ? (
            <>
              <BadgeCheck className="status-icon" size={50} />
              <h1>
                Pagamento <em>aprovado!</em>
              </h1>
              {message ? (
                <>
                  <p>{store.approved}</p>
                  <a
                    ref={claim}
                    className="btn primary w-full claim"
                    href={requestUrl(message)}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <WhatsApp size={23} />
                    {countOf(order.lines) > 1 ? store.requestLabelPlural : store.requestLabel}
                  </a>
                  <details className="claim-preview">
                    <summary>
                      Ver mensagem <ChevronDown size={16} aria-hidden />
                    </summary>
                    <p>{message}</p>
                  </details>
                  <p className="muted">
                    Se o WhatsApp não abrir, copie a mensagem e envie para {store.phoneLabel}.
                  </p>
                  <Copy text={message} label="Copiar mensagem" />
                </>
              ) : (
                <p>
                  {order.delivery === 'sent'
                    ? 'A entrega da sua licença foi registrada pela equipe.'
                    : 'Retirada de licença indisponível.'}
                </p>
              )}
            </>
          ) : order && order.payment !== 'approved' ? (
            <>
              <AlertCircle className="status-icon" size={43} />
              <h1>{situations[order.payment][0]}</h1>
              <p>{situations[order.payment][1]}</p>
              {order.payment !== 'review' && <BackToShop />}
            </>
          ) : null}
          {(!order || issue || ['pending', 'review', 'expired'].includes(order.payment)) && (
            <div>
              <button
                className="btn outline w-full"
                type="button"
                onClick={() => verify(true)}
                disabled={busy}
              >
                <RefreshCw size={17} className={busy ? 'animate-spin' : ''} />
                {busy ? 'Verificando...' : 'Verificar pagamento'}
              </button>
              {note && !issue && <p className="muted">{note}</p>}
            </div>
          )}
          {!message && <Support>Falar com o suporte</Support>}
        </section>
        {order && (
          <OrderSummary
            lines={order.lines}
            reference={order.reference}
            total={order.total}
            paid={paid && !issue}
          />
        )}
      </div>
    </div>
  )
}
function Pending({ order, verify }: { order: OrderView; verify: () => Promise<void> }) {
  const image = order.qrImage ? 'data:image/png;base64,' + order.qrImage : null
  const [remaining, setRemaining] = useState<number | null>(null)
  useEffect(() => {
    if (!order.expiresAt) return
    const end = Date.parse(order.expiresAt) - order.serverTime + Date.now()
    const update = () => setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)))
    const initial = setTimeout(update, 0)
    const timer = setInterval(update, 1000)
    const final = setTimeout(
      () => void verify(),
      Math.min(2_147_000_000, Math.max(500, end - Date.now() + 500)),
    )
    return () => {
      clearInterval(timer)
      clearTimeout(initial)
      clearTimeout(final)
    }
  }, [order, verify])
  const two = (n: number) => String(n).padStart(2, '0')
  return (
    <>
      <h1>
        <Pix />
        Pague <em>{money(order.total)}</em> via Pix
      </h1>
      {remaining === 0 ? (
        <p>O prazo deste código terminou. Verificando o pagamento…</p>
      ) : order.pix ? (
        <>
          <span className="pix-follow">
            <i aria-hidden />
            Aguardando pagamento
          </span>
          <p>
            {image
              ? 'Escaneie o QR Code ou use o Pix Copia e Cola no app do banco.'
              : 'Use o Pix Copia e Cola no app do banco.'}
          </p>
          {image && (
            <div className="pix-qr">
              <Image
                src={image}
                alt="QR Code do Pix deste pedido"
                width={238}
                height={238}
                className="qr"
                unoptimized
              />
              <a className="pix-download" href={image} download={'Pix-' + order.reference + '.png'}>
                <Download size={16} aria-hidden />
                Baixar QR Code
              </a>
            </div>
          )}
          {order.expiresAt && (
            <div className="timer" role="timer" aria-live="off">
              <Clock3 size={17} />
              Expira em{' '}
              {remaining === null
                ? '…'
                : [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
                    .map(two)
                    .join(':')}
            </div>
          )}
          <label className="pix-text">
            Pix Copia e Cola
            <textarea rows={2} readOnly value={order.pix} onFocus={(e) => e.target.select()} />
          </label>
          <Copy label="Copiar código Pix" text={order.pix} primary />
        </>
      ) : (
        <p>Estamos consultando o código e o prazo do Pix. Aguarde a atualização do pedido.</p>
      )}
      <p className="muted">
        Após pagar, volte a esta tela. A confirmação aparece automaticamente e libera o botão para solicitar
        sua key pelo WhatsApp.
      </p>
    </>
  )
}

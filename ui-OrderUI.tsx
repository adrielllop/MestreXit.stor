'use client'
import Link from 'next/link'
import Image from 'next/image'
import { Check, Copy as CopyGlyph, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { productById } from '@/config/products'
import { store } from '@/config/store'
import { countOf, keyOf, money, type OrderLine } from '@/lib/shop'

export function OrderSummary({
  lines,
  total,
  reference,
  paid,
  edit,
}: {
  lines: OrderLine[]
  total: number
  reference?: string
  paid?: boolean
  edit?: () => void
}) {
  const count = countOf(lines)
  return (
    <section className="order-box summary-box">
      <div className="summary-title">
        <ShoppingBag size={22} />
        <h2>{reference ? 'Pedido #' + reference : 'Resumo da compra'}</h2>
        {edit && (
          <button type="button" onClick={edit}>
            Editar
          </button>
        )}
      </div>
      <div className="order-lines">
        {lines.map((line) => {
          const p = productById(line.productId)
          return (
            <div className="order-line" key={keyOf(line)}>
              {p && <Image src={p.image} alt="" width={59} height={59} />}
              <div>
                <h3>{line.name}</h3>
                <p>
                  {line.duration} • {line.quantity} × {money(line.cents)}
                </p>
              </div>
              <strong>{money(line.quantity * line.cents)}</strong>
            </div>
          )
        })}
      </div>
      <div className="total">
        <b>{paid ? 'Total pago' : 'Total'}</b>
        <strong>{money(total)}</strong>
      </div>
      <p>
        {count} {count === 1 ? 'key' : 'keys'} • 1 dispositivo por key
      </p>
      {!reference && (
        <section className="purchase-policy">
          <h3>Garantia e reembolso</h3>
          <p>{store.warrantyRule}</p>
          <p>{store.refundRule}</p>
        </section>
      )}
      {reference && <Copy text={reference} label="Copiar número do pedido" />}
    </section>
  )
}
export function Copy({
  text,
  label,
  primary = false,
}: {
  text: string
  label: string
  primary?: boolean
}) {
  const [state, change] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      change('copied')
      setTimeout(() => change('idle'), 2500)
    } catch {
      change('failed')
    }
  }
  return (
    <div className="copy-wrap">
      <button type="button" className={primary ? 'btn primary w-full' : 'copy'} onClick={copy}>
        {state === 'copied' ? <Check size={17} /> : <CopyGlyph size={16} />}
        <span aria-live="polite">{state === 'copied' ? 'Copiado!' : label}</span>
      </button>
      {state === 'failed' && (
        <label className="fallback">
          Selecione e copie manualmente
          <textarea aria-label={label} value={text} readOnly onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
    </div>
  )
}

export function BackToShop() {
  return (
    <Link href="/#produtos" className="btn outline">
      Voltar aos produtos
    </Link>
  )
}

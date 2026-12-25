'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Check, ArrowRight, ShoppingCart, Sparkles } from 'lucide-react'
import { bestValue, type Product } from '@/config/products'
import { money } from '@/lib/shop'
import { DeliveryNote, DownloadLink } from './Elements'
import { useShop } from './Cart'

export function Plans({
  product,
  action,
  close,
}: {
  product: Product
  action?: 'buy' | 'add'
  close?: () => void
}) {
  const [selected, select] = useState(product.plans[0])
  const { add } = useShop()
  const best = bestValue(product)
  if (!product.available) return <p>Produto indisponível.</p>
  return (
    <div className="choose">
      <fieldset>
        <legend>Escolha a duração</legend>
        <div className="plans">
          {product.plans.map((plan) => (
            <label key={plan.id} className={selected.id === plan.id ? 'picked' : ''}>
              <input
                className="sr-only"
                type="radio"
                name="plan"
                value={plan.id}
                checked={selected.id === plan.id}
                onChange={() => select(plan)}
              />
              <span>
                <i>{selected.id === plan.id && <Check size={12} strokeWidth={3} />}</i>
                {plan.duration}
              </span>
              <b>{money(plan.cents)}</b>
              {plan === best && (
                <small>
                  <Sparkles size={12} />
                  Melhor custo-benefício
                </small>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="total" aria-live="polite">
        <span>1 key • {selected.duration}</span>
        <strong>{money(selected.cents)}</strong>
      </div>
      <DeliveryNote />
      <div className="choose-actions">
        {action !== 'add' && (
          <Link
            href={'/checkout?produto=' + product.id + '&plano=' + selected.id}
            className="btn primary"
            onClick={close}
          >
            Comprar agora <ArrowRight size={18} />
          </Link>
        )}
        {action !== 'buy' && (
          <button
            className={'btn ' + (action ? 'primary' : 'outline')}
            onClick={() => {
              close?.()
              add({ productId: product.id, planId: selected.id, quantity: 1 })
            }}
          >
            <ShoppingCart size={18} />
            Adicionar ao carrinho
          </button>
        )}
      </div>
      {!action && <DownloadLink className="link-down" />}
    </div>
  )
}

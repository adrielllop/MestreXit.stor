'use client'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowDownUp,
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  Plus,
  SearchX,
  ShoppingCart,
  X,
} from 'lucide-react'
import { minimum, products, type Platform, type Product } from '@/config/products'
import { money } from '@/lib/shop'
import { useShop } from './Cart'
import { Slashes, PlatformIcon } from './Elements'
import { Dialog } from './Dialog'
import { Plans } from './Plans'

const platforms: Platform[] = ['Android', 'iOS']

function clean(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
export function Catalog() {
  const { search, query } = useShop()
  const [platform, setPlatform] = useState<Platform | 'Todos'>('Todos')
  const [sort, order] = useState('default')
  const term = clean(search)
  const items = products.filter(
    (p) =>
      (platform === 'Todos' || p.platform === platform) &&
      clean(p.name + ' ' + p.platform + ' ' + p.summary).includes(term),
  )
  const groups = platforms
    .map((name) => {
      const matches = items.filter((p) => p.platform === name)
      if (sort !== 'default') {
        matches.sort((a, b) => (sort === 'low' ? 1 : -1) * (minimum(a) - minimum(b)))
      }
      return { name, matches, id: 'produtos-' + name.toLowerCase() }
    })
    .filter((group) => group.matches.length > 0)
  return (
    <section className="wrap catalog" id="produtos">
      <div className="catalog-head">
        <div>
          <h2 className="section-title">
            <Slashes />
            Nossos <em>produtos</em>
          </h2>
          <p>Escolha sua plataforma e encontre o plano ideal.</p>
        </div>
        <div className="filters" role="group" aria-label="Filtrar por plataforma">
          {(['Todos', ...platforms] as const).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={platform === name}
              onClick={() => setPlatform(name)}
            >
              {name === 'Todos' ? <LayoutGrid size={17} /> : <PlatformIcon name={name} />}
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="result-row">
        <div aria-live="polite">
          <b>{items.length}</b> {items.length === 1 ? 'produto' : 'produtos'}
          {platform !== 'Todos' && ' para ' + platform}
          {search && (
            <button className="tag-search" onClick={() => query('')} aria-label="Limpar termos de busca">
              <span>{search}</span>
              <X size={14} />
            </button>
          )}
        </div>
        <label className="sort">
          <ArrowDownUp size={15} />
          <select value={sort} aria-label="Ordenar por preço" onChange={(e) => order(e.target.value)}>
            <option value="default">Ordem padrão</option>
            <option value="low">Menor preço</option>
            <option value="high">Maior preço</option>
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      {items.length ? (
        groups.map(({ name, matches, id }) => (
          <section key={name} id={id} aria-labelledby={id + '-titulo'} className="platform-group">
            <div className="group-label">
              <h3 id={id + '-titulo'}>
                <PlatformIcon name={name} size={28} />
                {name}
              </h3>
              {groups.length > 1 && (
                <span>
                  {matches.length} {matches.length === 1 ? 'produto' : 'produtos'}
                </span>
              )}
            </div>
            <Cards items={matches} heading="h4" />
          </section>
        ))
      ) : (
        <div className="empty panel">
          <SearchX />
          <h3>Nenhum produto encontrado</h3>
          <p>Tente buscar pelo nome ou escolher outra plataforma.</p>
          <button
            onClick={() => {
              query('')
              setPlatform('Todos')
              order('default')
            }}
            className="btn outline"
          >
            Limpar filtros
          </button>
        </div>
      )}
    </section>
  )
}

export function Cards({ items, heading: Heading = 'h3' }: { items: Product[]; heading?: 'h3' | 'h4' }) {
  const [modal, open] = useState<{ product: Product; action: 'buy' | 'add' } | null>(null)
  const close = () => open(null)
  return (
    <>
      <div className={items.length <= 2 ? 'cards short-list' : 'cards'}>
        {items.map((p) => (
          <article key={p.id} className="card">
            <Link className="card-art" href={'/produto/' + p.id} aria-label={'Conhecer ' + p.name}>
              <Image
                src={p.image}
                width={800}
                height={800}
                alt={p.name}
                sizes="(max-width: 700px) 49vw, (max-width: 1160px) 33vw, 370px"
                quality={85}
              />
            </Link>
            <div className="card-content">
              <div className="platform">
                <PlatformIcon name={p.platform} />
                {p.platform}
              </div>
              <Heading className="card-title">
                <Link href={'/produto/' + p.id}>{p.name}</Link>
              </Heading>
              <p>{p.summary}</p>
              <div className="starting">
                <span>A partir de</span>
                <b>{money(minimum(p))}</b>
              </div>
              <div className="card-row">
                <button
                  className="btn primary"
                  disabled={!p.available}
                  onClick={() => open({ product: p, action: 'buy' })}
                >
                  {p.available ? 'Comprar' : 'Indisponível'}
                  <ArrowRight size={17} />
                </button>
                <button
                  className="btn add"
                  disabled={!p.available}
                  aria-label={'Adicionar ao carrinho • ' + p.name}
                  title="Adicionar ao carrinho"
                  onClick={() => open({ product: p, action: 'add' })}
                >
                  <ShoppingCart size={19} />
                  <Plus size={11} />
                </button>
              </div>
              <Link className="details" href={'/produto/' + p.id}>
                Ver detalhes
              </Link>
            </div>
          </article>
        ))}
      </div>
      {modal && (
        <Dialog title={modal.product.name} close={close}>
          <Plans product={modal.product} action={modal.action} close={close} />
        </Dialog>
      )}
    </>
  )
}

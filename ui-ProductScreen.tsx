import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Check } from 'lucide-react'
import { type Product, products } from '@/config/products'
import { Plans } from '@/components/Plans'
import { Cards } from '@/components/Catalog'
import { PlatformIcon, Slashes } from '@/components/Elements'

export function ProductScreen({ product }: { product: Product }) {
  const others = products
    .filter((p) => p.id !== product.id && p.platform === product.platform)
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3)
  return (
    <div className="page wrap">
      <Link className="back" href={'/#produtos-' + product.platform.toLowerCase()}>
        <ArrowLeft size={17} />
        Voltar aos produtos para {product.platform}
      </Link>
      <section className="product-area">
        <div className="product-art">
          <Image
            src={product.image}
            width={800}
            height={800}
            preload
            sizes="(max-width: 800px) 90vw, 540px"
            quality={90}
            alt={product.name}
          />
        </div>
        <div>
          <div className="platform">
            <PlatformIcon name={product.platform} />
            {product.platform}
          </div>
          <h1 className="section-title">{product.name}</h1>
          <p className="description">{product.description}</p>
          <ul className="chips">
            {product.features.map((f) => (
              <li key={f}>
                <Check size={14} />
                {f}
              </li>
            ))}
          </ul>
          <Plans product={product} />
        </div>
      </section>
      {others.length > 0 && (
        <section className="related">
          <h2 className="section-title">
            <Slashes />
            Mais para <em>{product.platform}</em>
          </h2>
          <Cards items={others} />
        </section>
      )}
    </div>
  )
}

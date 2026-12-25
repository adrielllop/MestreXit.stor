import Link from 'next/link'
import { Slashes } from '@/components/Elements'
export default function NotFound() {
  return (
    <section className="wrap empty page">
      <div className="eyebrow">
        <Slashes />
        Erro 404
      </div>
      <h1 className="section-title">
        Página <em>não encontrada</em>
      </h1>
      <p>Confira o endereço ou volte ao catálogo para escolher um produto.</p>
      <Link href="/#produtos" className="btn primary">
        Ver produtos
      </Link>
    </section>
  )
}

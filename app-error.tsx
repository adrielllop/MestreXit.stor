'use client'
import Link from 'next/link'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty page wrap">
      <h1 className="section-title">Não foi possível abrir a página</h1>
      <p>Se você já pagou, consulte seu pedido antes de tentar outra compra.</p>
      <button className="btn primary" onClick={reset}>
        Tentar novamente
      </button>
      <Link href="/">Voltar à loja</Link>
    </div>
  )
}

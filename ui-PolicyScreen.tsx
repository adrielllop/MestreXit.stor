import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { policies, store } from '@/config/store'
import { Support } from '@/components/Elements'
const text = {
  termos: [
    [
      'Licenças digitais',
      'Confira a plataforma e a duração antes de pagar. Cada unidade comprada dá direito a uma key para um dispositivo.',
    ],
    ['Pagamento e retirada', store.checkoutNotice],
    [
      'Uso dos produtos',
      store.disclaimer + ' Consulte as regras do aplicativo antes de instalar ou usar modificações.',
    ],
  ],
  privacidade: [
    [
      'Dados do pagamento',
      'O e-mail e os itens da compra ficam vinculados ao pedido. O CPF é enviado ao Mercado Pago para processar o Pix. A loja não grava o CPF no banco de pedidos.',
    ],
    [
      'Neste navegador',
      'O carrinho e o número do pedido mais recente ficam salvos neste navegador. Um cookie privado permite consultar cada pedido. Se você apagar os dados do site, poderá precisar da ajuda do suporte.',
    ],
    [
      'Atendimento',
      'Ao solicitar a key, você escolhe se envia pelo WhatsApp a referência do pedido, os itens e o total. Para dúvidas ou solicitações sobre seus dados, entre em contato pelo canal abaixo.',
    ],
  ],
  reembolso: [
    [
      'Solicitação',
      'Para solicitar a análise de um reembolso, entre em contato pelo WhatsApp da loja. Informe o número do pedido e o motivo do contato. Não envie senhas ou dados bancários.',
    ],
    [
      'Acompanhamento',
      'Consulte a equipe sobre a sua solicitação. Quando o Mercado Pago registrar um reembolso, o pedido será atualizado e a retirada da key ficará indisponível.',
    ],
  ],
}
export function PolicyScreen({ slug }: { slug: keyof typeof policies }) {
  return (
    <article className="wrap policy page">
      <Link href="/" className="back">
        <ArrowLeft size={17} />
        Voltar à loja
      </Link>
      <h1 className="section-title">{policies[slug]}</h1>
      {text[slug].map(([heading, p]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{p}</p>
        </section>
      ))}
      <Support>{store.phoneLabel}</Support>
    </article>
  )
}

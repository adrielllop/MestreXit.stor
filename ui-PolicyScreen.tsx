import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { policies, store } from '@/config/store'
import { Support } from '@/components/Elements'
const text = {
  termos: [
    [
      'Licenças digitais',
      'Confira a plataforma e a duração antes de pagar. Cada unidade comprada dá direito a uma key para um dispositivo.',
    ],
    [
      'Pagamento e entrega da key',
      'O Mercado Pago processa o Pix. Quando o pagamento for aprovado, toque no botão do WhatsApp na página do pedido. Confira a mensagem preenchida e envie. A equipe confere o pedido e entrega a licença na conversa.',
    ],
    ['Garantia', store.warrantyRule],
    ['Reembolso', store.refundRule],
    [
      'Uso dos produtos',
      store.disclaimer + ' Consulte as regras do aplicativo antes de instalar ou usar modificações.',
    ],
  ],
  privacidade: [
    [
      'E-mail e CPF do pagador',
      'Ao tocar em “Gerar pagamento”, você envia os dados do pagador à MestreXit Stor. Encaminhamos o e-mail e o CPF ao Mercado Pago para processar a cobrança. O Mercado Pago recebe o e-mail associado à compra. Não gravamos o CPF no banco de pedidos.',
    ],
    [
      'Registro da compra',
      'O Mercado Pago registra a transação. A loja guarda o registro do pedido cifrado no Firebase. Qualquer pessoa pode consultar no painel os produtos vendidos, a plataforma, o plano, a quantidade, o preço e a data e hora de aprovação. A venda tem um código público diferente do número usado para retirar a key. O painel não informa CPF, e-mail ou identificadores de pagamento. Se a loja usar o sistema opcional de entregas com banco próprio, registramos também o e-mail, o aceite dos termos e a situação da entrega.',
    ],
    [
      'Neste navegador',
      'O navegador guarda o carrinho e o número do último pedido. Cookies de acesso com validade de até 60 dias permitem acompanhar a compra no mesmo navegador. Na compra direta, guardam os itens, preços e a referência do Pix para consultar o Mercado Pago. A aba também guarda um identificador temporário para evitar cobranças repetidas. Esses registros não incluem seu e-mail nem seu CPF.',
    ],
    [
      'WhatsApp e seus dados',
      'Ao tocar no botão de retirada, você abre o WhatsApp com o número do pedido, os produtos, os planos e o valor pago. A mensagem não inclui CPF nem e-mail. Você pode revisá-la antes de enviar. Para consultar, corrigir ou pedir a exclusão de dados quando aplicável, use o atendimento abaixo. Não envie CPF, senhas ou dados bancários na conversa.',
    ],
  ],
  reembolso: [
    ['Falha no site e falta de atendimento', store.refundRule],
    ['Garantia', store.warrantyRule],
    [
      'Direitos do consumidor',
      'Se a compra estiver sujeita ao direito de arrependimento do art. 49 do Código de Defesa do Consumidor, você pode desistir em até 7 dias, sem justificar o motivo, com devolução integral dos valores pagos. O prazo conta da contratação ou do recebimento do produto ou serviço, conforme o caso. Também permanecem os direitos previstos em lei em caso de defeito ou descumprimento da oferta, inclusive falta de entrega.',
    ],
    [
      'Como solicitar',
      'Use o botão do WhatsApp abaixo e informe o número do pedido, se disponível. Se houve uma falha no site, conte o que aconteceu e quando você pediu suporte. Se o valor já saiu da conta, evite pagar novamente. Não envie CPF, senhas ou dados bancários.',
    ],
    [
      'Acompanhamento',
      'A equipe atende as solicitações pelo WhatsApp. Quando o Mercado Pago confirmar o reembolso, a página do pedido mostrará a atualização e a retirada da key ficará indisponível.',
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
      <div className="policy-actions">
        <Support>
          {slug === 'reembolso' ? 'Solicitar reembolso pelo WhatsApp' : 'Atendimento pelo WhatsApp'}
        </Support>
        <span>{store.phoneLabel}</span>
        {slug === 'termos' && (
          <Link href="/reembolso">
            Ver política de reembolso <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </article>
  )
}

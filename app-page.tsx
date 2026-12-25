import Image from 'next/image'
import { ArrowDown, BadgeCheck, CloudDownload, Info, Plus } from 'lucide-react'
import { store } from '@/config/store'
import { DownloadLink, Pix, WhatsApp, Slashes, Support } from '@/components/Elements'
import { Catalog } from '@/components/Catalog'

const benefits = [
  [<Pix key="pix" size={30} />, 'Pagamento via Pix', 'Pague pelo QR Code ou Pix Copia e Cola.'],
  [
    <BadgeCheck key="check" size={31} />,
    'Confirmação automática',
    'Acompanhe a aprovação na página do pedido.',
  ],
  [
    <WhatsApp key="wa" size={31} />,
    'Entrega pelo WhatsApp',
    'Envie a mensagem pronta com os dados do pedido para receber sua key.',
  ],
  [
    <CloudDownload key="cloud" size={32} />,
    'Central de downloads',
    'Consulte os arquivos e o status dos produtos.',
  ],
] as const
const faq = [
  [
    'Como posso pagar?',
    'O pagamento é feito por Pix pelo Mercado Pago. Use o QR Code ou o Pix Copia e Cola.',
  ],
  [
    'Como recebo minha key?',
    'Após a aprovação do Pix, toque no botão do WhatsApp na tela do pedido. A conversa já abre com o produto, o plano, o número do pedido e o valor pago. Envie a mensagem e a equipe entregará a key na conversa.',
  ],
  [
    'O pagamento foi aprovado, mas fechei a página. O que faço?',
    'Volte a “Meu pedido” no mesmo navegador da compra. Se não conseguir abrir a página, informe o número do pedido pelo WhatsApp ' + store.phoneLabel + '.',
  ],
  ['Em quantos dispositivos posso usar a key?', 'Cada licença vale para um dispositivo.'],
  ['Onde encontro os arquivos e o status dos produtos?', 'Abra Downloads / Status no menu da loja.'],
  [
    'Como escolho a duração?',
    'Abra o produto e selecione um dos períodos disponíveis. O preço será atualizado antes da compra.',
  ],
  ['A loja oferece garantia adicional?', store.warrantyRule],
  [
    'Quando posso pedir reembolso?',
    store.refundRule + ' Veja a política de reembolso no rodapé ou fale com a equipe pelo WhatsApp.',
  ],
  ['Como falo com o suporte?', 'Chame a MestreXit Stor no WhatsApp ' + store.phoneLabel + '.'],
]

export default function Home() {
  const [first, second] = store.slogan.split(', ')
  return (
    <>
      <section className="hero">
        <div aria-hidden="true" className="hero-art">
          <span className="metal m1" />
          <span className="metal m2" />
          <span className="metal m3" />
          <div className="sparks">
            {Array.from({ length: 54 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37.93) % 100) + '%',
                  top: ((i * 7.23) % 100) + '%',
                  opacity: 0.15 + (i % 9) / 12,
                  animationDelay: -(i % 16) * 0.4 + 's',
                }}
              />
            ))}
          </div>
        </div>
        <div className="wrap hero-inner">
          <div className="hero-title">
            <div className="eyebrow">
              <Slashes />
              {store.name}
            </div>
            <h1>
              {first},<br />
              <em>{second}</em>
            </h1>
          </div>
          <div className="hero-copy">
            <p>{store.description}</p>
            <div className="hero-actions">
              <a className="btn primary" href="#produtos">
                Explorar produtos <ArrowDown size={19} strokeWidth={2.5} />
              </a>
              <DownloadLink />
            </div>
            <div className="hint">
              <Info size={16} />
              <span>{store.notice}</span>
            </div>
          </div>
          <div className="emblem">
            <Image
              src={store.logo}
              alt="MestreXit Stor • Logo com coroa e personagem encapuzado"
              width={1536}
              height={1536}
              quality={90}
              preload
              sizes="(max-width: 700px) 275px, (max-width: 1120px) 44vw, 500px"
            />
          </div>
        </div>
      </section>
      <section className="features" aria-label="Como funciona">
        <div className="wrap">
          {benefits.map(([icon, title, text]) => (
            <div key={title} className="feature">
              {icon}
              <div>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <Catalog />
      <section className="faq wrap" id="duvidas">
        <div>
          <div className="eyebrow">
            <Slashes />
            Ajuda
          </div>
          <h2 className="section-title">
            Perguntas <em>frequentes</em>
          </h2>
          <Support>Falar com o suporte</Support>
        </div>
        <div>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={19} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}

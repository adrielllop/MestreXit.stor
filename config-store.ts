const phone = '5564999160771'

export const store = {
  name: 'MestreXit Stor',
  logo: '/images/logo.png',
  slogan: 'SEU XIT, SUA VANTAGEM.',
  description:
    'Conheça os produtos digitais para Android e iOS. Escolha sua plataforma e a duração da sua licença.',
  colors: {
    black: '#000000',
    base: '#050505',
    surface: '#0B0B0B',
    card: '#121212',
    raised: '#1C1C1C',
    hot: '#FF4500',
    primary: '#FF6600',
    neon: '#FF8500',
    gold: '#FFAD00',
    white: '#FFFFFF',
    muted: '#A3A3A3',
  },
  downloads: 'https://geradorproxy.online/downloads-produtos/',
  phone,
  phoneLabel: phone.replace(/^55(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3'),
  whatsapp: 'https://wa.me/' + phone,
  notice: 'Pix com confirmação automática. Solicite sua key pelo WhatsApp após o pagamento.',
  delivery: 'Entrega manual pelo WhatsApp após a confirmação do Pix',
  refundRule:
    'Além dos casos garantidos por lei, só fazemos reembolso quando o site da MestreXit Stor não funciona e a falha afeta sua compra.',
  checkoutNotice:
    'A confirmação do Pix é automática. A entrega da key é manual. Depois de pagar, volte a esta página e toque em ‘Solicitar minha key pelo WhatsApp’. Envie a mensagem com o número do pedido e aguarde o atendimento.',
  approved:
    'Seu pagamento foi confirmado. Agora toque no botão abaixo e envie a mensagem pronta para a MestreXit Stor. Nossa equipe vai conferir o pedido e enviar sua key pelo WhatsApp.',
  requestLabel: 'Solicitar minha key pelo WhatsApp',
  greeting: 'Olá, MestreXit Stor! Meu Pix foi aprovado e gostaria de receber ',
  closing: 'Pode conferir meu pedido e enviar ',
  socials: { Instagram: '', YouTube: '', Discord: '' },
  footer: 'Todos os direitos reservados.',
  disclaimer:
    'A MestreXit Stor é uma loja independente, sem vínculo oficial com a Garena. Modificações não autorizadas podem resultar em penalidades ou suspensão da conta do jogo.',
}
export const policies = {
  termos: 'Termos de uso',
  privacidade: 'Política de privacidade',
  reembolso: 'Política de reembolso',
}
export function siteUrl() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || '')
    if (
      (url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
    )
      return url.origin
  } catch {
    /* O catálogo funciona sem domínio. */
  }
  return undefined
}

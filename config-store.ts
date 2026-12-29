const phone = '5564999160771'

export const store = {
  name: 'MestreXit Stor',
  logo: '/images/logo.png',
  shareImage: '/images/banner.png',
  slogan: 'xitar é arte, tomar ban faz parte',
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
  warrantyRule:
    'Não oferecemos garantia contratual adicional. A garantia legal continua válida.',
  refundRule:
    'Além dos casos previstos em lei, só reembolsamos se uma falha no site afetar sua compra e a loja não prestar o suporte solicitado.',
  checkoutNotice:
    'Pague o Pix e volte a esta tela. Após a confirmação automática, toque no botão do WhatsApp e envie a mensagem pronta. A equipe entrega a key na conversa.',
  approved:
    'O WhatsApp vai abrir com os dados do pedido. Toque em enviar para solicitar a entrega.',
  requestLabel: 'Solicitar minha key pelo WhatsApp',
  requestLabelPlural: 'Solicitar minhas keys pelo WhatsApp',
  greeting: 'Olá, MestreXit Stor! Acabei de adquirir ',
  closing: 'Pode conferir meu pedido e me enviar ',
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

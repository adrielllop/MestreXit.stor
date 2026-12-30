export type Platform = 'Android' | 'iOS'
export interface Plan {
  id: string
  duration: string
  hours: number
  cents: number
}
export interface Product {
  id: string
  name: string
  category: Platform
  platform: Platform
  image: string
  summary: string
  description: string
  features: string[]
  plans: Plan[]
  available: boolean
  featured: boolean
}
function plan(hours: number, cents: number): Plan {
  const days = hours / 24
  const duration =
    hours < 24
      ? hours + ' ' + (hours === 1 ? 'hora' : 'horas')
      : days + ' ' + (days === 1 ? 'dia' : 'dias')
  return { id: hours + 'h', hours, duration, cents }
}
function fullPlans() {
  return [plan(1, 499), plan(24, 899), plan(72, 1399), plan(168, 1799), plan(360, 2499), plan(720, 3299)]
}
export const products: Product[] = [
  {
    id: 'proxy-remote-android',
    name: 'Proxy Remote Android',
    category: 'Android',
    platform: 'Android',
    image: '/images/products/proxy-remote-android.png',
    summary: 'Conexão via proxy com gerenciamento remoto e instalação guiada.',
    description:
      'Aplicativo externo para Android que funciona separadamente do aplicativo principal. Utiliza conexão via proxy e gerenciamento remoto. Inclui instalação guiada e verificação de chave.',
    features: ['Aplicativo independente', 'Instalação guiada', 'Verificação de chave'],
    plans: fullPlans(),
    available: true,
    featured: true,
  },
  {
    id: 'proxy-menu-android',
    name: 'Proxy Menu Android',
    category: 'Android',
    platform: 'Android',
    image: '/images/products/proxy-menu-android.png',
    summary: 'Configurações de proxy reunidas em um menu independente.',
    description:
      'Aplicativo externo para Android com sistema de proxy. Reúne as opções de configuração em um menu independente.',
    features: ['Aplicativo externo', 'Conexão via proxy', 'Menu de configuração'],
    plans: [plan(24, 1399), plan(168, 2499), plan(720, 4999)],
    available: true,
    featured: false,
  },
  {
    id: 'ios-externo',
    name: 'iOS Externo',
    category: 'iOS',
    platform: 'iOS',
    image: '/images/products/ios-externo.png',
    summary: 'Aplicativo externo para dispositivos Apple, com três opções de duração.',
    description:
      'Aplicativo externo para dispositivos Apple com iOS. A licença digital está disponível em três períodos de utilização.',
    features: ['Aplicativo externo', 'Compatível com iOS', 'Licença digital'],
    plans: [plan(24, 899), plan(168, 1799), plan(720, 3299)],
    available: true,
    featured: false,
  },
  {
    id: 'remote-ios',
    name: 'Remote iOS',
    category: 'iOS',
    platform: 'iOS',
    image: '/images/products/remote-ios.png',
    summary: 'Acesso remoto no iOS com orientações de configuração e uso.',
    description:
      'Sistema de acesso remoto para dispositivos Apple com iOS. Inclui orientações de configuração e utilização.',
    features: ['Acesso remoto', 'Configuração orientada', 'Instruções de uso'],
    plans: [plan(3, 899), plan(24, 1799), plan(168, 4999)],
    available: true,
    featured: false,
  },
  {
    id: 'apk-mod-rage',
    name: 'APK MOD RAGE Edição FFH4X',
    category: 'Android',
    platform: 'Android',
    image: '/images/products/apk-mod-rage.png',
    summary: 'Edição FFH4X para Android, com recursos integrados ao APK.',
    description:
      'Versão modificada do aplicativo para Android, identificada como edição FFH4X. Os recursos estão integrados ao próprio APK.',
    features: ['Aplicativo Android', 'Edição FFH4X', 'Recursos integrados'],
    plans: [plan(24, 1000), plan(168, 2500), plan(360, 3000), plan(720, 5000)],
    available: true,
    featured: false,
  },
]
export const productById = (id: string) => products.find((p) => p.id === id)
export const minimum = (p: Product) => Math.min(...p.plans.map((option) => option.cents))
export const bestValue = (p: Product) =>
  p.plans.reduce((a, b) => (a.cents * b.hours <= b.cents * a.hours ? a : b))

import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Download, Smartphone } from 'lucide-react'
import { store } from '@/config/store'

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label={store.name + ' • Início'}>
      <Image src={store.logo} width={50} height={50} alt="" quality={85} />
      <span>
        Mestre<b>Xit</b>
        <small>Stor</small>
      </span>
    </Link>
  )
}
export function DownloadLink({
  className = 'btn outline',
  arrow = false,
}: {
  className?: string
  arrow?: boolean
}) {
  return (
    <a className={className} target="_blank" rel="noopener noreferrer" href={store.downloads}>
      <Download size={17} aria-hidden /> Downloads / Status
      {arrow && <ArrowUpRight size={14} aria-hidden />}
    </a>
  )
}
export function WhatsApp({ size = 21 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M12 1a10.9 10.9 0 0 0-9.55 16.17L1 23l5.98-1.48A10.94 10.94 0 1 0 12 1Zm0 2A8.94 8.94 0 1 1 7.35 19.4l-3.62.92.95-3.46A8.94 8.94 0 0 1 12 3Z"
      />
      <path
        d="M9.25 7.21c-.19-.46-.4-.48-.72-.48h-.65c-.24 0-.62.09-.95.47-.32.37-1.23 1.21-1.23 2.95s1.27 3.43 1.45 3.67c.18.24 2.47 3.98 6.1 5.16 2.98.96 3.58.33 4.25-.28.66-.6.99-1.75.88-2.23-.05-.22-.25-.33-.61-.51l-2.53-1.24c-.34-.14-.6-.22-.84.15l-1.07 1.33c-.19.2-.39.23-.73.06-1.53-.76-2.93-1.84-3.9-3.4-.25-.41-.01-.57.16-.78l.77-1c.16-.25.1-.51 0-.75Z"
        transform="translate(2 1) scale(.84)"
      />
    </svg>
  )
}
export function Pix({ size = 27 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4.1" y="4.1" width="15.8" height="15.8" rx="3" transform="rotate(45 12 12)" />
      <path d="M5 7.6h2l4.1 3.85q.9.8 1.8 0L17 7.6h2M5 16.4h2l4.1-3.85q.9-.8 1.8 0l4.1 3.85h2" />
    </svg>
  )
}
export function PlatformIcon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {name === 'Android' ? (
        <>
          <path d="M2 17a10 10 0 0 1 20 0v1H2z" />
          <path
            d="m4.9 4 3.2 5m11-5-3.2 5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
          />
          <circle cx="7.5" cy="13" r="1.15" fill="#121212" />
          <circle cx="16.5" cy="13" r="1.15" fill="#121212" />
        </>
      ) : (
        <path d="M16.9 1.5c.1 2.8-2.1 5.1-4.7 5 0-2.5 2-4.8 4.7-5ZM20.9 17.3c-.5 1.3-1.1 2.4-1.9 3.5-1.1 1.4-2.2 2.3-3.8 1.8-2.5-.9-3-.9-5.2 0-1.7.6-2.8-.4-3.8-1.8C2.7 16.4 2 10.4 5.9 7.9c1.9-1.2 3.4-1 5.4-.2 1.5.5 2.8-.7 4.7-.7 1.7 0 3.3.7 4.3 2.1-3.8 2.3-3.4 6.6.6 8.2Z" />
      )}
    </svg>
  )
}
export function Support({ children }: { children?: React.ReactNode }) {
  return (
    <a href={store.whatsapp} target="_blank" rel="noopener noreferrer" className="support">
      <WhatsApp size={18} />
      {children || 'Atendimento pelo WhatsApp'}
    </a>
  )
}
export function DeliveryNote() {
  return (
    <div className="delivery-note">
      <p>
        <Smartphone size={16} />
        Licença para 1 dispositivo
      </p>
      <p>
        <WhatsApp size={16} />
        {store.delivery}
      </p>
    </div>
  )
}
export function Slashes() {
  return (
    <span aria-hidden className="slashes">
      <i />
      <i />
      <i />
    </span>
  )
}

import Link from 'next/link'
import { Brand, DownloadLink, Pix, Support } from './Elements'
import { policies, store } from '@/config/store'

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-links">
          <div>
            <Brand />
            <span className="foot-tag">{store.slogan}</span>
          </div>
          <nav aria-label="Loja">
            <b>Loja</b>
            <Link href="/#produtos">Produtos</Link>
            <DownloadLink className="foot-down" />
            <Support />
          </nav>
          <nav aria-label="Informações">
            <b>Informações</b>
            {Object.entries(policies).map(([slug, title]) => (
              <Link key={slug} href={'/' + slug}>
                {title}
              </Link>
            ))}
          </nav>
          <div>
            <b>Pagamento</b>
            <span className="pix-mark">
              <Pix />
              Pix
            </span>
            {Object.entries(store.socials)
              .filter(([, url]) => url)
              .map(([name, url]) => (
                <a key={name} href={url} rel="noreferrer noopener" target="_blank">
                  {name}
                </a>
              ))}
          </div>
        </div>
        <div className="fine">
          <span>
            © {new Date().getFullYear()} {store.name} — {store.footer}
          </span>
          <p>{store.disclaimer}</p>
        </div>
      </div>
    </footer>
  )
}

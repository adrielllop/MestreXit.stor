// A fonte de cada arquivo fica na raiz. O Next.js usa as cópias montadas aqui.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const files = {
  "app-api-vendas-route.ts": "src/app/api/vendas/route.ts",
  "001_store.sql": "migrations/001_store.sql",
  "apk-mod-rage.png": "public/images/products/apk-mod-rage.png",
  "app-api-pedidos-ref-route.ts": "src/app/api/pedidos/[ref]/route.ts",
  "app-api-pedidos-route.ts": "src/app/api/pedidos/route.ts",
  "app-api-webhooks-mercadopago-route.ts": "src/app/api/webhooks/mercadopago/route.ts",
  "app-checkout-page.tsx": "src/app/checkout/page.tsx",
  "app-checkout.css": "src/app/checkout.css",
  "app-error.tsx": "src/app/error.tsx",
  "app-globals.css": "src/app/globals.css",
  "app-icon.svg": "src/app/icon.svg",
  "app-layout.tsx": "src/app/layout.tsx",
  "app-loading.tsx": "src/app/loading.tsx",
  "app-not-found.tsx": "src/app/not-found.tsx",
  "app-page.tsx": "src/app/page.tsx",
  "app-pedido-ref-page.tsx": "src/app/pedido/[ref]/page.tsx",
  "app-policy-page.tsx": "src/app/[policy]/page.tsx",
  "app-produto-id-page.tsx": "src/app/produto/[id]/page.tsx",
  "app-robots.ts": "src/app/robots.ts",
  "app-shop.css": "src/app/shop.css",
  "app-sitemap.ts": "src/app/sitemap.ts",
  "config-products.ts": "src/config/products.ts",
  "config-store.ts": "src/config/store.ts",
  "banner.png": "public/images/banner.png",
  "ios-externo.png": "public/images/products/ios-externo.png",
  "lib-checkout.ts": "src/lib/checkout.ts",
  "lib-shop.ts": "src/lib/shop.ts",
  "logo.png": "public/images/logo.png",
  "proxy-menu-android.png": "public/images/products/proxy-menu-android.png",
  "proxy-remote-android.png": "public/images/products/proxy-remote-android.png",
  "remote-ios.png": "public/images/products/remote-ios.png",
  "scripts-entrega.ts": "scripts/entrega.ts",
  "scripts-html-app.tsx": "scripts/html/app.tsx",
  "scripts-html-browser.tsx": "scripts/html/browser.tsx",
  "scripts-html-image.tsx": "scripts/html/image.tsx",
  "scripts-html-link.tsx": "scripts/html/link.tsx",
  "scripts-html-navigation.ts": "scripts/html/navigation.ts",
  "scripts-html-render.tsx": "scripts/html/render.tsx",
  "scripts-html.mjs": "scripts/html.mjs",
  "scripts-migrate.mjs": "scripts/migrate.mjs",
  "server-db.ts": "src/server/db.ts",
  "server-direct.ts": "src/server/direct.ts",
  "server-http.ts": "src/server/http.ts",
  "server-mercadopago.ts": "src/server/mercadopago.ts",
  "server-orders.ts": "src/server/orders.ts",
  "server-payment.ts": "src/server/payment.ts",
  "server-sales.ts": "src/server/sales.ts",
  "server-settings.ts": "src/server/settings.ts",
  "tests-core.test.ts": "tests/core.test.ts",
  "tests-store.spec.ts": "tests/store.spec.ts",
  "ui-Cart.tsx": "src/components/Cart.tsx",
  "ui-Catalog.tsx": "src/components/Catalog.tsx",
  "ui-Checkout.tsx": "src/components/Checkout.tsx",
  "ui-Dialog.tsx": "src/components/Dialog.tsx",
  "ui-Elements.tsx": "src/components/Elements.tsx",
  "ui-Header.tsx": "src/components/Header.tsx",
  "ui-Order.tsx": "src/components/Order.tsx",
  "ui-OrderUI.tsx": "src/components/OrderUI.tsx",
  "ui-Plans.tsx": "src/components/Plans.tsx",
  "ui-PolicyScreen.tsx": "src/components/PolicyScreen.tsx",
  "ui-ProductScreen.tsx": "src/components/ProductScreen.tsx",
  "ui-Shell.tsx": "src/components/Shell.tsx"
}

const manifest = join(root, '.arquivos-gerados.json')
const previous = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : {}
const digest = (data) => createHash('sha256').update(data).digest('hex')
const next = {}
const writes = []
for (const [source, destination] of Object.entries(files)) {
  const original = join(root, source)
  const target = join(root, destination)
  if (!existsSync(original)) throw new Error('Falta o arquivo ' + source + ' na raiz do projeto.')
  const data = readFileSync(original)
  next[destination] = digest(data)
  if (existsSync(target)) {
    const current = digest(readFileSync(target))
    if (current === next[destination]) continue
    if (current !== previous[destination]) {
      throw new Error(
        'Há uma edição em ' + destination + '. Salve suas mudanças em ' + source +
          ' na raiz e remova a cópia editada para continuar.',
      )
    }
  }
  writes.push({ target, data })
}
for (const { target, data } of writes) {
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, data)
}
if (JSON.stringify(previous) !== JSON.stringify(next)) {
  writeFileSync(manifest, JSON.stringify(next, null, 2) + '\n')
}
if (writes.length) console.log('Projeto preparado para o Next.js.')

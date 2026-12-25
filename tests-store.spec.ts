import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import QRCode from 'qrcode'
import { products } from '../src/config/products'
import { store } from '../src/config/store'
import { quote, requestMessage, type OrderView } from '../src/lib/shop'

async function noOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(1)
}
for (const width of [360, 390, 412, 768, 1024, 1440]) {
  test('layout e controles em ' + width + ' px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    await noOverflow(page)
    await expect(page.locator('article.card')).toHaveCount(5)
    const columns = await page
      .locator('.cards')
      .evaluateAll((grids) => grids.map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length))
    expect(columns).toEqual(width <= 880 ? [2, 2] : [3, 2])
    await page.getByRole('link', { name: 'Explorar produtos' }).click()
    const cards = page.locator('.card')
    await cards.last().scrollIntoViewIfNeeded()
    await expect
      .poll(() =>
        page
          .locator('.card img')
          .evaluateAll((imgs) => imgs.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
      )
      .toBe(true)
    await cards.first().getByRole('button', { name: 'Comprar' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.locator('dialog .plans label').last().click()
    await expect(page.locator('dialog .total')).toContainText('32,99')
    await noOverflow(page)
    await page.getByRole('link', { name: 'Comprar agora' }).click()
    await expect(page.locator('form').getByRole('alert')).toContainText('Pix está indisponível')
    await expect(page.getByLabel('E-mail do pagador')).toBeEditable()
    await expect(page.getByLabel('CPF do pagador')).toBeEditable()
    await page.getByLabel('E-mail do pagador').fill('exemplo@example.invalid')
    await page.getByLabel('CPF do pagador').fill('00000000000')
    await expect(page.getByLabel('CPF do pagador')).toHaveValue('000.000.000-00')
    await page.getByRole('checkbox').check()
    await expect(page.getByRole('button', { name: 'Gerar pagamento' })).toBeDisabled()
    await expect(page.locator('.summary-box')).toContainText('30 dias')
    await noOverflow(page)
    await page.goto('/produto/proxy-remote-android')
    await expect(page.locator('.plans label')).toHaveCount(6)
    await noOverflow(page)
    expect(errors).toEqual([])
  })
}
test('o pagador pode digitar durante a verificação e tentar novamente sem perder os dados', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  let release!: () => void
  const delay = new Promise<void>((resolve) => {
    release = resolve
  })
  let checks = 0
  let posts = 0
  await page.route('**/api/pedidos', async (route) => {
    if (route.request().method() !== 'GET') {
      posts++
      return route.abort()
    }
    checks++
    if (checks === 1) {
      await delay
      return route.fulfill({ status: 503, json: { enabled: true, message: 'Pix indisponível no momento.' } })
    }
    return route.fulfill({ json: { enabled: true, site: new URL(route.request().url()).origin } })
  })
  await page.goto('/checkout?produto=ios-externo&plano=24h')
  const email = page.getByLabel('E-mail do pagador')
  const cpf = page.getByLabel('CPF do pagador')
  const submit = page.locator('form.buyer button[type=submit]')
  await expect(submit).toContainText('Verificando')
  await email.fill('pagador@example.invalid')
  await cpf.pressSequentially('00000000000')
  await expect(cpf).toHaveValue('000.000.000-00')
  await page.getByRole('checkbox').check()
  await expect(submit).toBeDisabled()
  release()
  await expect(page.locator('form.buyer').getByRole('alert')).toContainText('indisponível')
  await expect(submit).toBeDisabled()
  await expect(email).toBeEditable()
  await expect(cpf).toBeEditable()
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(submit).toBeEnabled()
  await expect(email).toHaveValue('pagador@example.invalid')
  await expect(cpf).toHaveValue('000.000.000-00')
  await expect(page.getByRole('checkbox')).toBeChecked()
  await submit.click()
  await expect(page.locator('form.buyer').getByRole('alert')).toContainText('11 dígitos')
  await expect(cpf).toBeFocused()
  expect(checks).toBe(2)
  expect(posts).toBe(0)
  const saved = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
  expect(saved).not.toContain('pagador@example.invalid')
  expect(saved).not.toContain('00000000000')
})
test('checkout, termos, privacidade e reembolso mostram a política da loja', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  const faq = page.locator('#conteudo .faq:visible')
  await faq.getByText('A loja oferece garantia adicional?').click()
  await expect(faq.getByText(store.warrantyRule)).toBeVisible()
  await faq.getByText('Quando posso pedir reembolso?').click()
  await expect(faq.getByText(store.refundRule, { exact: false })).toBeVisible()
  await page.goto('/checkout?produto=proxy-remote-android&plano=1h')
  await expect(page.locator('.purchase-policy')).toContainText(store.warrantyRule)
  await expect(page.locator('.purchase-policy')).toContainText(store.refundRule)
  for (const name of ['termos', 'privacidade', 'reembolso']) {
    await expect(page.locator('.consent a[href="/' + name + '"]')).toHaveAttribute('target', '_blank')
  }
  await page.goto('/termos')
  await expect(page.locator('.policy')).toContainText(store.warrantyRule)
  await expect(page.locator('.policy')).toContainText(store.refundRule)
  await page.getByRole('link', { name: 'Ver política de reembolso' }).click()
  await expect(page.locator('.policy')).toContainText(store.warrantyRule)
  await expect(page.locator('.policy')).toContainText(store.refundRule)
  await expect(page.locator('.policy')).toContainText('7 dias')
  await expect(page.getByRole('link', { name: 'Solicitar reembolso pelo WhatsApp' })).toHaveAttribute(
    'href',
    store.whatsapp,
  )
  await noOverflow(page)
  await page.goto('/privacidade')
  await expect(page.locator('.policy')).toContainText('Não gravamos o CPF no banco de pedidos')
  await noOverflow(page)
})
test('Android e iOS em seções independentes na vitrine, na busca e nas recomendações', async ({ page }) => {
  await page.goto('/')
  const android = page.getByRole('region', { name: 'Android', exact: true })
  const ios = page.getByRole('region', { name: 'iOS', exact: true })
  await expect(page.locator('.platform-group h3')).toHaveText(['Android', 'iOS'])
  for (const [section, platform] of [
    [android, 'Android'],
    [ios, 'iOS'],
  ] as const) {
    const expected = products.filter((p) => p.platform === platform)
    await expect(section.locator('.card-title')).toHaveText(expected.map((p) => p.name))
    await expect(section.locator('.platform')).toHaveText(expected.map(() => platform))
  }
  const search = page.getByRole('searchbox')
  await search.fill('remote')
  await expect(android.locator('.card-title')).toHaveText(['Proxy Remote Android'])
  await expect(ios.locator('.card-title')).toHaveText(['Remote iOS'])
  await search.fill('menu')
  await expect(ios).toHaveCount(0)
  await expect(android.locator('.card-title')).toHaveText(['Proxy Menu Android'])
  await search.fill('')
  await page.getByRole('combobox').selectOption('high')
  await expect(android.locator('.card-title').first()).toHaveText('Proxy Menu Android')
  await expect(ios.locator('.card-title')).toHaveText(['iOS Externo', 'Remote iOS'])
  for (const product of products) {
    await page.locator('a.card-art[href="/produto/' + product.id + '"]').click()
    await expect(page.locator('main h1')).toHaveText(product.name)
    const related = products.filter((p) => p.id !== product.id && p.platform === product.platform)
    await expect(page.locator('.related .card-title')).toHaveText(related.map((p) => p.name))
    await page.locator('main .back').click()
    const anchor = '#produtos-' + product.platform.toLowerCase()
    await expect(page).toHaveURL('/' + anchor)
    await expect(page.locator(anchor + ' h3')).toBeInViewport()
  }
})
test('filtros, pesquisa, ordenação, downloads e FAQ', async ({ page }) => {
  await page.goto('/')
  const cards = page.locator('.card')
  await page.getByRole('button', { name: 'Android', exact: true }).click()
  await expect(page.locator('.platform-group h3')).toHaveText(['Android'])
  await expect(cards).toHaveCount(3)
  await page.getByRole('button', { name: 'iOS', exact: true }).click()
  await expect(page.locator('.platform-group h3')).toHaveText(['iOS'])
  await expect(cards).toHaveCount(2)
  await page.getByRole('searchbox').fill('inexistente')
  await expect(cards).toHaveCount(0)
  await page.getByText('Limpar filtros').click()
  await expect(cards).toHaveCount(5)
  await page.getByRole('searchbox').fill('edicao')
  await expect(cards).toHaveCount(1)
  await page.getByRole('button', { name: 'Limpar pesquisa' }).click()
  await page.getByRole('combobox').selectOption('high')
  await expect(cards.first()).toContainText('Proxy Menu Android')
  await page.getByRole('combobox').selectOption('low')
  await expect(cards.first()).toContainText('4,99')
  const links = page.locator('a[href="' + store.downloads + '"]')
  expect(await links.count()).toBeGreaterThanOrEqual(3)
  for (const link of await links.all()) await expect(link).toHaveAttribute('target', '_blank')
  for (const summary of await page.locator('summary').all()) {
    await summary.click()
    await expect(page.locator('details[open] p').last()).toBeVisible()
  }
})
test('carrinho conserva os planos separados, edição e recarga', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.goto('/')
  for (const n of [0, 1]) {
    await page.locator('.card .add').first().click()
    await page.locator('dialog .plans label').nth(n).click()
    await page.locator('dialog .choose-actions button').click()
    await expect(page.locator('.basket-item')).toHaveCount(n + 1)
    await page.getByText('Continuar comprando').click()
  }
  await page.reload()
  await page.getByRole('button', { name: /Carrinho, 2/ }).click()
  await expect(page.locator('.basket-end .total')).toContainText('13,98')
  await page.getByRole('button', { name: 'Aumentar quantidade' }).first().click()
  await expect(page.locator('.basket-end .total')).toContainText('18,97')
  await page
    .getByRole('button', { name: /Remover/ })
    .last()
    .click()
  await expect(page.locator('.basket-end .total')).toContainText('9,98')
  await page.getByRole('link', { name: 'Finalizar compra' }).click()
  await expect(page.locator('.summary-box')).toContainText('9,98')
  await noOverflow(page)
})
test('páginas públicas e proteção das privadas', async ({ request }) => {
  for (const route of [
    '/',
    '/termos',
    '/privacidade',
    '/reembolso',
    '/sitemap.xml',
    '/robots.txt',
    '/icon.svg',
    ...products.map((p) => '/produto/' + p.id),
  ])
    expect((await request.get(route)).status()).toBe(200)
  expect((await request.get('/api/pedidos')).status()).toBe(503)
  expect((await request.post('/api/pedidos', { data: {} })).status()).toBe(503)
  expect((await request.get('/api/pedidos/MX-000000000001')).status()).toBe(403)
  expect((await request.get('/nao-existe')).status()).toBe(404)
  expect((await request.get('/pedido/MX-000000000001')).headers()['x-robots-tag']).toContain('noindex')
})
test('download do QR e confirmação automática sem atualizar a página', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const ref = 'MX-000000000002'
  const pix = 'EXEMPLO DE TESTE SEM VALOR'
  const png = await QRCode.toBuffer(pix)
  const order: OrderView = {
    reference: ref,
    payment: 'pending',
    delivery: 'blocked',
    test: false,
    expiresAt: new Date(Date.now() + 600000).toISOString(),
    pix,
    qrImage: png.toString('base64'),
    serverTime: Date.now(),
    ...quote([{ productId: products[0].id, planId: '1h', quantity: 1 }]),
  }
  await page.route('**/api/pedidos/' + ref, (route) => route.fulfill({ json: order }))
  await page.goto('/pedido/' + ref)
  await expect(page.getByText('Aguardando pagamento')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Baixar QR Code' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Pix-' + ref + '.png')
  expect(await readFile(await file.path())).toEqual(png)
  await expect(page.locator('.claim')).toHaveCount(0)
  await noOverflow(page)
  order.payment = 'approved'
  order.delivery = 'waiting'
  order.pix = null
  order.qrImage = null
  await expect(page.locator('.claim')).toBeVisible({ timeout: 10000 })
  await expect(page.getByRole('link', { name: store.requestLabel })).toBeInViewport()
  await expect(page.locator('.qr')).toHaveCount(0)
  await expect(page.locator('.pix-download')).toHaveCount(0)
})
test('WhatsApp abre com o texto da compra de iOS quando o cliente clica', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  const ref = 'MX-000000000003'
  const order: OrderView = {
    reference: ref,
    payment: 'approved',
    delivery: 'waiting',
    test: false,
    pix: null,
    qrImage: null,
    expiresAt: null,
    serverTime: Date.now(),
    ...quote([{ productId: 'remote-ios', planId: '3h', quantity: 1 }]),
  }
  await page.route('**/api/pedidos/' + ref, (route) => route.fulfill({ json: order }))
  // Intercepta o clique localmente. Nenhum pedido é enviado ao WhatsApp.
  const urls: string[] = []
  await context.route('https://wa.me/**', (route) => {
    urls.push(route.request().url())
    return route.fulfill({ status: 200, body: 'Teste local' })
  })
  await page.goto('/pedido/' + ref)
  const claim = page.getByRole('link', { name: store.requestLabel })
  await expect(claim).toBeVisible()
  await page.getByText('Ver mensagem', { exact: true }).click()
  const preview = await page.locator('.claim-preview p').innerText()
  expect(preview).toContain('Acabei de adquirir o plano de 3 horas do Remote iOS')
  expect(preview).toContain('Pedido #' + ref)
  expect(preview).toContain('R$ 8,99')
  expect(preview).toBe(requestMessage(order))
  expect(urls).toHaveLength(0)
  await noOverflow(page)
  const [chat] = await Promise.all([context.waitForEvent('page'), claim.click()])
  await chat.waitForLoadState()
  expect(urls).toHaveLength(1)
  const url = new URL(urls[0])
  expect(url.origin + url.pathname).toBe('https://wa.me/5564999160771')
  expect(url.searchParams.get('text')).toBe(preview)
  await chat.close()
})
test('estados de retirada e retorno do banco, sem abrir conversa', async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 840 })
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  const ref = 'MX-000000000001'
  const order: OrderView = {
    reference: ref,
    payment: 'pending',
    delivery: 'blocked',
    test: false,
    expiresAt: new Date(Date.now() + 600000).toISOString(),
    pix: 'DEMONSTRACAO-SEM-VALOR',
    qrImage: null,
    serverTime: Date.now(),
    ...quote([
      { productId: products[0].id, planId: '1h', quantity: 2 },
      { productId: products[2].id, planId: '24h', quantity: 1 },
    ]),
  }
  await page.route('**/api/pedidos/' + ref, (route) => route.fulfill({ json: order }))
  await page.goto('/pedido/' + ref)
  const claim = page.locator('.claim')
  await expect(page.getByText('Copiar código Pix')).toBeVisible()
  await page.getByText('Copiar código Pix').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(order.pix)
  await noOverflow(page)
  await expect(claim).toHaveCount(0)
  order.payment = 'approved'
  order.delivery = 'waiting'
  order.pix = null
  await page.reload()
  await expect(claim).toBeVisible()
  await expect(claim).toHaveText(store.requestLabelPlural)
  const encoded = await claim.getAttribute('href')
  expect(new URL(encoded!).searchParams.get('text')).toBe(requestMessage(order))
  await page.getByText('Copiar mensagem').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(requestMessage(order))
  await noOverflow(page)
  await page.reload()
  await expect(claim).toBeVisible()
  order.delivery = 'sent'
  await page.reload()
  await expect(page.getByText(/entrega da sua licença/)).toBeVisible()
  await expect(claim).toHaveCount(0)
  for (const state of ['expired', 'rejected', 'cancelled', 'refunded', 'review'] as const) {
    order.payment = state
    order.delivery = 'blocked'
    await page.reload()
    await expect(page.locator('.payment-status h1')).toBeVisible()
    await expect(claim).toHaveCount(0)
    await expect(page.locator('.payment-status h1')).not.toContainText('aprovado')
  }
})

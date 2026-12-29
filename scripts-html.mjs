import { build } from 'esbuild'
import sharp from 'sharp'
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { resolve, dirname, basename } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (path) => readFileSync(path, 'utf8')
const dataUrl = (type, bytes) => 'data:' + type + ';base64,' + bytes.toString('base64')
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const base = {
  bundle: true,
  jsx: 'automatic',
  tsconfig: 'tsconfig.json',
  target: 'es2020',
  logLevel: 'error',
  alias: {
    'next/navigation': resolve('scripts/html/navigation.ts'),
    'next/link': resolve('scripts/html/link.tsx'),
    'next/image': resolve('scripts/html/image.tsx'),
  },
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_SITE_URL': '""' },
}
const file = resolve('.next/render-html.mjs')
await build({
  ...base,
  entryPoints: ['scripts/html/render.tsx'],
  platform: 'node',
  format: 'esm',
  external: ['react', 'react-dom', 'lucide-react', 'framer-motion'],
  outfile: file,
})
const view = await import(pathToFileURL(file).href)
rmSync(file)
const urls = Object.fromEntries(
  await Promise.all(
    view.files.map(async (path) => {
      const image = await sharp(resolve('public', path.slice(1)))
        .webp({ quality: 94, effort: 5, smartSubsample: true })
        .toBuffer()
      return [path, dataUrl('image/webp', image)]
    }),
  ),
)
const content = view.markup(urls)
const output = await build({
  ...base,
  entryPoints: ['scripts/html/browser.tsx'],
  platform: 'browser',
  format: 'iife',
  write: false,
  minify: true,
  legalComments: 'inline',
  metafile: true,
})
if (
  Object.keys(output.metafile.inputs).some((path) =>
    /src\/server\/|src\/app\/api\/|node_modules\/pg\//.test(path),
  )
)
  throw new Error('Um módulo de servidor entrou no código do navegador.')
const client = output.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const compiled = read('.next/server/app/index.html')
const cssFiles = Array.from(
  compiled.matchAll(/<link [^>]*href="\/_next\/(static\/[^"]+\.css)"[^>]*>/g),
  (match) => resolve('.next', match[1]),
)
if (!cssFiles.length) throw new Error('Compile a aplicação com npm run build antes de gerar o HTML.')
const css = [...new Set(cssFiles)]
  .map((path) => {
    return read(path)
      .replace(/,url\([^)]*\.woff\)\s*format\("woff"\)/g, '')
      .replace(/url\(["']?([^()'"]+\.woff2?)["']?\)/g, (_, asset) => {
        const name = basename(asset)
        const bytes = readFileSync(resolve(dirname(path), '../media', name))
        return 'url(' + dataUrl(name.endsWith('.woff2') ? 'font/woff2' : 'font/woff', bytes) + ')'
      })
  })
  .join('\n')
if (/url\((?!["']?data:)/i.test(css)) throw new Error('URL externa na folha de estilos.')
const licenseNames = [
  '@fontsource/inter',
  '@fontsource/orbitron',
  '@fontsource/rajdhani',
  'react',
  'react-dom',
  'lucide-react',
  'framer-motion',
  'motion-dom',
  'motion-utils',
  'tailwindcss',
  'scheduler',
]
const credits = licenseNames
  .map(
    (name) =>
      name +
      '\n' +
      read(
        'node_modules/' +
          name +
          (['motion-dom', 'motion-utils', 'framer-motion'].includes(name) ? '/LICENSE.md' : '/LICENSE'),
      ),
  )
  .join('\n\n')
const page = [
  '<!doctype html>',
  '<html lang="pt-BR" style="' + escape(view.theme) + '">',
  '<head>',
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="theme-color" content="#050505">',
  '<meta name="referrer" content="no-referrer">',
  '<title>' + escape(view.title) + '</title>',
  '<meta name="description" content="' + escape(view.description) + '">',
  '<meta property="og:type" content="website">',
  '<meta property="og:title" content="' + escape(view.title) + '">',
  '<meta property="og:description" content="' + escape(view.description) + '">',
  '<meta property="og:image" content="banner.png">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:image" content="banner.png">',
  '<link rel="icon" href="' + dataUrl('image/svg+xml', readFileSync('src/app/icon.svg')) + '">',
  '<style>' + css + '</style>',
  '</head>',
  '<body>',
  '<noscript><p style="padding:90px 20px 16px;color:#ffac56">Abra este arquivo no navegador com o JavaScript ativado para escolher um plano e usar o carrinho.</p></noscript>',
  '<div id="loja">' + content + '</div>',
  '<script>' + client + '</script>',
  '<script type="text/plain" id="licencas">' +
    credits.replace(/<\/script/gi, '<\\/script') +
    '</script>',
  '</body></html>',
].join('\n')
if (
  !page.includes('id="produtos"') ||
  view.files.some((path) => !content.includes('data-asset="' + path + '"'))
)
  throw new Error('Há conteúdo ausente no HTML.')
writeFileSync('index.html', page)
console.log(
  'index.html gerado com ' + view.files.length + ' imagens e ' + Buffer.byteLength(page) + ' bytes.',
)

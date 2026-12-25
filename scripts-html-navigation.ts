import { useSyncExternalStore } from 'react'
export function hrefFor(url: string) {
  if (url.startsWith('/#')) return url.slice(1)
  return url.startsWith('/') ? '#' + url : url
}
function listen(change: () => void) {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}
export function useRoute() {
  return useSyncExternalStore(
    listen,
    () => window.location.hash,
    () => '',
  )
}
export function pathFor(hash: string) {
  return hash.startsWith('#/') ? hash.slice(1).split('?')[0] : '/'
}
export function usePathname() {
  return pathFor(useRoute())
}
export function useRouter() {
  return {
    push: (url: string) => location.assign(hrefFor(url)),
    replace: (url: string) => location.replace(hrefFor(url)),
  }
}

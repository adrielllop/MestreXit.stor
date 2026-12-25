import { hydrateRoot } from 'react-dom/client'
import { setImage } from './image'
import { PortableStore } from './app'

// Reutiliza as imagens incorporadas à primeira tela, sem duplicar as capas no JavaScript.
for (const image of document.querySelectorAll<HTMLImageElement>('img[data-asset]')) {
  setImage(image.dataset.asset!, image.src)
}
hydrateRoot(document.getElementById('loja')!, <PortableStore />)

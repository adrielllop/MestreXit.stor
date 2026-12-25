const images = new Map<string, string>()
export function setImage(path: string, src: string) {
  images.set(path, src)
}
export default function AssetImage({
  src,
  width,
  height,
  alt,
  className,
}: {
  src: string
  width: number
  height: number
  alt: string
  className?: string
}) {
  const image = images.get(src) || (src.startsWith('data:image/') ? src : undefined)
  // O HTML autônomo incorpora as imagens, sem depender de um otimizador no servidor.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-asset={images.has(src) ? src : undefined}
      loading="lazy"
      alt={alt}
      width={width}
      height={height}
      className={className}
      src={image}
    />
  )
}

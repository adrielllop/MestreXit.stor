import type { ComponentProps } from 'react'
import { hrefFor } from './navigation'
export default function Link({ href = '', onClick, ...rest }: ComponentProps<'a'>) {
  const target = hrefFor(href)
  return (
    <a
      href={target}
      {...rest}
      onClick={(event) => {
        onClick?.(event)
        if (target === '#/' && location.hash === target) window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
    />
  )
}

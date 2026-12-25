'use client'
import { useEffect, useId, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
export function Dialog({
  title,
  close,
  children,
  drawer = false,
}: {
  title: string
  close: () => void
  children: React.ReactNode
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const reduce = useReducedMotion()
  useEffect(() => {
    const el = ref.current!
    const before = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = before
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={drawer ? 'drawer' : 'modal'}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <motion.div
        className="dialog-in"
        initial={reduce ? false : drawer ? { x: '100%' } : { opacity: 0, y: 12 }}
        animate={{ x: 0, y: 0, opacity: 1 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <div className="dialog-head">
          <h2 id={id}>{title}</h2>
          <button type="button" aria-label="Fechar" className="icon" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}

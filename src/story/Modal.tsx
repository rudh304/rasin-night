import { useEffect, useRef, type ReactNode } from 'react'
import { toBody } from './portal'

/** نافذة فوق الغرفة: تركيز محصور، وEsc يغلق، والنقر خارجها يغلق */
export function Modal({ label, onClose, children, className = '' }: { label: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  return toBody(
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-label={label}
      onCancel={e => { e.preventDefault(); onClose() }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      {children}
    </dialog>
  )
}

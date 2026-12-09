import { useEffect, useRef, type ReactNode } from 'react'
import { toBody } from './portal'

/** نافذة فوق الغرفة: تركيز محصور، وEsc يغلق، والنقر خارجها يغلق */
export function Modal({ label, onClose, children, className = '' }: { label: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  // النقرة التي فتحتها من المشهد تصل بعد ظهورها على الخلفية: لا تغلقها
  const opened = useRef(performance.now())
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
      onClick={e => e.target === e.currentTarget && performance.now() - opened.current > 400 && onClose()}
    >
      {children}
    </dialog>
  )
}

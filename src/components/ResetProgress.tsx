// «تصفير التقدم»: زر صغير، وتأكيد قبل مسح كل ما يخص الموقع من هذا الجهاز.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { resetSite } from '../persist'

export function ResetProgress({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={`reset-btn ${className}`} onClick={() => setOpen(true)}>تصفير التقدم</button>
      {open && <ResetConfirm onCancel={() => setOpen(false)} />}
    </>
  )
}

function ResetConfirm({ onCancel }: { onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      className="reset-dialog"
      aria-label="تصفير التقدم"
      onCancel={e => { e.preventDefault(); onCancel() }}
      onClick={e => e.target === e.currentTarget && onCancel()}
    >
      <p>سيُمسح كل التقدم من هذا الجهاز، ولا يمكن استرجاعه.</p>
      <div className="reset-actions">
        <button type="button" className="btn btn-night" onClick={onCancel} autoFocus>إلغاء</button>
        <button type="button" className="btn reset-yes" onClick={resetSite}>تصفير</button>
      </div>
    </dialog>,
    document.body,
  )
}

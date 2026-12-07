import { useEffect, useRef } from 'react'
import type { Chapter } from '../content/types'

/** قائمة أقسام الفصل كورقة تنزلق من أسفل الشاشة (منطقة الإبهام على الجوال) */
export function SectionSheet({
  chapter,
  done,
  current,
  open,
  onClose,
}: {
  chapter: Chapter
  done: ReadonlySet<string>
  current: string | null
  open: boolean
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label="أقسام الفصل"
      onClose={onClose}
      // النقر خارج الورقة يغلقها
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <span className="sheet-grip" aria-hidden="true" />
          <p className="sheet-title">{chapter.title}</p>
          <button type="button" className="btn btn-night sheet-close" onClick={onClose}>إغلاق</button>
        </div>
        {chapter.parts.map((p, k) => (
          <div key={k}>
            {p.title && <p className="ix-part">{p.title}</p>}
            <ol className="ix-sections">
              {p.sections.map(s => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={s.id === current ? 'location' : undefined} onClick={onClose}>
                    <span className="num">{s.num}</span>
                    <span className="ix-title">{s.title}</span>
                    <span className="ix-page">{s.pages ? `ص ${s.pages}` : 'للتذكر'}</span>
                    {done.has(s.id) && <span className="tick" aria-label="منتهٍ">✓</span>}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </dialog>
  )
}

// «تبليغ عن خطأ»: زر صغير هادئ يفتح ورقة من الأسفل بنص جاهز يُنسخ ثم يُفتح حساب X في نافذة جديدة.
// لا يُجمع شيء ولا يُرسل تلقائيًا. الورقة dialog على body (فوق نافذة الباب أيضًا)، ولا تمس حالة السؤال أو الاختبار.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const X_URL = 'https://x.com/rudhAlmrshdi'
const SITE = 'ليلة في رَصين'
const T = {
  button: 'تبليغ عن خطأ',
  title: 'تبليغ عن خطأ',
  copyOpen: 'نسخ النص وفتح X',
  copied: 'نُسخ النص، ويُلصق في رسالة خاصة',
  close: 'إغلاق',
}

/** النص الجاهز: للسؤال (ومعه قسمه وصفحته، وهما لا يظهران تحت السؤال)، وللقسم، ومن القائمة. الفصل 0: لغز الاستقبال */
export const reportText = {
  question: (ch: number, id: string, q: string, src?: { num: string; pages: string | null } | null) =>
    `${SITE} · ${ch ? `الفصل ${ch}` : 'لغز الاستقبال'}${src ? ` · القسم ${src.num}${src.pages ? ` · ص ${src.pages}` : ''}` : ''} · سؤال ${id}: ${q}`,
  section: (ch: number, title: string) => `${SITE} · الفصل ${ch} · ${title}`,
  site: () => SITE,
}

export function ReportButton({ text, className = '' }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={`report-btn ${className}`} onClick={() => setOpen(true)}>{T.button}</button>
      {open && <ReportSheet text={text} onClose={() => setOpen(false)} />}
    </>
  )
}

export function ReportSheet({ text, onClose }: { text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const [copied, setCopied] = useState<boolean | null>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])

  const select = () => { area.current?.focus(); area.current?.select() }
  const copyOpen = () => {
    let started = false
    try {
      if (navigator.clipboard?.writeText) {
        started = true
        navigator.clipboard.writeText(text).then(() => setCopied(true), () => { setCopied(false); select() })
      }
    } catch {
      started = false
    }
    if (!started) {
      // بلا Clipboard API: النسخ من النص المحدد
      select()
      let ok = false
      try { ok = document.execCommand('copy') } catch { ok = false }
      setCopied(ok)
    }
    // داخل النقرة نفسها كي لا يُحجب؛ والنص يبقى ظاهرًا هنا إن تعذر النسخ
    window.open(X_URL, '_blank', 'noopener,noreferrer')
  }

  return createPortal(
    <dialog
      ref={ref}
      className="report-sheet"
      aria-labelledby="report-h"
      // لا يصل شيء إلى النافذة التي تحتها (نافذة الباب مثلًا) فلا يضيع السؤال
      onCancel={e => { e.preventDefault(); e.stopPropagation(); onClose() }}
      onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) onClose() }}
      onKeyDown={e => e.stopPropagation()}
      onPointerDown={e => e.stopPropagation()}
    >
      <div className="report-card">
        <h2 id="report-h" className="report-h">{T.title}</h2>
        <textarea ref={area} className="report-text" readOnly value={text} rows={3} aria-label="النص" />
        {copied === true && <p className="report-note" role="status">{T.copied}</p>}
        <button type="button" className="btn btn-torch btn-wide" onClick={copyOpen} autoFocus>{T.copyOpen}</button>
        <button type="button" className="report-close" onClick={onClose}>{T.close}</button>
      </div>
    </dialog>,
    document.body,
  )
}

/** رقم الفصل من رقم القسم («2.3» ← 2) */
export const chapterOf = (s: { num: string }) => Number(s.num.split('.')[0])

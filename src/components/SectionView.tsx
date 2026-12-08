import { useState } from 'react'
import type { Section } from '../content/types'
import { setDone, useDone } from '../progress'
import { Blocks } from './Blocks'
import { RedactContext } from './Inlines'
import { hasThread, ThreadSection } from './thread/ThreadSection'
import { chapterOf, ReportButton, reportText } from './Report'


/** كل قسم ورقة: العنوان ورقم الصفحة، المحتوى كاملًا، الحجب، «أنهيت القسم» */
export function SectionView({ s }: { s: Section }) {
  if (hasThread(s.id)) return <ThreadSection s={s} />
  return <PaperSection s={s} />
}

function PaperSection({ s }: { s: Section }) {
  const [redact, setRedact] = useState(false)
  const done = useDone().has(s.id)
  return (
    <section id={s.id} className={done ? 'paper done' : 'paper'} aria-labelledby={`${s.id}-h`}>
      <header className="paper-head">
        <h2 id={`${s.id}-h`} data-check="section">
          <span className="num">{s.num}</span> {s.title}
        </h2>
        <div className="paper-meta">
          {s.pages ? (
            <span className="page" data-check="page">ص {s.pages}</span>
          ) : (
            <span className="badge badge-study" data-check-tag="مذاكرة">للتذكر</span>
          )}
          <button type="button" className="btn btn-ghost" aria-pressed={redact} onClick={() => setRedact(r => !r)}>
            {redact ? 'اكشفي الكلمات' : 'احجبي الكلمات'}
          </button>
        </div>
      </header>
      <RedactContext.Provider value={redact}>
        <div className="paper-body">
          <Blocks blocks={s.blocks} />
        </div>
      </RedactContext.Provider>
      <footer className="paper-foot">
        <button type="button" className="btn btn-done" aria-pressed={done} onClick={() => setDone(s.id, !done)}>
          {done ? '✓ أنهيت القسم' : 'أنهيت القسم'}
        </button>
        <ReportButton text={reportText.section(chapterOf(s), s.title)} />
      </footer>
    </section>
  )
}

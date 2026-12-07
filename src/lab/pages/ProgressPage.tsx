import { Link } from 'react-router'
import { useDone } from '../../progress'
import { cardsData, chapters, questions } from '../data'
import { percent, verdict } from '../logic'
import { cards, history, mistakes } from '../store'
import { arCount, LabShell } from '../ui'

export function ProgressPage() {
  const done = useDone()
  const marks = cards.use()
  const m = mistakes.use()
  const h = history.use()
  const last = h[h.length - 1]

  return (
    <LabShell title="تقدّمي" sub="لوحة القضية">
      <header className="lab-head">
        <h1>تقدّمي</h1>
        {last ? (
          <p className="lede">
            آخر اختبار: {percent(last.correct, last.total)}% · <strong>{verdict(percent(last.correct, last.total))}</strong>
          </p>
        ) : (
          <p className="lede">لم تُجري اختبارًا بعد. الدرجات تظهر هنا بعد أول اختبار.</p>
        )}
      </header>

      <ul className="board-list">
        {chapters.map(ch => {
          const secs = ch.parts.flatMap(p => p.sections)
          const read = secs.filter(s => done.has(s.id)).length
          const chCards = cardsData.filter(c => c.src.ch === ch.n)
          const known = chCards.filter(c => marks[c.id] === 'know').length
          const open = questions.filter(q => q.ch === ch.n && q.id in m).length
          const scores = h.filter(a => a.byCh[ch.n]).map(a => percent(...a.byCh[ch.n]))
          const best = scores.length ? Math.max(...scores) : null
          const readPct = percent(read, secs.length)
          return (
            <li key={ch.n} className="case">
              <Link to={`/ch/${ch.n}`} className="case-title">
                <span className="ch-num" aria-hidden="true">{ch.n}</span>
                <span>{ch.title}</span>
              </Link>
              <dl className="case-stats">
                <div>
                  <dt>المذاكرة</dt>
                  <dd>
                    {readPct}% <small>({read}/{secs.length} أقسام)</small>
                    <span className="meter" aria-hidden="true"><span style={{ width: `${readPct}%` }} /></span>
                  </dd>
                </div>
                <div>
                  <dt>الاختبار</dt>
                  <dd>
                    {scores.length ? (
                      <>
                        آخر {scores[scores.length - 1]}% · أفضل {best}% <small>({arCount(scores.length, 'محاولة واحدة', 'محاولتان', 'محاولات', 'محاولة')})</small>
                      </>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div>
                  <dt>البطاقات</dt>
                  <dd>{known}/{chCards.length} أعرفها</dd>
                </div>
                <div>
                  <dt>أخطائي</dt>
                  <dd>{open ? `${open} معلّقة` : 'لا شيء'}</dd>
                </div>
              </dl>
            </li>
          )
        })}
      </ul>

      {h.length > 0 && (
        <>
          <h2 className="lab-h">سجل الاختبارات</h2>
          <ol className="attempts">
            {[...h].reverse().slice(0, 10).map(a => {
              const pct = percent(a.correct, a.total)
              return (
                <li key={a.at}>
                  <span>{new Date(a.at).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short' })}</span>
                  <span>{a.mode === 'sim' ? 'محاكاة' : 'تدريب'}</span>
                  <span>{a.correct}/{a.total} · {pct}%</span>
                  <span className="attempt-v">{verdict(pct)}</span>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </LabShell>
  )
}

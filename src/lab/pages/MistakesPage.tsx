import { useState } from 'react'
import { everyQuestion, questionSource } from '../data'
import { MISTAKE_EXIT } from '../logic'
import { QuizRunner } from '../QuizRunner'
import { mistakes } from '../store'
import { TYPE_LABEL, type Question } from '../types'
import { LabShell, SrcLink } from '../ui'

export function MistakesPage() {
  const m = mistakes.use()
  const list = everyQuestion.filter(q => q.id in m)
  const [drill, setDrill] = useState<{ key: number; qs: Question[] } | null>(null)

  if (drill) {
    return (
      <LabShell title="أخطائي" sub="جولة على القضايا المعلقة">
        <QuizRunner key={drill.key} questions={drill.qs} mode="train" record={false} onAgain={() => setDrill(null)} againLabel="ارجعي للدرج" />
      </LabShell>
    )
  }

  return (
    <LabShell title="أخطائي" sub="درج القضايا المعلقة">
      <header className="lab-head">
        <h1>أخطائي</h1>
        <p className="lede">كل سؤال تخطئين فيه، في أي أداة، يدخل الدرج. ويخرج بعد إجابتين صحيحتين متتاليتين، والخطأ يعيد العدّ من الصفر.</p>
      </header>

      {list.length === 0 ? (
        <p className="empty">الدرج فارغ. لا قضايا معلقة.</p>
      ) : (
        <>
          <ul className="mistakes">
            {list.map(q => (
              <li key={q.id} className="mistake">
                <p className="q-meta">{TYPE_LABEL[q.type]} · الفصل {q.ch}</p>
                {q.story && <p className="mistake-story">{q.caseTitle}: {q.story}</p>}
                <p className="mistake-q">{q.q}</p>
                <div className="mistake-foot">
                  <span className="dots" aria-label={`${m[q.id]} من ${MISTAKE_EXIT} إجابات صحيحة`}>
                    {Array.from({ length: MISTAKE_EXIT }, (_, k) => (
                      <span key={k} className={k < m[q.id] ? 'on' : ''} aria-hidden="true" />
                    ))}
                    <span aria-hidden="true">{m[q.id]}/{MISTAKE_EXIT}</span>
                  </span>
                  <SrcLink src={questionSource(q)} />
                </div>
              </li>
            ))}
          </ul>
          <div className="row row-stick">
            <button type="button" className="btn btn-torch btn-wide" onClick={() => setDrill({ key: Date.now(), qs: list })}>
              حلّي القضايا المعلقة ({list.length})
            </button>
          </div>
        </>
      )}
    </LabShell>
  )
}

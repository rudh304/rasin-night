import type { Answer, Prepared, Question } from './types'
import { TYPE_LABEL } from './types'
import { grade } from './logic'
import { questionSource } from './data'
import { MatchBoard, OrderBoard } from './boards'
import { ReportButton, reportText } from '../components/Report'

/** سؤال من البنك بأنواعه الأربعة. reveal=false في المحاكاة: لا يظهر الصحيح قبل النهاية */
export function QuestionView({
  p,
  answer,
  reveal,
  onAnswer,
}: {
  p: Prepared
  answer: Answer | null
  reveal: boolean
  onAnswer: (a: Answer) => void
}) {
  const q = p.q
  return (
    <div className="q">
      <p className="q-meta">
        {q.caseTitle ? `قضية: ${q.caseTitle}` : TYPE_LABEL[q.type]}{q.ch ? ` · الفصل ${q.ch}` : ''}
      </p>
      {q.story && <p className="q-story">{q.story}</p>}
      <h2 className="q-text">{q.q}</h2>

      {q.type === 'mcq' && (
        <div className="options">
          {p.mcqOrder!.map(i => {
            const chosen = answer?.type === 'mcq' && answer.choice === i
            const mark = answer && reveal ? (i === q.answer ? 'ok' : chosen ? 'bad' : '') : chosen ? 'chosen' : ''
            return (
              <button key={i} type="button" className={`opt ${mark}`} disabled={!!answer} aria-pressed={chosen} onClick={() => onAnswer({ type: 'mcq', choice: i })}>
                {q.options[i]}
                {mark === 'ok' && <span className="slot-mark" aria-label="الإجابة الصحيحة">✓</span>}
                {mark === 'bad' && <span className="slot-mark" aria-label="إجابتك خطأ">✗</span>}
              </button>
            )
          })}
        </div>
      )}

      {q.type === 'tf' && (
        <div className="options options-tf">
          {[true, false].map(v => {
            const chosen = answer?.type === 'tf' && answer.value === v
            const mark = answer && reveal ? (v === q.answer ? 'ok' : chosen ? 'bad' : '') : chosen ? 'chosen' : ''
            return (
              <button key={String(v)} type="button" className={`opt ${mark}`} disabled={!!answer} aria-pressed={chosen} onClick={() => onAnswer({ type: 'tf', value: v })}>
                {v ? 'صح' : 'خطأ'}
                {mark === 'ok' && <span className="slot-mark" aria-label="الإجابة الصحيحة">✓</span>}
                {mark === 'bad' && <span className="slot-mark" aria-label="إجابتك خطأ">✗</span>}
              </button>
            )
          })}
        </div>
      )}

      {q.type === 'order' && (
        <OrderBoard
          items={q.items}
          pool={p.pool!}
          submitted={answer?.type === 'order' ? answer.seq : null}
          reveal={reveal}
          onSubmit={seq => onAnswer({ type: 'order', seq })}
        />
      )}

      {q.type === 'match' && (
        <MatchBoard
          pairs={q.pairs}
          left={p.left!}
          right={p.right!}
          submitted={answer?.type === 'match' ? answer.picks : null}
          reveal={reveal}
          onSubmit={picks => onAnswer({ type: 'match', picks })}
        />
      )}

      {answer && reveal && <Feedback q={q} answer={answer} />}
    </div>
  )
}

/** «وليش مو غيره؟»: لكل خيار خاطئ معناه، إن وُجد في البنك فقط (لا نخترع سببًا) */
export function WhyNot({ q }: { q: Question }) {
  if (q.type !== 'mcq' || !q.wrong) return null
  const lines = q.options.filter((o, i) => i !== q.answer && q.wrong?.[o])
  if (!lines.length) return null
  return (
    <div className="why-not">
      <p className="why-not-h">وليش مو غيره؟</p>
      <ul>
        {lines.map(o => (
          <li key={o}><strong>{o}</strong>: {q.wrong![o]}</li>
        ))}
      </ul>
    </div>
  )
}

export function correctText(q: Question): string | null {
  switch (q.type) {
    case 'mcq': return q.options[q.answer]
    case 'tf': return q.answer ? 'صح' : 'خطأ'
    // الترتيب والتوصيل الصحيحان يظهران على اللوحة نفسها
    default: return null
  }
}

/** بعد الإجابة: الصحيح والسبب. رقم القسم والصفحة لا يظهران هنا، بل في نص «تبليغ عن خطأ» فقط (CHANGES-6 §1) */
export function Feedback({ q, answer }: { q: Question; answer: Answer }) {
  const ok = grade(q, answer)
  const right = correctText(q)
  return (
    <div className={`feedback ${ok ? 'ok' : 'bad'}`} role="status">
      <p className="verdict">{ok ? '✓ صحيح: اعتراف جديد' : '✗ ليست هذه'}</p>
      {!ok && right && <p>الصحيح: <strong>{right}</strong></p>}
      {q.why && <p className="why">{q.why}</p>}
      <WhyNot q={q} />
      <ReportButton text={reportText.question(q.ch, q.id, q.q, questionSource(q))} />
    </div>
  )
}

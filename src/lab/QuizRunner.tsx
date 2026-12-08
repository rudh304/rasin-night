import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { grade, percent, prepare, verdict } from './logic'
import { addAttempt, recordAnswer, type Attempt } from './store'
import type { Answer, Prepared, Question } from './types'
import { correctText, Feedback, QuestionView } from './QuestionView'

/** ثانية لكل سؤال في المحاكاة */
export const SECONDS_PER_QUESTION = 60

/** كرسي الاستجواب: ظل «النسيان»، والضوء يقترب مع كل اعتراف */
export function Interrogation({ confessions, total, note }: { confessions: number; total: number; note: string }) {
  const ratio = total ? confessions / total : 0
  return (
    <div className="interro" style={{ ['--light' as string]: ratio }}>
      <svg viewBox="0 0 320 110" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
        <defs>
          <radialGradient id="lamp" cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor="#f2c94c" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#f2c94c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <polygon className="cone" points="150,0 170,0 260,110 60,110" fill="url(#lamp)" />
        <g className="shadow">
          <circle cx="160" cy="52" r="17" />
          <path d="M122 110 Q124 74 160 72 Q196 74 198 110 Z" />
        </g>
        <rect x="40" y="96" width="240" height="14" rx="3" fill="#2e383c" />
      </svg>
      <p className="interro-note">{note}</p>
    </div>
  )
}

export function QuizRunner({
  questions,
  mode,
  record = true,
  onAgain,
  againLabel = 'جولة جديدة',
}: {
  questions: Question[]
  mode: 'train' | 'sim'
  /** يُحفظ في «تقدّمي» */
  record?: boolean
  onAgain: () => void
  againLabel?: string
}) {
  const [prepared] = useState<Prepared[]>(() => questions.map(q => prepare(q)))
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => questions.map(() => null))
  const [i, setI] = useState(0)
  const [finished, setFinished] = useState(false)
  const [left, setLeft] = useState(questions.length * SECONDS_PER_QUESTION)
  const saved = useRef(false)
  const sim = mode === 'sim'

  const correct = answers.filter((a, k) => a && grade(questions[k], a)).length
  const answered = answers.filter(Boolean).length

  const finish = () => setFinished(true)

  useEffect(() => {
    if (!sim || finished) return
    const t = setInterval(() => setLeft(s => s - 1), 1000)
    return () => clearInterval(t)
  }, [sim, finished])
  useEffect(() => {
    if (sim && left <= 0) finish()
  }, [sim, left])

  useEffect(() => {
    if (!finished || saved.current) return
    saved.current = true
    // المحاكاة: ما انتهى وقته دون إجابة يدخل «أخطائي» كالخطأ
    if (sim) questions.forEach((q, k) => { if (!answers[k]) recordAnswer(q.id, false) })
    if (!record) return
    const byCh: Attempt['byCh'] = {}
    questions.forEach((q, k) => {
      const cell = (byCh[q.ch] ??= [0, 0])
      cell[1]++
      const a = answers[k]
      if (a && grade(q, a)) cell[0]++
    })
    addAttempt({ at: Date.now(), mode, correct, total: questions.length, byCh })
  }, [finished])

  const answer = (a: Answer) => {
    if (answers[i]) return
    const next = [...answers]
    next[i] = a
    setAnswers(next)
    recordAnswer(questions[i].id, grade(questions[i], a))
    // المحاكاة: لا تصحيح فوري، انتقال مباشر
    if (sim) {
      if (i < questions.length - 1) setI(i + 1)
      else finish()
    }
  }

  if (finished) {
    const pct = percent(correct, questions.length)
    return (
      <div className="result">
        <Interrogation confessions={correct} total={questions.length} note={`${correct} اعترافات من ${questions.length}`} />
        <div className="result-card">
          <p className="result-pct">{pct}%</p>
          <p className="result-verdict">{verdict(pct)}</p>
          <p className="result-sub">
            {correct} صحيحة من {questions.length}
            {sim && answered < questions.length && ` · ${questions.length - answered} بلا إجابة`}
          </p>
        </div>
        <h2 className="lab-h">المراجعة</h2>
        <ol className="review">
          {questions.map((q, k) => {
            const a = answers[k]
            const ok = !!a && grade(q, a)
            return (
              <li key={q.id} className={ok ? 'ok' : 'bad'}>
                <details>
                  <summary>
                    <span className="slot-mark" aria-label={ok ? 'صحيح' : 'خطأ'}>{ok ? '✓' : '✗'}</span> {q.q}
                  </summary>
                  {a ? (
                    q.type === 'order' || q.type === 'match' ? (
                      <QuestionView p={prepared[k]} answer={a} reveal onAnswer={() => {}} />
                    ) : (
                      <Feedback q={q} answer={a} />
                    )
                  ) : (
                    <div className="feedback bad">
                      <p className="verdict">انتهى الوقت قبل الإجابة</p>
                      {correctText(q) && <p>الصحيح: <strong>{correctText(q)}</strong></p>}
                      {q.type === 'order' && <ol>{q.items.map(x => <li key={x}>{x}</li>)}</ol>}
                      {q.type === 'match' && <ul>{q.pairs.map(([x, y], j) => <li key={j}>{x} ← {y}</li>)}</ul>}
                      {q.why && <p className="why">{q.why}</p>}
                    </div>
                  )}
                </details>
              </li>
            )
          })}
        </ol>
        <div className="row row-stick">
          <Link className="btn btn-night" to="/lab">→ الغرفة</Link>
          <button type="button" className="btn btn-torch" onClick={onAgain}>{againLabel}</button>
        </div>
      </div>
    )
  }

  const q = questions[i]
  const current = answers[i]
  const mm = Math.max(0, Math.floor(left / 60))
  const ss = String(Math.max(0, left % 60)).padStart(2, '0')
  return (
    <div className="runner">
      <div className="runner-top">
        <span>السؤال {i + 1} من {questions.length}</span>
        {sim && (
          <span className={`timer ${left <= 30 ? 'low' : ''}`} role="timer" aria-label={`الوقت المتبقي ${mm} دقيقة و${ss} ثانية`}>
            {mm}:{ss}
          </span>
        )}
      </div>
      <div className="runner-bar" aria-hidden="true"><span style={{ width: `${((i + (current ? 1 : 0)) / questions.length) * 100}%` }} /></div>

      <Interrogation
        confessions={sim ? 0 : correct}
        total={questions.length}
        note={sim ? `أُجيب ${answered} من ${questions.length} · الاعترافات تُكشف عند إغلاق الملف` : `اعترافات: ${correct}`}
      />

      <div className="paper q-paper">
        <QuestionView key={q.id} p={prepared[i]} answer={current} reveal={!sim} onAnswer={answer} />
      </div>

      <div className="row row-stick">
        {sim ? (
          <>
            <button type="button" className="btn btn-night" onClick={finish}>إغلاق الملف</button>
            <button type="button" className="btn btn-torch" disabled={i === questions.length - 1} onClick={() => setI(i + 1)}>تخطي السؤال</button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-torch btn-wide"
            disabled={!current}
            onClick={() => (i < questions.length - 1 ? setI(i + 1) : finish())}
          >
            {i < questions.length - 1 ? 'التالي' : 'إغلاق الملف'}
          </button>
        )}
      </div>
    </div>
  )
}

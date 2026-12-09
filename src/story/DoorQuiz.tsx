// قارئ الباب: 5 أسئلة، يُفتح بـ 4. الإجابات تمر على «أخطائي» كأي أداة.
// لغز الاستقبال (ch = 0): 3 أسئلة تُفتح باثنتين، ولا تدخل «أخطائي» لأنها ليست من المقرر.
import { useState } from 'react'
import { grade, prepare } from '../lab/logic'
import { QuestionView } from '../lab/QuestionView'
import { recordAnswer } from '../lab/store'
import type { Answer, Prepared, Question } from '../lab/types'
import { DOOR_PASS, type Result } from './logic'
import { OM } from './script'
import { sfx } from './sound'

export function DoorQuiz({
  questions,
  sectionOf,
  pass = DOOR_PASS,
  passText,
  showFirstWrong,
  onFirstWrong,
  onDone,
  onWithdraw,
}: {
  questions: Question[]
  sectionOf: (q: Question) => string | null
  /** الإجابات الصحيحة التي تفتحه */
  pass?: number
  /** سطر النجاح: الترقية والغرفة التالية */
  passText: string
  /** «أول إجابة غلط» لم تظهر بعد لهذا الباب، والشخصيات ظاهرة */
  showFirstWrong: boolean
  onFirstWrong: () => void
  onDone: (results: Result[]) => void
  onWithdraw: () => void
}) {
  const [prepared] = useState<Prepared[]>(() => questions.map(q => prepare(q)))
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => questions.map(() => null))
  const [i, setI] = useState(0)
  /** موضع أول إجابة غلط، لتظهر عنده ورقة أم ورق */
  const [wrongAt, setWrongAt] = useState<number | null>(null)
  const [finished, setFinished] = useState(false)

  const results: Result[] = questions.map((q, k) => ({ sectionId: sectionOf(q), correct: !!answers[k] && grade(q, answers[k]!) }))
  const score = results.filter(r => r.correct).length
  const passed = score >= pass

  const answer = (a: Answer) => {
    if (answers[i]) return
    const next = [...answers]
    next[i] = a
    setAnswers(next)
    const ok = grade(questions[i], a)
    if (questions[i].ch) recordAnswer(questions[i].id, ok)
    if (ok) sfx.good()
    else {
      sfx.bad()
      if (showFirstWrong && wrongAt === null) {
        setWrongAt(i)
        onFirstWrong()
      }
    }
  }

  const leds = (
    <span className="leds" aria-hidden="true">
      {questions.map((_, k) => <u key={k} className={answers[k] ? (results[k].correct ? 'y' : 'n') : ''} />)}
    </span>
  )

  if (finished) {
    return (
      <div className="term">
        <div className="scr">
          <span>{passed ? 'مسموح' : 'مرفوض'}</span>
          <span>{score} / {questions.length}</span>
        </div>
        {leds}
        <h2 className="term-h">{passed ? 'الباب انفتح' : 'الباب باقي مقفل'}</h2>
        <p className="term-p">{passed ? passText : `يلزم ${pass === 2 ? 'إجابتان' : `${pass} إجابات`}. ${questions.some(q => q.ch) ? 'مراجعة الأدلة، ثم المحاولة مرة ثانية.' : 'المحاولة مرة ثانية بأسئلة أخرى.'}`}</p>
        <button type="button" className="btn btn-torch btn-wide" autoFocus onClick={() => onDone(results)}>
          {passed ? 'فتح الباب' : 'الرجوع للغرفة'}
        </button>
      </div>
    )
  }

  const current = answers[i]
  return (
    <div className="term">
      <div className="scr">
        <span>قارئ رَصين</span>
        <span>{i + 1} / {questions.length}</span>
      </div>
      {leds}
      <div className="term-paper">
        <QuestionView key={questions[i].id} p={prepared[i]} answer={current} reveal onAnswer={answer} />
        {wrongAt === i && (
          <p className="om-note"><span className="om-note-who">أم ورق</span>{OM.firstWrong}</p>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn btn-night" onClick={onWithdraw}>انسحاب</button>
        <button
          type="button"
          className="btn btn-torch"
          disabled={!current}
          onClick={() => (i < questions.length - 1 ? setI(i + 1) : setFinished(true))}
        >
          {i < questions.length - 1 ? 'التالي' : 'النتيجة'}
        </button>
      </div>
    </div>
  )
}

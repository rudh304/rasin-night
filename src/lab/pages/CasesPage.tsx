// «القضايا» (التعديل 3): رف من 30 ملفًا بأسلوب «الخيط الأحمر» (بلا بوكسات).
// تُقرأ القصة، ثم أسئلتها واحدًا واحدًا والقصة قابلة للرجوع. ختم «حُلّت» إذا صحت كل الأجزاء، وإلا «مفتوحة».
// الأجزاء الخاطئة تدخل «أخطائي» مع قصتها.
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { DOOR_NEXT } from '../../story/script'
import { BookOpen, CheckCircle, Circle, FolderSimple, XCircle } from '@phosphor-icons/react'
import { caseParts, cases } from '../data'
import { grade, prepare } from '../logic'
import { caseStatus, recordAnswer } from '../store'
import type { CaseFile, Prepared } from '../types'
import { arCount, CHAPTER_NUMS, LabShell } from '../ui'
import { WhyNot } from '../QuestionView'

const chaptersOf = (c: CaseFile) => [...new Set(c.parts.map(p => p.ch))].sort((a, b) => a - b)

export function CasesPage() {
  const status = caseStatus.use()
  const navigate = useNavigate()
  // من باب الفصل في الرحلة (CHANGES-9 §2): قضايا ذلك الفصل فقط، والعودة إلى مدخل الفصل التالي
  const [params] = useSearchParams()
  const journeyCh = Number(params.get('ch')) || 0
  const back = params.get('back')
  const journey = !!(journeyCh && back?.startsWith('/story/'))
  const [ch, setCh] = useState(journey ? journeyCh : 0)
  const [open, setOpen] = useState<CaseFile | null>(null)
  const shelf = cases.filter(c => ch === 0 || chaptersOf(c).includes(ch))
  const pool = journey ? shelf : cases
  const solved = pool.filter(c => status[c.id] === 'solved').length
  const toJourney = journey && <button type="button" className="journey-back" onClick={() => navigate(back!)}>{DOOR_NEXT.back}</button>

  if (open) {
    return (
      <LabShell title="القضايا" sub={open.title}>
        {toJourney}
        <CaseRun key={open.id} file={open} onBack={() => setOpen(null)} />
      </LabShell>
    )
  }

  return (
    <LabShell title="القضايا" sub={`حُلّت ${solved} من ${pool.length}`}>
      <div className="cases-page">
        {toJourney}
        <header className="cases-head">
          <FolderSimple size={56} weight="duotone" className="cases-ico" aria-hidden="true" />
          <h1>{journey ? `قضايا الفصل ${journeyCh}` : 'القضايا'}</h1>
          <p className="cases-count">حُلّت <span className="ink-num">{solved}</span> من <span className="ink-num">{pool.length}</span></p>
        </header>
        {!journey && <p className="cases-filter" role="group" aria-label="الفصل">
          {[0, ...CHAPTER_NUMS].map(n => (
            <button key={n} type="button" className="t-toggle" aria-pressed={ch === n} onClick={() => setCh(n)}>
              {n === 0 ? 'كل الفصول' : `ف${n}`}
            </button>
          ))}
        </p>}
        <ol className="shelf">
          {shelf.map(c => {
            const st = status[c.id]
            return (
              <li key={c.id}>
                <button type="button" className="case-file" onClick={() => setOpen(c)}>
                  <span className="case-title">{c.title}</span>
                  <span className="case-chs">{chaptersOf(c).map(n => `ف${n}`).join(' · ')} · {arCount(c.parts.length, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا')}</span>
                  {st && <span className={`case-stamp ${st}`}>{st === 'solved' ? 'حُلّت' : 'مفتوحة'}</span>}
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </LabShell>
  )
}

function CaseRun({ file, onBack }: { file: CaseFile; onBack: () => void }) {
  const parts = useMemo(() => caseParts.filter(p => p.caseId === file.id), [file])
  const [prepared] = useState<Prepared[]>(() => parts.map(p => prepare(p)))
  /** -1: القصة أولًا */
  const [i, setI] = useState(-1)
  const [story, setStory] = useState(true)
  const [answers, setAnswers] = useState<(number | null)[]>(() => parts.map(() => null))
  const done = i >= parts.length
  const right = answers.filter((a, k) => a !== null && grade(parts[k], { type: 'mcq', choice: a })).length

  const choose = (choice: number) => {
    if (answers[i] !== null) return
    const next = [...answers]
    next[i] = choice
    setAnswers(next)
    recordAnswer(parts[i].id, grade(parts[i], { type: 'mcq', choice }))
  }
  const forward = () => {
    if (i + 1 < parts.length) { setI(i + 1); setStory(false); return }
    const solved = answers.every((a, k) => a !== null && grade(parts[k], { type: 'mcq', choice: a }))
    caseStatus.set(s => ({ ...s, [file.id]: solved ? 'solved' : 'open' }))
    setI(parts.length)
  }

  const p = parts[i]
  const prep = prepared[i]
  const chosen = i >= 0 && !done ? answers[i] : null

  return (
    <div className="cases-page case-run">
      <h1 className="run-title">{file.title}</h1>
      {(story || i === -1 || done) && <p className="run-story">{file.story}</p>}
      {i >= 0 && !done && (
        <button type="button" className="t-btn" aria-expanded={story} onClick={() => setStory(s => !s)}>
          <BookOpen size={20} /> {story ? 'طي القصة' : 'الرجوع للقصة'}
        </button>
      )}

      {i === -1 && (
        <button type="button" className="btn btn-torch btn-wide run-go" onClick={() => { setI(0); setStory(false) }}>
          بدء الأسئلة · {parts.length}
        </button>
      )}

      {p && prep && p.type === 'mcq' && (
        <section className="run-q" aria-live="polite">
          <p className="run-meta">السؤال <span className="ink-num">{i + 1}</span> من {parts.length} · الفصل {p.ch}</p>
          <h2 className="run-text">{p.q}</h2>
          <ol className="run-opts">
            {prep.mcqOrder!.map(k => {
              const isRight = k === p.answer
              const mark = chosen === null ? '' : isRight ? 'ok' : chosen === k ? 'bad' : ''
              return (
                <li key={k}>
                  <button type="button" className={`run-opt ${mark}`} disabled={chosen !== null} onClick={() => choose(k)}>
                    {mark === 'ok' ? <CheckCircle size={26} weight="duotone" /> : mark === 'bad' ? <XCircle size={26} weight="duotone" /> : <Circle size={26} />}
                    <span>{p.options[k]}</span>
                    {mark && <span className="sr-only">{mark === 'ok' ? '(الصحيح)' : '(خطأ)'}</span>}
                  </button>
                </li>
              )
            })}
          </ol>
          {chosen !== null && (
            <div className="run-fb" role="status">
              <p className={chosen === p.answer ? 'fb-ok' : 'fb-bad'}>{chosen === p.answer ? 'صح' : `الصحيح: ${p.options[p.answer]}`}</p>
              {p.why && <p className="fb-why">{p.why}</p>}
              <WhyNot q={p} />
              <button type="button" className="btn btn-torch btn-wide" onClick={forward}>{i + 1 < parts.length ? 'السؤال التالي' : 'إغلاق الملف'}</button>
            </div>
          )}
        </section>
      )}

      {done && (
        <section className="run-end">
          <p className={`big-stamp ${right === parts.length ? 'solved' : 'open'}`}>{right === parts.length ? 'حُلّت' : 'مفتوحة'}</p>
          <p>{right} من {parts.length} صحيحة{right < parts.length ? ' · الأجزاء الخاطئة في «أخطائي» مع قصتها' : ''}</p>
          <div className="row">
            <button type="button" className="btn btn-night" onClick={onBack}>رف القضايا</button>
          </div>
        </section>
      )}
    </div>
  )
}

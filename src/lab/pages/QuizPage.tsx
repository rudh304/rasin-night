import { useState } from 'react'
import { questions } from '../data'
import { pickQuiz } from '../logic'
import { QuizRunner, SECONDS_PER_QUESTION } from '../QuizRunner'
import { TYPE_LABEL, type QType, type Question } from '../types'
import { arCount, CHAPTER_NUMS, Chips, LabShell } from '../ui'

const TYPES: QType[] = ['mcq', 'tf', 'order', 'match']
const COUNTS = [10, 20, 0]

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])

const questionsLabel = (n: number) => arCount(n, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا')
const minutesLabel = (n: number) => arCount(n, 'دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة')

export function QuizPage() {
  const [mode, setMode] = useState<'train' | 'sim'>('train')
  const [chs, setChs] = useState<number[]>(CHAPTER_NUMS)
  const [types, setTypes] = useState<QType[]>(TYPES)
  const [size, setSize] = useState(10)
  const [run, setRun] = useState<{ key: number; qs: Question[] } | null>(null)

  const available = questions.filter(q => chs.includes(q.ch) && types.includes(q.type)).length
  const n = size === 0 ? available : Math.min(size, available)
  const start = () => setRun({ key: Date.now(), qs: pickQuiz(questions, { chapters: chs, types, count: size }) })

  if (run) {
    return (
      <LabShell title="الاختبار التدريبي" sub={mode === 'sim' ? 'محاكاة بمؤقت' : 'تدريب'}>
        <QuizRunner key={run.key} questions={run.qs} mode={mode} onAgain={() => setRun(null)} />
      </LabShell>
    )
  }

  return (
    <LabShell title="الاختبار التدريبي" sub="كرسي الاستجواب">
      <header className="lab-head">
        <h1>الاختبار التدريبي</h1>
        <p className="lede">كل إجابة صحيحة تنتزع اعترافًا من «النسيان» وتقرّب الضوء منه.</p>
      </header>

      <section className="setup">
        <h2 className="lab-h">النوع</h2>
        <div className="mode">
          <button type="button" className="mode-btn" aria-pressed={mode === 'train'} onClick={() => setMode('train')}>
            <strong>تدريب</strong>
            <span>الصحيح والسبب بعد كل سؤال</span>
          </button>
          <button type="button" className="mode-btn" aria-pressed={mode === 'sim'} onClick={() => setMode('sim')}>
            <strong>محاكاة بمؤقت</strong>
            <span>دقيقة لكل سؤال، والتصحيح في النهاية</span>
          </button>
        </div>

        <h2 className="lab-h">
          الفصول
          <button type="button" className="link-btn" onClick={() => setChs(c => (c.length === 7 ? [] : CHAPTER_NUMS))}>
            {chs.length === 7 ? 'إلغاء الكل' : 'الكل'}
          </button>
        </h2>
        <Chips label="الفصول" options={CHAPTER_NUMS.map(c => ({ value: c, label: `الفصل ${c}` }))} selected={chs} onToggle={c => setChs(cs => toggle(cs, c))} />

        <h2 className="lab-h">أنواع الأسئلة</h2>
        <Chips label="أنواع الأسئلة" options={TYPES.map(t => ({ value: t, label: TYPE_LABEL[t] }))} selected={types} onToggle={t => setTypes(ts => toggle(ts, t))} />

        <h2 className="lab-h">عدد الأسئلة</h2>
        <Chips
          label="عدد الأسئلة"
          options={COUNTS.map(c => ({ value: c, label: c === 0 ? `الكل (${available})` : String(c) }))}
          selected={[size]}
          onToggle={c => setSize(c)}
        />
      </section>

      <div className="row row-stick">
        <button type="button" className="btn btn-torch btn-wide" disabled={!n} onClick={start}>
          {n ? `ابدئي الاستجواب · ${questionsLabel(n)}${mode === 'sim' ? ` · ${minutesLabel(Math.ceil((n * SECONDS_PER_QUESTION) / 60))}` : ''}` : 'لا أسئلة بهذا الاختيار'}
        </button>
      </div>
    </LabShell>
  )
}

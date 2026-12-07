import { useMemo, useState } from 'react'
import { MatchBoard, OrderBoard } from '../boards'
import { orderPuzzles, questions, questionSource } from '../data'
import type { Source } from '../derive'
import { grade, prepare, shuffle, shuffleAway } from '../logic'
import { recordAnswer } from '../store'
import type { Question } from '../types'
import { CHAPTER_NUMS, Chips, LabShell, SrcLink } from '../ui'

interface Strip {
  id: string
  prompt: string
  items: string[]
  src: Source | null
  /** سؤال من البنك: يدخل «أخطائي» */
  bank: boolean
}

const strips: Strip[] = [
  ...questions.filter((q): q is Extract<Question, { type: 'order' }> => q.type === 'order').map(q => ({
    id: q.id, prompt: q.q, items: q.items, src: questionSource(q), bank: true,
  })),
  ...orderPuzzles.map(p => ({ id: p.id, prompt: `رتّبي: ${p.prompt}`, items: p.items, src: p.src, bank: false })),
]

export function OrderPage() {
  const [ch, setCh] = useState(0)
  const [round, setRound] = useState(0)
  const [idx, setIdx] = useState(0)
  const [seq, setSeq] = useState<string[] | null>(null)
  const [score, setScore] = useState({ ok: 0, all: 0 })

  const deck = useMemo(() => shuffle(strips.filter(s => ch === 0 || s.src?.ch === ch)), [ch, round])
  const strip = deck[idx]
  const pool = useMemo(() => (strip ? shuffleAway(strip.items) : []), [strip])

  const submit = (s: string[]) => {
    const ok = s.every((x, i) => x === strip.items[i])
    setSeq(s)
    setScore(v => ({ ok: v.ok + (ok ? 1 : 0), all: v.all + 1 }))
    if (strip.bank) recordAnswer(strip.id, ok)
  }
  const next = () => {
    setSeq(null)
    if (idx + 1 >= deck.length) { setRound(r => r + 1); setIdx(0) } else setIdx(idx + 1)
  }
  const ok = seq && strip ? seq.every((x, i) => x === strip.items[i]) : false

  return (
    <LabShell title="الترتيب" sub="شريط كاميرا مقطّع">
      <header className="lab-head">
        <h1>الترتيب</h1>
        <p className="lede">كل تسلسل في المحتوى وأسئلة الترتيب ({strips.length}). انقري المقاطع بالترتيب.</p>
      </header>
      <Chips
        label="الفصل"
        scroll
        options={[{ value: 0, label: 'كل الفصول' }, ...CHAPTER_NUMS.filter(c => strips.some(s => s.src?.ch === c)).map(c => ({ value: c, label: `ف${c}` }))]}
        selected={[ch]}
        onToggle={v => { setCh(v); setIdx(0); setSeq(null) }}
      />
      {strip && (
        <>
          <p className="deck-count">{score.all ? `${score.ok} من ${score.all} صحيحة` : `الشريط ${idx + 1} من ${deck.length}`}</p>
          <div className="paper q-paper">
            {strip.src && <p className="q-meta">{strip.src.num} {strip.src.title}</p>}
            <h2 className="q-text">{strip.prompt}</h2>
            <OrderBoard key={strip.id + round} items={strip.items} pool={pool} submitted={seq} reveal onSubmit={submit} />
            {seq && (
              <div className={`feedback ${ok ? 'ok' : 'bad'}`} role="status">
                <p className="verdict">{ok ? '✓ الشريط مكتمل' : '✗ في الشريط قطع في غير مكانها'}</p>
                <SrcLink src={strip.src} />
              </div>
            )}
          </div>
          <div className="row row-stick">
            <button type="button" className="btn btn-torch btn-wide" disabled={!seq} onClick={next}>التالي</button>
          </div>
        </>
      )}
    </LabShell>
  )
}

const matches = questions.filter((q): q is Extract<Question, { type: 'match' }> => q.type === 'match')

export function MatchPage() {
  const [round, setRound] = useState(0)
  const [idx, setIdx] = useState(0)
  const [picks, setPicks] = useState<string[] | null>(null)
  const deck = useMemo(() => shuffle(matches).map(q => prepare(q)), [round])
  const p = deck[idx]
  const q = p.q as Extract<Question, { type: 'match' }>

  const submit = (s: string[]) => {
    setPicks(s)
    recordAnswer(q.id, grade(q, { type: 'match', picks: s }))
  }
  const next = () => {
    setPicks(null)
    if (idx + 1 >= deck.length) { setRound(r => r + 1); setIdx(0) } else setIdx(idx + 1)
  }
  const ok = picks ? grade(q, { type: 'match', picks }) : false

  return (
    <LabShell title="التوصيل" sub="كرة الخيط">
      <header className="lab-head">
        <h1>التوصيل</h1>
        <p className="lede">انقري طرفًا ثم ما يقابله؛ الرقم نفسه يظهر على الطرفين.</p>
      </header>
      <p className="deck-count">الخيط {idx + 1} من {deck.length}</p>
      <div className="paper q-paper">
        <p className="q-meta">الفصل {q.ch}</p>
        <h2 className="q-text">{q.q}</h2>
        <MatchBoard key={q.id + round} pairs={q.pairs} left={p.left!} right={p.right!} submitted={picks} reveal onSubmit={submit} />
        {picks && (
          <div className={`feedback ${ok ? 'ok' : 'bad'}`} role="status">
            <p className="verdict">{ok ? '✓ كل الخيوط في مكانها' : '✗ بعض الخيوط في غير مكانها'}</p>
            <SrcLink src={questionSource(q)} />
          </div>
        )}
      </div>
      <div className="row row-stick">
        <button type="button" className="btn btn-torch btn-wide" disabled={!picks} onClick={next}>التالي</button>
      </div>
    </LabShell>
  )
}

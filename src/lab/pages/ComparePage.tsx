import { useMemo, useState } from 'react'
import { Inlines } from '../../components/Inlines'
import { compareItems, night, sectionById } from '../data'
import { ThreadBody } from '../../components/thread/ThreadSection'
import { CHAPTER_COLOR } from '../../content/annotations'
import { shuffle } from '../logic'
import { CHAPTER_NUMS, Chips, LabShell, SrcLink } from '../ui'

export function ComparePage() {
  const [tab, setTab] = useState<'quiz' | 'all'>('quiz')
  return (
    <LabShell title="المقارنات" sub="طابور المشتبه بهم">
      <header className="lab-head">
        <h1>المقارنات</h1>
        <p className="lede">وصف يُقرأ، ثم اختيار أي المتشابهين هو.</p>
      </header>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'quiz'} onClick={() => setTab('quiz')}>من هو؟</button>
        <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>العرض الكامل</button>
      </div>
      {tab === 'quiz' ? <Lineup /> : <AllComparisons />}
    </LabShell>
  )
}

function Lineup() {
  const [ch, setCh] = useState(0)
  const [round, setRound] = useState(0)
  const [idx, setIdx] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [score, setScore] = useState({ ok: 0, all: 0 })

  const deck = useMemo(() => shuffle(compareItems.filter(c => ch === 0 || c.src.ch === ch)), [ch, round])
  const item = deck[idx % Math.max(deck.length, 1)]
  const order = useMemo(() => (item ? shuffle(item.options.map((_, i) => i)) : []), [item])

  const pick = (i: number) => {
    if (choice !== null || !item) return
    setChoice(i)
    setScore(s => ({ ok: s.ok + (i === item.answer ? 1 : 0), all: s.all + 1 }))
  }
  const next = () => {
    setChoice(null)
    if (idx + 1 >= deck.length) { setRound(r => r + 1); setIdx(0) } else setIdx(idx + 1)
  }

  return (
    <>
      <Chips
        label="الفصل"
        scroll
        options={[{ value: 0, label: 'كل الفصول' }, ...CHAPTER_NUMS.filter(c => compareItems.some(x => x.src.ch === c)).map(c => ({ value: c, label: `ف${c}` }))]}
        selected={[ch]}
        onToggle={v => { setCh(v); setIdx(0); setChoice(null) }}
      />
      {item && (
        <>
          <p className="deck-count">{score.all ? `${score.ok} من ${score.all} صحيحة` : `${deck.length} وصفًا`}</p>
          <div className="paper q-paper">
            <p className="q-meta">{item.src.num} {item.src.title}</p>
            <div className="clue">
              {item.label && <p className="clue-label"><Inlines c={item.label} /></p>}
              <p className="clue-text"><Inlines c={item.clue} /></p>
            </div>
            <p className="hint">أي المتشابهين هو؟</p>
            <div className="options">
              {order.map(i => {
                const mark = choice === null ? '' : i === item.answer ? 'ok' : i === choice ? 'bad' : ''
                return (
                  <button key={i} type="button" className={`opt ${mark}`} disabled={choice !== null} onClick={() => pick(i)}>
                    <Inlines c={item.options[i]} />
                    {mark === 'ok' && <span className="slot-mark" aria-label="الصحيح">✓</span>}
                    {mark === 'bad' && <span className="slot-mark" aria-label="خطأ">✗</span>}
                  </button>
                )
              })}
            </div>
            {choice !== null && (
              <div className={`feedback ${choice === item.answer ? 'ok' : 'bad'}`} role="status">
                <p className="verdict">{choice === item.answer ? '✓ هو بعينه' : '✗ ليس هذا'}</p>
                <SrcLink src={item.src} />
              </div>
            )}
          </div>
          <div className="row row-stick">
            <button type="button" className="btn btn-torch btn-wide" disabled={choice === null} onClick={next}>التالي</button>
          </div>
        </>
      )}
    </>
  )
}

function AllComparisons() {
  return (
    <div className="night thread-lab">
      {night.map(({ ch, sections }) => {
        const list = sections
          .map(s => ({ s, blocks: s.blocks.filter(b => b.t === 'compare' || b.t === 'compareNote') }))
          .filter(x => x.blocks.length)
        if (!list.length) return null
        return (
          <section key={ch.n}>
            <h2 className="part-title">{ch.title}</h2>
            {list.map(({ s, blocks }) => (
              <article key={s.src.sectionId} className="night-sec" style={{ ['--ch' as string]: CHAPTER_COLOR[ch.n] }}>
                <h3 className="night-h"><span className="num">{s.src.num}</span> {s.src.title}</h3>
                <ThreadBody section={sectionById.get(s.src.sectionId)!} blocks={blocks} />
                <SrcLink src={s.src} />
              </article>
            ))}
          </section>
        )
      })}
    </div>
  )
}

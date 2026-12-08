import { useMemo, useRef, useState } from 'react'
import { Inlines } from '../../components/Inlines'
import { cardsData } from '../data'
import { cards, type CardMark } from '../store'
import { CHAPTER_NUMS, Chips, LabShell, SrcLink } from '../ui'

type View = 'all' | 'review' | 'new'
const VIEWS: { value: View; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'review', label: 'أراجعها' },
  { value: 'new', label: 'لم أحددها' },
]

/** مسافة السحب التي تُحسب قرارًا */
const SWIPE = 80

export function CardsPage() {
  const marks = cards.use()
  const [ch, setCh] = useState<number | 0>(0)
  const [view, setView] = useState<View>('all')
  const [round, setRound] = useState(0)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [dx, setDx] = useState(0)
  const drag = useRef<{ x: number; moved: boolean } | null>(null)

  // الرزمة تُثبَّت عند اختيار الفلتر، فلا تقفز البطاقات أثناء التصنيف
  const deck = useMemo(() => {
    const now = cards.get()
    return cardsData.filter(
      c => (ch === 0 || c.src.ch === ch) && (view === 'all' || (view === 'review' ? now[c.id] === 'review' : !now[c.id])),
    )
  }, [ch, view, round])

  const reset = () => { setIdx(0); setFlipped(false); setDx(0) }
  const card = deck[idx]

  const decide = (mark: CardMark) => {
    if (!card) return
    cards.set(m => ({ ...m, [card.id]: mark }))
    setIdx(i => i + 1)
    setFlipped(false)
    setDx(0)
  }

  const knownInDeck = deck.filter(c => marks[c.id] === 'know').length
  const reviewInDeck = deck.filter(c => marks[c.id] === 'review').length

  return (
    <LabShell title="بطاقات المراجعة" sub={`${Object.values(marks).filter(v => v === 'know').length} / ${cardsData.length} أعرفها`}>
      <header className="lab-head">
        <h1>بطاقات المراجعة</h1>
        <p className="lede">نقر البطاقة لقلبها، ثم «أعرفها» أو «أراجعها». والسحب ممكن أيضًا: يسارًا أعرفها، يمينًا أراجعها.</p>
      </header>

      <Chips
        label="الفصل"
        scroll
        options={[{ value: 0, label: 'كل الفصول' }, ...CHAPTER_NUMS.map(c => ({ value: c, label: `ف${c}` }))]}
        selected={[ch]}
        onToggle={v => { setCh(v); reset() }}
      />
      <Chips label="العرض" options={VIEWS} selected={[view]} onToggle={v => { setView(v); reset() }} />

      {!card ? (
        <div className="deck-end">
          {deck.length === 0 ? (
            <p className="empty">لا بطاقات بهذا الاختيار.</p>
          ) : (
            <>
              <p className="deck-end-title">انتهت الرزمة</p>
              <p>{knownInDeck} أعرفها · {reviewInDeck} أراجعها</p>
            </>
          )}
          <div className="row">
            <button type="button" className="btn btn-night" onClick={() => { setRound(r => r + 1); reset() }}>إعادة الرزمة</button>
            <button type="button" className="btn btn-torch" onClick={() => { setView('review'); setRound(r => r + 1); reset() }}>ما أراجعه فقط</button>
          </div>
        </div>
      ) : (
        <>
          <p className="deck-count">البطاقة {idx + 1} من {deck.length}</p>
          <div
            className={`flash ${dx > SWIPE ? 'to-review' : dx < -SWIPE ? 'to-know' : ''}`}
            style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 30}deg)` : undefined }}
            onPointerDown={e => { drag.current = { x: e.clientX, moved: false } }}
            onPointerMove={e => {
              if (!drag.current) return
              const d = e.clientX - drag.current.x
              if (Math.abs(d) > 8) drag.current.moved = true
              setDx(d)
            }}
            onPointerUp={() => {
              const moved = drag.current?.moved
              drag.current = null
              if (dx > SWIPE) decide('review')
              else if (dx < -SWIPE) decide('know')
              else {
                setDx(0)
                if (!moved) setFlipped(f => !f)
              }
            }}
            onPointerCancel={() => { drag.current = null; setDx(0) }}
          >
            <button
              type="button"
              className="flash-face"
              aria-pressed={flipped}
              aria-label={flipped ? 'الوجه الخلفي، النقر للرجوع' : 'النقر لقلب البطاقة'}
              // النقر بالفأرة واللمس يمر عبر onPointerUp؛ هذا للوحة المفاتيح
              onClick={e => { if (e.detail === 0) setFlipped(f => !f) }}
            >
              <span className="flash-src">{card.src.num} {card.src.title}</span>
              {!flipped ? (
                <span className="flash-front"><Inlines c={card.front} /></span>
              ) : (
                <span className="flash-back">
                  {card.back.map((l, k) => (
                    <span key={k} className="flash-line">
                      {l.label && <span className="flash-label"><Inlines c={l.label} /></span>}
                      <Inlines c={l.c} />
                    </span>
                  ))}
                </span>
              )}
              <span className="flash-hint" aria-hidden="true">{flipped ? 'النقر للرجوع' : 'النقر لقلبها'}</span>
            </button>
            {marks[card.id] && <span className={`flash-mark ${marks[card.id]}`}>{marks[card.id] === 'know' ? 'سبق: أعرفها' : 'سبق: أراجعها'}</span>}
          </div>
          {flipped && <SrcLink src={card.src} />}

          <div className="row row-stick">
            <button type="button" className="btn btn-review" onClick={() => decide('review')}>أراجعها</button>
            <button type="button" className="btn btn-know" onClick={() => decide('know')}>أعرفها</button>
          </div>
        </>
      )}
    </LabShell>
  )
}

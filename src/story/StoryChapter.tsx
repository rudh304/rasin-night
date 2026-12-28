// فصل القصة (2–7) بعد مدخله: صفحة الفصل نفسها من وضع المذاكرة («الخيط الأحمر») بمحتواها كما هو،
// وفي آخرها باب الفصل. الكلام ترجمة سينمائية قصيرة أسفل الشاشة، والقائمة ☰ نفسها في كل الفصول.
// المنطق كله في useRoom، مشترك مع الاستقبال والنسخة الخفيفة.
import { useEffect, useMemo, useState } from 'react'
import chapters from 'virtual:content'
import { ChapterView } from '../pages/ChapterView'
import { reduced } from './pieces'
import { zoneColor } from './rooms'
import { DoorNext } from './DoorNext'
import { RoomSheets } from './RoomSheets'
import { LiftSheet, StoryMenu } from './StoryMenu'
import { Subtitle, type Speaker } from './Subtitle'
import { MIZLAJ, OM, ROOM_NAMES } from './script'
import { addUnique, patch } from './state'
import { allSections, useRoom } from './useRoom'
import type { Result } from './logic'
import '../lab/lab.css'
import './story.css'
import './world3d.css'

export default function StoryChapter({ ch }: { ch: number }) {
  const r = useRoom(ch)
  const { s, beat, advance, tip, pullPaper, doorOpen, toReader, goNext, say } = r
  const chapter = chapters.find(c => c.n === ch)!
  const still = useMemo(reduced, [])
  const [menu, setMenu] = useState(false)
  const [lift, setLift] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const hintSec = hint ? allSections.find(x => x.id === hint) : null

  // ورقة الغرفة من أم ورق: تُقال مرة وتُحفظ في «أوراق أم ورق»
  useEffect(() => { if (tip) pullPaper() }, [tip]) // eslint-disable-line react-hooks/exhaustive-deps
  // البطاقة وظل النسيان بلا كلام: لا شيء يُعرض، فتمر
  useEffect(() => { if (beat?.who === 'card') advance() }, [beat]) // eslint-disable-line react-hooks/exhaustive-deps

  const toSection = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
    el.classList.remove('sc-review')
    void el.offsetWidth
    el.classList.add('sc-review')
  }

  /** النجاح ينقل وحده (useRoom)؛ الإخفاق يعيدها إلى الصفحة عند القسم الذي تراجعه */
  const doorDone = (results: Result[]) => {
    const res = r.doorDone(results)
    // الباب انفتح: إلى خياري ما بعده في آخر الصفحة
    if (res.passed) setTimeout(() => document.querySelector('.sc-door')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }), 150)
    // نجحت قبل أن تصلها ورقة الغرفة: تُحفظ في «أوراق أم ورق» ولا تضيع
    if (res.passed && !s.focus && OM.rooms[ch - 1]) patch(st => ({ papers: addUnique(st.papers, ch) }))
    const id = res.hint
    setHint(id)
    const sec = id ? allSections.find(x => x.id === id) : null
    if (id && sec) {
      if (!s.focus) say({ who: 'mizlaj', text: MIZLAJ.hint(sec.title) })
      setTimeout(() => toSection(id), 150)
    }
    return res
  }

  const line: { who: Speaker; text: string } | null =
    beat?.who === 'om' || beat?.who === 'mizlaj' ? { who: beat.who, text: beat.text }
      : beat?.who === 'note' ? { who: 'nesyan', text: beat.text }
        : null

  const end = (
    <section className={`sc-door ${doorOpen ? 'open' : ''}`} style={{ ['--zone' as string]: zoneColor(r.def) }} aria-label="باب الفصل">
      <p className="eyebrow">باب {ROOM_NAMES[ch - 1]}</p>
      {doorOpen ? (
        <>
          <p className="sc-door-p">الباب مفتوح.</p>
          <DoorNext ch={ch} onNext={goNext} />
        </>
      ) : (
        <>
          <p className="sc-door-p">خمسة أسئلة، ويُفتح بأربع.</p>
          {hintSec && (
            <button type="button" className="sc-hint" onClick={() => toSection(hintSec.id)}>
              للمراجعة: <b>{hintSec.num} {hintSec.title}</b>
            </button>
          )}
          <button type="button" className="btn btn-torch btn-wide" onClick={toReader}>فتح الباب</button>
          {/* التنقل لا يشترط الحل (CHANGES-11): الباب يبقى مقفلًا وأسئلته باقية */}
          {ch < 7 && <button type="button" className="hall-back sc-pass" onClick={goNext}>إلى {ROOM_NAMES[ch]} دون حل</button>}
        </>
      )}
      {ch === 2 && !s.hall && (
        <button type="button" className="hall-back sc-pass" onClick={() => { patch(() => ({ hallSkip: false })); window.scrollTo(0, 0) }}>أسئلة الفصل الأول: باب الردهة</button>
      )}
    </section>
  )

  const extra = (
    <>
      <div className="sc-top">
        {/* إلى باب الفصل في آخر الصفحة؛ أسئلته من زر «فتح الباب» هناك */}
        {!doorOpen && <button type="button" className="sc-quiz" onClick={() => document.querySelector('.sc-door')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' })} aria-label="إلى باب الفصل">الباب ←</button>}
        <button type="button" className="sc-quiz" onClick={() => setLift(true)}>المصعد</button>
        <StoryMenu ch={ch} open={menu} setOpen={setMenu} />
      </div>
      {line && <Subtitle key={line.text} who={line.who} text={line.text} onDone={advance} still={still} className="on-page" />}
      {lift && <LiftSheet here={ch} onClose={() => setLift(false)} />}
      <RoomSheets r={{ ...r, doorDone }} />
    </>
  )

  return <ChapterView chapter={chapter} chapters={chapters} story={{ end, extra }} />
}

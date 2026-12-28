// «باب الردهة» (CHANGES-6 §3): أسئلة الفصل الأول أول مدخل الفصل الثاني، خمسة ويُفتح بأربع.
// مرة واحدة: إن فُتح من قبل لا تُعاد أسئلته. بعده مدخل الفصل الثاني كما هو.
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import chapters from 'virtual:content'
import bank from '../../content/questions.json'
import { ChaptersContext } from '../components/Blocks'
import { SectionView } from '../components/SectionView'
import { hasThread } from '../components/thread/ThreadSection'
import { splitBank, type BankEntry, type Question } from '../lab/types'
import { DoorNext } from './DoorNext'
import { DoorQuiz } from './DoorQuiz'
import { emptyDoor, hintSection, MIZLAJ_AFTER, pickDoor, recordDoor, type Result } from './logic'
import { Modal } from './Modal'
import { reduced } from './pieces'
import { StoryMenu } from './StoryMenu'
import { Subtitle, type Speaker } from './Subtitle'
import { zoneColor, ROOMS } from './rooms'
import { HALL, MIZLAJ, OM, ROOM_NAMES } from './script'
import { sfx } from './sound'
import { patch, story } from './state'
import { allSections, sectionOf } from './useRoom'
import '../lab/lab.css'
import './story.css'
import './world3d.css'

const { questions, caseParts } = splitBank(bank as BankEntry[])
/** مفتاح سجل الباب في story.door */
const KEY = 'hall'

export function HallDoor() {
  const s = story.use()
  const rec = s.door[KEY] ?? emptyDoor()
  const still = useMemo(reduced, [])
  const [qs, setQs] = useState<Question[] | null>(null)
  const [line, setLine] = useState<{ who: Speaker; text: string; done?: () => void } | null>(null)
  const [review, setReview] = useState<string | null>(null)
  const hintId = rec.fails ? hintSection(rec) : null
  const hintSec = hintId ? allSections.find(x => x.id === hintId) : null
  const reviewSec = review ? allSections.find(x => x.id === review) : null

  const start = () => {
    sfx.click()
    const picked = pickDoor(questions, 1, Math.random, { caseParts, avoid: new Set(rec.last ?? []) })
    patch(st => ({ door: { ...st.door, [KEY]: { ...(st.door[KEY] ?? emptyDoor()), last: picked.map(q => q.id) } } }))
    setQs(picked)
  }

  const done = (results: Result[]) => {
    const { rec: next, passed } = recordDoor(rec, results)
    const firstFail = !passed && !next.failShown && !s.focus
    patch(st => ({ door: { ...st.door, [KEY]: { ...next, failShown: next.failShown || firstFail } } }))
    setQs(null)
    if (passed) {
      // محفوظ فورًا، ويبقى هذا الباب معروضًا بخياري ما بعده (CHANGES-9 §2)
      sfx.door()
      patch(() => ({ hall: true, hallNext: true }))
      if (!s.focus) setLine({ who: 'om', text: OM.doorOpen })
      return
    }
    const id = hintSection(next)
    const sec = id ? allSections.find(x => x.id === id) : null
    if (s.focus) return
    if (next.fails >= MIZLAJ_AFTER && sec) setLine({ who: 'mizlaj', text: MIZLAJ.hint(sec.title) })
    else if (firstFail) setLine({ who: 'om', text: OM.firstFail })
  }

  return (
    <ChaptersContext.Provider value={chapters}>
      <main className="hall" style={{ ['--zone' as string]: zoneColor(ROOMS[0]) }}>
        <div className="sc-top"><StoryMenu ch={2} /></div>
        <section className={`sc-door hall-door ${s.hall ? 'open' : ''}`} aria-label={HALL}>
          <p className="eyebrow">أسئلة الفصل الأول</p>
          <h1 className="hall-h">{HALL}</h1>
          {s.hall ? (
            <>
              <p className="sc-door-p">الباب مفتوح.</p>
              <DoorNext ch={1} onNext={() => { sfx.click(); patch(() => ({ hallNext: false })) }} onLeave={() => patch(() => ({ hallNext: false }))} />
            </>
          ) : (
            <>
          <p className="sc-door-p">خمسة أسئلة، ويُفتح بأربع. وبعده {ROOM_NAMES[1]}.</p>
          {hintSec && (
            <button type="button" className="sc-hint" onClick={() => setReview(hintSec.id)}>
              للمراجعة: <b>{hintSec.num} {hintSec.title}</b>
            </button>
          )}
          <button type="button" className="btn btn-torch btn-wide" onClick={start}>فتح الباب</button>
          <button type="button" className="hall-back sc-pass" onClick={() => patch(() => ({ hallSkip: true }))}>إلى {ROOM_NAMES[1]} دون حل</button>
          <Link className="hall-back" to="/story/1">الرجوع إلى الاستقبال</Link>
            </>
          )}
        </section>
      </main>

      {line && <Subtitle key={line.text} who={line.who} text={line.text} onDone={() => { const d = line.done; setLine(null); d?.() }} still={still} className="on-page" />}

      {qs && (
        <Modal label="قارئ الباب" onClose={() => setQs(null)} className="modal-term">
          <DoorQuiz
            questions={qs}
            sectionOf={sectionOf}
            passText={`والطريق إلى ${ROOM_NAMES[1]} مفتوح.`}
            showFirstWrong={!s.focus && !rec.wrongShown}
            onFirstWrong={() => patch(st => ({ door: { ...st.door, [KEY]: { ...(st.door[KEY] ?? emptyDoor()), wrongShown: true } } }))}
            onDone={done}
            onWithdraw={() => setQs(null)}
          />
        </Modal>
      )}

      {reviewSec && (
        <Modal label={`دليل: ${reviewSec.title}`} onClose={() => setReview(null)} className={hasThread(reviewSec.id) ? 'modal-paper modal-thread' : 'modal-paper'}>
          <SectionView s={reviewSec} />
          <button type="button" className="btn btn-torch btn-wide modal-close" onClick={() => setReview(null)}>الرجوع للباب</button>
        </Modal>
      )}
    </ChaptersContext.Provider>
  )
}

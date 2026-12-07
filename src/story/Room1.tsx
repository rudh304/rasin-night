// غرفة الفصل الأول: الردهة والاستقبال (أرضي، Z1).
// كشاف، أدلة تغطي كل أقسام الفصل، بطاقة تُسحب للقارئ، وباب يُفتح بـ 4 من 5.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link } from 'react-router'
import chapters from 'virtual:content'
import bank from '../../content/questions.json'
import { ChaptersContext } from '../components/Blocks'
import { SectionView } from '../components/SectionView'
import { sectionForPage } from '../lab/derive'
import type { Question } from '../lab/types'
import { OmWaraq, Mizlaj, SCARF, type OmMood } from './Characters'
import { DoorQuiz } from './DoorQuiz'
import { Letter } from './Intro'
import { emptyDoor, hintSection, pickDoor, rankOf, recordDoor, MIZLAJ_AFTER, type Result } from './logic'
import { Modal } from './Modal'
import { LOST, LOST_RETURNED, LOST_TITLE, OM, RANKS, MIZLAJ } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { addUnique, patch, story } from './state'
import '../lab/lab.css'
import './story.css'

const CH = 1
const chapter = chapters.find(c => c.n === CH)!
const sections = chapter.parts.flatMap(p => p.sections)
/** لوحة المطلوبين: ملصقات الهجمات الثلاثة عشر هي القسم 1.10 */
const BOARD_ID = 's-1.10'
const tents = sections.filter(s => s.id !== BOARD_ID)
const board = sections.find(s => s.id === BOARD_ID)!
const questions = bank as Question[]
const sectionOf = (q: Question) => sectionForPage(chapters, q.ch, q.page)?.sectionId ?? null

/** أرقام عربية لعدّاد أوراق أم ورق («أوراق أم ورق ٢ من ٧») */
const ar = (n: number) => n.toLocaleString('ar-SA')
const NUDGE_MS = 5000

type Beat =
  | { who: 'om'; text: string; mood?: OmMood; done?: () => void }
  | { who: 'card'; done?: () => void }
  | { who: 'mizlaj'; text: string; done?: () => void }

type Sheet = { kind: 'evidence'; id: string } | { kind: 'quiz'; qs: Question[] } | { kind: 'letter' } | { kind: 'drawer' } | { kind: 'papers' }

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Room1() {
  const s = story.use()
  const focus = s.focus
  const [beats, setBeats] = useState<Beat[]>([])
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [knocks, setKnocks] = useState(0)
  const [knockAnim, setKnockAnim] = useState(0)
  const [mizlajLine, setMizlajLine] = useState<string | null>(null)
  const [omBubble, setOmBubble] = useState(false)
  const [omShake, setOmShake] = useState(false)
  const [mizlajAlert, setMizlajAlert] = useState(false)
  const [lit, setLit] = useState(false)
  const chat = useRef(0)
  const started = useRef(false)
  const roomRef = useRef<HTMLDivElement>(null)
  const readerRef = useRef<HTMLDivElement>(null)

  const rec = s.door[CH] ?? emptyDoor()
  const doorOpen = s.doors.includes(CH)
  const beat = beats[0]
  const mizlajAwake = s.mizlajMet || knocks >= 2
  /** مِزلاج على القارئ حتى تُطق عليه طقتان (إلا إذا فُتح القارئ بـ«تركيز») */
  const covering = !focus && !s.mizlajMet && !s.focusSkip
  const readerFree = focus || !covering
  /** طرف الورقة يبقى حتى يُسحب */
  const tip = !focus && s.omMet && (s.mizlajMet || s.focusSkip) && !s.papers.includes(CH) && !beat
  const found = tents.concat(board).filter(x => s.evidence.includes(x.id)).length

  useEffect(() => setSound(s.sound), [s.sound])

  // الصوت بعد أول لمسة
  useEffect(() => {
    const once = () => arm()
    window.addEventListener('pointerdown', once, { once: true })
    return () => window.removeEventListener('pointerdown', once)
  }, [])

  // لقاء أم ورق الأول: تلقائي، لا يفوت
  useEffect(() => {
    if (focus || s.omMet || started.current) return
    started.current = true
    sfx.printer()
    setBeats([
      { who: 'om', text: OM.first[0] },
      { who: 'om', text: OM.first[1] },
      { who: 'card', done: () => patch(() => ({ card: true })) },
      { who: 'om', text: OM.afterCard },
      { who: 'om', text: OM.startTomorrow, done: () => patch(() => ({ omMet: true })) },
    ])
  }, [focus, s.omMet])

  // التنبيه البصري: اهتزاز وفقاعة 5 ثوانٍ، وطرف الورقة يبقى
  useEffect(() => {
    if (!tip) return
    setOmBubble(true)
    setOmShake(true)
    sfx.printer()
    vibrate(40)
    const t1 = setTimeout(() => setOmBubble(false), NUDGE_MS)
    const t2 = setTimeout(() => setOmShake(false), 1300)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [tip])

  // مِزلاج بعد رسوبين متتاليين: يتمايل مع «خخخ» وفقاعة 5 ثوانٍ
  const needsHint = !focus && !doorOpen && rec.fails >= MIZLAJ_AFTER && !!hintSection(rec)
  useEffect(() => {
    if (!needsHint) return
    setMizlajAlert(true)
    sfx.creak()
    vibrate([30, 80, 30])
    const t = setTimeout(() => setMizlajAlert(false), NUDGE_MS)
    return () => clearTimeout(t)
  }, [needsHint, rec.fails])

  // ───────── الحوار: كل سطر يُتخطى بلمسة ─────────

  const advance = () => {
    if (!beat) return
    if (beat.who === 'card') sfx.click()
    else sfx.tear()
    beat.done?.()
    setBeats(b => b.slice(1))
  }
  const skipAll = () => {
    beats.forEach(b => b.done?.())
    setBeats([])
  }
  const say = (...bs: Beat[]) => setBeats(b => [...b, ...bs])

  const pullPaper = () => {
    if (!tip) return
    setOmBubble(false)
    say({ who: 'om', text: OM.rooms[CH - 1], done: () => patch(st => ({ papers: addUnique(st.papers, CH) })) })
  }

  const tapOm = () => {
    if (beat) return advance()
    if (tip) return pullPaper()
    // لا ورقة جديدة: أوراقها المحفوظة
    setOmShake(true)
    setTimeout(() => setOmShake(false), 700)
    setSheet({ kind: 'papers' })
  }

  const knock = () => {
    if (beat) return advance()
    sfx.knock()
    vibrate([25, 60, 25])
    setKnockAnim(k => k + 1)
    if (!mizlajAwake) {
      if (knocks === 0) {
        setKnocks(1)
        setMizlajLine(MIZLAJ.knock1)
      } else {
        setKnocks(2)
        setMizlajLine(null)
        say(
          { who: 'mizlaj', text: MIZLAJ.first[0] },
          { who: 'mizlaj', text: MIZLAJ.first[1], done: () => { sfx.creak(); patch(() => ({ mizlajMet: true })) } },
        )
      }
      return
    }
    const id = needsHint ? hintSection(rec) : null
    if (id) {
      const sec = sections.find(x => x.id === id)
      setMizlajAlert(false)
      say({ who: 'mizlaj', text: MIZLAJ.hint(sec ? sec.title : id), done: () => openEvidence(id) })
      return
    }
    say({ who: 'mizlaj', text: MIZLAJ.chats[chat.current++ % MIZLAJ.chats.length] })
  }

  /** «تركيز» يخفي الشخصيات؛ قبل اللقاء الأول تُمنح البطاقة ويُفتح القارئ مباشرة */
  const toggleFocus = () => {
    const on = !focus
    if (on) {
      // اللقاء لم يكتمل فلا يُحسب، ويعود حين يُطفأ التركيز
      setBeats([])
      started.current = false
    }
    patch(st => ({ focus: on, ...(on && !st.card ? { card: true, focusSkip: true } : {}) }))
  }

  // ───────── الأدلة والباب ─────────

  const openEvidence = (id: string) => {
    sfx.click()
    patch(st => ({ evidence: addUnique(st.evidence, id) }))
    setSheet({ kind: 'evidence', id })
  }

  const toReader = () => {
    if (!s.card) return
    if (!readerFree) {
      setMizlajLine(knocks ? MIZLAJ.knock1 : MIZLAJ.asleep)
      vibrate(20)
      return
    }
    sfx.click()
    setSheet({ kind: 'quiz', qs: pickDoor(questions, CH) })
  }

  const doorDone = (results: Result[]) => {
    const { rec: next, passed } = recordDoor(rec, results)
    const firstFail = !passed && !next.failShown && !focus
    patch(st => ({
      door: { ...st.door, [CH]: { ...next, failShown: next.failShown || firstFail } },
      doors: passed ? addUnique(st.doors, CH) : st.doors,
    }))
    setSheet(null)
    if (passed) {
      sfx.door()
      if (!focus) say({ who: 'om', text: OM.doorOpen, mood: 'proud' }, { who: 'mizlaj', text: MIZLAJ.doorOpen })
    } else if (firstFail) say({ who: 'om', text: OM.firstFail, mood: 'doubt' })
  }

  // ───────── البطاقة: سحب للقارئ، أو نقرة ─────────

  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  /** النقرة التي يطلقها المتصفح بعد السحب لا تُحسب */
  const dragged = useRef(false)
  const [cardXY, setCardXY] = useState<[number, number] | null>(null)
  const overReader = (el: Element) => {
    const a = el.getBoundingClientRect()
    const r = readerRef.current?.getBoundingClientRect()
    return !!r && a.right > r.left && a.left < r.right && a.bottom > r.top && a.top < r.bottom
  }
  const cardDown = (e: RPointerEvent<HTMLButtonElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const cardMove = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const x = e.clientX - d.x
    const y = e.clientY - d.y
    if (Math.hypot(x, y) > 6) d.moved = true
    if (d.moved) setCardXY([x, y])
  }
  const cardUp = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    drag.current = null
    dragged.current = !!d?.moved
    const hit = d?.moved && overReader(e.currentTarget)
    setCardXY(null)
    if (hit) toReader()
  }
  const cardClick = () => {
    // النقر بديل السحب؛ السحب يمر عبر cardUp
    if (dragged.current) {
      dragged.current = false
      return
    }
    toReader()
  }

  // ───────── الكشاف ─────────

  const torch = (e: RPointerEvent) => {
    const el = roomRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--x', `${e.clientX - r.left}px`)
    el.style.setProperty('--y', `${e.clientY - r.top}px`)
  }

  const goal = !s.card
    ? 'استلمي بطاقتك من أم ورق'
    : !readerFree
      ? MIZLAJ.knockHint
      : doorOpen
        ? 'انفتح الباب'
        : 'اسحبي البطاقة إلى قارئ الباب'

  const rank = RANKS[rankOf(s.doors)]
  const quizSheet = sheet?.kind === 'quiz' ? sheet : null
  const evidenceSec = sheet?.kind === 'evidence' ? sections.find(x => x.id === sheet.id) : null

  return (
    <ChaptersContext.Provider value={chapters}>
      <div className={`story ${lit ? 'lit' : ''}`} ref={roomRef} onPointerDown={torch} onPointerMove={torch}>
        <header className="hud">
          <div className="hud-row">
            <Link className="hud-btn" to="/" aria-label="الخروج إلى الفهرس">→</Link>
            <div className="hud-title">
              <h1>الردهة والاستقبال</h1>
              <p className="hud-goal" aria-live="polite">{goal}</p>
            </div>
            <button type="button" className="hud-btn" aria-pressed={focus} onClick={toggleFocus}>
              تركيز
            </button>
            <button type="button" className="hud-btn" aria-pressed={s.sound} aria-label="الصوت" onClick={() => patch(st => ({ sound: !st.sound }))}>
              {s.sound ? '🔊' : '🔇'}
            </button>
          </div>
          <div className="hud-counters">
            <span>الأدلة {ar(found)} من {ar(sections.length)}</span>
            <span>{OM.counter} {ar(s.papers.length)} من {ar(7)}</span>
          </div>
        </header>

        {/* ───────── الجدار ───────── */}
        <section className="wall" aria-label="الجدار والباب">
          <div className="sign" aria-hidden="true">رَصين</div>
          <button type="button" className={`board ${s.evidence.includes(BOARD_ID) ? 'seen' : ''}`} onClick={() => openEvidence(BOARD_ID)} aria-label={`لوحة المطلوبين: ${board.num} ${board.title}`}>
            <span className="board-title">المطلوبون</span>
            <span className="posters" aria-hidden="true">
              {Array.from({ length: 13 }, (_, i) => <span key={i} className="poster"><b>{i + 1}</b></span>)}
            </span>
          </button>
          <button type="button" className="switch" aria-pressed={lit} aria-label="مفتاح إنارة الغرفة" onClick={() => { sfx.click(); setLit(l => !l) }} />
          <div className={`doorway ${doorOpen ? 'open' : ''}`} aria-label={doorOpen ? 'الباب مفتوح' : 'الباب مقفل'} role="img">
            <p>المنطقة الثانية</p>
            <div className="leaf" />
            <span className="lamp" />
          </div>
          <div className={`reader ${doorOpen ? 'good' : ''}`} ref={readerRef} aria-label="قارئ الباب" role="img">
            <b>{doorOpen ? 'مفتوح' : 'مقفل'}</b>
            <i>بطاقة</i>
          </div>
          {!focus && (
            <div className={`mizlaj-spot ${covering ? 'covering' : 'beside'}`}>
              <button type="button" className="mizlaj-btn" onClick={knock} aria-label={mizlajAwake ? 'العم مِزلاج، اطرقي عليه' : 'العم مِزلاج نائم على القارئ، طقّي عليه'}>
                <Mizlaj awake={mizlajAwake} knock={knockAnim} sway={mizlajAlert} />
              </button>
              {covering && s.omMet && !beat && <span className="knock-hint">{MIZLAJ.knockHint}</span>}
              <p className="plaque">{MIZLAJ.plaque}</p>
            </div>
          )}
          {/* كلام مِزلاج */}
          {!focus && (beat?.who === 'mizlaj' || mizlajAlert || (covering && s.omMet && !beat)) && (
            <p className="speech" aria-live="polite">
              {beat?.who === 'mizlaj' ? beat.text : mizlajAlert ? MIZLAJ.nudge : mizlajLine ?? MIZLAJ.asleep}
            </p>
          )}
        </section>

        {/* ───────── الأرض: أرقام الأدلة ───────── */}
        <section className="floor" aria-label="الأدلة">
          {tents.map((sec, i) => (
            <button key={sec.id} type="button" className={`tent ${s.evidence.includes(sec.id) ? 'seen' : ''}`} onClick={() => openEvidence(sec.id)} aria-label={`دليل ${i + 1}: ${sec.num} ${sec.title}`}>
              <span aria-hidden="true">{i + 1}</span>
            </button>
          ))}
        </section>

        {/* ───────── مكتب الاستقبال ───────── */}
        <section className="counter" aria-label="مكتب الاستقبال">
          {!focus && (
            <div className="om-spot">
              {omBubble && <p className="om-bubble" role="status">{OM.nudge}</p>}
              <button type="button" className="om-btn" onClick={tapOm} aria-label={tip ? 'أم ورق: عندها ورقة لك، اسحبيها' : 'أم ورق'}>
                <OmWaraq scarf={SCARF.ground} shaking={omShake || beat?.who === 'om' || beat?.who === 'card'} tip={tip} mood={beat?.who === 'om' ? beat.mood : undefined} />
              </button>
              <p className="plaque">{OM.plaque}</p>
            </div>
          )}
          <div className="desk-objects">
            {s.card && (
              <button
                type="button"
                className={`id-card ${cardXY ? 'dragging' : ''}`}
                style={cardXY ? { transform: `translate(${cardXY[0]}px, ${cardXY[1]}px) rotate(${Math.max(-12, Math.min(12, cardXY[0] / 20))}deg)` } : undefined}
                onPointerDown={cardDown}
                onPointerMove={cardMove}
                onPointerUp={cardUp}
                onPointerCancel={() => { drag.current = null; setCardXY(null) }}
                onClick={cardClick}
                aria-label={`بطاقتك (${rank}): اسحبيها إلى القارئ أو انقريها`}
              >
                <IdCard rank={rank} />
              </button>
            )}
            <button type="button" className="envelope-btn" onClick={() => setSheet({ kind: 'letter' })} aria-label="الظرف">
              <svg viewBox="0 0 120 80" aria-hidden="true">
                <rect x="2" y="2" width="116" height="76" rx="5" fill="#E9DCAE" />
                <path d="M2 8l58 38 58-38" fill="none" stroke="#B98A4A" strokeWidth="4" />
                <circle cx="60" cy="44" r="10" fill="#AE3F2A" />
              </svg>
            </button>
            <button type="button" className="drawer-btn" onClick={() => setSheet({ kind: 'drawer' })}>
              {LOST_TITLE}
            </button>
          </div>

          {/* ورقة أم ورق تخرج من فتحتها */}
          {beat?.who === 'om' && <Printout key={beat.text} text={beat.text} onDone={advance} />}
          {beat?.who === 'card' && <CardOut rank={rank} onDone={advance} />}
        </section>

        <div className="dark" aria-hidden="true" />

        {/* أي لمسة تتخطى السطر الحالي */}
        {beat && (
          <div className="beat-layer">
            <button type="button" className="catcher" onClick={advance} aria-label="التالي" />
            <button type="button" className="skip-all" onClick={skipAll}>تخطّي الحوار</button>
          </div>
        )}
      </div>

      {evidenceSec && (
        <Modal label={`دليل: ${evidenceSec.title}`} onClose={() => setSheet(null)} className="modal-paper">
          <p className="evidence-tag">
            {evidenceSec.id === BOARD_ID ? 'لوحة المطلوبين' : `دليل ${tents.findIndex(x => x.id === evidenceSec.id) + 1}`}
          </p>
          <SectionView s={evidenceSec} />
          <button type="button" className="btn btn-torch btn-wide modal-close" onClick={() => setSheet(null)}>ارجعي للغرفة</button>
        </Modal>
      )}

      {quizSheet && (
        <Modal label="قارئ الباب" onClose={() => setSheet(null)} className="modal-term">
          <DoorQuiz
            questions={quizSheet.qs}
            sectionOf={sectionOf}
            showFirstWrong={!focus && !rec.wrongShown}
            onFirstWrong={() => patch(st => ({ door: { ...st.door, [CH]: { ...(st.door[CH] ?? emptyDoor()), wrongShown: true } } }))}
            onDone={doorDone}
            onWithdraw={() => setSheet(null)}
          />
        </Modal>
      )}

      {sheet?.kind === 'letter' && (
        <Modal label="الظرف" onClose={() => setSheet(null)} className="modal-letter">
          <Letter />
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أعيديه للظرف</button>
        </Modal>
      )}

      {sheet?.kind === 'drawer' && (
        <Modal label={LOST_TITLE} onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">{LOST_TITLE}</h2>
          <ol className="lost">
            {LOST.map((l, i) => {
              const open = i < s.doors.length
              const returned = i === LOST.length - 1 && s.doors.includes(7)
              return (
                <li key={i} className={open ? 'open' : 'locked'}>
                  {open ? (
                    <>
                      <span>{l.item}</span>
                      {l.note && <em>{l.note}</em>}
                      {returned && <span className="stamp">{LOST_RETURNED}</span>}
                    </>
                  ) : (
                    <span className="lost-locked">مقفل · يُفتح مع الباب {i + 1}</span>
                  )}
                </li>
              )
            })}
          </ol>
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي الدرج</button>
        </Modal>
      )}

      {sheet?.kind === 'papers' && (
        <Modal label={OM.counter} onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">{OM.counter} {ar(s.papers.length)} من {ar(7)}</h2>
          {s.papers.length ? (
            <ul className="papers">{[...s.papers].sort().map(n => <li key={n} className="paper-slip">{OM.rooms[n - 1]}</li>)}</ul>
          ) : (
            <p className="empty-note">لا أوراق بعد.</p>
          )}
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي</button>
        </Modal>
      )}
    </ChaptersContext.Provider>
  )
}

// ───────── الورقة المطبوعة: تُقطع بالسحب أو النقر ─────────

function Printout({ text, onDone }: { text: string; onDone: () => void }) {
  const [printed, setPrinted] = useState(reduced)
  const [rip, setRip] = useState(false)
  const start = useRef<[number, number] | null>(null)
  const finish = () => {
    if (!printed) return setPrinted(true)
    if (rip) return
    setRip(true)
    setTimeout(onDone, reduced() ? 0 : 320)
  }
  return (
    <button
      type="button"
      className={`printout ${printed ? 'printed' : ''} ${rip ? 'rip' : ''}`}
      onAnimationEnd={() => setPrinted(true)}
      onPointerDown={e => { start.current = [e.clientX, e.clientY] }}
      onPointerUp={e => {
        const st = start.current
        start.current = null
        if (st && Math.hypot(e.clientX - st[0], e.clientY - st[1]) > 50) { setPrinted(true); setRip(true); setTimeout(onDone, reduced() ? 0 : 320) }
      }}
      onClick={finish}
      aria-label={`ورقة من أم ورق: ${text}. انقري لقطعها`}
    >
      <span className="printout-text">{text}</span>
    </button>
  )
}

function CardOut({ rank, onDone }: { rank: string; onDone: () => void }) {
  const [pulled, setPulled] = useState(false)
  const pull = () => {
    if (pulled) return
    setPulled(true)
    setTimeout(onDone, reduced() ? 0 : 380)
  }
  return (
    <button type="button" className={`card-out ${pulled ? 'pulled' : ''}`} onClick={pull} onPointerUp={e => e.pointerType !== 'mouse' && pull()} aria-label="بطاقتك تخرج من أم ورق، اسحبيها">
      <IdCard rank={rank} />
      <span className="card-credit">{OM.cardCredit}</span>
    </button>
  )
}

function IdCard({ rank }: { rank: string }) {
  const color = rank === RANKS[0] ? '#3b8660' : rank === RANKS[1] ? '#3a6ca3' : '#8a6d1a'
  return (
    <svg viewBox="0 0 110 140" aria-hidden="true">
      <path d="M55 0v24" stroke="#1e5b74" strokeWidth="12" />
      <rect x="46" y="18" width="18" height="14" rx="3" fill="#b9c2bf" />
      <rect x="10" y="28" width="90" height="110" rx="9" fill="#eef0ec" />
      <path d="M10 37a9 9 0 0 1 9-9h72a9 9 0 0 1 9 9v17H10z" fill={color} />
      <text x="55" y="47" textAnchor="middle" fontSize="15" fontWeight="600" fill="#fff" fontFamily="Alexandria">{rank}</text>
      <circle cx="55" cy="79" r="13" fill="#9aa6a3" />
      <path d="M31 116c2-28 46-28 48 0z" fill="#9aa6a3" />
      <rect x="24" y="122" width="62" height="7" rx="2" fill="#55616a" />
    </svg>
  )
}


// غرفة فصل من القصة: كشاف، أدلة تغطي كل أقسام الفصل، بطاقة تُسحب للقارئ، وباب يُفتح بـ 4 من 5.
// الشخصيات حسب CHARACTERS.md: أم ورق في كل غرفة (شيلتها بلون الطابق)، ومِزلاج بجانب كل باب مقفل.
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import chapters from 'virtual:content'
import bank from '../../content/questions.json'
import { ChaptersContext } from '../components/Blocks'
import { SectionView } from '../components/SectionView'
import { sectionForPage } from '../lab/derive'
import type { Question } from '../lab/types'
import { Mizlaj, OmWaraq, SCARF, type OmMood } from './Characters'
import { DoorQuiz } from './DoorQuiz'
import { Letter } from './Intro'
import { emptyDoor, hintSection, MIZLAJ_AFTER, pickDoor, rankOf, recordDoor, type Result } from './logic'
import { Modal } from './Modal'
import { CardOut, IdCard, Printout, reduced, Shadow } from './pieces'
import { FLOOR_LABEL, ROOMS, zoneColor } from './rooms'
import { LOST, LOST_RETURNED, LOST_TITLE, MIZLAJ, NESYAN, OM, RANKS, ROOM_NAMES, SCENES } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { addUnique, patch, story } from './state'
import type { Hotspot } from './three/Scene3D'
import '../lab/lab.css'
import './story.css'

/** ثلاثي الأبعاد يُحمَّل عند الحاجة فقط */
const Scene3D = lazy(() => import('./three/Scene3D'))
/** الغرف التي لها نسخة ثلاثية الأبعاد */
export const ROOMS_3D = [1]
/** أقل من هذا (إطار في الثانية) يرجع تلقائيًا للنسخة الثنائية */
const MIN_FPS = 24

let webgl: boolean | null = null
export function hasWebGL() {
  if (webgl !== null) return webgl
  try {
    const c = document.createElement('canvas')
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    webgl = false
  }
  return webgl
}

const questions = bank as Question[]
const sectionOf = (q: Question) => sectionForPage(chapters, q.ch, q.page)?.sectionId ?? null
const allSections = chapters.flatMap(c => c.parts.flatMap(p => p.sections))

/** أرقام عربية لعدّادات القصة («أوراق أم ورق ٢ من ٧») */
export const ar = (n: number) => n.toLocaleString('ar-SA')
const NUDGE_MS = 5000

type Beat =
  | { who: 'om'; text: string; mood?: OmMood; done?: () => void }
  | { who: 'card'; done?: () => void }
  | { who: 'mizlaj'; text: string; done?: () => void }
  /** ورقة النسيان الناقصة */
  | { who: 'note'; text: string; done?: () => void }
  /** ظل النسيان يمر، يطفئ النور لحظة؛ ينتهي وحده */
  | { who: 'shadow'; at: 'wall' | 'om'; done?: () => void }

type Sheet = { kind: 'evidence'; id: string } | { kind: 'quiz'; qs: Question[] } | { kind: 'letter' } | { kind: 'drawer' } | { kind: 'papers' } | { kind: 'lift' }

/** مشهد قصير لكل فصل (خط القصة في CHARACTERS.md)؛ الفصل 1 مشهده لقاء أم ورق ومِزلاج، والفصل 7 مشهده الختام */
function sceneOf(ch: number): Beat[] {
  switch (ch) {
    case 2: return [{ who: 'shadow', at: 'wall' }, { who: 'note', text: NESYAN.note }]
    case 3: return SCENES[3].map(l => ({ who: l.who, text: l.text }))
    case 4: return [{ who: 'shadow', at: 'om' }, ...SCENES[4].map(l => ({ who: l.who, text: l.text, mood: 'doubt' as const }))]
    case 5: return [{ who: 'mizlaj', text: MIZLAJ.chats[1] }]
    case 6: return SCENES[6].map(l => ({ who: l.who, text: l.text }))
    default: return []
  }
}

/** الغرفة مفتوحة للقصة إذا فُتح باب الفصل الذي قبلها */
export const unlocked = (doors: readonly number[], ch: number) => ch === 1 || doors.includes(ch - 1)

export default function Room({ ch }: { ch: number }) {
  const def = ROOMS[ch - 1]
  const chapter = chapters.find(c => c.n === ch)!
  const sections = useMemo(() => chapter.parts.flatMap(p => p.sections), [chapter])
  const objectIds = def.objects.map(o => o.id)
  const tents = sections.filter(x => !objectIds.includes(x.id))
  const navigate = useNavigate()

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
  const sceneStarted = useRef(false)
  const roomRef = useRef<HTMLDivElement>(null)
  const readerRef = useRef<HTMLDivElement>(null)

  const rec = s.door[ch] ?? emptyDoor()
  const doorOpen = s.doors.includes(ch)
  const beat = beats[0]
  const mizlajAwake = s.mizlajMet || knocks >= 2
  /** لقاء مِزلاج الأول على قارئ الباب الأول: يغطيه حتى تُطق عليه طقتان (إلا إذا فُتح بـ«تركيز») */
  const covering = !focus && ch === 1 && !s.mizlajMet && !s.focusSkip
  const readerFree = focus || !covering
  const scene = useMemo(() => sceneOf(ch), [ch])
  const sceneDone = !scene.length || s.scenes.includes(ch)
  /** طرف ورقة الغرفة يبقى حتى يُسحب */
  const tip = !focus && s.omMet && (ch !== 1 || s.mizlajMet || s.focusSkip) && sceneDone && !s.papers.includes(ch) && !beat
  const found = sections.filter(x => s.evidence.includes(x.id)).length
  const next = ch < 7 ? ROOM_NAMES[ch] : null
  const can3d = ROOMS_3D.includes(ch) && hasWebGL()
  const use3d = can3d && !s.light && !s.weak3d
  const fpsReports = useRef(0)
  /** أول قراءة تشمل التحميل؛ نحكم من الثانية */
  const onFps = (fps: number) => {
    if (++fpsReports.current < 2 || fps >= MIN_FPS) return
    patch(() => ({ weak3d: true }))
  }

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

  // مشهد الغرفة: مرة واحدة عند أول دخول
  useEffect(() => {
    if (focus || !s.omMet || sceneDone || beat || sceneStarted.current) return
    sceneStarted.current = true
    const bs = scene.map((b, i) => (i === scene.length - 1 ? { ...b, done: () => patch(st => ({ scenes: addUnique(st.scenes, ch) })) } : b))
    setBeats(bs)
  }, [focus, s.omMet, sceneDone, beat, scene, ch])

  // ظل النسيان ينتهي وحده
  useEffect(() => {
    if (beat?.who !== 'shadow') return
    const t = setTimeout(() => advance(), reduced() ? 500 : 1900)
    return () => clearTimeout(t)
  })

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

  function advance() {
    if (!beat) return
    if (beat.who === 'card') sfx.click()
    else if (beat.who !== 'shadow') sfx.tear()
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
    say({ who: 'om', text: OM.rooms[ch - 1], done: () => patch(st => ({ papers: addUnique(st.papers, ch) })) })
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
      const sec = allSections.find(x => x.id === id)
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
      // الحوار الجاري لم يكتمل فلا يُحسب، ويعود حين يُطفأ التركيز
      setBeats([])
      started.current = false
      sceneStarted.current = false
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
    setSheet({ kind: 'quiz', qs: pickDoor(questions, ch) })
  }

  const doorDone = (results: Result[]) => {
    const { rec: nextRec, passed } = recordDoor(rec, results)
    const firstFail = !passed && !nextRec.failShown && !focus
    patch(st => ({
      door: { ...st.door, [ch]: { ...nextRec, failShown: nextRec.failShown || firstFail } },
      doors: passed ? addUnique(st.doors, ch) : st.doors,
    }))
    setSheet(null)
    if (passed) {
      sfx.door()
      if (!focus) say({ who: 'om', text: OM.doorOpen, mood: 'proud' }, { who: 'mizlaj', text: MIZLAJ.doorOpen })
    } else if (firstFail) say({ who: 'om', text: OM.firstFail, mood: 'doubt' })
  }

  const goNext = () => {
    sfx.click()
    navigate(ch < 7 ? `/story/${ch + 1}` : '/story/end')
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
        ? ch < 7 ? `انفتح الباب: ادخلي ${next}` : 'انفتح الباب الأخير'
        : 'اسحبي البطاقة إلى قارئ الباب'

  const rank = RANKS[rankOf(s.doors)]
  const quizSheet = sheet?.kind === 'quiz' ? sheet : null
  const evidenceSec = sheet?.kind === 'evidence' ? allSections.find(x => x.id === sheet.id) : null
  const evidenceLabel = (id: string) => {
    const o = def.objects.find(x => x.id === id)
    if (o) return o.tag
    const i = tents.findIndex(x => x.id === id)
    return i >= 0 ? `دليل ${i + 1}` : 'دليل'
  }
  const shadowAt = beat?.who === 'shadow' ? beat.at : null

  // ما يُفتح في ثلاثي الأبعاد: نفس أفعال النسخة الثنائية
  const hotspots: Hotspot[] = [
    ...def.objects.map(o => ({ id: o.id, kind: 'object' as const, label: o.tag, seen: s.evidence.includes(o.id) })),
    ...tents.map((t, i) => ({ id: t.id, kind: 'tent' as const, label: `دليل ${i + 1}`, seen: s.evidence.includes(t.id) })),
    { id: 'door', kind: 'door', label: doorOpen ? (next ? `ادخلي ${next}` : 'الباب الأخير') : 'الباب المقفل' },
    { id: 'reader', kind: 'reader', label: 'قارئ الباب' },
    ...(!focus ? [{ id: 'mizlaj', kind: 'mizlaj' as const, label: 'العم مِزلاج' }] : []),
    { id: 'lift', kind: 'lift', label: 'المصعد' },
  ]
  const pick = (h: Hotspot) => {
    if (beat) return advance()
    if (h.kind === 'object' || h.kind === 'tent') openEvidence(h.id)
    else if (h.kind === 'door') (doorOpen ? goNext() : toReader())
    else if (h.kind === 'reader') toReader()
    else if (h.kind === 'mizlaj') knock()
    else setSheet({ kind: 'lift' })
  }

  return (
    <ChaptersContext.Provider value={chapters}>
      <div
        className={`story ${lit ? 'lit' : ''} ${shadowAt ? 'dim' : ''} ${use3d ? 'is3d' : ''}`}
        ref={roomRef}
        onPointerDown={torch}
        onPointerMove={torch}
        style={{ ['--zone' as string]: zoneColor(def) }}
      >
        <header className="hud">
          <div className="hud-row">
            <Link className="hud-btn" to="/" aria-label="الخروج إلى الفهرس">→</Link>
            <div className="hud-title">
              <h1>{ROOM_NAMES[ch - 1]}</h1>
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
            <button type="button" className="lift-btn" onClick={() => setSheet({ kind: 'lift' })} aria-label={`المصعد: الطابق ${FLOOR_LABEL[def.floor]}، الفصل ${ch}`}>
              المصعد · ف{ar(ch)}
            </button>
            {can3d && (
              <button
                type="button"
                className="lift-btn view-btn"
                aria-pressed={!use3d}
                onClick={() => patch(() => (use3d ? { light: true } : { light: false, weak3d: false }))}
              >
                {use3d ? 'نسخة خفيفة' : 'ثلاثي الأبعاد'}
              </button>
            )}
            <span className="counts">
              <span>الأدلة {ar(found)} من {ar(sections.length)}</span>
              <span>{OM.counter} {ar(s.papers.length)} من {ar(7)}</span>
            </span>
          </div>
        </header>

        {/* ───────── الجدار: ثلاثي الأبعاد، أو ثنائي ───────── */}
        {use3d && (
          <section className="wall wall3d" aria-label="الغرفة" ref={readerRef as never}>
            <Suspense fallback={<p className="loading">تُضاء الغرفة…</p>}>
              <Scene3D
                size={def.size}
                lShape={!!def.lShape}
                zone={zoneColor(def)}
                hotspots={hotspots}
                doorOpen={doorOpen}
                covering={covering}
                mizlajAwake={mizlajAwake}
                lit={lit}
                onPick={pick}
                onFps={onFps}
              />
            </Suspense>
            <ul className="sr-only">
              {hotspots.filter(h => h.kind !== 'tent').map(h => (
                <li key={h.id}><button type="button" onClick={() => pick(h)}>{h.label}</button></li>
              ))}
            </ul>
            <button type="button" className="switch" aria-pressed={lit} aria-label="مفتاح إنارة الغرفة" onClick={() => { sfx.click(); setLit(l => !l) }} />
            {shadowAt === 'wall' && <Shadow className="pass-wall" />}
            {!focus && (beat?.who === 'mizlaj' || mizlajAlert || (covering && s.omMet && !beat)) && (
              <p className="speech" aria-live="polite">
                {beat?.who === 'mizlaj' ? beat.text : mizlajAlert ? MIZLAJ.nudge : mizlajLine ?? MIZLAJ.asleep}
              </p>
            )}
            {!focus && !covering && !mizlajAwake && !beat && mizlajLine && <p className="speech" aria-live="polite">{mizlajLine}</p>}
          </section>
        )}
        {!use3d && (
        <section className="wall" aria-label="الجدار والباب">
          <div className="sign" aria-hidden="true">رَصين</div>
          <div className={`wall-objects ${ch === 2 ? 'tri' : ''} n${def.objects.length}`}>
            {def.objects.map(o => {
              const sec = allSections.find(x => x.id === o.id)!
              const seen = s.evidence.includes(o.id)
              return (
                <button key={o.id} type="button" className={`obj ${seen ? 'seen' : ''}`} onClick={() => openEvidence(o.id)} aria-label={`${o.tag}: ${sec.num} ${sec.title}`}>
                  <span className="obj-art">{o.art(seen)}</span>
                  <span className="tag">{o.tag}</span>
                </button>
              )
            })}
          </div>
          <button type="button" className="switch" aria-pressed={lit} aria-label="مفتاح إنارة الغرفة" onClick={() => { sfx.click(); setLit(l => !l) }} />
          {doorOpen ? (
            <button type="button" className="doorway open" onClick={goNext} aria-label={next ? `الباب مفتوح: ادخلي ${next}` : 'الباب الأخير مفتوح'}>
              <span className="door-next">{next ?? 'النسيان'}</span>
              <span className="leaf" />
              <span className="lamp" />
            </button>
          ) : (
            <div className="doorway" aria-label="الباب مقفل" role="img">
              <span className="door-next">{next ?? ''}</span>
              <span className="leaf" />
              <span className="lamp" />
            </div>
          )}
          <div className={`reader ${doorOpen ? 'good' : ''}`} ref={readerRef} aria-label="قارئ الباب" role="img">
            <b>{doorOpen ? 'مفتوح' : 'مقفل'}</b>
            <i>بطاقة</i>
          </div>
          {!focus && (
            <div className={`mizlaj-spot ${covering ? 'covering' : 'beside'}`}>
              <button type="button" className="mizlaj-btn" onClick={knock} aria-label={mizlajAwake ? 'العم مِزلاج، اطرقي عليه' : 'العم مِزلاج نائم، طقّي عليه'}>
                <Mizlaj awake={mizlajAwake} knock={knockAnim} sway={mizlajAlert} />
              </button>
              {!mizlajAwake && s.omMet && !beat && <span className="knock-hint">{MIZLAJ.knockHint}</span>}
              <p className="plaque">{MIZLAJ.plaque}</p>
            </div>
          )}
          {shadowAt === 'wall' && <Shadow className="pass-wall" />}
          {/* كلام مِزلاج */}
          {!focus && (beat?.who === 'mizlaj' || mizlajAlert || (covering && s.omMet && !beat)) && (
            <p className="speech" aria-live="polite">
              {beat?.who === 'mizlaj' ? beat.text : mizlajAlert ? MIZLAJ.nudge : mizlajLine ?? MIZLAJ.asleep}
            </p>
          )}
          {!focus && !covering && !mizlajAwake && !beat && mizlajLine && <p className="speech" aria-live="polite">{mizlajLine}</p>}
        </section>
        )}

        {/* ───────── الأرض: أرقام الأدلة ───────── */}
        <section className="floor" aria-label="الأدلة">
          {tents.map((sec, i) => (
            <button key={sec.id} type="button" className={`tent ${s.evidence.includes(sec.id) ? 'seen' : ''}`} onClick={() => openEvidence(sec.id)} aria-label={`دليل ${i + 1}: ${sec.num} ${sec.title}`}>
              <span aria-hidden="true">{i + 1}</span>
            </button>
          ))}
        </section>

        {/* ───────── المكتب ───────── */}
        <section className="counter" aria-label="المكتب">
          {!focus && (
            <div className="om-spot">
              {omBubble && <p className="om-bubble" role="status">{OM.nudge}</p>}
              {shadowAt === 'om' && <Shadow className="near-om" />}
              <button type="button" className="om-btn" onClick={tapOm} aria-label={tip ? 'أم ورق: عندها ورقة لك، اسحبيها' : 'أم ورق'}>
                <OmWaraq
                  scarf={SCARF[def.floor]}
                  shaking={omShake || beat?.who === 'om' || beat?.who === 'card'}
                  tip={tip}
                  mood={beat?.who === 'om' ? beat.mood : shadowAt === 'om' ? 'doubt' : undefined}
                />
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

          {/* الورق يخرج من فتحة أم ورق */}
          {beat?.who === 'om' && <Printout key={beat.text} text={beat.text} onDone={advance} />}
          {beat?.who === 'note' && <Printout key={beat.text} text={beat.text} onDone={advance} className="note-paper" label="ورقة ناقصة تركها النسيان" />}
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
          <p className="evidence-tag">{evidenceLabel(evidenceSec.id)}</p>
          <SectionView s={evidenceSec} />
          <button type="button" className="btn btn-torch btn-wide modal-close" onClick={() => setSheet(null)}>ارجعي للغرفة</button>
        </Modal>
      )}

      {quizSheet && (
        <Modal label="قارئ الباب" onClose={() => setSheet(null)} className="modal-term">
          <DoorQuiz
            questions={quizSheet.qs}
            sectionOf={sectionOf}
            passText={`${rankOf(addUnique(s.doors, ch)) > rankOf(s.doors) ? 'ترقّت بطاقتك' : 'بطاقتك مقبولة'}${next ? `، وتقدرين تدخلين ${next}.` : '.'}`}
            showFirstWrong={!focus && !rec.wrongShown}
            onFirstWrong={() => patch(st => ({ door: { ...st.door, [ch]: { ...(st.door[ch] ?? emptyDoor()), wrongShown: true } } }))}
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
          <LostDrawer doors={s.doors} />
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي الدرج</button>
        </Modal>
      )}

      {sheet?.kind === 'papers' && (
        <Modal label={OM.counter} onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">{OM.counter} {ar(s.papers.length)} من {ar(7)}</h2>
          {s.papers.length ? (
            <ul className="papers">{[...s.papers].sort((a, b) => a - b).map(n => <li key={n} className="paper-slip">{OM.rooms[n - 1]}</li>)}</ul>
          ) : (
            <p className="empty-note">لا أوراق بعد.</p>
          )}
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي</button>
        </Modal>
      )}

      {sheet?.kind === 'lift' && (
        <Modal label="المصعد" onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">المصعد</h2>
          <ol className="lift">
            {ROOMS.map(r => {
              const open = unlocked(s.doors, r.ch)
              const here = r.ch === ch
              return (
                <li key={r.ch}>
                  {open && !here ? (
                    <Link to={`/story/${r.ch}`} onClick={() => setSheet(null)} className="lift-row">
                      <span className="lift-n" style={{ background: zoneColor(r) }}>{ar(r.ch)}</span>
                      <span>{ROOM_NAMES[r.ch - 1]}<small>الطابق {FLOOR_LABEL[r.floor]}{s.doors.includes(r.ch) ? ' · بابها مفتوح' : ''}</small></span>
                    </Link>
                  ) : (
                    <span className={`lift-row ${here ? 'here' : 'locked'}`} aria-current={here ? 'location' : undefined}>
                      <span className="lift-n" style={{ background: open ? zoneColor(r) : '#3a4549' }}>{ar(r.ch)}</span>
                      <span>{ROOM_NAMES[r.ch - 1]}<small>{here ? 'أنتِ هنا' : `مقفلة · افتحي باب الفصل ${ar(r.ch - 1)}`}</small></span>
                    </span>
                  )}
                </li>
              )
            })}
            <li>
              <Link to="/lab" className="lift-row">
                <span className="lift-n" style={{ background: '#F08A72' }}>؟</span>
                <span>غرفة التحقيق<small>الطابق الأول · مفتوحة دائمًا</small></span>
              </Link>
            </li>
          </ol>
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي</button>
        </Modal>
      )}
    </ChaptersContext.Provider>
  )
}

export function LostDrawer({ doors }: { doors: readonly number[] }) {
  return (
    <>
      <h2 className="drawer-h">{LOST_TITLE}</h2>
      <ol className="lost">
        {LOST.map((l, i) => {
          const open = i < doors.length
          const returned = i === LOST.length - 1 && doors.includes(7)
          return (
            <li key={i} className={open ? 'open' : 'locked'}>
              {open ? (
                <>
                  <span>{l.item}</span>
                  {l.note && <em>{l.note}</em>}
                  {returned && <span className="stamp">{LOST_RETURNED}</span>}
                </>
              ) : (
                <span className="lost-locked">مقفل · يُفتح مع الباب {ar(i + 1)}</span>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}

// منطق غرفة القصة، مشترك بين النسخة الثنائية (Room) وثلاثية الأبعاد (World3D):
// الحوار، لقاءات الشخصيات، الأدلة، الباب. التقدم نفسه في النسختين.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import chapters from 'virtual:content'
import bank from '../../content/questions.json'
import { sectionForPage } from '../lab/derive'
import { splitBank, type BankEntry, type Question } from '../lab/types'
import type { OmMood } from './Characters'
import { emptyDoor, hintSection, MIZLAJ_AFTER, pickDoor, rankOf, recordDoor, type Result } from './logic'
import { reduced } from './pieces'
import { ROOMS } from './rooms'
import { MIZLAJ, NESYAN, OM, RANKS, ROOM_NAMES, SCENES } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { addUnique, patch, story } from './state'

const { questions, caseParts } = splitBank(bank as BankEntry[])
export const sectionOf = (q: Question) => sectionForPage(chapters, q.ch, q.page)?.sectionId ?? null
export const allSections = chapters.flatMap(c => c.parts.flatMap(p => p.sections))

/** أرقام عربية لعدّادات القصة («أوراق أم ورق ٢ من ٧») */
export const ar = (n: number) => n.toLocaleString('ar-SA')
const NUDGE_MS = 5000

export type Beat =
  | { who: 'om'; text: string; mood?: OmMood; done?: () => void; paper?: boolean }
  | { who: 'card'; done?: () => void }
  | { who: 'mizlaj'; text: string; done?: () => void }
  /** ورقة النسيان الناقصة */
  | { who: 'note'; text: string; done?: () => void }
  /** ظل النسيان يمر، يطفئ النور لحظة؛ ينتهي وحده */
  | { who: 'shadow'; at: 'wall' | 'om'; done?: () => void }

export type Sheet = { kind: 'evidence'; id: string } | { kind: 'quiz'; qs: Question[] } | { kind: 'phone' } | { kind: 'drawer' } | { kind: 'papers' } | { kind: 'lift' }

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

/** ready: المستخدمة في الغرفة فعلًا (في ثلاثي الأبعاد: وصلت الردهة). قبلها لا لقاء ولا مشهد */
export function useRoom(ch: number, { ready = true }: { ready?: boolean } = {}) {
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
  const catcherRef = useRef<HTMLButtonElement>(null)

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
  const tip = ready && !focus && s.omMet && (ch !== 1 || s.mizlajMet || s.focusSkip) && sceneDone && !s.papers.includes(ch) && !beat
  const found = sections.filter(x => s.evidence.includes(x.id)).length
  const next = ch < 7 ? ROOM_NAMES[ch] : null

  useEffect(() => setSound(s.sound), [s.sound])

  // الصوت بعد أول لمسة
  useEffect(() => {
    const once = () => {
      arm()
      window.removeEventListener('pointerdown', once)
      window.removeEventListener('keydown', once)
    }
    window.addEventListener('pointerdown', once)
    window.addEventListener('keydown', once)
    return () => {
      window.removeEventListener('pointerdown', once)
      window.removeEventListener('keydown', once)
    }
  }, [])

  // لقاء أم ورق الأول: تلقائي، لا يفوت
  useEffect(() => {
    if (!ready || focus || s.omMet || started.current) return
    started.current = true
    sfx.printer()
    setBeats([
      { who: 'om', text: OM.first[0] },
      { who: 'om', text: OM.first[1] },
      { who: 'card', done: () => patch(() => ({ card: true })) },
      { who: 'om', text: OM.afterCard },
      { who: 'om', text: OM.startTomorrow, done: () => patch(() => ({ omMet: true })) },
    ])
  }, [ready, focus, s.omMet])

  // مشهد الغرفة: مرة واحدة عند أول دخول
  useEffect(() => {
    if (!ready || focus || !s.omMet || sceneDone || beat || sceneStarted.current) return
    sceneStarted.current = true
    const bs = scene.map((b, i) => (i === scene.length - 1 ? { ...b, done: () => patch(st => ({ scenes: addUnique(st.scenes, ch) })) } : b))
    setBeats(bs)
  }, [ready, focus, s.omMet, sceneDone, beat, scene, ch])

  // لوحة المفاتيح: الحوار يأخذ التركيز، وEnter يتخطى السطر
  const speaking = !!beat
  useEffect(() => {
    if (speaking) catcherRef.current?.focus({ preventScroll: true })
  }, [speaking])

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

  // لمسة تبدأ الحوار قد يتبعها «نقر» تلقائي من المتصفح يقع على طبقة الحوار: لا يُحسب
  const beatAt = useRef(0)
  useEffect(() => { beatAt.current = performance.now() }, [beat])
  const tapAdvance = () => {
    if (performance.now() - beatAt.current < 250) return
    advance()
  }

  const pullPaper = () => {
    if (!tip) return
    setOmBubble(false)
    say({ who: 'om', text: OM.rooms[ch - 1], paper: true, done: () => patch(st => ({ papers: addUnique(st.papers, ch) })) })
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
    const qs = pickDoor(questions, ch, Math.random, { caseParts, avoid: new Set(rec.last ?? []) })
    patch(st => ({ door: { ...st.door, [ch]: { ...(st.door[ch] ?? emptyDoor()), last: qs.map(q => q.id) } } }))
    setSheet({ kind: 'quiz', qs })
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
      // انتقال تلقائي إلى مدخل الفصل التالي (أو الختام) بعد سطر الفتح؛ ما بقي من الحوار يُحفظ (الأوراق والمشاهد) ولا ينتظر
      beats.forEach(b => b.done?.())
      if (!focus) setBeats([{ who: 'om', text: OM.doorOpen, mood: 'proud', done: goNext }])
      else { setBeats([]); goNext() }
    } else if (firstFail) say({ who: 'om', text: OM.firstFail, mood: 'doubt' })
    return { passed, hint: passed ? null : hintSection(nextRec) }
  }

  function goNext() {
    sfx.click()
    navigate(ch < 7 ? `/story/${ch + 1}` : '/story/end')
  }

  const goal = !s.card
    ? 'استلمي بطاقتك من أم ورق'
    : !readerFree
      ? MIZLAJ.knockHint
      : doorOpen
        ? ch < 7 ? `انفتح الباب: ادخلي ${next}` : 'انفتح الباب الأخير'
        : 'اسحبي البطاقة إلى قارئ الباب'

  const rank = RANKS[rankOf(s.doors)]
  const shadowAt = beat?.who === 'shadow' ? beat.at : null
  const evidenceLabel = (id: string) => {
    const o = def.objects.find(x => x.id === id)
    if (o) return o.tag
    const i = tents.findIndex(x => x.id === id)
    return i >= 0 ? `دليل ${i + 1}` : 'دليل'
  }
  const passText = `${rankOf(addUnique(s.doors, ch)) > rankOf(s.doors) ? 'ترقّت بطاقتك' : 'بطاقتك مقبولة'}${next ? `، وتقدرين تدخلين ${next}.` : '.'}`

  return {
    ch, def, sections, tents, s, focus, beats, beat, sheet, setSheet, knocks, knockAnim, mizlajLine, omBubble, omShake, mizlajAlert,
    lit, setLit, catcherRef, rec, doorOpen, mizlajAwake, covering, readerFree, tip, found, next, needsHint, goal, rank, shadowAt,
    evidenceLabel, passText, advance, tapAdvance, skipAll, say, pullPaper, tapOm, knock, toggleFocus, openEvidence, toReader, doorDone, goNext,
    onFirstWrong: () => patch(st => ({ door: { ...st.door, [ch]: { ...(st.door[ch] ?? emptyDoor()), wrongShown: true } } })),
  }
}

export type RoomState = ReturnType<typeof useRoom>

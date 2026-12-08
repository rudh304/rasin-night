// رَصين ثلاثي الأبعاد (CHANGES-4): الطابق الأرضي من البوابة إلى باب الفصل الأول، على نموذج Blender.
// الشاشة نظيفة (§4): المشهد، وتعليمة صغيرة أعلى الوسط، ونقطة قائمة ☰. الكلام ترجمة سينمائية أسفل الشاشة (§7).
// المحرك (src/rasin3d/real.ts) three.js مباشرة ولا يعيد رسم React في كل إطار.
// المنطق كله في useRoom، مشترك مع النسخة الخفيفة، والتقدم نفسه بينهما.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import chapters from 'virtual:content'
import { ChaptersContext } from '../components/Blocks'
import { HOTS, RealEngine, areaAt, type Area, type RealState } from '../rasin3d/real'
import { cardTap } from './cardTap'
import { Modal } from './Modal'
import { PhoneReal } from './PhoneReal'
import { IdCard, reduced } from './pieces'
import { RoomSheets } from './RoomSheets'
import { StoryMenu } from './StoryMenu'
import { Subtitle } from './Subtitle'
import { GUIDE, MIZLAJ, OM, PHONE } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { patch, story } from './state'
import { ar, useRoom } from './useRoom'
import './story.css'
import './world3d.css'

/** أسماء ما يُلمس، تظهر صغيرة تحته (أماكن في رَصين، لا محتوى) */
const NAMES: Record<string, string> = {
  phone: 'الجوال', om: 'أم ورق', mizlaj: 'العم مِزلاج', reader: 'قارئ الباب', door: 'الباب',
  's-1.1': 'لوحة الإرشاد', 's-1.2': 'شاشات الاستقبال', 's-1.3': 'نافذة غرفة التحكم', 's-1.4': 'البوابات الدوارة',
  's-1.5': 'ملف على المكتب', 's-1.6': 'جهاز الأشعة', 's-1.7': 'كاميرا المراقبة', 's-1.8': 'بوابة كشف المعادن',
  's-1.9': 'نافذة التحكم', 's-1.10': 'لوحة المطلوبين',
}
const OM_AT = HOTS.find(h => h.id === 'om')!.at
const LOBBY_START: [number, number, number] = [43.6, 33.6, Math.PI / 2 * -1]
const GATE_START: [number, number, number] = [43, 63, 0]
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

export default function World3D() {
  const s = story.use()
  const r = useRoom(1, { ready: s.arrived })
  const { beat, sheet, covering, mizlajAwake, mizlajAlert, mizlajLine, omBubble, omShake, doorOpen, sections, found, advance, skipAll, tapOm, knock, openEvidence, toReader, goNext, knockAnim, rank } = r
  const navigate = useNavigate()

  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLParagraphElement>(null)
  const stick = useRef<HTMLDivElement>(null)
  const engine = useRef<RealEngine | null>(null)
  const still = useMemo(reduced, [])
  const [loaded, setLoaded] = useState(false)
  const [area, setArea] = useState<Area>(() => (s.pos ? areaAt(s.pos[0], s.pos[1]) : 'outside'))
  const [focusId, setFocusId] = useState<string | null>(null)
  const [looked, setLooked] = useState(false)
  const [walkedFar, setWalkedFar] = useState(false)
  const [title, setTitle] = useState(!s.arrived)
  const [menu, setMenu] = useState(false)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const [notebook, setNotebook] = useState(false)
  const [knockBusy, setKnockBusy] = useState(false)

  const ringing = !s.phone && (area === 'security' || area === 'lobby')
  const order = useMemo(() => sections.map(x => x.id), [sections])
  const unseen = order.filter(id => !s.evidence.includes(id))
  const glow = s.card && !beat ? unseen[0] ?? null : null
  const hidden = useMemo(() => new Set([
    ...(s.phone ? ['phone'] : []),
    ...(s.card ? [] : ['reader', 'door', ...order]),
  ]), [s.phone, s.card, order])

  const state: RealState = {
    covering,
    mizlajAwake,
    mizlajBusy: mizlajAlert || knockBusy,
    omBusy: beat?.who === 'om' || beat?.who === 'card' || omShake,
    ringing,
    phoneTaken: s.phone,
    glow,
    hidden,
  }
  const stateRef = useRef(state)
  stateRef.current = state

  // ───────── التعليمة: سطر واحد، تظهر حين يلزم وتختفي بعد تنفيذها ─────────
  const z = s.pos?.[1] ?? GATE_START[1]
  let guide = ''
  if (!s.arrived) {
    if (area === 'outside' && z > 59.4) guide = !looked ? (touch ? GUIDE.look : 'اسحبي أو انقري لتنظري حولك') : !walkedFar ? (touch ? GUIDE.walk : 'امشي بالأسهم أو WASD') : GUIDE.entrance
    else if (area === 'outside') guide = GUIDE.entrance
    else if (ringing && area === 'security') guide = GUIDE.ring
    else if (s.phone) guide = GUIDE.reception
  } else if (s.card && !beat) {
    if (!s.evidence.length) guide = GUIDE.clue
    else if (covering && focusId === 'mizlaj') guide = MIZLAJ.knockHint
    else if (!unseen.length && !doorOpen) guide = GUIDE.door
  }

  const guideText = title && loaded ? GUIDE.time : guide

  // ───────── المحرك ─────────
  const pick = useRef((_: string) => {})
  pick.current = (id: string) => {
    arm()
    if (id === 'phone') { sfx.click(); setPhoneOpen(true); return }
    if (id === 'om') return tapOm()
    if (id === 'mizlaj') return knock()
    if (id === 'reader') return s.card ? toReader() : undefined
    if (id === 'door') return doorOpen ? goNext() : s.card ? toReader() : undefined
    if (id.startsWith('s-')) return openEvidence(id)
  }
  const arrive = useRef(() => {})
  // لا وصول إلى الاستقبال قبل أن يظهر الجوال
  arrive.current = () => { const st = story.get(); if (!st.arrived && st.phone) patch(() => ({ arrived: true })) }

  useEffect(() => {
    const el = canvas.current
    if (!el || !label.current || !stick.current) return
    const e = new RealEngine(el, {
      onPick: id => pick.current(id),
      onFocus: id => setFocusId(id),
      onArea: a => setArea(a),
      onRest: pos => patch(() => ({ pos })),
      onDoor: () => { sfx.door(); vibrate(20) },
      onStep: () => sfx.step(),
      onLooked: () => setLooked(true),
      onWalked: m => {
        if (m > 2.5) setWalkedFar(true)
        // تصل الاستقبال حين تقترب من أم ورق: يبدأ لقاؤها
        const [x, zz] = e.where()
        if (Math.hypot(x - OM_AT[0], zz - OM_AT[2]) < 3.6) arrive.current()
      },
      onWeak: () => patch(() => ({ weak3d: true })),
    }, stateRef.current, { label: label.current, stick: stick.current }, { reduced: still })
    engine.current = e
    const st = story.get()
    const start: [number, number, number] = st.arrived
      ? st.pos && ['lobby', 'security'].includes(areaAt(st.pos[0], st.pos[1])) ? st.pos : LOBBY_START
      : st.pos ?? GATE_START
    // المحرك الحالي فقط يعلن الجاهزية (التركيب المزدوج في وضع التطوير ينشئ محركًا يُغلق فورًا)
    e.load(start).then(() => { if (engine.current === e) setLoaded(true) }).catch(() => { if (engine.current === e) patch(() => ({ weak3d: true })) })
    const ro = new ResizeObserver(() => e.resize())
    ro.observe(el)
    return () => { ro.disconnect(); e.dispose(); engine.current = null }
    // المحرك يُنشأ مرة واحدة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // الحالة تصل المحرك حين تتغير فقط
  const key = JSON.stringify({ ...state, hidden: [...state.hidden] })
  useEffect(() => { engine.current?.update(stateRef.current) }, [key, loaded])
  useEffect(() => { engine.current?.setPaused(!!sheet || phoneOpen || menu || notebook) }, [sheet, phoneOpen, menu, notebook])
  useEffect(() => setSound(s.sound), [s.sound])

  // «1:47 ص» تظهر ثم تختفي
  useEffect(() => {
    if (!title || !loaded) return
    const t = setTimeout(() => setTitle(false), 3200)
    return () => clearTimeout(t)
  }, [title, loaded])

  // الجوال في صينية التفتيش: عند دخول المنطقة يهتز ويضيء ويرن مرة واحدة خفيفة، وبعد ثانيتين يرتفع إليها وحده.
  // نقرته قبل ذلك تفتحه فورًا، ولا رنين متكرر.
  const called = useRef(false)
  useEffect(() => {
    if (!ringing || phoneOpen || !loaded || called.current) return
    called.current = true
    sfx.ring()
    vibrate([120, 80, 120])
    const t = setTimeout(() => setPhoneOpen(true), 2000)
    return () => { clearTimeout(t); called.current = false }
  }, [ringing, phoneOpen, loaded])
  // «جوالك هنا متى احتجتِه» بجانب ☰ بعد إغلاقه أول مرة
  const [phoneTip, setPhoneTip] = useState(false)
  useEffect(() => {
    if (!phoneTip) return
    const t = setTimeout(() => setPhoneTip(false), 3500)
    return () => clearTimeout(t)
  }, [phoneTip])

  // سطر مِزلاج بعد الطقة: يُمسح بعد 3 ثوانٍ
  const [lineFresh, setLineFresh] = useState(false)
  useEffect(() => {
    if (!mizlajLine) return
    setLineFresh(true)
    const t = setTimeout(() => setLineFresh(false), 3000)
    return () => clearTimeout(t)
  }, [mizlajLine, knockAnim])

  // طقة على مِزلاج: رجفة قصيرة
  useEffect(() => {
    if (!knockAnim) return
    setKnockBusy(true)
    const t = setTimeout(() => setKnockBusy(false), 400)
    return () => clearTimeout(t)
  }, [knockAnim])

  // ───────── القائمة ─────────
  const useCard = () => {
    const e = engine.current
    setMenu(false)
    if (!e) return
    if (cardTap(e.where(), HOTS) === 'open') toReader()
    else e.walkTo('reader', () => toReader())
  }
  const nearest = () => {
    const e = engine.current
    setMenu(false)
    if (!e) return
    const [x, zz] = e.where()
    const pool = s.card ? (unseen.length ? unseen : ['reader']) : s.phone ? ['om'] : ['phone']
    const hot = HOTS.filter(h => pool.includes(h.id)).sort((a, b) => Math.hypot(a.at[0] - x, a.at[2] - zz) - Math.hypot(b.at[0] - x, b.at[2] - zz))
    if (hot[0]) { sfx.click(); e.walkTo(hot[0].id) }
  }
  const skip = () => {
    setMenu(false)
    if (beat) return skipAll()
    if (!s.arrived) {
      setPhoneOpen(false)
      patch(() => ({ arrived: true, phone: true }))
      engine.current?.place(...LOBBY_START)
    }
  }

  // ترجمة سينمائية: سطر أم ورق أو مِزلاج الجاري، أو كلام مِزلاج النائم حين تقترب منه
  const line: { who: 'om' | 'mizlaj'; text: string; done?: () => void } | null =
    beat?.who === 'om' || beat?.who === 'mizlaj' ? { who: beat.who, text: beat.text, done: advance }
      : omBubble ? { who: 'om', text: OM.nudge }
        : mizlajAlert ? { who: 'mizlaj', text: MIZLAJ.nudge }
          // كلامه بعد الطقة يبقى 3 ثوانٍ وما دامت تنظر إليه، ثم يعود إلى نومه
          : s.card && !beat && focusId === 'mizlaj' && (mizlajLine && lineFresh ? true : covering) ? { who: 'mizlaj', text: mizlajLine && lineFresh ? mizlajLine : MIZLAJ.asleep }
            : null

  return (
    <ChaptersContext.Provider value={chapters}>
      <div className={`world3d ${loaded ? 'ready' : ''}`}>
        <canvas ref={canvas} className="world-canvas" aria-label="رَصين: اسحبي يمين الشاشة لتنظري، ويسارها لتمشي" />
        {!loaded && <p className="world-loading">تُضاء رَصين…</p>}

        {/* العصا: تظهر تحت الإبهام عند اللمس فقط */}
        <div ref={stick} className="w-stick" aria-hidden="true"><span /></div>
        {/* اسم ما تنظر إليه، صغيرًا تحته */}
        <p ref={label} className="w-label" aria-live="polite">{focusId ? NAMES[focusId] ?? '' : ''}</p>

        {/* ١) التعليمة */}
        <p className={`w-guide ${guideText && !line ? 'on' : ''}`} aria-live="polite">{guideText}</p>
        {/* ٢) نقطة القائمة */}
        <StoryMenu
          r={r}
          open={menu}
          setOpen={setMenu}
          onPhone={() => setPhoneOpen(true)}
          onCard={useCard}
          className={phoneOpen ? 'over-phone' : ''}
          extra={
            <>
              <button type="button" className="w-mi" onClick={() => { setMenu(false); setNotebook(true) }}>
                {GUIDE.menu.notebook}<small>{ar(found)} من {ar(sections.length)} · {OM.counter} {ar(s.papers.length)} من {ar(7)}</small>
              </button>
              <button type="button" className="w-mi" onClick={nearest}>{GUIDE.menu.nearest}</button>
              {(!s.arrived || beat) && <button type="button" className="w-mi" onClick={skip}>{GUIDE.menu.skip}</button>}
            </>
          }
        />

        {phoneTip && <p className="w-dot-tip" role="status">{PHONE.here}</p>}

        {line && <Subtitle key={line.text} who={line.who} text={line.text} onDone={line.done} still={still} />}
        {beat?.who === 'card' && <CardGift rank={rank} onDone={advance} still={still} />}

        {phoneOpen && (
          <PhoneReal
            first={!s.phone}
            onClose={() => {
              setPhoneOpen(false)
              if (!story.get().phone) { patch(() => ({ phone: true })); setPhoneTip(true) }
              sfx.click()
            }}
            onStudy={() => navigate('/')}
          />
        )}

        {notebook && (
          <Modal label={GUIDE.menu.notebook} onClose={() => setNotebook(false)} className="modal-drawer">
            <h2 className="drawer-h">{GUIDE.menu.notebook}</h2>
            <ol className="w-notes">
              {sections.map(x => {
                const seen = s.evidence.includes(x.id)
                return (
                  <li key={x.id}>
                    <button type="button" className={seen ? 'seen' : ''} onClick={() => { setNotebook(false); openEvidence(x.id) }}>
                      <span>{NAMES[x.id] ?? x.title}</span><small>{seen ? x.title : 'لم يُفحص بعد'}</small>
                    </button>
                  </li>
                )
              })}
            </ol>
            <h3 className="drawer-h">{OM.counter} {ar(s.papers.length)} من {ar(7)}</h3>
            {s.papers.length ? (
              <ul className="papers">{[...s.papers].sort((a, b) => a - b).map(n => <li key={n} className="paper-slip">{OM.rooms[n - 1]}</li>)}</ul>
            ) : <p className="empty-note">لا أوراق بعد.</p>}
            <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setNotebook(false)}>أغلقي</button>
          </Modal>
        )}
      </div>
      <RoomSheets r={r} />
    </ChaptersContext.Provider>
  )
}

/** أم ورق تسلّم البطاقة: ترتفع لحظة ثم تذهب إلى القائمة */
function CardGift({ rank, onDone, still }: { rank: string; onDone: () => void; still: boolean }) {
  useEffect(() => {
    sfx.printer()
    const t = setTimeout(onDone, still ? 900 : 2200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <button type="button" className="w-gift" onClick={onDone} aria-label="البطاقة: في القائمة">
      <IdCard rank={rank} />
    </button>
  )
}


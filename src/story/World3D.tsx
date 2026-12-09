// رَصين ثلاثي الأبعاد (CHANGES-4): الطابق الأرضي من البوابة إلى باب الفصل الأول، على نموذج Blender.
// الشاشة نظيفة (§4): المشهد، وتعليمة صغيرة أعلى الوسط، ونقطة قائمة ☰. الكلام ترجمة سينمائية أسفل الشاشة (§7).
// المحرك (src/rasin3d/real.ts) three.js مباشرة ولا يعيد رسم React في كل إطار.
// المنطق كله في useRoom، مشترك مع الفصول.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import chapters from 'virtual:content'
import { ChaptersContext } from '../components/Blocks'
import { HOTS, RealEngine, areaAt, type Area, type RealState } from '../rasin3d/real'
import { Modal } from './Modal'
import { PhoneReal } from './PhoneReal'
import { IdCard, reduced } from './pieces'
import { RoomSheets } from './RoomSheets'
import { StoryMenu } from './StoryMenu'
import { Subtitle } from './Subtitle'
import { GUIDE, INTRO, MIZLAJ, OM, PAPERS, PHONE, POSTER, POSTER_MAX } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { patch, poster, story } from './state'
import { ar, useRoom } from './useRoom'
import './story.css'
import './world3d.css'

/** أسماء ما يُلمس، تظهر صغيرة تحته (أماكن في رَصين، لا محتوى) */
const NAMES: Record<string, string> = {
  tray: 'صينية التفتيش', poster: 'ملصق فارغ', om: 'أم ورق', mizlaj: 'العم مِزلاج', reader: 'قارئ الباب', door: 'الباب',
  's-1.1': 'لوحة الإرشاد', 's-1.2': 'شاشات الاستقبال', 's-1.3': 'نافذة غرفة التحكم', 's-1.4': 'البوابات الدوارة',
  's-1.5': 'ملف على المكتب', 's-1.6': 'جهاز الأشعة', 's-1.7': 'كاميرا المراقبة', 's-1.8': 'بوابة كشف المعادن',
  's-1.9': 'نافذة التحكم', 's-1.10': 'لوحة المطلوبين',
}
const OM_AT = HOTS.find(h => h.id === 'om')!.at
const GATE_START: [number, number, number] = [43, 63, 0]
const LOBBY_START: [number, number, number] = [43.6, 33.6, -Math.PI / 2]
/** خط التفتيش: بعده تُستلم الأغراض */
const CHECK_Z = 37.9
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

export default function World3D() {
  const s = story.use()
  const [area, setArea] = useState<Area>(() => (s.pos ? areaAt(s.pos[0], s.pos[1]) : 'outside'))
  // كل زيارة تبدأ من أمام البوابة: أم ورق ومِزلاج حين تصل الردهة فعلًا في هذه الزيارة
  const r = useRoom(1, { ready: s.arrived && area === 'lobby' })
  const { beat, sheet, covering, mizlajAwake, mizlajAlert, mizlajLine, omBubble, omShake, doorOpen, sections, advance, tapOm, knock, openEvidence, toReader, goNext, knockAnim, rank } = r
  const navigate = useNavigate()

  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLParagraphElement>(null)
  const stick = useRef<HTMLDivElement>(null)
  const engine = useRef<RealEngine | null>(null)
  const still = useMemo(reduced, [])
  const [loaded, setLoaded] = useState(false)
  const [focusId, setFocusId] = useState<string | null>(null)
  const [looked, setLooked] = useState(false)
  const [walkedFar, setWalkedFar] = useState(false)
  // «1:47 ص» عند البدء من أمام البوابة
  const [title, setTitle] = useState(!s.pos)
  const [menu, setMenu] = useState(false)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const [phoneApp, setPhoneApp] = useState<'mission' | undefined>(undefined)
  const [notebook, setNotebook] = useState(false)
  const [knockBusy, setKnockBusy] = useState(false)
  // صينية التفتيش (CHANGES-6 §6): خرجت من الجهاز، وهل عبرت خط التفتيش
  const [trayReady, setTrayReady] = useState(false)
  const [pastCheck, setPastCheck] = useState(() => !!s.pos && s.pos[1] < CHECK_Z)
  // ملصق النسيان (§4)
  const posterText = poster.use()
  const [posterOpen, setPosterOpen] = useState(false)
  const trayStage = s.arrived ? 2 : s.tray
  const order = useMemo(() => sections.map(x => x.id), [sections])
  const unseen = order.filter(id => !s.evidence.includes(id))
  const glow = s.card && !beat ? unseen[0] ?? null : null
  // الصينية تُلمس قبل وضع الأغراض، ثم بعد العبور لاستلام الجوال فقط
  const trayOff = trayStage === 2 || (trayStage === 1 && !pastCheck)
  const hidden = useMemo(() => new Set([
    ...(trayOff ? ['tray'] : []),
    ...(s.card ? [] : ['reader', 'door', 'poster', ...order]),
  ]), [trayOff, s.card, order])

  const state: RealState = {
    covering,
    mizlajAwake,
    mizlajBusy: mizlajAlert || knockBusy,
    omBusy: beat?.who === 'om' || beat?.who === 'card' || omShake,
    gateShut: !s.phone && !s.arrived,
    tray: trayStage,
    checkpoint: !s.arrived && s.tray === 0,
    poster: posterText,
    glow,
    hidden,
  }
  const stateRef = useRef(state)
  stateRef.current = state

  // ───────── التعليمة: سطر واحد، تظهر حين يلزم وتختفي بعد تنفيذها ─────────
  const z = s.pos?.[1] ?? GATE_START[1]
  let guide = ''
  if (!s.arrived) {
    // قبل الرسالة: الجوال يرتفع وحده أمام البوابة، فلا تعليمة
    if (!s.phone) guide = ''
    else if (area === 'outside' && z > 59.4) guide = !looked ? (touch ? GUIDE.look : 'السحب أو النقر للنظر حولك') : !walkedFar ? (touch ? GUIDE.walk : 'المشي بالأسهم أو WASD') : GUIDE.entrance
    else if (area === 'outside') guide = GUIDE.entrance
    else if (s.tray === 0) guide = area === 'security' ? GUIDE.tray : GUIDE.entrance
    else if (s.tray === 1 && pastCheck && trayReady) guide = GUIDE.collect
    else guide = GUIDE.reception
  } else if (area !== 'lobby') {
    // وصلت من قبل وبدأت هذه الزيارة من البوابة: إلى الاستقبال
    guide = area === 'outside' && z > 59.4 && !walkedFar ? (touch ? GUIDE.walk : 'المشي بالأسهم أو WASD') : area === 'outside' ? GUIDE.entrance : GUIDE.reception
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
    if (id === 'tray') {
      const st = story.get()
      // الأغراض في الصينية: تسقط واحدًا بعد الآخر ثم تعبر الجهاز (المحرك)
      if (st.tray === 0) { sfx.click(); vibrate(15); patch(() => ({ tray: 1 })); return }
      if (st.tray === 1 && trayReady) return collect()
      return
    }
    if (id === 'poster') { sfx.click(); setPosterOpen(true); return }
    if (id === 'om') return tapOm()
    if (id === 'mizlaj') return knock()
    if (id === 'reader') return s.card ? toReader() : undefined
    if (id === 'door') return doorOpen ? goNext() : s.card ? toReader() : undefined
    if (id.startsWith('s-')) return openEvidence(id)
  }
  /** «تخطي البداية» من ☰: الرسالة والتفتيش كأنهما تمّا، وإلى الاستقبال أمام أم ورق */
  const skip = () => {
    setPhoneOpen(false)
    patch(() => ({ phone: true, tray: 2, arrived: true }))
    engine.current?.place(...LOBBY_START)
  }
  /** استلام الجوال من الصينية: يعود إلى ☰، وبقية الأغراض تبقى فيها */
  const collect = () => {
    sfx.click()
    vibrate(15)
    patch(() => ({ tray: 2 }))
    setTip(GUIDE.phoneBack)
  }
  const arrive = useRef(() => {})
  // تصل الاستقبال بعد رسالة البوابة؛ وإن تجاوزت الصينية دون استلام الجوال يعود إليها تلقائيًا
  arrive.current = () => {
    const st = story.get()
    if (st.arrived || !st.phone) return
    patch(() => ({ arrived: true, tray: 2 }))
    if (st.tray === 1) setTip(GUIDE.phoneBack)
  }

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
      onDrop: () => sfx.drop(),
      onTrayReady: () => setTrayReady(true),
      onWalked: m => {
        if (m > 2.5) setWalkedFar(true)
        // تصل الاستقبال حين تقترب من أم ورق: يبدأ لقاؤها
        const [x, zz] = e.where()
        setPastCheck(zz < CHECK_Z)
        if (Math.hypot(x - OM_AT[0], zz - OM_AT[2]) < 3.6) arrive.current()
      },
    }, stateRef.current, { label: label.current, stick: stick.current }, { reduced: still })
    engine.current = e
    const st = story.get()
    // من أمام البوابة في كل زيارة؛ وفي الزيارة نفسها (بعد غرفة التحقيق مثلًا) من حيث كانت
    const start: [number, number, number] = st.pos ?? GATE_START
    // المحرك الحالي فقط يعلن الجاهزية (التركيب المزدوج في وضع التطوير ينشئ محركًا يُغلق فورًا)
    e.load(start).then(() => { if (engine.current === e) setLoaded(true) }).catch(() => { if (engine.current === e) { patch(() => ({ introSeen: true })); navigate('/') } })
    const ro = new ResizeObserver(() => e.resize())
    ro.observe(el)
    return () => { ro.disconnect(); e.dispose(); engine.current = null }
    // المحرك يُنشأ مرة واحدة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // الحالة تصل المحرك حين تتغير فقط
  const key = JSON.stringify({ ...state, hidden: [...state.hidden] })
  useEffect(() => { engine.current?.update(stateRef.current) }, [key, loaded])
  useEffect(() => { engine.current?.setPaused(!!sheet || phoneOpen || menu || notebook || posterOpen) }, [sheet, phoneOpen, menu, notebook, posterOpen])
  useEffect(() => setSound(s.sound), [s.sound])

  // «1:47 ص» تظهر ثم تختفي
  useEffect(() => {
    if (!title || !loaded) return
    const t = setTimeout(() => setTitle(false), 3200)
    return () => clearTimeout(t)
  }, [title, loaded])

  // الجوال أمام البوابة قبل دخول المبنى (CHANGES-6 §6): بعد «1:47 ص» يهتز ويرن مرة واحدة خفيفة ويرتفع وحده
  const called = useRef(false)
  useEffect(() => {
    if (s.phone || s.arrived || phoneOpen || !loaded || title || called.current) return
    called.current = true
    sfx.ring()
    vibrate([120, 80, 120])
    const t = setTimeout(() => setPhoneOpen(true), still ? 0 : 1500)
    return () => { clearTimeout(t); called.current = false }
  }, [s.phone, s.arrived, phoneOpen, loaded, title, still])
  // سطر قصير بجانب ☰: «الجوال هنا عند الحاجة» بعد إغلاقه أول مرة، و«الجوال معك» بعد استلامه من الصينية
  const [tip, setTip] = useState<string | null>(null)
  useEffect(() => {
    if (!tip) return
    const t = setTimeout(() => setTip(null), 3500)
    return () => clearTimeout(t)
  }, [tip])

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
  /** أقرب دليل: يوجّه النظر إليه */
  const nearest = () => {
    const e = engine.current
    if (!e) return
    const [x, zz] = e.where()
    const pool = s.card ? (unseen.length ? unseen : ['reader']) : !s.arrived && (s.tray === 0 || (s.tray === 1 && trayReady)) ? ['tray'] : ['om']
    const hot = HOTS.filter(h => pool.includes(h.id)).sort((a, b) => Math.hypot(a.at[0] - x, a.at[2] - zz) - Math.hypot(b.at[0] - x, b.at[2] - zz))
    if (hot[0]) e.lookAt(hot[0].id)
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
        <canvas ref={canvas} className="world-canvas" aria-label="رَصين: السحب يمين الشاشة للنظر، ويسارها للمشي" />
        {!loaded && <p className="world-loading">{INTRO.welcome}</p>}

        {/* العصا: تظهر تحت الإبهام عند اللمس فقط */}
        <div ref={stick} className="w-stick" aria-hidden="true"><span /></div>
        {/* اسم ما تنظر إليه، صغيرًا تحته */}
        <p ref={label} className="w-label" aria-live="polite">{focusId === 'poster' && posterText ? 'ملصقك' : focusId ? NAMES[focusId] ?? '' : ''}</p>

        {/* ١) التعليمة */}
        <p className={`w-guide ${guideText && !line ? 'on' : ''}`} aria-live="polite">{guideText}</p>
        {/* ٢) نقطة القائمة */}
        <StoryMenu
          ch={1}
          open={menu}
          setOpen={setMenu}
          onPhone={app => { setPhoneApp(app); setPhoneOpen(true) }}
          onNotebook={() => setNotebook(true)}
          onNearest={nearest}
          onSkip={s.arrived ? undefined : skip}
          className={phoneOpen ? 'over-phone' : ''}
        />

        {tip && <p key={tip} className="w-dot-tip" role="status">{tip}</p>}

        {line && <Subtitle key={line.text} who={line.who} text={line.text} onDone={line.done} still={still} />}
        {beat?.who === 'card' && <CardGift rank={rank} onDone={advance} still={still} />}

        {phoneOpen && (
          <PhoneReal
            first={!s.phone}
            app={phoneApp}
            onClose={() => {
              setPhoneOpen(false)
              // أول إغلاق: الجوال في ☰ ويُفتح باب البوابة
              if (!story.get().phone) { patch(() => ({ phone: true })); setTip(PHONE.here); sfx.door(); vibrate(20) }
              sfx.click()
            }}
            onStudy={() => navigate('/')}
          />
        )}

        {posterOpen && <PosterSheet value={posterText} onClose={() => setPosterOpen(false)} />}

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
            <h3 className="drawer-h">{OM.counter} {ar(s.papers.length)} من {ar(PAPERS)}</h3>
            {s.papers.length ? (
              <ul className="papers">{[...s.papers].sort((a, b) => a - b).map(n => <li key={n} className="paper-slip">{OM.rooms[n - 1]}</li>)}</ul>
            ) : <p className="empty-note">لا أوراق بعد.</p>}
            <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setNotebook(false)}>إغلاق</button>
          </Modal>
        )}
      </div>
      <RoomSheets r={r} />
    </ChaptersContext.Provider>
  )
}

/** ملصق «ما يسرقه منك النسيان» (CHANGES-6 §4): حقل قصير يُحفظ في الجهاز فقط، ويُعدَّل متى شاءت */
function PosterSheet({ value, onClose }: { value: string; onClose: () => void }) {
  const [text, setText] = useState(value)
  const save = () => {
    poster.set(() => text.trim().slice(0, POSTER_MAX))
    sfx.click()
    vibrate(15)
    onClose()
  }
  return (
    <Modal label={POSTER.title} onClose={onClose} className="modal-drawer">
      <form className="poster-form" onSubmit={e => { e.preventDefault(); save() }}>
        <h2 className="drawer-h">{POSTER.title}</h2>
        <label htmlFor="poster-in">{POSTER.ask}</label>
        <input
          id="poster-in"
          className="poster-in"
          value={text}
          maxLength={POSTER_MAX}
          placeholder={`«${POSTER.examples[0]}» أو «${POSTER.examples[1]}»`}
          onChange={e => setText(e.target.value)}
          autoComplete="off"
          enterKeyHint="done"
        />
        <p className="poster-note"><span>يبقى في هذا الجهاز فقط، ولا يُرسل.</span><span dir="ltr">{text.length}/{POSTER_MAX}</span></p>
        <button type="submit" className="btn btn-torch btn-wide" disabled={!text.trim() && !value}>حفظ</button>
        <button type="button" className="btn btn-night btn-wide" onClick={onClose}>إلغاء</button>
      </form>
    </Modal>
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


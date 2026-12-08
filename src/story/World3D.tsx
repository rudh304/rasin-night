// رَصين ثلاثي الأبعاد (التعديل 1): البوابة، الساحة، البهو العازل، الفحص الأمني والجوال، ثم الردهة (الفصل 1).
// المحرك (src/rasin3d) three.js مباشرة؛ هنا الواجهة فوقه فقط، ولا تتحدث حالة React في كل إطار.
// المنطق كله في useRoom، مشترك مع النسخة الثنائية، والتقدم نفسه بينهما.
import { useEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from 'react'
import { Link } from 'react-router'
import { Crosshair, FastForward, Flashlight } from '@phosphor-icons/react'
import chapters from 'virtual:content'
import { ChaptersContext } from '../components/Blocks'
import { Engine, type EngineState } from '../rasin3d/engine'
import { areaAt, type Area } from '../rasin3d/world'
import { Mizlaj, OmWaraq, SCARF } from './Characters'
import { PhoneChat } from './Phone'
import { CardOut, IdCard, PocketPhone, Printout, reduced } from './pieces'
import { RoomSheets } from './RoomSheets'
import { INTRO, LOST_TITLE, MIZLAJ, OM } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { patch, story } from './state'
import { ar, useRoom } from './useRoom'
import { useFog } from './fog'
import { cardTap } from './cardTap'
import { ROOMS, zoneColor } from './rooms'
import { annOf, CHAPTER_COLOR, uvWords } from '../content/annotations'
import '../lab/lab.css'
import './story.css'
import './world3d.css'

const TRAY = ['keys', 'cup', 'glasses', 'notebook']

export default function World3D() {
  const s = story.use()
  const r = useRoom(1, { ready: s.arrived })
  const {
    tents, focus, beat, sheet, setSheet, omBubble, omShake, mizlajAlert, mizlajLine, lit, setLit, catcherRef, doorOpen, mizlajAwake, covering,
    tip, found, sections, rank, advance, tapAdvance, skipAll, tapOm, knock, toggleFocus, openEvidence, toReader, goNext, knockAnim,
  } = r

  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Engine | null>(null)
  const omSvg = useRef<HTMLDivElement>(null)
  const mizSvg = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [area, setArea] = useState<Area>('outside')
  const [near, setNear] = useState<string | null>(null)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [title, setTitle] = useState(!s.arrived)
  const [vestibule, setVestibule] = useState(false)
  const [knockBusy, setKnockBusy] = useState(false)
  const [nearMiz, setNearMiz] = useState(false)
  const checkMiz = () => {
    const e = engine.current
    const m = e?.hotspots().find(h => h.id === 'mizlaj')
    if (!e || !m) return
    const [x, z] = e.where()
    setNearMiz(Math.hypot(m.at[0] - x, m.at[2] - z) < 3)
  }
  const still = useMemo(reduced, [])
  const [uv, setUv] = useState(false)
  const [uvHit, setUvHit] = useState<{ word: string; id: string } | null>(null)
  const fogLevels = useFog(1)
  const words = useMemo(() => uvWords(1), [])

  const inside = s.arrived || vestibule || (!!s.pos && areaAt(s.pos[0], s.pos[1]) !== 'outside')
  const phoneBuzz = !s.phone && !s.arrived
  const unseen = useMemo(() => [...tents.map(t => t.id), 's-1.10'].filter(id => !s.evidence.includes(id)), [tents, s.evidence])

  // ───────── الهدف التالي: سطر واحد أعلى الشاشة وسهم أرضي ─────────
  let goal: string
  let target: [number, number] | null
  if (!s.arrived) {
    if (area === 'outside' && (s.pos?.[1] ?? 65) > 60.2) { goal = INTRO.goalGate; target = [43, 59] }
    else if (area === 'outside') { goal = 'اعبري الساحة نحو المدخل'; target = [43, 43] }
    else if (!s.phone) { goal = INTRO.goalPhone; target = [43.2, 38.9] }
    else { goal = 'ادخلي الردهة'; target = [43, 34] }
  } else {
    goal = r.goal
    target = !s.card ? [44.6, 31.4] : covering ? [33.8, 32.4] : doorOpen ? [33.2, 34] : unseen.length ? null : [33.2, 32.6]
  }

  const state: EngineState = {
    doorOpen,
    covering,
    lit,
    inside,
    phoneBuzz,
    seen: new Set(s.evidence),
    target,
    focus: phoneOpen ? 'phone' : beat?.who === 'om' || beat?.who === 'card' ? 'om' : beat?.who === 'mizlaj' ? 'mizlaj' : null,
    omBusy: beat?.who === 'om' || beat?.who === 'card' || omShake,
    mizlajBusy: mizlajAlert || knockBusy,
    characters: !focus,
    uv: uv && !focus && area === 'lobby',
    fog: fogLevels,
    restored: s.doors.includes(1),
    dawn: Math.min(1, s.doors.length / 7),
    windows: ROOMS.map(d => (s.doors.includes(d.ch) ? zoneColor(d) : '')),
  }
  const stateRef = useRef(state)
  stateRef.current = state

  // ───────── المحرك ─────────
  const handlers = useRef({ pick: (_: string) => {} })
  handlers.current.pick = (id: string) => {
    arm()
    if (beat) return advance()
    if (id === 'phone') { sfx.click(); setPhoneOpen(true); return }
    if (TRAY.includes(id)) { engine.current?.nudge(id); sfx.click(); return }
    if (id === 'om') return tapOm()
    if (id === 'mizlaj') return knock()
    if (id === 'switch') { sfx.click(); setLit(l => !l); return }
    if (id === 'reader') return s.card ? toReader() : undefined
    if (id === 'door') return doorOpen ? goNext() : s.card ? toReader() : undefined
    if (id.startsWith('s-')) return openEvidence(id)
    if (id.startsWith('uv:')) {
      const [, i, sec] = id.split(':')
      sfx.click()
      setUvHit({ word: words[Number(i)]?.word ?? '', id: sec })
    }
  }

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const e = new Engine(el, {
      onPick: id => handlers.current.pick(id),
      onNear: id => { setNear(id); checkMiz() },
      onArea: a => {
        setArea(a)
        // وصلت الردهة: يبدأ الفصل الأول
        if (a === 'lobby' && !story.get().arrived) patch(() => ({ arrived: true }))
      },
      onVestibule: () => { setVestibule(true); sfx.door(); vibrate(20) },
      onWeak: () => patch(() => ({ weak3d: true })),
      onRest: pos => { patch(() => ({ pos })); checkMiz() },
    }, stateRef.current, { reduced: still })
    engine.current = e
    const st = story.get()
    const lobby: [number, number, number] = [43, 34.6, 0]
    const start: [number, number, number] = st.arrived
      ? st.pos && ['lobby', 'security'].includes(areaAt(st.pos[0], st.pos[1])) ? st.pos : lobby
      : st.pos ?? [43, 65.5, 0]
    e.load(tents.map(t => ({ id: t.id, num: t.num, title: t.title, color: CHAPTER_COLOR[1] })), words, start).then(() => setLoaded(true))
    const ro = new ResizeObserver(() => e.resize())
    ro.observe(el)
    return () => { ro.disconnect(); e.dispose(); engine.current = null }
    // المحرك يُنشأ مرة واحدة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // الحالة تصل المحرك حين تتغير فقط
  const key = JSON.stringify({ ...state, seen: [...state.seen] })
  useEffect(() => { engine.current?.update(stateRef.current) }, [key, loaded])

  // الورقة المفتوحة توقف الرسم
  useEffect(() => { engine.current?.setPaused(!!sheet || phoneOpen || menu) }, [sheet, phoneOpen, menu])
  useEffect(() => setSound(s.sound), [s.sound])

  // «رَصين · 1:47 ص» ثم تختفي
  useEffect(() => {
    if (!title) return
    const t = setTimeout(() => setTitle(false), 2800)
    return () => clearTimeout(t)
  }, [title])

  // طقة على مِزلاج: رجفة قصيرة
  useEffect(() => {
    if (!knockAnim) return
    setKnockBusy(true)
    const t = setTimeout(() => setKnockBusy(false), 400)
    return () => clearTimeout(t)
  }, [knockAnim])

  // صورتا الشخصيتين من رسمهما نفسه (عند تغيّر المزاج أو طرف الورقة أو اليقظة)
  const omMood = beat?.who === 'om' ? beat.mood : undefined
  useEffect(() => {
    if (loaded && omSvg.current) engine.current?.setSprite('om', omSvg.current.innerHTML, 420, 360)
  }, [loaded, omMood, tip])
  useEffect(() => {
    if (loaded && mizSvg.current) engine.current?.setSprite('mizlaj', mizSvg.current.innerHTML, 420, 425)
  }, [loaded, mizlajAwake, mizlajAlert])
  // أيقونات ملصقات الأدلة من رسمها نفسه
  const iconSvgs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = iconSvgs.current
    if (!loaded || !box) return
    const svgs: Record<string, string> = {}
    box.querySelectorAll<HTMLElement>('[data-id]').forEach(el => { svgs[el.dataset.id!] = el.innerHTML })
    engine.current?.setPosterIcons(svgs)
  }, [loaded])

  // لوحة المفاتيح: الأسهم أو WASD، وEnter لما هو قريب
  useEffect(() => {
    const blocked = () => !!sheet || phoneOpen || menu || !!beat
    const down = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement
      if (t?.closest('input, textarea, dialog') || blocked()) return
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(ev.code)) ev.preventDefault()
      if ((ev.code === 'Enter' || ev.code === 'Space') && t?.tagName === 'BUTTON') return
      engine.current?.key(ev.code, true)
    }
    const up = (ev: KeyboardEvent) => engine.current?.key(ev.code, false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [sheet, phoneOpen, menu, beat])

  // ───────── السحب للالتفات، والنقر ─────────
  const drag = useRef<{ x: number; y: number; t: number; lx: number; ly: number; moved: boolean } | null>(null)
  const down = (e: RPointerEvent) => {
    arm()
    drag.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const move = (e: RPointerEvent) => {
    const d = drag.current
    if (!d) return
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true
    engine.current?.look(e.clientX - d.lx, e.clientY - d.ly)
    d.lx = e.clientX
    d.ly = e.clientY
  }
  /** النقرة تُعالج في حدث click نفسه (لا pointerup) كي لا يقع «نقر» المتصفح التالي على طبقة الحوار */
  const tapOk = useRef(false)
  const up = () => {
    const d = drag.current
    drag.current = null
    tapOk.current = !!d && !d.moved && performance.now() - d.t < 500
  }
  const click = (e: RMouseEvent) => {
    if (!tapOk.current) return
    tapOk.current = false
    engine.current?.tap(e.clientX, e.clientY)
  }

  // ───────── البطاقة: سحب نحو القارئ، أو نقرة ─────────
  const cardDrag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const [cardXY, setCardXY] = useState<[number, number] | null>(null)
  // المرجع يحمل أحدث toReader لنداء الوصول بعد المشي
  const readerRef = useRef(toReader)
  readerRef.current = toReader
  const useCard = () => {
    const e = engine.current
    if (!e) return
    if (cardTap(e.where(), e.hotspots()) === 'open') readerRef.current()
    else e.teleportNear('reader', () => readerRef.current())
  }
  const cardUp = (e: RPointerEvent) => {
    const d = cardDrag.current
    cardDrag.current = null
    setCardXY(null)
    if (d?.moved) engine.current?.tap(e.clientX, e.clientY)
    else useCard()
  }

  const nearest = () => {
    const e = engine.current
    if (!e) return
    const [x, z] = e.where()
    const pool = unseen.length ? unseen : ['reader']
    const hot = e.hotspots().filter(h => pool.includes(h.id))
    hot.sort((a, b) => Math.hypot(a.at[0] - x, a.at[2] - z) - Math.hypot(b.at[0] - x, b.at[2] - z))
    if (hot[0]) { sfx.click(); e.teleportNear(hot[0].id) }
  }

  const skipIntro = () => {
    patch(() => ({ arrived: true, phone: true }))
    engine.current?.place(43, 34.6, 0)
  }

  const nearLabel = near && (near === 'om' ? 'أم ورق' : near === 'mizlaj' ? 'العم مِزلاج' : near === 'reader' ? 'قارئ الباب' : near === 'door' ? 'الباب' : near === 'phone' ? 'الجوال' : near === 'switch' ? 'مفتاح الإنارة' : near.startsWith('s-') ? r.evidenceLabel(near) : null)

  return (
    <ChaptersContext.Provider value={chapters}>
      <div className={`world3d ${loaded ? 'ready' : ''}`}>
        <canvas
          ref={canvas}
          className="world-canvas"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onClick={click}
          onPointerCancel={() => { drag.current = null }}
          aria-label="رَصين ثلاثي الأبعاد: اسحبي للالتفات، والعصا أو الأسهم للمشي"
        />
        {!loaded && <p className="world-loading">تُضاء رَصين…</p>}

        {/* الشريط العلوي: الخروج، سطر الهدف، النسخة الخفيفة، القائمة */}
        <header className="w-top">
          <Link className="w-btn" to="/" aria-label="الخروج إلى الفهرس">→</Link>
          <p className="w-goal" aria-live="polite">{goal}</p>
          <button type="button" className="w-btn w-text" onClick={() => patch(() => ({ light: true }))}>نسخة خفيفة</button>
          <button type="button" className="w-btn" aria-label="القائمة" aria-expanded={menu} onClick={() => setMenu(true)}>⋯</button>
        </header>
        {s.arrived && (
          <p className="w-counts">
            <span>الأدلة {ar(found)} من {ar(sections.length)}</span>
            <span>{OM.counter} {ar(s.papers.length)} من {ar(7)}</span>
          </p>
        )}

        {title && <p className="w-title" aria-live="polite">{INTRO.gate}</p>}
        {nearLabel && !beat && <p className="sr-only" aria-live="polite">{`قريب: ${nearLabel}. اضغطي Enter`}</p>}

        {/* كلام مِزلاج: فقاعته تبقى */}
        {!focus && s.arrived && (beat?.who === 'mizlaj' || mizlajAlert || (covering && s.omMet && !beat && area === 'lobby' && nearMiz) || (mizlajLine && !beat)) && (
          <p className="speech w-speech" aria-live="polite">
            {beat?.who === 'mizlaj' ? beat.text : mizlajAlert ? MIZLAJ.nudge : mizlajLine ?? MIZLAJ.asleep}
          </p>
        )}
        {omBubble && <p className="om-bubble w-om-bubble" role="status">{OM.nudge}</p>}

        {/* الكشاف البنفسجي: كلمة ظهرت على الجدار، ومن أي دليل هي */}
        {uv && uvHit && (
          <div className="w-uv-hit" role="status">
            <p className="w-uv-word">{uvHit.word}</p>
            <p className="w-uv-src">{r.evidenceLabel(uvHit.id)}</p>
            <button type="button" className="btn btn-torch" onClick={() => { const id = uvHit.id; setUvHit(null); openEvidence(id) }}>افتحي الدليل</button>
          </div>
        )}

        {/* عصا التحريك أسفل اليسار */}
        <Joystick onMove={(x, y) => engine.current?.setMove(x, y)} />

        {/* شريط صغير أسفل اليمين (لا يغطي وسط المشهد): أقرب دليل أو تخطي، الكشاف، الجوال، البطاقة */}
        <div className="w-actions" role="toolbar" aria-label="أدوات">
          {!s.arrived ? (
            <button type="button" className="w-tool" onClick={skipIntro}><FastForward size={22} weight="fill" aria-hidden="true" /><span>{INTRO.skip}</span></button>
          ) : (
            <button type="button" className="w-tool" onClick={nearest}><Crosshair size={22} weight="bold" aria-hidden="true" /><span>أقرب دليل</span></button>
          )}
          {s.arrived && area === 'lobby' && !focus && (
            <button type="button" className={`w-tool w-uv ${uv ? 'on' : ''}`} aria-pressed={uv} aria-label={uv ? 'أطفئي الكشاف البنفسجي' : 'كشاف بنفسجي'} onClick={() => { sfx.click(); setUv(v => !v); setUvHit(null) }}>
              <Flashlight size={22} weight="fill" aria-hidden="true" /><span>{uv ? 'أطفئي' : 'كشاف'}</span>
            </button>
          )}
          {s.phone && <PocketPhone onOpen={() => setSheet({ kind: 'phone' })} className="w-phone" />}
          {s.card && (
            <button
              type="button"
              className={`id-card w-card ${cardXY ? 'dragging' : ''}`}
              style={cardXY ? { transform: `translate(${cardXY[0]}px, ${cardXY[1]}px)` } : undefined}
              onPointerDown={e => { cardDrag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
              onPointerMove={e => {
                const d = cardDrag.current
                if (!d) return
                if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true
                if (d.moved) setCardXY([e.clientX - d.x, e.clientY - d.y])
              }}
              onPointerUp={cardUp}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); useCard() } }}
              aria-label={`بطاقتك (${rank}): اسحبيها إلى القارئ أو انقريها`}
            >
              <IdCard rank={rank} />
            </button>
          )}
        </div>

        {/* ورق أم ورق يُطبع حيًّا، والبطاقة تخرج منها */}
        {beat?.who === 'om' && <div className="w-print"><Printout key={beat.text} text={beat.text} onDone={advance} wisdom={!!beat.paper} /></div>}
        {beat?.who === 'card' && <div className="w-print"><CardOut rank={rank} onDone={advance} /></div>}

        {beat && (
          <div className="beat-layer">
            <button type="button" ref={catcherRef} className="catcher" onClick={tapAdvance} aria-label={beat.who === 'om' || beat.who === 'mizlaj' || beat.who === 'note' ? `${beat.text} — التالي` : 'التالي'} />
            <button type="button" className="skip-all" onClick={skipAll}>تخطّي الحوار</button>
          </div>
        )}

        {phoneOpen && (
          <div className="intro">
            <PhoneChat live onDone={() => { setPhoneOpen(false); patch(() => ({ phone: true })); sfx.click() }} />
          </div>
        )}

        {menu && (
          <div className="w-menu" role="dialog" aria-modal="true" aria-label="القائمة" onClick={e => e.target === e.currentTarget && setMenu(false)}>
            <div className="w-menu-card">
              <button type="button" className="btn btn-night btn-wide" aria-pressed={focus} onClick={toggleFocus}>{focus ? 'تركيز: مفعّل' : 'تركيز'}</button>
              <button type="button" className="btn btn-night btn-wide" aria-pressed={s.sound} onClick={() => patch(st => ({ sound: !st.sound }))}>{s.sound ? 'الصوت: يعمل' : 'الصوت: مكتوم'}</button>
              <button type="button" className="btn btn-night btn-wide" onClick={() => { setMenu(false); setSheet({ kind: 'drawer' }) }}>{LOST_TITLE}</button>
              <button type="button" className="btn btn-night btn-wide" onClick={() => { setMenu(false); setSheet({ kind: 'papers' }) }}>{OM.counter} {ar(s.papers.length)} من {ar(7)}</button>
              <button type="button" className="btn btn-night btn-wide" onClick={() => { setMenu(false); setSheet({ kind: 'lift' }) }}>المصعد</button>
              <button type="button" className="btn btn-torch btn-wide" onClick={() => setMenu(false)}>رجوع</button>
            </div>
          </div>
        )}

        {/* رسم الشخصيتين، مصدر صورتيهما في المشهد */}
        <div className="w-svg" aria-hidden="true">
          <div ref={omSvg}><OmWaraq scarf={SCARF.ground} mood={omMood} tip={tip} /></div>
          <div ref={mizSvg}><Mizlaj awake={mizlajAwake} sway={mizlajAlert} /></div>
          <div ref={iconSvgs}>
            {tents.map(t => {
              const I = annOf(t.id)?.icon
              return I ? <div key={t.id} data-id={t.id}><I size={160} weight="duotone" /></div> : null
            })}
          </div>
        </div>
      </div>
      <RoomSheets r={r} />
    </ChaptersContext.Provider>
  )
}

/** عصا تحريك شفافة: اتجاه وسرعة، بلا حالة React أثناء الحركة */
function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const knob = useRef<HTMLSpanElement>(null)
  const origin = useRef<[number, number] | null>(null)
  const RAD = 46
  const set = (x: number, y: number) => {
    if (knob.current) knob.current.style.transform = `translate(${x}px, ${y}px)`
    onMove(x / RAD, -y / RAD)
  }
  return (
    <div
      className="joystick"
      role="img"
      aria-label="عصا التحريك"
      onPointerDown={e => {
        arm()
        const b = e.currentTarget.getBoundingClientRect()
        origin.current = [b.left + b.width / 2, b.top + b.height / 2]
        e.currentTarget.setPointerCapture(e.pointerId)
        const dx = e.clientX - origin.current[0]
        const dy = e.clientY - origin.current[1]
        const k = Math.min(1, RAD / (Math.hypot(dx, dy) || 1))
        set(dx * k, dy * k)
      }}
      onPointerMove={e => {
        const o = origin.current
        if (!o) return
        const dx = e.clientX - o[0]
        const dy = e.clientY - o[1]
        const k = Math.min(1, RAD / (Math.hypot(dx, dy) || 1))
        set(dx * k, dy * k)
      }}
      onPointerUp={() => { origin.current = null; set(0, 0) }}
      onPointerCancel={() => { origin.current = null; set(0, 0) }}
    >
      <span className="joy-knob" ref={knob} />
    </div>
  )
}

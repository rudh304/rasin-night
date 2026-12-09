// جوالها (CHANGES-4 §6، §10، §11): يرتفع من الصينية إلى يدها ويملأ 88% من ارتفاع الشاشة.
// شاشة قفل حية (بجعة على بحيرة ليلية)، القضية من رقم مجهول، ثم جوال يُستعمل بتطبيقاته. ما لم يُقرأ عليه دائرة حمراء بعدده (CHANGES-6 §5).
// كل النصوص حرفية في script.ts (PHONE وINTRO). الخيارات تُحفظ في الجهاز فقط، ولا يُرسل شيء.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import chapters from 'virtual:content'
import monsterUrl from '../../reference/monster.svg?url'
import { Mizlaj, OmWaraq, SCARF } from './Characters'
import { INTRO, MISSION, PHONE } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { reduced, Shadow } from './pieces'
import { markRead, memory, NOTES, unreadOf } from './phoneMemory'
import { patch, story } from './state'
import { toBody } from './portal'
import './phone.css'

/** «**…**» غامق */
export function Bold({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))}</>
}

// ───────── أيقونات أصلية بعمق وتدرج ─────────
function Icon({ kind }: { kind: 'unknown' | 'chat' | 'cal' | 'alarm' | 'notes' | 'mail' | 'case' | 'adhkar' | 'mission' }) {
  const G: Record<string, [string, string, ReactNode]> = {
    // أذكار: هلال أخضر بسيط على كحلي
    adhkar: ['#1D2C3D', '#0F1416', <path d="M44 16a20 20 0 1 0 12 30A16 16 0 1 1 44 16z" fill="#6CC296" />],
    // المهمة: خيط أحمر بعقد على كحلي
    mission: ['#22395A', '#0F1416', <><path d="M16 52C26 50 24 30 36 30s12 18 22-6" fill="none" stroke="#E4574A" strokeWidth="4" strokeLinecap="round" /><circle cx="16" cy="52" r="5" fill="#6CC296" /><circle cx="36" cy="30" r="5" fill="#6CC296" /><circle cx="58" cy="24" r="6" fill="#F2C94C" /></>],
    unknown: ['#6b6f80', '#3b3f4f', <><circle cx="36" cy="28" r="11" fill="#f2c94c" /><path d="M16 58c3-12 12-17 20-17s17 5 20 17z" fill="#f2c94c" /></>],
    case: ['#2a3a5e', '#141d33', <><circle cx="32" cy="32" r="13" fill="none" stroke="#f2c94c" strokeWidth="5" /><path d="M42 42l12 12" stroke="#f2c94c" strokeWidth="6" strokeLinecap="round" /></>],
    chat: ['#4fd1a5', '#1f8f6c', <><path d="M18 22h36a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H34l-10 8v-8h-6a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" fill="#fff" /><circle cx="28" cy="35" r="3" fill="#1f8f6c" /><circle cx="36" cy="35" r="3" fill="#1f8f6c" /><circle cx="44" cy="35" r="3" fill="#1f8f6c" /></>],
    cal: ['#ffffff', '#dfe3ea', <><rect width="72" height="22" fill="#e5484d" /><text x="36" y="58" fontSize="30" fontWeight="700" textAnchor="middle" fill="#222" fontFamily="Alexandria, sans-serif">30</text></>],
    alarm: ['#ffb05c', '#e0661f', <><circle cx="36" cy="39" r="17" fill="#fff" /><path d="M36 39V28M36 39l8 5" stroke="#e0661f" strokeWidth="4" strokeLinecap="round" /><path d="M17 22l8-6M55 22l-8-6" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></>],
    notes: ['#ffe27a', '#f2b632', <><rect x="18" y="16" width="36" height="42" rx="5" fill="#fffdf2" /><path d="M24 28h24M24 36h24M24 44h16" stroke="#d9a520" strokeWidth="3" strokeLinecap="round" /></>],
    mail: ['#6aa8ff', '#2f63d8', <><rect x="14" y="22" width="44" height="30" rx="5" fill="#fff" /><path d="M15 25l21 15 21-15" stroke="#2f63d8" strokeWidth="3.5" fill="none" strokeLinejoin="round" /></>],
  }
  const [a, b, glyph] = G[kind]
  const id = `ic-${kind}`
  return (
    <svg className="ph-icon" viewBox="0 0 72 72" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}-c`}><rect width="72" height="72" rx="18" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        <rect width="72" height="72" fill={`url(#${id})`} />
        {glyph}
        <rect width="72" height="72" fill={`url(#${id}-s)`} />
      </g>
    </svg>
  )
}
const APP_ICON: Record<string, Parameters<typeof Icon>[0]['kind']> = {
  القضية: 'case', المهمة: 'mission', البريد: 'mail', المحادثات: 'chat', التقويم: 'cal', 'المنبّه': 'alarm', الملاحظات: 'notes',
}
const NOTE_ICON = (app: string) => (app.startsWith('سوسي') ? 'chat' : APP_ICON[app] ?? 'notes')

// ───────── خلفية القفل: سماء ليلية وقمر وبحيرة، وبجعة بيضاء كاملة بانعكاسها في مساحتها أسفل الشاشة ─────────
// dawn: الختام عند الفجر، السماء والبحيرة في ضوء الشروق بدل القمر
export function Wallpaper({ dawn = false }: { dawn?: boolean }) {
  const sky = dawn ? ['#1f2d55', '#8a6f93', '#f2b98a'] : ['#0b1330', '#1c2b5a', '#2a3b6e']
  const lake = dawn ? ['#c99a8c', '#2a2d4a'] : ['#22336a', '#050916']
  return (
    <div className="ph-wall" aria-hidden="true">
      <svg viewBox="0 0 300 650" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`ph-sky${dawn ? 'd' : ''}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset=".7" stopColor={sky[1]} /><stop offset="1" stopColor={sky[2]} /></linearGradient>
          <linearGradient id={`ph-lake${dawn ? 'd' : ''}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={lake[0]} /><stop offset="1" stopColor={lake[1]} /></linearGradient>
          <radialGradient id={`ph-glow${dawn ? 'd' : ''}`}><stop offset="0" stopColor="#fff6dc" stopOpacity=".7" /><stop offset=".3" stopColor="#f6e7b8" stopOpacity=".2" /><stop offset="1" stopColor="#f6e7b8" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="300" height="650" fill={`url(#ph-sky${dawn ? 'd' : ''})`} />
        {dawn ? (
          // الشمس تطل من الأفق خلف البحيرة
          <>
            <circle cx="96" cy="505" r="120" fill="url(#ph-glowd)" />
            <circle cx="96" cy="505" r="22" fill="#ffe3a8" />
          </>
        ) : (
          <>
            <circle cx="236" cy="96" r="58" fill="url(#ph-glow)" />
            <circle cx="236" cy="96" r="15" fill="#fbf3dc" />
          </>
        )}
        <rect y="505" width="300" height="145" fill={`url(#ph-lake${dawn ? 'd' : ''})`} />
      </svg>
    </div>
  )
}

/** بجعة أنيقة كاملة، وجهها إلى اليسار، وانعكاسها يتلاشى في الماء */
export function Swan() {
  const body = (
    <>
      <path d="M64 92C58 74 80 63 108 63c34 0 62 7 86-5 8-4 15-9 22-11-3 19-14 35-34 43-34 11-86 10-118 2z" fill="url(#sw-body)" />
      <path d="M96 76c24-19 64-22 100-14-19 9-44 17-74 19-11 1-20-1-26-5z" fill="#e6ebf6" />
      <path d="M118 74c18-6 38-9 58-9M130 79c16-4 32-6 48-6M108 70c10-6 22-9 34-10" stroke="#c9d2e6" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M77 74C61 62 57 45 65 32c6-10 6-18-3-20" stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" />
      <ellipse cx="58" cy="14" rx="9.5" ry="7" transform="rotate(-12 58 14)" fill="#fff" />
      <path d="M50 12.5 35 19.5 49.5 19.8z" fill="#e2913b" />
      <path d="M49 10.5c3 0 4.5 3 4 6.5l-4 1z" fill="#1b2340" />
      <circle cx="58" cy="11.5" r="1.6" fill="#1b2340" />
    </>
  )
  return (
    <div className="ph-swan" aria-hidden="true">
      <svg viewBox="0 0 260 190" preserveAspectRatio="xMidYMax meet">
        <defs>
          <linearGradient id="sw-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d7deee" /></linearGradient>
          <linearGradient id="sw-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <mask id="sw-mask"><rect x="0" y="93" width="260" height="97" fill="url(#sw-fade)" /></mask>
        </defs>
        <g transform="translate(14 0)">{body}</g>
        <g mask="url(#sw-mask)" opacity=".55"><g transform="translate(14 186) scale(1 -1)">{body}</g></g>
        <g fill="none" stroke="#9fb3e6" strokeLinecap="round">
          <path d="M40 94c40-5 140-5 196 0" strokeOpacity=".35" strokeWidth="1.4" />
          <path d="M70 108c30-3 90-3 120 0" strokeOpacity=".22" strokeWidth="1.2" />
          <path d="M96 124c20-2 50-2 70 0" strokeOpacity=".15" strokeWidth="1" />
        </g>
      </svg>
    </div>
  )
}

type View = 'lock' | 'chat' | 'home' | 'mail' | 'sosi' | 'cal' | 'alarm' | 'notes' | 'mission'
/**
 * open غائب: إشعار يُقرأ ولا يفتح شيئًا (الأذكار)؛ keep: لا يخفت مع الإرشاد؛ drop: ينزل الآن.
 * at: الرسالة أو الملاحظة التي يفتح عليها؛ unread: لم تُقرأ بعد (نقطة حمراء تومض ببطء)
 */
type Notice = { key: string; app: string; time: string; body: string; more?: string[]; hot?: boolean; keep?: boolean; drop?: boolean; open?: View; at?: number; unread?: boolean }
/** التطبيق على الشاشة الرئيسية ← شاشته */
const APP_VIEW: Record<string, View> = { القضية: 'chat', المهمة: 'mission', البريد: 'mail', المحادثات: 'sosi', التقويم: 'cal', 'المنبّه': 'alarm', الملاحظات: 'notes' }
/** إشعار القفل ← مفتاح ما يقرؤه في phoneMemory */
const readKey = (v: View, at?: number) => (v === 'mail' ? `mail:${at ?? 0}` : v === 'notes' ? `note:${at ?? 0}` : v)

/**
 * first: أول مرة (أمام البوابة): القضية ثم «المتابعة». onClose: يعود الجوال إلى جيبها (القائمة).
 * onStudy: «جولة سريعة» من المنبّه يفتح وضع المذاكرة فعلًا. app: يُفتح على تطبيق «المهمة» مباشرة («دليل المهمة» في ☰).
 */
export function PhoneReal({ first, onClose, onStudy, app }: { first: boolean; onClose: () => void; onStudy: () => void; app?: 'mission' }) {
  const still = useMemo(reduced, [])
  const [view, setView] = useState<View>(app && !first ? app : 'lock')
  // من «دليل المهمة»: الرجوع إلى الشاشة الرئيسية
  const [stack, setStack] = useState<View[]>(app && !first ? ['home'] : [])
  // القضية: هل قُرئت
  const [caseDone, setCaseDone] = useState(!first)
  const [unknown, setUnknown] = useState(false)
  const [up, setUp] = useState(false)

  // يرتفع إلى يدها
  useEffect(() => {
    const t = requestAnimationFrame(() => setUp(true))
    return () => cancelAnimationFrame(t)
  }, [])
  // أول مرة: ينزل إشعار الصلاة على النبي ﷺ أولًا في الأعلى، وبعد 3 ثوانٍ «رقم مجهول» فوقه بارتداد واهتزاز (ويبدأ نبضه ومؤقته)
  const [salawat, setSalawat] = useState(!first)
  useEffect(() => {
    if (!first) return
    const t1 = setTimeout(() => { setSalawat(true); vibrate(20) }, still ? 0 : 600)
    const t2 = setTimeout(() => { setUnknown(true); vibrate([30, 60, 30]); sfx.click() }, still ? 0 : 3600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [first, still])
  // أول مرة: لم تفتح الرسالة بعد (لا «إغلاق» ولا فتح الجوال)، وتُفتح وحدها بعد 8 ثوانٍ
  const [opened, setOpened] = useState(!first)
  const waiting = first && !opened
  useEffect(() => {
    if (!waiting || !unknown || view !== 'lock') return
    const t = setTimeout(() => { setOpened(true); go('chat') }, 8000)
    return () => clearTimeout(t)
  })
  // بعد الرسائل: «المتابعة إلى الاستقبال» (صفحة «تذكير» محذوفة، CHANGES-6 §2)
  const [goReady, setGoReady] = useState(false)
  useEffect(() => {
    if (!first || !caseDone) return
    const t = setTimeout(() => setGoReady(true), still ? 0 : 1500)
    return () => clearTimeout(t)
  }, [first, caseDone, still])
  // دعاء الموتى إشعار منبثق في كل فتح للجوال بعد نصف ثانية، وأول مرة بعد قراءة رسالة التحقيق (CHANGES-6 §8)
  const [banner, setBanner] = useState(false)
  const bannerDue = useRef(true)
  useEffect(() => {
    if (!bannerDue.current || (first && !caseDone)) return
    bannerDue.current = false
    const t = setTimeout(() => setBanner(true), 500)
    return () => { clearTimeout(t); bannerDue.current = true }
  }, [first, caseDone])
  // ما قُرئ، والرسالة أو الملاحظة التي يُفتح عليها التطبيق من إشعار القفل
  const read = memory.use().read
  const [at, setAt] = useState<number | undefined>(undefined)
  // إغلاقه أول مرة: يصغر ويطير إلى ☰
  const device = useRef<HTMLDivElement>(null)
  const [flyTo, setFlyTo] = useState<string | null>(null)

  const go = (v: View, on?: number) => { arm(); sfx.click(); if (v === 'chat') setOpened(true); setAt(on); setStack(s => [...s, view]); setView(v) }
  const back = () => {
    sfx.click()
    if (!stack.length) return close()
    setView(stack[stack.length - 1])
    setStack(s => s.slice(0, -1))
  }
  const close = () => {
    const dot = document.querySelector('.w-dot')?.getBoundingClientRect()
    const box = device.current?.getBoundingClientRect()
    if (first && !still && dot && box) {
      // أول مرة: يصغر ويطير إلى ☰ ليُعرف مكانه
      const dx = dot.left + dot.width / 2 - (box.left + box.width / 2)
      const dy = dot.top + dot.height / 2 - (box.top + box.height / 2)
      setFlyTo(`translate(${dx}px, ${dy}px) scale(0.06)`)
      setTimeout(onClose, 650)
      return
    }
    setUp(false)
    setTimeout(onClose, still ? 0 : 320)
  }

  const notices: Notice[] = [
    ...(first && unknown && !caseDone ? [{ key: 'unk', app: PHONE.unknown, time: 'الآن', body: INTRO.messages[0], hot: true, open: 'chat' as View }] : []),
    // الأذكار: واضحة دائمًا، ولا تفتح شيئًا
    ...(salawat ? [{ key: 'salawat', app: PHONE.adhkarApp, time: PHONE.salawat[1], body: PHONE.salawat[0], keep: true, drop: first }] : []),
    // إشعارا سوسي في بطاقة واحدة مكدسة (أحدثهما أعلى)، فلا يُقص شيء على الشاشات الصغيرة
    ...PHONE.notes.reduce<Notice[]>((out, [app, time, body], i) => {
      const prev = out[out.length - 1]
      if (prev && prev.app === app) {
        prev.more = [...(prev.more ?? []), body]
        return out
      }
      const open = (app.startsWith('سوسي') ? 'sosi' : app === 'المنبّه' ? 'alarm' : app === 'التقويم' ? 'cal' : app === 'البريد' ? 'mail' : 'notes') as View
      // البريد والملاحظات يُفتحان على الرسالة نفسها
      const on = open === 'mail' ? Math.max(0, PHONE.mail.findIndex(m => m.subject === body)) : open === 'notes' ? Math.max(0, NOTES.findIndex(n => n.text === body)) : undefined
      out.push({ key: `n${i}`, app, time, body, open, at: on, unread: !read.includes(readKey(open, on)) })
      return out
    }, []),
  ]

  return toBody(
    <div className={`ph-layer ${up ? 'up' : ''} ${first ? 'first' : ''} ${flyTo ? 'flying' : ''}`} role="dialog" aria-modal="true" aria-label="الجوال">
      <div className="ph-device" ref={device} style={flyTo ? { transform: flyTo } : undefined}>
        <div className="ph-screen">
          {view === 'lock' && (
            <LockScreen
              notices={notices}
              onOpen={n => n.open && go(n.open, n.at)}
              onUnlock={() => go('home')}
              guided={first}
              locked={waiting}
              hint={n =>
                !first ? null
                  : n.key === 'unk' ? <p className="ph-hint">{PHONE.openMessage}</p>
                    : null}
              action={first && caseDone && goReady ? <button type="button" className="ph-btn ph-go ph-go-alone" onClick={close}>{PHONE.toReception}</button> : null}
            />
          )}
          {view === 'chat' && <CaseChat live={first && !caseDone} onFinish={() => { setCaseDone(true); setStack([]); setView('lock'); vibrate(30) }} />}
          {view === 'home' && <Home onOpen={app => go(APP_VIEW[app])} />}
          {view === 'mail' && <MailApp onBack={back} initial={at} />}
          {view === 'sosi' && <SosiApp onBack={back} />}
          {view === 'cal' && <CalendarApp onBack={back} />}
          {view === 'alarm' && <AlarmApp onBack={back} onStudy={() => { close(); onStudy() }} />}
          {view === 'notes' && <NotesApp onBack={back} initial={at} />}
          {view === 'mission' && <MissionApp onBack={back} />}
          <div className="ph-glare" aria-hidden="true" />
          {banner && <Banner app={PHONE.adhkarApp} time={PHONE.maghfira[1]} body={PHONE.maghfira[0]} still={still} onDone={() => setBanner(false)} />}
          {/* شريط الرجوع: سحب للأعلى أو نقرة */}
          {/* على شاشة القفل: السحب للأعلى يفتح الجوال؛ وفي غيرها رجوع */}
          {!waiting && <HomeBar onBack={view === 'lock' ? () => go('home') : back} />}
        </div>
      </div>
      {/* لا «إغلاق» قبل أن تفتح الرسالة أول مرة؛ «تخطي» يبقى في القائمة ☰ */}
      {!waiting && !flyTo && <button type="button" className="ph-close" onClick={close} aria-label={PHONE.close}>{PHONE.close}</button>}
    </div>
  )
}

/**
 * إشعار منبثق من أعلى الشاشة فوق ما يُعرض (CHANGES-6 §8): 4 ثوانٍ ثم يرتفع، أو بسحبه للأعلى أو نقرة.
 * لا يفتح شيئًا، بلا صوت ولا اهتزاز، ولا يحجب إلا مساحته. مع تقليل الحركة: تلاشٍ.
 */
function Banner({ app, time, body, still, onDone }: { app: string; time: string; body: string; still: boolean; onDone: () => void }) {
  const [out, setOut] = useState(false)
  const y0 = useRef<number | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setOut(true), 4000)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!out) return
    const t = setTimeout(onDone, still ? 250 : 380)
    return () => clearTimeout(t)
    // onDone ثابتة لهذا الإشعار
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out, still])
  return (
    <div
      className={`ph-banner ${out ? 'out' : ''}`}
      role="status"
      onPointerDown={e => { y0.current = e.clientY }}
      onPointerUp={e => { if (y0.current !== null && y0.current - e.clientY > 16) setOut(true); y0.current = null }}
      onClick={() => setOut(true)}
    >
      <Icon kind="adhkar" />
      <span className="ph-n-text">
        <span className="ph-n-head"><span>{app}</span><span>{time}</span></span>
        <span className="ph-n-body">{body}</span>
      </span>
    </div>
  )
}

function HomeBar({ onBack }: { onBack: () => void }) {
  const y0 = useRef<number | null>(null)
  return (
    <button
      type="button"
      className="ph-homebar"
      aria-label="رجوع"
      onPointerDown={e => { y0.current = e.clientY }}
      onPointerUp={e => { if (y0.current !== null && y0.current - e.clientY > 24) onBack(); y0.current = null }}
      onClick={onBack}
    ><span /></button>
  )
}

/** guided: أول مرة ينبض الإشعار المطلوب وتخفت البقية، وتحته hint. locked: لا يُفتح الجوال قبل الرسالة */
function LockScreen({ notices, onOpen, onUnlock, guided = false, locked = false, hint, action }: {
  notices: Notice[]
  onOpen: (n: Notice) => void
  onUnlock: () => void
  guided?: boolean
  locked?: boolean
  hint?: (n: Notice) => ReactNode
  /** زر تحت الإشعارات (أول مرة: «المتابعة إلى الاستقبال») */
  action?: ReactNode
}) {
  return (
    <div className={`ph-lock ${guided && notices.some(n => n.hot) ? 'guided' : ''}`}>
      <Wallpaper />
      <p className="ph-city">{PHONE.city.split(' ')[0]} <span dir="ltr">{PHONE.city.split(' ')[1]}</span></p>
      <p className="ph-time" dir="ltr">1:47</p>
      <ul className="ph-notices">
        {notices.map(n => {
          const inner = (
            <>
              <Icon kind={n.key === 'unk' ? 'unknown' : n.app === PHONE.adhkarApp ? 'adhkar' : NOTE_ICON(n.app)} />
              <span className="ph-n-text">
                <span className="ph-n-head"><span>{n.app}{n.unread && <i className="ph-unread" aria-label="لم يُقرأ" />}</span><span>{n.time}</span></span>
                <span className="ph-n-body">{n.body}</span>
                {n.more?.map(m => <span key={m} className="ph-n-body">{m}</span>)}
              </span>
            </>
          )
          return (
            <li key={n.key} className={`ph-notice ${n.hot ? 'hot' : ''} ${n.keep ? 'keep' : ''} ${n.drop ? 'drop' : ''}`}>
              {/* ما لا يفتح شيئًا (الأذكار) يُقرأ فقط، بلا زر */}
              {n.open ? <button type="button" onClick={() => onOpen(n)}>{inner}</button> : <div className="ph-n-static">{inner}</div>}
              {n.hot && hint?.(n)}
            </li>
          )
        })}
      </ul>
      {action}
      <Swan />
      {!locked && <button type="button" className="ph-unlock" onClick={onUnlock} aria-label="فتح الجوال" />}
    </div>
  )
}

function AppFrame({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="ph-app">
      <header className="ph-app-head">
        <button type="button" className="ph-back" onClick={onBack} aria-label="رجوع">‹</button>
        <h2>{title}</h2>
      </header>
      <div className="ph-app-body">{children}</div>
    </div>
  )
}

/** القضية: رسائل الرقم المجهول حرفيًا، و«يكتب الآن…» ثانية واحدة، ونقرة تسرّع */
function CaseChat({ live, onFinish }: { live: boolean; onFinish: () => void }) {
  const total = INTRO.messages.length
  const [shown, setShown] = useState(live ? 0 : total)
  const [typing, setTyping] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!live) return
    if (shown >= total) {
      setTyping(false)
      const t = setTimeout(onFinish, 1600)
      return () => clearTimeout(t)
    }
    setTyping(true)
    const t = setTimeout(() => { setTyping(false); setShown(n => n + 1); sfx.click() }, 1000)
    return () => clearTimeout(t)
    // onFinish ثابتة في هذه الجلسة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, shown, total])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [shown, typing])
  const speed = () => { if (shown < total) { setTyping(false); setShown(n => n + 1) } }
  return (
    <AppFrame title={PHONE.unknown} onBack={onFinish}>
      <div className="ph-thread" onClick={speed} role="log" aria-live="polite">
        {INTRO.messages.slice(0, shown).map((m, i) => (
          <p key={i} className="ph-bubble in"><Bold text={m} /><time>1:47 ص</time></p>
        ))}
        {typing && <p className="ph-bubble in typing" aria-label={INTRO.typing}><i /><i /><i /></p>}
        <div ref={end} />
      </div>
    </AppFrame>
  )
}

function Home({ onOpen }: { onOpen: (app: string) => void }) {
  const sound = story.use().sound
  const read = memory.use().read
  // كتم الصوت: أيقونة صغيرة على الشاشة الرئيسية (CHANGES-5 §9)
  const toggle = () => { patch(st => ({ sound: !st.sound })); setSound(!sound); if (!sound) sfx.click() }
  return (
    <div className="ph-home">
      <Wallpaper />
      <p className="ph-time small" dir="ltr">1:47</p>
      <button type="button" className="ph-mute" onClick={toggle} aria-pressed={!sound} aria-label={sound ? 'كتم الصوت' : 'تشغيل الصوت'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /> : <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg>
      </button>
      <ul className="ph-apps">
        {PHONE.apps.map(a => {
          // دائرة حمراء بعدد ما لم يُقرأ، كالجوالات الحقيقية
          const n = unreadOf(a, read)
          return (
            <li key={a}>
              <button type="button" onClick={() => onOpen(a)} aria-label={n ? `${a} (${n.toLocaleString('ar-SA')} لم يُقرأ)` : undefined}>
                <span className="ph-icon-wrap"><Icon kind={APP_ICON[a]} />{n > 0 && <b className="ph-badge" aria-hidden="true">{n.toLocaleString('ar-SA')}</b>}</span>
                <span>{a}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** initial: الرسالة التي يفتح عليها إشعار القفل */
function MailApp({ onBack, initial }: { onBack: () => void; initial?: number }) {
  const [open, setOpen] = useState<number | null>(initial ?? null)
  const read = memory.use().read
  useEffect(() => { if (open !== null) markRead(`mail:${open}`) }, [open])
  const [replied, setReplied] = useState(false)
  if (open !== null) {
    const m = PHONE.mail[open]
    return (
      <AppFrame title={m.from} onBack={() => { setOpen(null); setReplied(false) }}>
        <h3 className="ph-mail-subj">{m.subject}</h3>
        <div className="ph-mail-body">{m.body.map((l, i) => <p key={i}>{l}</p>)}</div>
        {replied ? <p className="ph-toast" role="status" ref={el => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })}>{PHONE.mailReply}</p> : <button type="button" className="ph-btn ghost" onClick={() => { setReplied(true); vibrate(15) }}>رد</button>}
      </AppFrame>
    )
  }
  return (
    <AppFrame title="البريد" onBack={onBack}>
      <ul className="ph-list">
        {PHONE.mail.map((m, i) => (
          <li key={i} className={read.includes(`mail:${i}`) ? '' : 'unread'}><button type="button" onClick={() => setOpen(i)}><strong>{m.from}</strong><span>{m.subject}</span></button></li>
        ))}
      </ul>
    </AppFrame>
  )
}

function SosiApp({ onBack }: { onBack: () => void }) {
  const mem = memory.use()
  useEffect(() => markRead('sosi'), [])
  const [forgot, setForgot] = useState(mem.sosi.length >= 3)
  const pick = (i: number) => {
    if (mem.sosi.includes(i)) return
    sfx.click()
    memory.set(m => ({ ...m, sosi: [...m.sosi, i] }))
  }
  useEffect(() => {
    if (mem.sosi.length < 3 || forgot) return
    const t = setTimeout(() => { setForgot(true); vibrate(15) }, 2000)
    return () => clearTimeout(t)
  }, [mem.sosi.length, forgot])
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [mem.sosi.length, forgot])
  return (
    <AppFrame title={PHONE.sosi.name} onBack={onBack}>
      <div className="ph-thread">
        {PHONE.sosi.messages.map((m, i) => <p key={i} className="ph-bubble in">{m}<time>{PHONE.sosi.times[i]}</time></p>)}
        {mem.sosi.map(i => (
          <div key={i}>
            <p className="ph-bubble out">{PHONE.sosi.replies[i][0]}</p>
            <p className="ph-bubble in">{PHONE.sosi.replies[i][1]}</p>
          </div>
        ))}
        {forgot && <p className="ph-bubble in">{PHONE.sosi.forgot}</p>}
        <div ref={end} />
      </div>
      <div className="ph-replies">
        {PHONE.sosi.replies.map(([r], i) => !mem.sosi.includes(i) && (
          <button key={i} type="button" onClick={() => pick(i)}>{r}</button>
        ))}
      </div>
    </AppFrame>
  )
}

function CalendarApp({ onBack }: { onBack: () => void }) {
  useEffect(() => markRead('cal'), [])
  // ديسمبر 2026: يبدأ الثلاثاء؛ الأسبوع من الأحد
  const first = new Date(2026, 11, 1).getDay()
  const cells = [...Array(first).fill(null), ...Array.from({ length: 31 }, (_, i) => i + 1)]
  const exam = new Date(2026, 11, 30)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const left = Math.round((exam.getTime() - today.getTime()) / 86400000)
  return (
    <AppFrame title="ديسمبر 2026" onBack={onBack}>
      <div className="ph-cal" role="grid">
        {['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(d => <span key={d} className="ph-cal-h">{d}</span>)}
        {cells.map((d, i) => (
          <span key={i} className={`ph-cal-d ${d === 30 ? 'exam' : ''} ${d && (first + d - 1) % 7 === 4 ? 'thu' : ''}`}>{d ?? ''}</span>
        ))}
      </div>
      <ul className="ph-cal-events">
        <li className="exam"><strong>30</strong> {PHONE.calendar.exam}{left >= 0 && <em> · {left.toLocaleString('ar-SA')} يوم</em>}</li>
        <li><strong>كل خميس</strong> {PHONE.calendar.thursday}</li>
      </ul>
    </AppFrame>
  )
}

function AlarmApp({ onBack, onStudy }: { onBack: () => void; onStudy: () => void }) {
  const mem = memory.use()
  useEffect(() => markRead('alarm'), [])
  return (
    <AppFrame title="المنبّه" onBack={onBack}>
      <ul className="ph-alarms">
        {PHONE.alarms.map((a, i) => {
          const on = i === 0 && mem.alarm
          return (
            <li key={a.label}>
              <span><strong>{a.label}</strong>{a.note && <small>{a.note}</small>}</span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={a.label}
                className={`ph-switch ${on ? 'on' : ''}`}
                disabled={i > 0}
                onClick={() => { memory.set(m => ({ ...m, alarm: !m.alarm })); vibrate(15); sfx.click() }}
              ><i /></button>
            </li>
          )
        })}
      </ul>
      {mem.alarm && (
        <div className="ph-finally" role="status">
          <p>{PHONE.alarmOn}</p>
          <button type="button" className="ph-btn" onClick={onStudy}>{INTRO.study}</button>
        </div>
      )}
    </AppFrame>
  )
}

/** initial: الملاحظة التي يفتح عليها إشعار القفل */
function NotesApp({ onBack, initial }: { onBack: () => void; initial?: number }) {
  const mem = memory.use()
  const [open, setOpen] = useState<number | null>(initial ?? null)
  const [shake, setShake] = useState(false)
  const notes = NOTES
  useEffect(() => { if (open !== null) markRead(`note:${open}`) }, [open])
  if (open !== null) {
    const n = notes[open]
    const key = (j: number) => `${open}:${j}`
    const checked = (j: number, def: boolean) => mem.checks[key(j)] ?? def
    return (
      <AppFrame title={n.bare ? '' : n.title} onBack={() => setOpen(null)}>
        <div className={`ph-note ${n.bare ? 'bare' : ''} ${n.quote ? 'quote' : ''}`}>
          {n.time && <time>{n.time}</time>}
          {n.text && <p>{n.text}</p>}
          {n.quote && <p className="ph-quote-by">{n.title}</p>}
          {n.items && (
            <ul className="ph-checks">
              {n.items.map(([t, def], j) => (
                <li key={j}>
                  <label><input type="checkbox" checked={checked(j, def)} onChange={() => memory.set(m => ({ ...m, checks: { ...m.checks, [key(j)]: !checked(j, def) } }))} /><span>{t}</span></label>
                </li>
              ))}
            </ul>
          )}
          {n.monster && (
            <>
              <img
                src={monsterUrl}
                alt=""
                className={`ph-monster ${shake ? 'shake' : ''}`}
                onClick={() => { setShake(true); vibrate(20); setTimeout(() => setShake(false), 500) }}
              />
              {checked(0, false) && <p className="ph-left" role="status">{n.monster}</p>}
            </>
          )}
        </div>
      </AppFrame>
    )
  }
  return (
    <AppFrame title="الملاحظات" onBack={onBack}>
      <ul className="ph-list">
        {notes.map((n, i) => (
          <li key={i} className={mem.read.includes(`note:${i}`) ? '' : 'unread'}><button type="button" onClick={() => setOpen(i)}><strong>{n.bare && !n.quote ? n.title : n.title}</strong><span>{n.text ?? n.items?.map(x => x[0]).join(' · ')}</span></button></li>
        ))}
      </ul>
    </AppFrame>
  )
}

// ───────── «المهمة»: المسار وملفات الشخصيات ─────────

/** أين وصلت في المسار: أول عقدة لم تُنجز (6 = أُغلقت القضية) */
function missionStep(s: ReturnType<typeof story.get>) {
  const ch1 = chapters.find(c => c.n === 1)!.parts.flatMap(p => p.sections).map(x => x.id)
  const done = [
    // البوابة: وصلت رسالة التحقيق أمامها؛ التفتيش: استُلمت الأغراض أو وصلت الاستقبال (CHANGES-6 §6)
    s.arrived || s.phone,
    s.arrived || s.tray === 2,
    s.card,
    s.doors.includes(1) || ch1.every(id => s.evidence.includes(id)),
    s.doors.includes(1),
    s.doors.includes(7),
  ]
  const i = done.indexOf(false)
  return i < 0 ? done.length : i
}

function MissionApp({ onBack }: { onBack: () => void }) {
  const s = story.use()
  const [tab, setTab] = useState(0)
  const at = missionStep(s)
  return (
    <AppFrame title={MISSION.app} onBack={onBack}>
      <div className="ph-tabs" role="tablist">
        {MISSION.tabs.map((t, i) => (
          <button key={t} type="button" role="tab" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => { sfx.click(); setTab(i) }}>{t}</button>
        ))}
      </div>
      {tab === 0 ? (
        <ol className="ph-path" role="tabpanel" aria-label={MISSION.tabs[0]}>
          {MISSION.path.map((p, i) => {
            const state = i < at ? 'done' : i === at ? 'now' : 'next'
            const [head, ...rest] = p.split(': ')
            return (
              <li key={i} className={state} aria-current={state === 'now' ? 'step' : undefined}>
                <span className="ph-knot" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
                <p>{rest.length ? <><b>{head}:</b> {rest.join(': ')}</> : p}</p>
              </li>
            )
          })}
        </ol>
      ) : (
        <ul className="ph-people" role="tabpanel" aria-label={MISSION.tabs[1]}>
          {MISSION.people.map(x => (
            <li key={x.who}>
              <span className={`ph-face ph-face-${x.who}`} aria-hidden="true">
                {x.who === 'om' ? <OmWaraq scarf={SCARF.ground} /> : x.who === 'mizlaj' ? <Mizlaj awake /> : <Shadow />}
              </span>
              <span><b>{x.name}</b><span>{x.text}</span></span>
            </li>
          ))}
        </ul>
      )}
    </AppFrame>
  )
}

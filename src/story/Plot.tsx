// «نظرة على الحبكة» (CHANGES-5 §5): القصة حتى نهايتها في نحو دقيقة، بلا أسئلة ولا مشي.
// لقطات من المشاهد الموجودة: البوابة، رسالة الجوال، أم ورق، مِزلاج، مداخل الفصول السبعة تنفتح تباعًا، ثم الختام كاملًا وإشعار X.
// نقرة تنتقل إلى اللقطة التالية، و«إغلاق» يرجع إلى البداية. لا يفتح بابًا ولا يغيّر شيئًا من التقدم المحفوظ.
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useTitle } from '../useTitle'
import { Mizlaj, OmWaraq, SCARF } from './Characters'
import Ending from './Ending'
import { Bold, Swan, Wallpaper } from './PhoneReal'
import { IdCard, reduced } from './pieces'
import { ROOMS, zoneColor } from './rooms'
import { GUIDE, INTRO, MIZLAJ, OM, PHONE, RANKS, ROOM_NAMES } from './script'
import { arm, setSound, sfx } from './sound'
import { patch, story } from './state'
import { Subtitle } from './Subtitle'
import { ar } from './useRoom'
import { hasWebGL } from './webgl'
import './phone.css'
import './story.css'
import './world3d.css'

const PlotDoors3D = lazy(() => import('./PlotDoors3D'))

type Shot = 'gate' | 'phone' | 'om' | 'mizlaj' | 'doors' | 'ending' | 'end'
const SHOTS: Shot[] = ['gate', 'phone', 'om', 'mizlaj', 'doors', 'ending', 'end']
/** مدة اللقطات القصيرة (ملّي ثانية)؛ المداخل والختام تمضي بإيقاعها */
const LEN: Partial<Record<Shot, number>> = { gate: 4000, phone: 9000, om: 5500, mizlaj: 5000 }

export default function Plot() {
  useTitle(INTRO.plot)
  const navigate = useNavigate()
  const still = useMemo(reduced, [])
  const sound = story.use().sound
  const [i, setI] = useState(0)
  const shot = SHOTS[i]
  const next = () => { sfx.click(); setI(k => Math.min(k + 1, SHOTS.length - 1)) }
  useEffect(() => setSound(sound), [sound])

  useEffect(() => {
    const ms = LEN[shot]
    if (!ms) return
    const t = setTimeout(next, still ? Math.min(ms, 3000) : ms)
    return () => clearTimeout(t)
  })

  const close = () => { patch(() => ({ introSeen: false })); navigate('/') }
  const enter = () => { arm(); patch(() => ({ introSeen: true })); navigate(hasWebGL() ? '/story' : '/') }
  // اللقطات القصيرة: أي نقرة تنتقل؛ المداخل والختام لهما نقراتهما
  const tapNext = shot === 'gate' || shot === 'phone' || shot === 'om' || shot === 'mizlaj'

  return (
    <div className={`plot shot-${shot}`} onClick={tapNext ? () => { arm(); next() } : undefined}>
      {shot === 'gate' && (
        <div className="plot-gate">
          <img src="/intro.jpg" alt="" />
          <p className="plot-cap">{GUIDE.time}</p>
        </div>
      )}

      {shot === 'phone' && <PlotPhone still={still} />}

      {shot === 'om' && (
        <div className="plot-stage">
          <div className="plot-om"><OmWaraq scarf={SCARF.ground} /></div>
          <div className="plot-card"><IdCard rank={RANKS[0]} /></div>
          <Subtitle who="om" text={OM.first[0]} still={still} />
        </div>
      )}

      {shot === 'mizlaj' && (
        <div className="plot-stage">
          <div className="plot-mizlaj"><Mizlaj awake /></div>
          <Subtitle who="mizlaj" text={MIZLAJ.first[0]} still={still} />
        </div>
      )}

      {shot === 'doors' && <PlotDoors onDone={next} />}

      {shot === 'ending' && <Ending preview onFinish={next} />}

      {shot === 'end' && (
        <div className="plot-end">
          <span className="done-thread" aria-hidden="true" />
          <h1 className="plot-end-t">ليلة في رَصين</h1>
          <button type="button" className="btn btn-torch btn-wide" onClick={enter}>{INTRO.enter}</button>
        </div>
      )}

      <div className="plot-bar" onClick={e => e.stopPropagation()}>
        <button type="button" className="plot-close" onClick={close}>{PHONE.close}</button>
        <ol className="plot-dots" aria-label={`اللقطة ${ar(i + 1)} من ${ar(SHOTS.length)}`}>
          {SHOTS.map((s, k) => <li key={s} className={k < i ? 'done' : k === i ? 'now' : ''} />)}
        </ol>
        {tapNext && <button type="button" className="plot-next" onClick={() => { arm(); next() }}>التالي</button>}
      </div>
    </div>
  )
}

/** رسالة الجوال: إشعار «رقم مجهول» ثم رسائل القضية تصل تباعًا */
function PlotPhone({ still }: { still: boolean }) {
  const [shown, setShown] = useState(still ? INTRO.messages.length : 0)
  useEffect(() => {
    if (shown >= INTRO.messages.length) return
    const t = setTimeout(() => { setShown(n => n + 1); sfx.click() }, shown ? 1500 : 900)
    return () => clearTimeout(t)
  }, [shown])
  return (
    <div className="ph-layer up plot-phone">
      <div className="ph-device">
        <div className="ph-screen">
          <div className="ph-lock">
            <Wallpaper />
            <p className="ph-time" dir="ltr">1:47</p>
            <Swan />
          </div>
          <div className="plot-thread" role="log" aria-live="polite">
            <p className="plot-from">{PHONE.unknown}</p>
            {INTRO.messages.slice(0, shown).map((m, k) => <p key={k} className="ph-bubble in"><Bold text={m} /></p>)}
          </div>
        </div>
      </div>
    </div>
  )
}

/** مداخل الفصول السبعة تنفتح تباعًا؛ بلا WebGL: أبواب ملونة تنفتح */
function PlotDoors({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0)
  const gl = useMemo(hasWebGL, [])
  const r = ROOMS[n]
  const step = () => (n < 6 ? setN(k => Math.min(k + 1, 6)) : onDone())
  useEffect(() => {
    if (gl) return
    const t = setTimeout(step, reduced() ? 600 : 1400)
    return () => clearTimeout(t)
  })
  return (
    <div className="plot-doors" onClick={() => { arm(); step() }}>
      {gl ? (
        <Suspense fallback={<div className="ent-wait" />}>
          <PlotDoors3D n={n} onDoor={step} />
        </Suspense>
      ) : (
        <div className="plot-door2d" key={n} style={{ ['--zone' as string]: zoneColor(r) }}>
          <span className="plot-door2d-leaf" />
          <p><b>{ROOM_NAMES[n]}</b><small>الفصل {ar(n + 1)}</small></p>
        </div>
      )}
      <p className="plot-count" aria-live="polite">{ar(n + 1)} / {ar(7)}</p>
    </div>
  )
}

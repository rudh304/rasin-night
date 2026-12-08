// الختام (CHANGES-5 §6): القبض على النسيان، ثم ملف القضية يُختم «تم إغلاق القضية»، والخروج من باب مِزلاج،
// ثم منشور رغد على الجوال، ثم صفحة الختام بأسلوب «الخيط الأحمر».
// preview: «نظرة على الحبكة» تعرض المشاهد نفسها دون أن يُحفظ شيء، وonFinish بعد المنشور.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link } from 'react-router'
import { SiteFooter } from '../components/SiteFooter'
import { Mizlaj } from './Characters'
import { Epilogue } from './Epilogue'
import { reduced, Shadow } from './pieces'
import { ENDING } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { patch, story } from './state'
import { LiftSheet, StoryMenu } from './StoryMenu'
import './story.css'

type Step = 'catch' | 'caught' | 'file' | 'exit1' | 'exit2' | 'epilogue' | 'done'

export default function Ending({ preview = false, onFinish }: { preview?: boolean; onFinish?: () => void }) {
  const s = story.use()
  const [step, setStep] = useState<Step>(!preview && s.finished ? 'done' : 'catch')
  const [shadowXY, setShadowXY] = useState<[number, number] | null>(null)
  const [lift, setLift] = useState(false)
  const drag = useRef<[number, number] | null>(null)
  const dragged = useRef(false)

  useEffect(() => setSound(s.sound), [s.sound])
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
  // في «نظرة على الحبكة» تمضي المشاهد وحدها، ونقرة تسبقها
  useEffect(() => {
    if (!preview) return
    const next: Partial<Record<Step, () => void>> = { catch: catchIt, caught: () => go('file'), exit1: () => go('exit2'), exit2: () => go('epilogue') }
    const f = next[step]
    if (!f) return
    const t = setTimeout(f, reduced() ? 400 : step === 'catch' ? 1500 : step === 'caught' ? 1800 : 2300)
    return () => clearTimeout(t)
  })

  const go = (to: Step) => {
    if (to === 'done') {
      if (preview) return onFinish?.()
      patch(() => ({ finished: true }))
    }
    setStep(to)
  }

  const catchIt = () => {
    if (step !== 'catch') return
    sfx.good()
    vibrate([40, 60, 120])
    if (!preview) patch(() => ({ caught: true }))
    setStep('caught')
  }
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    drag.current = [e.clientX, e.clientY]
    dragged.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return
    const x = e.clientX - drag.current[0]
    const y = e.clientY - drag.current[1]
    if (Math.hypot(x, y) > 8) dragged.current = true
    setShadowXY([x, y])
  }
  const up = () => {
    drag.current = null
    setShadowXY(null)
    // السحب نحو مِزلاج يكفي؛ والنقرة بديل السحب
    if (dragged.current) catchIt()
  }

  if (step === 'done') {
    return (
      <div className="ending ending-done">
        <div className="sc-top"><StoryMenu /></div>
        <main className="end-page">
          <span className="done-thread" aria-hidden="true" />
          <h1 className="done-h">{ENDING.caught}</h1>
          <nav className="done-links" aria-label="بعد الختام">
            <Link to="/" onClick={() => patch(() => ({ introSeen: true }))}>جولة سريعة</Link>
            <Link to="/lab">غرفة التحقيق</Link>
            <button type="button" onClick={() => setLift(true)}>المصعد</button>
          </nav>
        </main>
        <SiteFooter />
        {lift && <LiftSheet onClose={() => setLift(false)} />}
      </div>
    )
  }

  return (
    <div className="ending">
      {!preview && <div className="sc-top"><StoryMenu /></div>}
      <section className={`stage ${step === 'caught' ? 'lit' : ''}`} aria-live="polite">
        {(step === 'catch' || step === 'caught') && (
          <div className="catch">
            <div className="catch-mizlaj"><Mizlaj awake /></div>
            {step === 'catch' ? (
              <button
                type="button"
                className="catch-shadow"
                style={shadowXY ? { transform: `translate(${shadowXY[0]}px, ${shadowXY[1]}px)` } : undefined}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => { drag.current = null; setShadowXY(null) }}
                onClick={() => { if (!dragged.current) catchIt() }}
                aria-label="النسيان محاصر عند مِزلاج: النقر أو السحب للقبض عليه"
              >
                <Shadow />
              </button>
            ) : (
              <p className="caught-banner">{ENDING.caught}</p>
            )}
            <p className="catch-hint">{step === 'catch' ? 'نقر النسيان أو سحبه للقبض عليه' : ''}</p>
            {step === 'caught' && (
              <button type="button" className="btn btn-torch btn-wide" onClick={() => go('file')} autoFocus>التالي</button>
            )}
          </div>
        )}

        {step === 'file' && <CaseFile auto={preview} onDone={() => go('exit1')} />}

        {(step === 'exit1' || step === 'exit2') && (
          <button type="button" className="exit" onClick={() => go(step === 'exit1' ? 'exit2' : 'epilogue')} aria-label="التالي">
            <p className="speech">{step === 'exit1' ? ENDING.mizlajExit : ENDING.mizlajReport}</p>
            <span className={`exit-door ${step === 'exit2' ? 'open' : ''}`}><Mizlaj awake /></span>
          </button>
        )}

        {/* بعد باب مِزلاج: منشور رغد، و«إغلاق» يكمل إلى صفحة الختام */}
        {step === 'epilogue' && <Epilogue auto={preview} onDone={() => go('done')} />}
      </section>
    </div>
  )
}

/** ملف القضية: كحلي بخيط أحمر، ينزلق إلى منتصف الشاشة؛ نقرة تفتحه فيُختم «تم إغلاق القضية» */
function CaseFile({ auto, onDone }: { auto: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [signed, setSigned] = useState(false)
  const still = reduced()
  const openIt = () => {
    if (open) return
    arm()
    sfx.door()
    setOpen(true)
    setTimeout(() => { sfx.knock(); vibrate([30, 40, 60]) }, still ? 0 : 650)
    setTimeout(() => setSigned(true), still ? 0 : 1500)
  }
  // في «نظرة على الحبكة» يُفتح وحده
  useEffect(() => {
    if (!auto) return
    const t = setTimeout(openIt, still ? 200 : 1400)
    return () => clearTimeout(t)
  })
  return (
    <div className={`case-folder ${open ? 'open' : ''}`}>
      <div className="cf-inner" aria-hidden={!open}>
        <p className="cf-stamp">{ENDING.stamp}</p>
        <div className={`cf-words ${signed ? 'on' : ''}`}>
          <p className="cf-wish">{ENDING.wish}</p>
          <p className="cf-sign">{ENDING.sign}</p>
        </div>
      </div>
      <button type="button" className="cf-cover" onClick={openIt} aria-label="ملف القضية: فتحه" disabled={open}>
        <span className="cf-tab" aria-hidden="true">رَصين</span>
        <span className="cf-title">ملف القضية</span>
        <span className="cf-string" aria-hidden="true" />
        <span className="cf-hint">{open ? '' : 'نقرة لفتحه'}</span>
      </button>
      {signed && !auto && <button type="button" className="btn btn-torch btn-wide cf-next" onClick={onDone} autoFocus>الخروج من باب مِزلاج</button>}
      {signed && auto && <AutoNext onDone={onDone} />}
    </div>
  )
}

function AutoNext({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, reduced() ? 600 : 2200)
    return () => clearTimeout(t)
  })
  return null
}

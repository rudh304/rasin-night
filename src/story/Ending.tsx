// الختام: القبض على النسيان، ورقة الخريجة، رسالة رغد المرشدي، والخروج من باب مِزلاج، ثم منشور رغد على الجوال.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link } from 'react-router'
import { Mizlaj, OmWaraq, SCARF } from './Characters'
import { isGold } from './logic'
import { Epilogue } from './Epilogue'
import { Printout, Shadow } from './pieces'
import { ENDING } from './script'
import { arm, setSound, sfx, vibrate } from './sound'
import { patch, story } from './state'
import './story.css'

type Step = 'before' | 'catch' | 'caught' | 'after' | 'grad' | 'raghad' | 'exit1' | 'exit2' | 'epilogue' | 'done'

/** ورقة الخريجة صورة: «خريجة» وتحتها الاسم. تُرسم في الجهاز ولا تُرسل */
async function gradImage(name: string, gold: boolean): Promise<Blob | null> {
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1350
  const ctx = c.getContext('2d')
  if (!ctx) return null
  try {
    await Promise.all([document.fonts.load('700 200px Amiri'), document.fonts.load('600 90px Alexandria')])
  } catch {
    // الخط الاحتياطي يكفي
  }
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350)
  if (gold) {
    bg.addColorStop(0, '#fbeab0')
    bg.addColorStop(0.5, '#e7c66a')
    bg.addColorStop(1, '#c9a24a')
  } else {
    bg.addColorStop(0, '#fafaf7')
    bg.addColorStop(1, '#eceee8')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1080, 1350)
  ctx.strokeStyle = gold ? '#7a5c12' : '#1b2226'
  ctx.lineWidth = 8
  ctx.strokeRect(48, 48, 984, 1254)
  ctx.lineWidth = 2
  ctx.strokeRect(70, 70, 940, 1210)
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  ctx.fillStyle = gold ? '#4a3708' : '#1b2226'
  ctx.font = "700 220px Amiri, 'Alexandria', serif"
  ctx.fillText(ENDING.grad, 540, 620)
  ctx.fillRect(340, 690, 400, 4)
  ctx.font = "600 96px Alexandria, Tahoma, sans-serif"
  const shown = name.trim() || ' '
  ctx.fillText(shown, 540, 840, 900)
  ctx.font = "400 40px Alexandria, Tahoma, sans-serif"
  ctx.fillStyle = gold ? '#6a4f10' : '#4d5a5f'
  ctx.fillText('ليلة في رَصين', 540, 1200)
  return new Promise(res => c.toBlob(res, 'image/png'))
}

export default function Ending() {
  const s = story.use()
  const focus = s.focus
  const [step, setStep] = useState<Step>(s.finished ? 'done' : focus ? 'catch' : 'before')
  const [name, setName] = useState(s.gradName)
  const [shadowXY, setShadowXY] = useState<[number, number] | null>(null)
  const drag = useRef<[number, number] | null>(null)
  const dragged = useRef(false)
  const gold = isGold(s.papers)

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

  /** في «تركيز» تُخفى الشخصيات: تُتخطى أسطرها */
  const go = (to: Step) => {
    const skip: Partial<Record<Step, Step>> = focus ? { before: 'catch', after: 'grad', exit1: 'epilogue', exit2: 'epilogue' } : {}
    const target = skip[to] ?? to
    if (target === 'done') patch(() => ({ finished: true }))
    setStep(target)
  }

  const catchIt = () => {
    if (step !== 'catch') return
    sfx.good()
    vibrate([40, 60, 120])
    patch(() => ({ caught: true }))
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

  const save = async () => {
    sfx.click()
    const blob = await gradImage(name, gold)
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${ENDING.grad}.png`
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  return (
    <div className="ending">
      <header className="hud">
        <div className="hud-row">
          <Link className="hud-btn" to="/" aria-label="الخروج إلى الفهرس">→</Link>
          <div className="hud-title"><h1>الختام</h1></div>
          <button type="button" className="hud-btn" aria-pressed={focus} onClick={() => patch(st => ({ focus: !st.focus }))}>تركيز</button>
          <button type="button" className="hud-btn" aria-pressed={s.sound} aria-label="الصوت" onClick={() => patch(st => ({ sound: !st.sound }))}>
            {s.sound ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      <section className={`stage ${step === 'caught' ? 'lit' : ''}`} aria-live="polite">
        {(step === 'catch' || step === 'caught') && (
          <div className="catch">
            {!focus && (
              <div className="catch-mizlaj"><Mizlaj awake /></div>
            )}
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
                aria-label="النسيان محاصر عند مِزلاج: انقريه أو اسحبيه للقبض عليه"
              >
                <Shadow />
              </button>
            ) : (
              <p className="caught-banner">{ENDING.caught}</p>
            )}
            <p className="catch-hint">{step === 'catch' ? 'انقري النسيان أو اسحبيه للقبض عليه' : ''}</p>
            {step === 'caught' && (
              <button type="button" className="btn btn-torch btn-wide" onClick={() => go('after')} autoFocus>التالي</button>
            )}
          </div>
        )}

        {step === 'grad' && (
          <div className="grad">
            <label className="grad-label" htmlFor="gname">اكتبي اسمك</label>
            <input id="gname" className="grad-input" value={name} maxLength={40} autoComplete="name" onChange={e => { setName(e.target.value); patch(() => ({ gradName: e.target.value })) }} />
            <p className="grad-note">الاسم يبقى في جهازك فقط ولا يُرسل.</p>
            <div className={`grad-paper ${gold ? 'gold' : ''}`}>
              <p className="grad-title">{ENDING.grad}</p>
              <p className="grad-name">{name.trim() || '…'}</p>
            </div>
            {gold && <p className="grad-note">ذهبية: جمعتِ أوراق أم ورق السبع.</p>}
            <div className="row">
              <button type="button" className="btn btn-night" disabled={!name.trim()} onClick={save}>احفظي الورقة صورة</button>
              <button type="button" className="btn btn-torch" disabled={!name.trim()} onClick={() => go('raghad')}>التالي</button>
            </div>
          </div>
        )}

        {step === 'raghad' && (
          <div className="raghad">
            <p className="raghad-paper">{ENDING.raghad}</p>
            <button type="button" className="btn btn-torch btn-wide" onClick={() => go('exit1')} autoFocus>اخرجي من باب مِزلاج</button>
          </div>
        )}

        {(step === 'exit1' || step === 'exit2') && (
          <button type="button" className="exit" onClick={() => go(step === 'exit1' ? 'exit2' : 'epilogue')} aria-label="التالي">
            <p className="speech">{step === 'exit1' ? ENDING.mizlajExit : ENDING.mizlajReport}</p>
            <span className={`exit-door ${step === 'exit2' ? 'open' : ''}`}><Mizlaj awake /></span>
          </button>
        )}

        {/* بعد باب مِزلاج: منشور رغد، و«إغلاق» يكمل إلى نهاية الموقع */}
        {step === 'epilogue' && <Epilogue onDone={() => go('done')} />}

        {step === 'done' && (
          <div className="done">
            <p className="caught-banner">{ENDING.caught}</p>
            {s.gradName && (
              <div className={`grad-paper ${gold ? 'gold' : ''}`}>
                <p className="grad-title">{ENDING.grad}</p>
                <p className="grad-name">{s.gradName}</p>
              </div>
            )}
            <p className="raghad-paper">{ENDING.raghad}</p>
            <div className="done-links">
              {s.gradName && <button type="button" className="btn btn-night btn-wide" onClick={save}>احفظي ورقة الخريجة صورة</button>}
              <Link className="btn btn-torch btn-wide" to="/">المذاكرة</Link>
              <Link className="btn btn-night btn-wide" to="/lab">غرفة التحقيق</Link>
              <Link className="btn btn-night btn-wide" to="/story/7">الغرف</Link>
              <button type="button" className="btn btn-night btn-wide" onClick={() => { patch(() => ({ finished: false })); setStep(focus ? 'catch' : 'before') }}>أعيدي الختام</button>
            </div>
          </div>
        )}

        {/* أم ورق بقبعة التخرج */}
        {!focus && (step === 'before' || step === 'after') && (
          <div className="ending-om">
            <OmWaraq scarf={SCARF.second} cap mood={step === 'after' ? 'proud' : 'calm'} shaking />
            <Printout key={step} text={step === 'before' ? ENDING.omBefore : ENDING.omAfter} onDone={() => go(step === 'before' ? 'catch' : 'grad')} className="ending-paper" autoFocus />
          </div>
        )}
      </section>
    </div>
  )
}

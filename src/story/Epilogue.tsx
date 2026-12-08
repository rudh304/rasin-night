// ختام رغد بعد الخروج من باب مِزلاج (CHARACTERS.md): الجوال يهتز ويرتفع، شاشة القفل عند الفجر بإشعار واحد،
// ونقرته تُصغّر البجعة إلى صورة الحساب في أعلى المنشور. المنشور بتصميمنا الداكن، بلا شعار X ولا أعداد.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { reduced } from './pieces'
import { toBody } from './portal'
import { Swan, Wallpaper } from './PhoneReal'
import { EPILOGUE, PHONE, X_URL } from './script'
import { arm, sfx, vibrate } from './sound'
import './phone.css'

/** بين فقرة وأخرى، ووقفة قبل السطر الأخير (ملّي ثانية) */
const STEP = 1300
const PAUSE = 1600

/** صورة الحساب؛ إن لم تُحمَّل: دائرة كحلية فيها «ر» صفراء */
function Avatar({ className = '' }: { className?: string }) {
  const [broken, setBroken] = useState(false)
  return broken
    ? <span className={`ep-avatar ep-avatar-alt ${className}`} aria-hidden="true">ر</span>
    : <img className={`ep-avatar ${className}`} src="/avatar.jpg" alt="" onError={() => setBroken(true)} />
}

/** auto: «نظرة على الحبكة» — الإشعار يُفتح وحده، والمنشور ينتهي وحده */
export function Epilogue({ onDone, auto = false }: { onDone: () => void; auto?: boolean }) {
  const still = useMemo(reduced, [])
  const [up, setUp] = useState(false)
  const [post, setPost] = useState(false)
  const [fly, setFly] = useState<DOMRect | null>(null)
  const [shown, setShown] = useState(0)
  const [lastOn, setLastOn] = useState(false)
  const screen = useRef<HTMLDivElement>(null)
  const swan = useRef<HTMLDivElement>(null)
  const avatar = useRef<HTMLAnchorElement>(null)
  const flyEl = useRef<HTMLDivElement>(null)
  const lastRef = useRef<HTMLParagraphElement>(null)
  const n = EPILOGUE.paragraphs.length

  // يهتز ويرتفع إلى يدها
  useEffect(() => {
    vibrate([60, 90, 60])
    sfx.click()
    const t = requestAnimationFrame(() => setUp(true))
    return () => cancelAnimationFrame(t)
  }, [])

  const open = () => {
    arm()
    sfx.click()
    if (!still && swan.current) setFly(swan.current.getBoundingClientRect())
    setPost(true)
  }

  // البجعة تصغر وتصير صورة الحساب الدائرية (أقل من ثانية)
  useLayoutEffect(() => {
    const el = flyEl.current, to = avatar.current?.getBoundingClientRect(), box = screen.current?.getBoundingClientRect()
    if (!fly || !el || !to || !box) return
    const at = (r: DOMRect) => ({ left: `${r.left - box.left}px`, top: `${r.top - box.top}px`, width: `${r.width}px`, height: `${r.height}px` })
    const a = el.animate([{ ...at(fly), borderRadius: '24px' }, { ...at(to), borderRadius: '50%' }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })
    a.onfinish = () => setFly(null)
    return () => a.cancel()
  }, [fly])

  // الفقرات واحدة بعد الأخرى، والأخيرة بعد وقفة
  useEffect(() => {
    if (!post) return
    if (still) { setShown(n); setLastOn(true); return }
    if (shown < n) {
      const t = setTimeout(() => setShown(k => k + 1), shown === 0 ? 900 : STEP)
      return () => clearTimeout(t)
    }
    if (!lastOn) {
      const t = setTimeout(() => setLastOn(true), PAUSE)
      return () => clearTimeout(t)
    }
  }, [post, shown, lastOn, still, n])
  // ما يظهر يبقى في النظر داخل الجوال
  useEffect(() => {
    if (lastOn) lastRef.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' })
  }, [lastOn, still])
  const all = () => { setShown(n); setLastOn(true) }
  useEffect(() => {
    if (!auto) return
    const t = !post ? setTimeout(open, 2200) : lastOn ? setTimeout(onDone, 2600) : null
    return () => { if (t) clearTimeout(t) }
  })

  return toBody(
    <div className={`ph-layer ${up ? 'up' : ''}`} role="dialog" aria-modal="true" aria-label="الجوال">
      <div className="ph-device">
        <div className="ph-screen" ref={screen}>
          {!post ? (
            <div className="ph-lock ep-lock">
              <Wallpaper dawn />
              <p className="ph-city">{PHONE.city.split(' ')[0]} <span dir="ltr">{PHONE.city.split(' ')[1]}</span></p>
              <p className="ph-time" dir="ltr">{EPILOGUE.time}</p>
              <ul className="ph-notices">
                <li className="ph-notice ep-notice">
                  <button type="button" onClick={open}>
                    <Avatar className="ph-icon" />
                    <span className="ph-n-text">
                      <span className="ph-n-head"><span>{EPILOGUE.app}</span></span>
                      <span className="ph-n-body">{EPILOGUE.notice}</span>
                    </span>
                  </button>
                </li>
              </ul>
              <div ref={swan} className="ep-swan"><Swan /></div>
            </div>
          ) : (
            <div className={`ep-post ${still ? 'ep-fade' : ''}`} onClick={all}>
              <header className="ep-head">
                <a ref={avatar} href={X_URL} target="_blank" rel="noopener noreferrer" className={`ep-who ${fly ? 'ep-hide' : ''}`} aria-label={`${EPILOGUE.name} ${EPILOGUE.handle}: ${EPILOGUE.account}`}>
                  <Avatar />
                </a>
                <a href={X_URL} target="_blank" rel="noopener noreferrer" className="ep-names">
                  <b>{EPILOGUE.name}</b>
                  <span dir="ltr">{EPILOGUE.handle}</span>
                </a>
              </header>
              <div className="ep-body" aria-live="polite">
                {EPILOGUE.paragraphs.slice(0, shown).map((p, i) => <p key={i} className="ep-p">{p}</p>)}
                {lastOn && <p ref={lastRef} className="ep-p ep-last">{EPILOGUE.last}</p>}
              </div>
              {lastOn && (
                <div className="ep-actions">
                  <a className="ph-btn ep-x" href={X_URL} target="_blank" rel="noopener noreferrer">{EPILOGUE.account}</a>
                  <button type="button" className="ep-close" onClick={e => { e.stopPropagation(); sfx.click(); onDone() }}>{EPILOGUE.close}</button>
                </div>
              )}
            </div>
          )}
          {fly && (
            <div ref={flyEl} className="ep-fly" aria-hidden="true">
              <span className="ep-fly-swan"><Swan /></span>
              <Avatar className="ep-fly-av" />
            </div>
          )}
          <div className="ph-glare" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

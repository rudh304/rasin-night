// رسالة البداية (أول زيارة فقط): شاشة سوداء، جوال يهتز، رسائل تصل واحدة واحدة، ثم ظرف مختوم.
import { Fragment, useEffect, useRef, useState } from 'react'
import { INTRO } from './script'
import { arm, sfx, vibrate } from './sound'
import './story.css'

/** «**…**» غامق */
export function Bold({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))}</>
}

const TYPING_MS = 1300

export function Letter() {
  return (
    <div className="letter">
      <p className="verse">
        <span>{INTRO.letter.verse[0]}</span>
        <span>{INTRO.letter.verse[1]}</span>
      </p>
      <p className="poet">{INTRO.letter.poet}</p>
      <p className="dua">{INTRO.letter.dua}</p>
      <p className="sign">{INTRO.letter.sign}</p>
    </div>
  )
}

export default function Intro({ onStory, onStudy }: { onStory: () => void; onStudy: () => void }) {
  const [stage, setStage] = useState<'phone' | 'chat' | 'envelope' | 'letter'>('phone')
  const [shown, setShown] = useState(0)
  const [typing, setTyping] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const total = INTRO.messages.length

  // الرسائل تصل واحدة واحدة مع «يكتب الآن…»
  useEffect(() => {
    if (stage !== 'chat') return
    if (shown >= total) {
      setTyping(false)
      return
    }
    setTyping(true)
    const t = setTimeout(() => {
      setTyping(false)
      setShown(n => n + 1)
      sfx.click()
    }, TYPING_MS)
    return () => clearTimeout(t)
  }, [stage, shown, total])

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [shown, typing])

  const open = () => {
    arm()
    vibrate(60)
    sfx.click()
    setStage('chat')
  }
  // لمسة تُظهر الرسالة التالية فورًا
  const next = () => {
    if (shown < total) setShown(n => n + 1)
    else setStage('envelope')
  }

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="رسالة من رقم مجهول">
      {stage === 'phone' && (
        <button type="button" className="intro-phone buzzing" onClick={open} aria-label="جوال يهتز، افتحيه">
          <span className="ip-screen">
            <span className="ip-notice">
              <span className="ip-from">{INTRO.from}</span>
              <span className="ip-dots" aria-hidden="true">● ● ●</span>
            </span>
          </span>
        </button>
      )}

      {stage === 'chat' && (
        <div className="intro-chat">
          <div className="ip-head">{INTRO.from}</div>
          <div className="ip-thread" onClick={next} role="log" aria-live="polite">
            {INTRO.messages.slice(0, shown).map((m, i) => (
              <p key={i} className="ip-msg"><Bold text={m} /></p>
            ))}
            {typing && <p className="ip-typing">يكتب الآن…</p>}
            <div ref={end} />
          </div>
          <div className="ip-actions">
            {shown < total ? (
              <>
                <button type="button" className="btn btn-night" onClick={() => setShown(total)}>تخطٍّ</button>
                <button type="button" className="btn btn-torch" onClick={next}>التالي</button>
              </>
            ) : (
              <button type="button" className="btn btn-torch btn-wide" onClick={() => setStage('envelope')}>افتحي الظرف</button>
            )}
          </div>
        </div>
      )}

      {stage === 'envelope' && (
        <button type="button" className="envelope sealed" onClick={() => { sfx.tear(); setStage('letter') }} aria-label="ظرف مختوم، افتحيه">
          <svg viewBox="0 0 240 160" aria-hidden="true">
            <rect x="4" y="4" width="232" height="152" rx="8" fill="#E9DCAE" />
            <path d="M4 12l116 78 116-78" fill="none" stroke="#B98A4A" strokeWidth="5" />
            <circle cx="120" cy="88" r="24" fill="#AE3F2A" />
            <circle cx="120" cy="88" r="15" fill="none" stroke="#7A2A1C" strokeWidth="3" />
          </svg>
        </button>
      )}

      {stage === 'letter' && (
        <div className="intro-letter">
          <Letter />
          <div className="ip-actions ip-actions-col">
            <button type="button" className="btn btn-torch btn-wide" onClick={onStory}>{INTRO.story}</button>
            <button type="button" className="btn btn-night btn-wide" onClick={onStudy}>{INTRO.study}</button>
          </div>
        </div>
      )}
    </div>
  )
}

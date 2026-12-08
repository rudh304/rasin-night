// الجوال (التعديل 1): الرسائل الخمس بـ«يكتب الآن…»، ثم إشعار «تذكير» بدل الظرف.
// يُستعمل في الفحص الأمني (ثلاثي الأبعاد)، وفي النسخة الخفيفة، ومن زر الجوال في الجيب.
import { Fragment, useEffect, useRef, useState } from 'react'
import { INTRO } from './script'
import { story } from './state'
import { NightScene } from './NightScene'
import { arm, sfx, vibrate } from './sound'
import './story.css'

/** «**…**» غامق */
export function Bold({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))}</>
}

/** نص التذكير حرفيًا (كان نص الظرف) */
export function ReminderText() {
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

const TYPING_MS = 1300

/**
 * شاشة الجوال. live: الرسائل تصل واحدة واحدة (أول مرة)؛ وإلا تظهر كلها (من الجيب).
 * onDone: «ضعي الجوال في جيبك».
 */
export function PhoneChat({ live, onDone, doneLabel = 'ضعي الجوال في جيبك' }: { live: boolean; onDone: () => void; doneLabel?: string }) {
  const total = INTRO.messages.length
  const [shown, setShown] = useState(live ? 0 : total)
  const [typing, setTyping] = useState(false)
  const [notice, setNotice] = useState(!live)
  const [reading, setReading] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!live) return
    if (shown >= total) {
      setTyping(false)
      // بعد الرسائل: إشعار المنبّه ينزل من أعلى الشاشة باهتزاز خفيف
      const t = setTimeout(() => { setNotice(true); vibrate(30); sfx.click() }, 700)
      return () => clearTimeout(t)
    }
    setTyping(true)
    const t = setTimeout(() => {
      setTyping(false)
      setShown(n => n + 1)
      sfx.click()
    }, TYPING_MS)
    return () => clearTimeout(t)
  }, [live, shown, total])

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [shown, typing])

  const next = () => {
    arm()
    if (shown < total) setShown(n => n + 1)
  }

  return (
    <div className="phone-ui" role="dialog" aria-modal="true" aria-label={INTRO.from}>
      <div className="phone-frame">
        {notice && !reading && (
          <button type="button" className="notice" onClick={() => { sfx.click(); setReading(true) }}>
            <span className="notice-app" aria-hidden="true">⏰</span>
            <span className="notice-body">
              <strong>{INTRO.reminder}</strong>
              <span>{INTRO.letter.verse[0]}</span>
            </span>
          </button>
        )}
        {reading ? (
          <div className="reminder">
            <p className="reminder-h">{INTRO.reminder}</p>
            <ReminderText />
            <button type="button" className="btn btn-night btn-wide" onClick={() => setReading(false)}>رجوع للرسائل</button>
          </div>
        ) : (
          <>
            <div className="ip-head">{INTRO.from}</div>
            <div className="ip-thread" onClick={next} role="log" aria-live="polite">
              {INTRO.messages.slice(0, shown).map((m, i) => (
                <p key={i} className="ip-msg"><Bold text={m} /></p>
              ))}
              {typing && <p className="ip-typing">{INTRO.typing}</p>}
              <div ref={end} />
            </div>
          </>
        )}
        <div className="ip-actions">
          {shown < total ? (
            <>
              <button type="button" className="btn btn-night" onClick={() => setShown(total)}>{INTRO.skip}</button>
              <button type="button" className="btn btn-torch" onClick={next}>التالي</button>
            </>
          ) : (
            <button type="button" className="btn btn-torch btn-wide" onClick={onDone}>{doneLabel}</button>
          )}
        </div>
      </div>
    </div>
  )
}

/** شاشة البدء: رَصين من الخارج ليلًا */
export function StartScreen({ onEnter, onStudy, onSkip }: { onEnter: () => void; onStudy: () => void; onSkip: () => void }) {
  const doors = story.use().doors
  return (
    <div className="start" role="dialog" aria-modal="true" aria-label="رَصين">
      <NightScene doors={doors} className="start-art" />
      <h1 className="start-title">ليلة في رَصين</h1>
      <div className="start-actions">
        <button type="button" className="btn btn-torch btn-wide" onClick={() => { arm(); onEnter() }}>{INTRO.enter}</button>
        <button type="button" className="btn btn-night btn-wide" onClick={onStudy}>{INTRO.study}</button>
        <button type="button" className="link-skip" onClick={() => { arm(); onSkip() }}>{INTRO.skip}</button>
      </div>
    </div>
  )
}

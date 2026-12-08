// الجوال (التعديل 1): الرسائل الخمس بـ«يكتب الآن…»، ثم إشعار «تذكير» بدل الظرف.
// يُستعمل في الفحص الأمني (ثلاثي الأبعاد)، وفي النسخة الخفيفة، ومن زر الجوال في الجيب.
import { Fragment, useEffect, useRef, useState } from 'react'
import { INTRO } from './script'
import { ROOMS, zoneColor } from './rooms'
import { story } from './state'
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
/** من 1:47 إلى الفجر: أسفل السماء يزرقّ ثم يحمرّ مع الأبواب (كالمشهد ثلاثي الأبعاد) */
function dawnSky(t: number) {
  const mix = (a: number[], b: number[], k: number) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('')
  const night = [0x12, 0x1a, 0x1d], blue = [0x1f, 0x3a, 0x55], sun = [0xc9, 0x8a, 0x62]
  return t < 0.6 ? mix(night, blue, t / 0.6) : mix(blue, sun, (t - 0.6) / 0.4)
}

export function StartScreen({ onEnter, onStudy, onSkip }: { onEnter: () => void; onStudy: () => void; onSkip: () => void }) {
  const doors = story.use().doors
  return (
    <div className="start" role="dialog" aria-modal="true" aria-label="رَصين">
      <svg className="start-art" viewBox="0 0 360 260" aria-hidden="true">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={doors.length >= 5 ? '#1f3a55' : '#05080a'} />
            <stop offset="1" stopColor={dawnSky(doors.length / 7)} />
          </linearGradient>
        </defs>
        <rect width="360" height="260" fill="url(#sky)" />
        {[[30, 20], [90, 40], [150, 14], [250, 30], [320, 18], [200, 52]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.2" fill="#9aa6aa" />)}
        {/* المبنى: واجهة زجاجية من الغرب وجدار مصمت في الشرق */}
        <rect x="40" y="70" width="280" height="130" fill="#1a2326" />
        <rect x="40" y="70" width="200" height="130" fill="#16242c" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${62 + i * 22} 70v130`} stroke="#0d1417" strokeWidth="2" />)}
        {/* نافذة لكل فصل: تُضاء بلون منطقته حين يُفتح بابه */}
        {ROOMS.map((d, k) => {
          const on = doors.includes(d.ch)
          return <rect key={d.ch} x={56 + k * 26} y={k % 2 ? 128 : 92} width="16" height="22" fill={on ? zoneColor(d) : '#1c2a31'} opacity={on ? 0.95 : 1} />
        })}
        <rect x="132" y="160" width="30" height="40" fill="#3a5f93" opacity="0.8" />
        <text x="285" y="108" textAnchor="middle" fill="#e2e7e5" fontSize="26" fontWeight="600" fontFamily="Alexandria">رَصين</text>
        <rect x="40" y="198" width="280" height="3" fill="#6CC296" />
        {/* السور والبوابة وكشك الحارس */}
        <rect x="0" y="214" width="360" height="46" fill="#0c1214" />
        {Array.from({ length: 30 }, (_, i) => (i < 13 || i > 16 ? <path key={i} d={`M${i * 12 + 4} 200v34`} stroke="#3a4549" strokeWidth="2" /> : null))}
        <path d="M0 206h150M210 206h150M0 220h150M210 220h150" stroke="#3a4549" strokeWidth="2" />
        <rect x="222" y="196" width="26" height="22" fill="#2e383c" />
        <rect x="227" y="200" width="16" height="9" fill="#f2c94c" opacity="0.85" />
        <circle cx="150" cy="200" r="3" fill="#f2c94c" /><circle cx="210" cy="200" r="3" fill="#f2c94c" />
      </svg>
      <div className="start-actions">
        <button type="button" className="btn btn-torch btn-wide" onClick={() => { arm(); onEnter() }}>{INTRO.enter}</button>
        <button type="button" className="btn btn-night btn-wide" onClick={onStudy}>{INTRO.study}</button>
        <button type="button" className="link-skip" onClick={() => { arm(); onSkip() }}>{INTRO.skip}</button>
      </div>
    </div>
  )
}

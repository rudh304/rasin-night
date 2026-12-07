// قطع مشتركة بين الغرف والختام: ورقة أم ورق، البطاقة، ظل النسيان.
import { useRef, useState } from 'react'
import { OM, RANKS } from './script'

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** ورقة مطبوعة: نقرة تُكمل الطباعة، والثانية أو السحب تقطعها */
export function Printout({ text, onDone, className = '', label = 'ورقة من أم ورق', autoFocus = false }: { text: string; onDone: () => void; className?: string; label?: string; autoFocus?: boolean }) {
  const [printed, setPrinted] = useState(reduced)
  const [rip, setRip] = useState(false)
  const start = useRef<[number, number] | null>(null)
  const tear = () => {
    setPrinted(true)
    setRip(true)
    setTimeout(onDone, reduced() ? 0 : 320)
  }
  const finish = () => {
    if (!printed) return setPrinted(true)
    if (!rip) tear()
  }
  return (
    <button
      type="button"
      className={`printout ${className} ${printed ? 'printed' : ''} ${rip ? 'rip' : ''}`}
      autoFocus={autoFocus}
      onAnimationEnd={() => setPrinted(true)}
      onPointerDown={e => { start.current = [e.clientX, e.clientY] }}
      onPointerUp={e => {
        const st = start.current
        start.current = null
        if (st && !rip && Math.hypot(e.clientX - st[0], e.clientY - st[1]) > 50) tear()
      }}
      onClick={finish}
      aria-label={`${label}: ${text}. انقري لقطعها`}
    >
      <span className="printout-text">{text}</span>
    </button>
  )
}

/** البطاقة تخرج من أم ورق، وأسفلها «إعداد: رغد المرشدي» */
export function CardOut({ rank, onDone }: { rank: string; onDone: () => void }) {
  const [pulled, setPulled] = useState(false)
  const pull = () => {
    if (pulled) return
    setPulled(true)
    setTimeout(onDone, reduced() ? 0 : 380)
  }
  return (
    <button type="button" className={`card-out ${pulled ? 'pulled' : ''}`} onClick={pull} onPointerUp={e => e.pointerType !== 'mouse' && pull()} aria-label="بطاقتك تخرج من أم ورق، اسحبيها">
      <IdCard rank={rank} />
      <span className="card-credit">{OM.cardCredit}</span>
    </button>
  )
}

export function IdCard({ rank }: { rank: string }) {
  const color = rank === RANKS[0] ? '#3b8660' : rank === RANKS[1] ? '#3a6ca3' : '#8a6d1a'
  return (
    <svg viewBox="0 0 110 140" aria-hidden="true">
      <path d="M55 0v24" stroke="#1e5b74" strokeWidth="12" />
      <rect x="46" y="18" width="18" height="14" rx="3" fill="#b9c2bf" />
      <rect x="10" y="28" width="90" height="110" rx="9" fill="#eef0ec" />
      <path d="M10 37a9 9 0 0 1 9-9h72a9 9 0 0 1 9 9v17H10z" fill={color} />
      <text x="55" y="47" textAnchor="middle" fontSize={rank.length > 6 ? 11 : 15} fontWeight="600" fill="#fff" fontFamily="Alexandria">{rank}</text>
      <circle cx="55" cy="79" r="13" fill="#9aa6a3" />
      <path d="M31 116c2-28 46-28 48 0z" fill="#9aa6a3" />
      <rect x="24" y="122" width="62" height="7" rx="2" fill="#55616a" />
    </svg>
  )
}

/** ظل النسيان: بلا ملامح، يمر ويختفي، ويطفئ النور لحظة واحدة (دون وميض متكرر) */
export function Shadow({ className = '' }: { className?: string }) {
  return (
    <svg className={`nesyan ${className}`} viewBox="0 0 120 220" aria-hidden="true">
      <defs>
        <radialGradient id="fog" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#05080a" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#05080a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="48" rx="26" ry="30" fill="url(#fog)" />
      <path d="M18 220C14 140 30 86 60 84s46 56 42 136z" fill="url(#fog)" />
    </svg>
  )
}

// قطع مشتركة بين الغرف والختام: ورقة أم ورق، البطاقة، ظل النسيان.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RANKS } from './script'
import { sfx } from './sound'

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** المدة الكاملة للطباعة لا تتجاوز 5 ثوانٍ */
const PRINT_MS = 5000
const WISDOM_PAUSE = 450
const HIGHLIGHT_MS = 500

/** الحكمة: الجملة الأخيرة، إذا كان في النص أكثر من جملة */
export function splitWisdom(text: string): { words: string[]; wisdomAt: number } {
  const words = text.split(/\s+/).filter(Boolean)
  const sentences = text.match(/[^.؟!]+[.؟!]+|[^.؟!]+$/g)?.map(x => x.trim()).filter(Boolean) ?? []
  if (sentences.length < 2) return { words, wisdomAt: words.length }
  const last = sentences[sentences.length - 1].split(/\s+/).filter(Boolean).length
  return { words, wisdomAt: words.length - last }
}

/**
 * طباعة حية (التعديل 1): ورق طابعات متصل، رأس الطباعة يتحرك من اليمين لليسار والكلام ينطبع كلمة كلمة،
 * والورق يصعد درجة مع كل سطر. وقفة قبل الحكمة، ثم تنطبع أكبر ويمر عليها قلم تظليل.
 * لمسة تكمل النص فورًا، والتالية أو السحب تقطع الورقة. لقارئ الشاشة يصل النص كاملًا.
 * plain: ورقة جاهزة بلا طباعة (ورقة النسيان الناقصة).
 * wisdom: تُظلَّل الحكمة؛ لأوراقها السبع فقط، لا للتحية ولا لغيرها.
 */
export function Printout({ text, onDone, className = '', label = 'ورقة من أم ورق', autoFocus = false, plain = false, wisdom = false }: { text: string; onDone: () => void; className?: string; label?: string; autoFocus?: boolean; plain?: boolean; wisdom?: boolean }) {
  const { words, wisdomAt } = useMemo(() => {
    const w = splitWisdom(text)
    return wisdom ? w : { words: w.words, wisdomAt: w.words.length }
  }, [text, wisdom])
  const instant = plain || reduced()
  const [n, setN] = useState(instant ? words.length : 0)
  const [lit, setLit] = useState(instant && wisdomAt < words.length)
  const [rip, setRip] = useState(false)
  const start = useRef<[number, number] | null>(null)
  const head = useRef<HTMLSpanElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const lastTop = useRef<number | null>(null)
  const done = n >= words.length
  const hasWisdom = wisdomAt < words.length
  const perWord = Math.min(150, (PRINT_MS - (hasWisdom ? WISDOM_PAUSE + HIGHLIGHT_MS : 0)) / Math.max(words.length, 1))

  // كلمة عربية كاملة في كل خطوة
  useEffect(() => {
    if (done) {
      if (hasWisdom && !lit) {
        const t = setTimeout(() => setLit(true), 60)
        return () => clearTimeout(t)
      }
      return
    }
    const t = setTimeout(() => setN(k => k + 1), n === wisdomAt && n > 0 ? WISDOM_PAUSE : perWord)
    return () => clearTimeout(t)
  }, [n, done, hasWisdom, lit, wisdomAt, perWord])

  // رأس الطباعة خلف آخر كلمة، وصوت هادئ مع كل سطر جديد (بلا حالة React)
  useLayoutEffect(() => {
    const el = body.current?.querySelector<HTMLElement>('.w:last-child')
    const h = head.current
    if (!el || !h) return
    h.style.transform = `translate(${el.offsetLeft - 6}px, ${el.offsetTop}px)`
    if (lastTop.current !== null && el.offsetTop > lastTop.current) sfx.feed()
    lastTop.current = el.offsetTop
  }, [n])

  const tear = () => {
    if (rip) return
    setN(words.length)
    setRip(true)
    sfx.tear()
    setTimeout(onDone, reduced() ? 0 : 320)
  }
  const tap = () => {
    if (!done) {
      setN(words.length)
      setLit(hasWisdom)
      return
    }
    tear()
  }
  return (
    <button
      type="button"
      className={`printout ${plain ? 'plain' : 'live'} ${className} ${done ? 'printed' : ''} ${rip ? 'rip' : ''}`}
      autoFocus={autoFocus}
      onPointerDown={e => { start.current = [e.clientX, e.clientY] }}
      onPointerUp={e => {
        const st = start.current
        start.current = null
        if (st && Math.hypot(e.clientX - st[0], e.clientY - st[1]) > 50) tear()
      }}
      onClick={tap}
      aria-label={`${label}: ${text}. ${done ? 'انقري لقطعها' : 'انقري لإكمالها'}`}
    >
      <span className="sr-only">{text}</span>
      <span className="printout-text" ref={body} aria-hidden="true">
        {words.slice(0, n).map((w, i) => (
          <span key={i} className={`w ${i >= wisdomAt ? 'wisdom' : ''} ${i >= wisdomAt && lit ? 'lit' : ''}`}>{w} </span>
        ))}
        {!plain && !done && <span className="head" ref={head} />}
      </span>
    </button>
  )
}

/** البطاقة تخرج من أم ورق (بلا سطر تحتها: التعديل 1) */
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

/** الجوال في الجيب: يعيد فتح الرسائل والتذكير */
export function PocketPhone({ onOpen, className = '' }: { onOpen: () => void; className?: string }) {
  return (
    <button type="button" className={`pocket-phone ${className}`} onClick={onOpen} aria-label="الجوال: الرسائل والتذكير">
      <svg viewBox="0 0 48 80" aria-hidden="true">
        <rect x="3" y="3" width="42" height="74" rx="8" fill="#0b0f11" stroke="#8e9ca1" strokeWidth="3" />
        <rect x="8" y="10" width="32" height="56" rx="4" fill="#22395a" />
        <rect x="11" y="16" width="26" height="9" rx="3" fill="#e2e7e5" />
        <rect x="11" y="29" width="22" height="9" rx="3" fill="#e2e7e5" />
      </svg>
    </button>
  )
}

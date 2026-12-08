// الترجمة السينمائية (CHANGES-4 §7): كلام أم ورق ومِزلاج والنسيان سطرًا قصيرًا أسفل الشاشة.
// مشتركة بين الاستقبال ثلاثي الأبعاد وصفحات فصول القصة.
import { useEffect, useMemo, useState } from 'react'

export type Speaker = 'om' | 'mizlaj' | 'nesyan'
const WHO: Record<Speaker, string> = { om: 'أم ورق', mizlaj: 'العم مِزلاج', nesyan: 'النسيان' }

/** يقسم الجملة الطويلة على جمل متتابعة دون تغيير نصها: سطران كحد أقصى في كل مرة */
export function chunks(text: string, max = 70): string[] {
  const parts = text.split(/(?<=[.،؟!:…])\s+/)
  const out: string[] = []
  for (const p of parts) {
    const last = out[out.length - 1]
    if (last && (last + ' ' + p).length <= max) out[out.length - 1] = last + ' ' + p
    else out.push(p)
  }
  return out
}

/** ترجمة سينمائية (§7): اسم المتكلم صغيرًا بلونه، والجملة تتلاشى كلماتها للظهور، وتنتقل تلقائيًا أو بنقرة */
export function Subtitle({ who, text, onDone, still, className = '' }: { who: Speaker; text: string; onDone?: () => void; still: boolean; className?: string }) {
  const parts = useMemo(() => chunks(text), [text])
  const [i, setI] = useState(0)
  const part = parts[Math.min(i, parts.length - 1)]
  const next = () => {
    if (i < parts.length - 1) setI(i + 1)
    else onDone?.()
  }
  useEffect(() => {
    if (!onDone && i >= parts.length - 1) return
    const t = setTimeout(next, Math.max(2600, part.length * 75))
    return () => clearTimeout(t)
  })
  const words = part.split(' ')
  return (
    <div className={`w-sub ${who === 'nesyan' ? 'w-forget' : who} ${className}`} role="status">
      <button type="button" onClick={next} aria-label={`${WHO[who]}: ${part}`}>
        <span className="w-sub-who">{WHO[who]}</span>
        <span className="w-sub-text" key={i}>
          {words.map((w, k) => <span key={k} style={still ? undefined : { animationDelay: `${k * 70}ms` }}>{w} </span>)}
        </span>
      </button>
    </div>
  )
}

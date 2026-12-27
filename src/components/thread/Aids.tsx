// وسائل التبسيط (التعديل 10): «ببساطة» وخرائط المفاهيم. النصوص في content/aids.ts.
// لا تحل محل نص المحتوى، ولا تحمل data-check حتى لا تدخل في عدّه.
import { useState } from 'react'
import { Eye, EyeSlash, Lightbulb } from '@phosphor-icons/react'
import type { Chapter } from '../../content/types'
import { CHAPTER_GROUPS, MAPS, SIMPLY } from '../../content/aids'

export function Simply({ id }: { id: string }) {
  const text = SIMPLY[id]
  if (!text) return null
  return (
    <aside className="t-simple" aria-label="ببساطة">
      <span className="ico" aria-hidden="true"><Lightbulb size={34} weight="duotone" /></span>
      <span className="hand-label">ببساطة</span>
      <p>{text}</p>
    </aside>
  )
}

export function ConceptMap({ id }: { id: string }) {
  const map = MAPS[id]
  const [hidden, setHidden] = useState(false)
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())
  if (!map) return null
  return (
    <figure className="cmap" aria-label={`خريطة المفاهيم: ${map.root}`}>
      <div className="cm-top">
        <span className="hand-label">خريطة المفاهيم</span>
        <button type="button" className="t-toggle" aria-pressed={hidden} onClick={() => { setHidden(h => !h); setShown(new Set()) }}>
          {hidden ? <Eye size={18} /> : <EyeSlash size={18} />} {hidden ? 'إظهار التفاصيل' : 'إخفاء التفاصيل للاختبار'}
        </button>
      </div>
      <div className="cm-tree">
        <p className="cm-root">{map.root}</p>
        <ul className="cm-branches">
          {map.branches.map(([label, ...leaves], k) => (
            <li key={k}>
              <p className="cm-b">{label}</p>
              <ul className="cm-leaves">
                {leaves.map((leaf, j) => (
                  <li key={j}>
                    {hidden && !shown.has(`${k}:${j}`) ? (
                      <button type="button" className="cm-leaf-btn" aria-label={`${label}: مخفي، الضغط لكشفه`} onClick={() => setShown(s => new Set(s).add(`${k}:${j}`))}>
                        <span aria-hidden="true">{leaf}</span>
                      </button>
                    ) : leaf}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  )
}

/** خريطة الفصل في أوله: أقسامه مجموعات، والضغط ينقل للقسم */
export function ChapterMap({ chapter }: { chapter: Chapter }) {
  const sections = chapter.parts.flatMap(p => p.sections)
  const groups = CHAPTER_GROUPS[chapter.n]
  if (!groups) return null
  const short = (t: string) => t.replace(/\s[A-Z].*$/, '').trim() || t
  return (
    <details className="ch-map" open>
      <summary>خريطة الفصل</summary>
      <div className="cmap">
        <ul className="cm-branches">
          {groups.map(([label, ...nums]) => (
            <li key={label}>
              <p className="cm-b">{label}</p>
              <ul className="cm-leaves">
                {nums.map(n => {
                  const s = sections.find(x => x.num === n)
                  return s && (
                    <li key={n}>
                      <button type="button" className="cm-link" onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
                        <span className="num">{n}</span><span>{short(s.title)}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </details>
  )
}

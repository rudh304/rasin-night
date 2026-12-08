import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Source } from './derive'
import { StoryMenu } from '../story/StoryMenu'
import { SiteFooter } from '../components/SiteFooter'
import { useTitle } from '../useTitle'

/** إطار أدوات الغرفة: المحتوى، وشريط سفلي في متناول الإبهام */
export function LabShell({ title, sub, back = '/lab', children }: { title: string; sub?: string; back?: string; children: ReactNode }) {
  useTitle(title)
  return (
    <>
      <div className="sc-top"><StoryMenu /></div>
      <main className="lab">{children}<SiteFooter /></main>
      <nav className="dock" aria-label="التنقل">
        <Link className="dock-btn" to={back}>
          <span aria-hidden="true">→</span> {back === '/' ? 'الفهرس' : 'الغرفة'}
        </Link>
        <span className="dock-now dock-static">
          <span className="dock-label">{title}</span>
          {sub && <span className="dock-sub">{sub}</span>}
        </span>
        <span />
      </nav>
    </>
  )
}

/** رابط القسم في المذاكرة */
export function SrcLink({ src }: { src: Source | null }) {
  if (!src) return null
  return (
    <Link className="src-link" to={`/ch/${src.ch}#${src.sectionId}`}>
      مراجعة القسم {src.num} · {src.pages ? `ص ${src.pages}` : 'للتذكر'}
    </Link>
  )
}

export function Chips<T extends string | number>({
  label,
  options,
  selected,
  onToggle,
  scroll = false,
}: {
  label: string
  /** صف واحد يُمرَّر أفقيًا، ليبقى المحتوى قريبًا على الجوال */
  scroll?: boolean
  options: { value: T; label: string }[]
  selected: readonly T[]
  onToggle: (v: T) => void
}) {
  return (
    <div className={scroll ? 'chips scroll' : 'chips'} role="group" aria-label={label}>
      {options.map(o => (
        <button key={String(o.value)} type="button" className="chip-n" aria-pressed={selected.includes(o.value)} onClick={() => onToggle(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const CHAPTER_NUMS = [1, 2, 3, 4, 5, 6, 7]

/** تمييز العدد: واحد، مثنى، 3–10 جمع، 11 فأكثر مفرد منصوب */
export const arCount = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`

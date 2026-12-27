import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Chapter } from '../content/types'
import { Blocks, ChaptersContext } from '../components/Blocks'
import { SectionSheet } from '../components/SectionSheet'
import { SectionView } from '../components/SectionView'
import { useDone } from '../progress'
import { CHAPTER_COLOR } from '../content/annotations'
import { hasThread, InkLegend } from '../components/thread/ThreadSection'
import { ChapterMap } from '../components/thread/Aids'
import { useTitle } from '../useTitle'
import { SiteFooter } from '../components/SiteFooter'

/** القسم الظاهر الآن على الشاشة، ليظهر في الشريط السفلي */
function useCurrentSection(ids: string[]): string | null {
  const [current, setCurrent] = useState<string | null>(ids[0] ?? null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      entries => {
        const hit = entries.find(e => e.isIntersecting)
        if (hit) setCurrent(hit.target.id)
      },
      // شريط رفيع في أعلى ثلث الشاشة: القسم الذي يعبره هو الحالي
      { rootMargin: '-30% 0px -69% 0px' },
    )
    ids.forEach(id => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [ids.join()])
  return current
}

/** story: في القصة، آخر الصفحة باب الفصل بدل التنقل بين الفصول، وما يطفو فوقها (القائمة والترجمة) */
export function ChapterView({ chapter, chapters, story }: { chapter: Chapter; chapters: Chapter[]; story?: { end: ReactNode; extra: ReactNode } }) {
  useTitle(chapter.title)
  const done = useDone()
  const sections = chapter.parts.flatMap(p => p.sections)
  const finished = sections.filter(s => done.has(s.id)).length
  const prev = chapters.find(c => c.n === chapter.n - 1)
  const next = chapters.find(c => c.n === chapter.n + 1)
  const currentId = useCurrentSection(sections.map(s => s.id))
  const current = sections.find(s => s.id === currentId) ?? sections[0]
  const [sheet, setSheet] = useState(false)
  /** «الخيط الأحمر» للفصول التي لها ملف تعليقات */
  const thread = sections.some(x => hasThread(x.id))

  return (
    <ChaptersContext.Provider value={chapters}>
      <main className={(thread ? 'chapter thread-chapter' : 'chapter') + (story ? ' story-chapter' : '')} style={thread ? { ['--ch1' as string]: CHAPTER_COLOR[chapter.n] } : undefined}>
        <header className="chapter-head">
          <p className="eyebrow">الفصل {chapter.n} من {chapters.length}</p>
          <h1 data-check="chapter">{chapter.title}</h1>
          {chapter.intro.length > 0 && <div className="chapter-intro"><Blocks blocks={chapter.intro} /></div>}
          {thread && <InkLegend />}
          {thread && <ChapterMap chapter={chapter} />}
        </header>

        {chapter.parts.map((p, k) => (
          <div key={k} className="part">
            {p.title && <h2 className="part-title" data-check="part">{p.title}</h2>}
            {p.sections.map(s => <SectionView key={s.id} s={s} />)}
          </div>
        ))}

        {story ? story.end : (
          <nav className="chapter-nav" aria-label="الفصول">
            {prev && (
              <Link className="ch-step" to={`/ch/${prev.n}`}>
                <small>→ الفصل السابق</small>
                {prev.title}
              </Link>
            )}
            {next && (
              <Link className="ch-step ch-step-next" to={`/ch/${next.n}`}>
                <small>الفصل التالي ←</small>
                {next.title}
              </Link>
            )}
          </nav>
        )}
        <SiteFooter />
      </main>

      <nav className="dock" aria-label="التنقل">
        <Link className="dock-btn" to="/" aria-label="الفهرس">
          <span aria-hidden="true">→</span> الفهرس
        </Link>
        <button type="button" className="dock-now" aria-haspopup="dialog" onClick={() => setSheet(true)}>
          <span className="dock-label">
            <span className="num">{current.num}</span> {current.title}
          </span>
          <span className="dock-sub">
            {current.study && 'للتذكر · '}الأقسام ▴
          </span>
        </button>
        <span className="dock-progress" aria-label={`${finished} من ${sections.length} أقسام منتهية`}>
          {finished}/{sections.length}
          <span className="meter" aria-hidden="true"><span style={{ width: `${(finished / sections.length) * 100}%` }} /></span>
        </span>
      </nav>

      <SectionSheet chapter={chapter} done={done} current={currentId} open={sheet} onClose={() => setSheet(false)} />
      {story?.extra}
    </ChaptersContext.Provider>
  )
}

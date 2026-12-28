import { Link } from 'react-router'
import type { Chapter } from '../content/types'
import { useDone } from '../progress'
import { useTitle } from '../useTitle'
import { SiteFooter } from '../components/SiteFooter'
import { ResetProgress } from '../components/ResetProgress'
import { WindowsBar } from '../story/WindowsBar'

/** فهرس الفصول السبعة؛ كلها مفتوحة دون قفل */
export function IndexView({ chapters }: { chapters: Chapter[] }) {
  useTitle()
  const done = useDone()
  return (
    <main className="index">
      <header className="index-head">
        <p className="eyebrow">أمن المعلومات وإدارة المخاطر</p>
        <h1>ليلة في رَصين</h1>
        <p className="lede">وضع المذاكرة: كل الفصول مفتوحة، وكل قسم ورقة كاملة.</p>
        <Link className="lab-link story-link" to="/story">
          <span className="lab-link-name">القصة: ليلة في رَصين</span>
          <span className="lab-link-desc">غرف وأدلة وأبواب تُفتح بالإجابة</span>
          <WindowsBar />
          <span className="lab-link-go" aria-hidden="true">←</span>
        </Link>
        <Link className="lab-link" to="/lab">
          <span className="lab-link-name">غرفة التحقيق</span>
          <span className="lab-link-desc">الاختبار، البطاقات، المقارنات، أخطائي… مفتوحة دائمًا</span>
          <span className="lab-link-go" aria-hidden="true">←</span>
        </Link>
        {/* صفحة مستقلة في public/final، خارج React */}
        <a className="lab-link" href="/final/">
          <span className="lab-link-name">مراجعة ليلة الفاينل</span>
          <span className="lab-link-desc">ملخصات وأسئلة ومقالي واختبار تجريبي في صفحة واحدة</span>
          <span className="lab-link-go" aria-hidden="true">←</span>
        </a>
      </header>
      <ol className="chapters">
        {chapters.map(c => {
          const sections = c.parts.flatMap(p => p.sections)
          const finished = sections.filter(s => done.has(s.id)).length
          return (
            <li key={c.n} className="ch-card">
              <Link className="ch-link" to={`/ch/${c.n}`}>
                <span className="ch-num" aria-hidden="true">{c.n}</span>
                <span className="ch-title">{c.title}</span>
                <span className="ch-progress">
                  {finished} / {sections.length}
                  <span className="meter" aria-hidden="true"><span style={{ width: `${(finished / sections.length) * 100}%` }} /></span>
                </span>
              </Link>
              <details>
                <summary>الأقسام</summary>
                {c.parts.map((p, k) => (
                  <div key={k}>
                    {p.title && <p className="ix-part">{p.title}</p>}
                    <ol className="ix-sections">
                      {p.sections.map(s => (
                        <li key={s.id}>
                          <Link to={`/ch/${c.n}#${s.id}`} data-check="index-section">
                            <span className="num">{s.num}</span>
                            <span className="ix-title">{s.title}</span>
                            {s.study && <span className="ix-study">للتذكر</span>}
                            {done.has(s.id) && <span className="tick" aria-label="منتهٍ">✓</span>}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </details>
            </li>
          )
        })}
      </ol>
      <p className="index-reset"><ResetProgress /></p>
      <SiteFooter />
    </main>
  )
}

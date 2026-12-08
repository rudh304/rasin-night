import { ThreadBody, ThreadInlines } from '../../components/thread/ThreadSection'
import { CHAPTER_COLOR } from '../../content/annotations'
import { night, sectionById } from '../data'
import { LabShell, SrcLink } from '../ui'

/** ملف «ليلة الاختبار»: كل المقارنات والتسلسلات والأرقام و[مذاكرة] في صفحة تُطبع */
export function NightPage() {
  return (
    <LabShell title="ليلة الاختبار" sub="ملف للطباعة">
      <header className="lab-head">
        <h1>ملف «ليلة الاختبار»</h1>
        <p className="lede">المقارنات والتسلسلات والأرقام و«للتذكر» من الفصول السبعة، مرتبة حسب الأقسام.</p>
        <button type="button" className="btn btn-torch no-print" onClick={() => window.print()}>اطبعي الملف</button>
      </header>
      <div className="night thread-lab">
        {night.map(({ ch, sections }) => (
          <section key={ch.n} className="night-ch" style={{ ['--ch' as string]: CHAPTER_COLOR[ch.n] }}>
            <h2 className="night-ch-title">{ch.title}</h2>
            {sections.map(s => (
              <article key={s.src.sectionId} className="night-sec">
                <h3 className="night-h">
                  <span className="num">{s.src.num}</span> {s.src.title}
                  <span className="t-page">{s.src.pages ? `ص ${s.src.pages}` : 'للتذكر'}</span>
                </h3>
                <ThreadBody section={sectionById.get(s.src.sectionId)!} blocks={s.blocks} />
                {s.numbers.length > 0 && (
                  <div className="numbers">
                    <p className="numbers-h">أرقام</p>
                    <ul>{s.numbers.map((n, k) => <li key={k}><ThreadInlines c={n} /></li>)}</ul>
                  </div>
                )}
                <div className="no-print"><SrcLink src={s.src} /></div>
              </article>
            ))}
          </section>
        ))}
      </div>
    </LabShell>
  )
}

import { Blocks } from '../../components/Blocks'
import { Inlines } from '../../components/Inlines'
import { night } from '../data'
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
      <div className="night">
        {night.map(({ ch, sections }) => (
          <section key={ch.n} className="night-ch">
            <h2 className="part-title">{ch.title}</h2>
            {sections.map(s => (
              <article key={s.src.sectionId} className="paper night-sec">
                <h3 className="night-h">
                  {s.src.num} {s.src.title}
                  <span className="page">{s.src.pages ? `ص ${s.src.pages}` : 'للتذكر'}</span>
                </h3>
                <div className="paper-body">
                  <Blocks blocks={s.blocks} />
                  {s.numbers.length > 0 && (
                    <div className="numbers">
                      <p className="numbers-h">أرقام</p>
                      <ul>{s.numbers.map((n, k) => <li key={k}><Inlines c={n} /></li>)}</ul>
                    </div>
                  )}
                </div>
                <div className="no-print"><SrcLink src={s.src} /></div>
              </article>
            ))}
          </section>
        ))}
      </div>
    </LabShell>
  )
}

import { Link } from 'react-router'
import { cardsData, cases } from '../data'
import { cards, caseStatus, mistakes } from '../store'
import { LabShell } from '../ui'

/** أغراض الغرفة وأدواتها كما في DESIGN.md */
const TOOLS = [
  { to: 'quiz', object: 'كرسي الاستجواب', tool: 'الاختبار التدريبي', desc: 'تدريب أو محاكاة بمؤقت، باختيار الفصول والأنواع.' },
  { to: 'cases', object: 'رف ملفات القضايا', tool: 'القضايا', desc: 'قصة، ثم أسئلتها من فصول مختلفة. ختم «حُلّت» أو «مفتوحة».' },
  { to: 'cards', object: 'لوحة الفلين بالخيط الأحمر', tool: 'بطاقات المراجعة', desc: 'أعرفها أو أراجعها.' },
  { to: 'compare', object: 'طابور المشتبه بهم خلف الزجاج', tool: 'المقارنات', desc: 'وصف يُقرأ، ثم اختيار أي المتشابهين هو.' },
  { to: 'order', object: 'شريط كاميرا مقطّع', tool: 'الترتيب', desc: 'كل تسلسل في المحتوى وأسئلة الترتيب.' },
  { to: 'match', object: 'كرة الخيط', tool: 'التوصيل', desc: 'وصل كل طرف بما يقابله.' },
  { to: 'mistakes', object: 'درج القضايا المعلقة', tool: 'أخطائي', desc: 'يخرج السؤال بعد إجابتين صحيحتين.' },
  { to: 'glossary', object: 'دولاب الأرشيف', tool: 'القاموس', desc: 'بحث عربي وإنجليزي.' },
  { to: 'night', object: 'ملف «ليلة الاختبار»', tool: 'ليلة الاختبار', desc: 'المقارنات والتسلسلات والأرقام و«للتذكر» في صفحة تُطبع.' },
  { to: 'progress', object: 'لوحة القضية', tool: 'تقدّمي', desc: 'نسبة كل فصل ودرجاته.' },
] as const

export function Hub() {
  const m = mistakes.use()
  const marks = cards.use()
  const cs = caseStatus.use()
  const known = cardsData.filter(c => marks[c.id] === 'know').length
  const badge: Partial<Record<string, string>> = {
    mistakes: Object.keys(m).length ? `${Object.keys(m).length} معلّقة` : undefined,
    cards: known ? `${known} / ${cardsData.length}` : undefined,
    cases: Object.values(cs).some(v => v === 'solved') ? `${Object.values(cs).filter(v => v === 'solved').length} / ${cases.length}` : undefined,
  }
  return (
    <LabShell title="غرفة التحقيق" sub="مفتوحة دائمًا" back="/">
      <header className="lab-head">
        <p className="eyebrow">الطابق الأول · الاستجابة للحوادث</p>
        <h1>غرفة التحقيق</h1>
        <p className="lede">أدوات الاختبار، مفتوحة دائمًا.</p>
      </header>
      <ul className="tools">
        {TOOLS.map(t => (
          <li key={t.to}>
            <Link className="tool" to={t.to}>
              <span className="tool-object">{t.object}</span>
              <span className="tool-name">{t.tool}</span>
              <span className="tool-desc">{t.desc}</span>
              {badge[t.to] && <span className="tool-badge">{badge[t.to]}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </LabShell>
  )
}

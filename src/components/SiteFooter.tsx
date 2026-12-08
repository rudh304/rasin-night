// تذييل الموقع (CHANGES-5 §11): هادئ في آخر الصفحة، بلا صندوق. في الفصول والفهرس وغرفة التحقيق وما بعد الختام.
import { GraduationCap, LinkedinLogo, XLogo } from '@phosphor-icons/react'
import { INTRO } from '../story/script'

const X_URL = 'https://x.com/rudhAlmrshdi'
const LINKEDIN_URL = 'https://www.linkedin.com/in/raghd-n-almrshdi-a95a38389'

export function SiteFooter() {
  const l = INTRO.letter
  return (
    <footer className="site-foot">
      <p className="sf-verse">
        <span>{l.verse[0]}</span>
        <span>{l.verse[1]}</span>
      </p>
      <p className="sf-poet">{l.poet}</p>
      <p className="sf-dua">{l.dua}</p>
      <p className="sf-sign"><GraduationCap size={18} weight="duotone" aria-hidden="true" /> {l.sign}</p>
      <p className="sf-links">
        <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="حساب رغد المرشدي في X (نافذة جديدة)"><XLogo size={20} aria-hidden="true" /></a>
        <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" aria-label="حساب رغد المرشدي في LinkedIn (نافذة جديدة)"><LinkedinLogo size={22} aria-hidden="true" /></a>
      </p>
    </footer>
  )
}

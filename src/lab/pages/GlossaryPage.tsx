import { useDeferredValue, useMemo, useState } from 'react'
import { Inlines } from '../../components/Inlines'
import { cardsData } from '../data'
import { plain } from '../derive'
import { normalize } from '../logic'
import { LabShell, SrcLink } from '../ui'

const index = cardsData.map(c => ({
  c,
  term: normalize(plain(c.front)),
  text: normalize(c.back.map(l => (l.label ? plain(l.label) + ' ' : '') + plain(l.c)).join(' ')),
}))

export function GlossaryPage() {
  const [q, setQ] = useState('')
  const query = normalize(useDeferredValue(q))
  const results = useMemo(() => {
    if (!query) return index.map(x => x.c)
    // المصطلح أولًا، ثم ما ورد في التعريف
    return [...index.filter(x => x.term.includes(query)), ...index.filter(x => !x.term.includes(query) && x.text.includes(query))].map(x => x.c)
  }, [query])

  return (
    <LabShell title="القاموس" sub="دولاب الأرشيف">
      <header className="lab-head">
        <h1>القاموس</h1>
        <p className="lede">البحث بالعربي أو الإنجليزي. الهمزات والتشكيل لا تؤثر.</p>
      </header>
      <div className="search">
        <label htmlFor="gq" className="sr-only">البحث في القاموس</label>
        <input id="gq" type="search" inputMode="search" placeholder="مثال: التشفير أو encryption" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <p className="deck-count" aria-live="polite">{results.length} نتيجة</p>
      <ul className="glossary">
        {results.map(c => (
          <li key={c.id} className="entry">
            <p className="entry-term"><Inlines c={c.front} /></p>
            <div className="entry-def">
              {c.back.map((l, k) => (
                <p key={k}>
                  {l.label && <span className="flash-label"><Inlines c={l.label} /></span>}
                  <Inlines c={l.c} />
                </p>
              ))}
            </div>
            <SrcLink src={c.src} />
          </li>
        ))}
      </ul>
    </LabShell>
  )
}

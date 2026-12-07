// لوحتا الترتيب والتوصيل: كل شيء بالنقر، بإصبع واحد، دون سحب.
import { useState } from 'react'

/** الترتيب: انقري العنصر ليأخذ الخانة التالية، وانقري الخانة لإرجاعه */
export function OrderBoard({
  items,
  pool,
  submitted,
  reveal,
  onSubmit,
}: {
  /** الترتيب الصحيح */
  items: string[]
  /** العناصر مخلوطة */
  pool: string[]
  submitted: string[] | null
  reveal: boolean
  onSubmit: (seq: string[]) => void
}) {
  const [placed, setPlaced] = useState<number[]>([])
  const done = submitted !== null
  const seq = done ? submitted : placed.map(i => pool[i])
  const right = done && items.every((x, i) => x === submitted[i])

  return (
    <div className="board">
      <ol className="track" aria-label="ترتيبك">
        {items.map((_, i) => {
          const text = seq[i]
          const mark = done && reveal ? (text === items[i] ? 'ok' : 'bad') : ''
          return (
            <li key={i} className={`slot ${text ? 'filled' : ''} ${mark}`}>
              <span className="slot-n" aria-hidden="true">{i + 1}</span>
              {text && !done ? (
                <button type="button" className="slot-btn" onClick={() => setPlaced(p => p.filter((_, k) => k !== i))} aria-label={`${text}، انقري لإرجاعه`}>
                  {text}
                </button>
              ) : (
                <span className="slot-text">
                  {text ?? <span className="slot-empty">الخانة {i + 1}</span>}
                  {mark && <span className="sr-only">{mark === 'ok' ? ' (صحيح)' : ' (خطأ)'}</span>}
                </span>
              )}
              {mark && <span className="slot-mark" aria-hidden="true">{mark === 'ok' ? '✓' : '✗'}</span>}
            </li>
          )
        })}
      </ol>

      {!done && (
        <>
          <p className="hint">انقري العناصر بالترتيب الصحيح:</p>
          <div className="pool">
            {pool.map((text, i) =>
              placed.includes(i) ? null : (
                <button key={i} type="button" className="pool-btn" onClick={() => setPlaced(p => [...p, i])}>
                  {text}
                </button>
              ),
            )}
          </div>
          <div className="row">
            <button type="button" className="btn btn-night" disabled={!placed.length} onClick={() => setPlaced([])}>
              ابدئي من جديد
            </button>
            <button type="button" className="btn btn-torch" disabled={placed.length !== items.length} onClick={() => onSubmit(placed.map(i => pool[i]))}>
              تحقّقي
            </button>
          </div>
        </>
      )}

      {done && reveal && !right && (
        <div className="correct-list">
          <p>الترتيب الصحيح:</p>
          <ol>{items.map((x, i) => <li key={i}>{x}</li>)}</ol>
        </div>
      )}
    </div>
  )
}

/** التوصيل: انقري طرفًا ثم ما يقابله. الرقم يدل على الزوج، لا اللون وحده */
export function MatchBoard({
  pairs,
  left,
  right,
  submitted,
  reveal,
  onSubmit,
}: {
  pairs: [string, string][]
  /** فهارس الأزواج بترتيب العرض */
  left: number[]
  /** الطرف الآخر مخلوطًا */
  right: string[]
  submitted: string[] | null
  reveal: boolean
  onSubmit: (picks: string[]) => void
}) {
  const [sel, setSel] = useState<number | null>(null)
  /** فهرس الزوج ← فهرس الخيار في right */
  const [links, setLinks] = useState<Record<number, number>>({})
  const done = submitted !== null
  const order = Object.keys(links).map(Number)
  const tag = (pairIdx: number) => order.indexOf(pairIdx) + 1
  const ownerOf = (r: number) => order.find(p => links[p] === r)

  const pickLeft = (p: number) => {
    if (done) return
    if (p in links) {
      const next = { ...links }
      delete next[p]
      setLinks(next)
    }
    setSel(s => (s === p ? null : p))
  }
  const pickRight = (r: number) => {
    if (done || sel === null) return
    const next = { ...links }
    const owner = ownerOf(r)
    if (owner !== undefined) delete next[owner]
    next[sel] = r
    setLinks(next)
    setSel(null)
  }

  return (
    <div className="board">
      <p className="hint">{done ? 'توصيلك:' : sel === null ? 'انقري طرفًا من العمود الأول، ثم ما يقابله.' : 'الآن انقري ما يقابله في العمود الثاني.'}</p>
      <div className="match">
        <ul className="match-col" aria-label="العمود الأول">
          {left.map(p => {
            const t = done ? null : p in links ? tag(p) : null
            const mark = done && reveal ? (submitted[p] === pairs[p][1] ? 'ok' : 'bad') : ''
            return (
              <li key={p}>
                <button type="button" className={`m-btn ${sel === p ? 'sel' : ''} ${mark}`} aria-pressed={sel === p} disabled={done} onClick={() => pickLeft(p)}>
                  {t && <span className={`m-tag t${t}`}>{t}</span>}
                  {pairs[p][0]}
                  {done && <span className="m-pick">← {submitted[p]}</span>}
                  {mark && <span className="slot-mark" aria-label={mark === 'ok' ? 'صحيح' : 'خطأ'}>{mark === 'ok' ? '✓' : '✗'}</span>}
                </button>
              </li>
            )
          })}
        </ul>
        {!done && (
          <ul className="match-col" aria-label="العمود الثاني">
            {right.map((text, r) => {
              const owner = ownerOf(r)
              return (
                <li key={r}>
                  <button type="button" className={`m-btn m-right ${owner !== undefined ? 'linked' : ''}`} disabled={sel === null} onClick={() => pickRight(r)}>
                    {owner !== undefined && <span className={`m-tag t${tag(owner)}`}>{tag(owner)}</span>}
                    {text}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {!done && (
        <div className="row">
          <button type="button" className="btn btn-night" disabled={!order.length} onClick={() => { setLinks({}); setSel(null) }}>
            ابدئي من جديد
          </button>
          <button type="button" className="btn btn-torch" disabled={order.length !== pairs.length} onClick={() => onSubmit(pairs.map((_, p) => right[links[p]]))}>
            تحقّقي
          </button>
        </div>
      )}
      {done && reveal && pairs.some((pr, p) => submitted[p] !== pr[1]) && (
        <div className="correct-list">
          <p>التوصيل الصحيح:</p>
          <ul>{pairs.map(([a, b], i) => <li key={i}>{a} ← {b}</li>)}</ul>
        </div>
      )}
    </div>
  )
}

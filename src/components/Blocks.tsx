import { createContext, useContext, useState } from 'react'
import { Link } from 'react-router'
import type { Block, Chapter, Step, Table } from '../content/types'
import { Inlines, plain } from './Inlines'

/** عناوين الفصول لوصلات [رابط] */
export const ChaptersContext = createContext<Chapter[]>([])

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((b, k) => <BlockView key={k} b={b} />)}</>
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p':
      return <p><Inlines c={b.c} /></p>
    case 'list': {
      const items = b.items.map((it, k) => <li key={k} data-check="li"><Blocks blocks={it} /></li>)
      return b.ordered ? <ol start={b.start}>{items}</ol> : <ul>{items}</ul>
    }
    case 'table':
      return <TableView table={b.table} />
    case 'compare':
      return <Compare intro={b.intro} table={b.table} />
    case 'compareNote':
      return (
        <aside className="note note-cmp" data-check-tag="مقارنة">
          <span className="badge">مقارنة</span>
          <p><Inlines c={b.c} /></p>
        </aside>
      )
    case 'seq':
      return <Sequence b={b} />
    case 'study':
      return (
        <aside className="note note-study" data-check-tag="مذاكرة">
          <span className="badge">للتذكر</span>
          <Blocks blocks={b.c} />
        </aside>
      )
    case 'discuss':
      return (
        <aside className="note note-discuss" data-check-tag="نقاش">
          <span className="badge">سؤال نقاش</span>
          <Blocks blocks={b.c} />
        </aside>
      )
    case 'xref':
      return <XRef n={b.ch} c={b.c} />
    case 'sub':
      return (
        <h3 data-check="sub">
          <Inlines c={b.title} />
          {b.pages && <span className="page" data-check="subpage">ص {b.pages}</span>}
        </h3>
      )
  }
}

function XRef({ n, c }: { n: number; c: Extract<Block, { t: 'xref' }>['c'] }) {
  const target = useContext(ChaptersContext).find(x => x.n === n)
  return (
    <aside className="note note-link" data-check-tag="رابط">
      <p><Inlines c={c} /></p>
      <Link className="xref" to={`/ch/${n}`}>الانتقال إلى {target ? target.title : `الفصل ${n}`}</Link>
    </aside>
  )
}

// ───────── الجداول ─────────

interface TableProps {
  table: Table
  /** أعمدة مخفية للاختبار */
  hidden?: ReadonlySet<number>
  /** يبقى أعمدة جنبًا إلى جنب على الجوال بدل البطاقات */
  keep?: boolean
}

function TableView({ table, hidden, keep }: TableProps) {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())
  const cols = table.head.length
  return (
    <div className="tbl-wrap">
      <table className={keep ? 'tbl keep' : 'tbl'} style={keep ? { ['--cols' as string]: cols } : undefined}>
        <thead>
          <tr>{table.head.map((h, j) => <th key={j} scope="col"><Inlines c={h} /></th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r} data-check="row">
              {row.map((cell, j) => {
                const label = plain(table.head[j])
                const veiled = hidden?.has(j) && !shown.has(`${r}:${j}`)
                return (
                  <td key={j} data-label={label} className={cell.length ? undefined : 'empty'}>
                    {veiled ? (
                      <button
                        type="button"
                        className="veil"
                        aria-label={`${label}: مخفي، الضغط لكشفه`}
                        onClick={() => setShown(s => new Set(s).add(`${r}:${j}`))}
                      >
                        <span aria-hidden="true"><Inlines c={cell} /></span>
                      </button>
                    ) : (
                      <Inlines c={cell} />
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Compare({ intro, table }: { intro: Extract<Block, { t: 'compare' }>['intro']; table: Table }) {
  const cols = table.head.length
  // جدول من عمودين: كلاهما قابل للإخفاء. أكثر: العمود الأول اسم البند ويبقى ظاهرًا
  const hideable = cols === 2 ? [0, 1] : table.head.map((_, j) => j).slice(1)
  const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set())
  const [round, setRound] = useState(0)
  const keep = cols === 2 || plain(table.head[0]).trim() === ''
  const toggle = (j: number) => {
    setHidden(h => {
      const next = new Set(h)
      if (next.has(j)) next.delete(j)
      else next.add(j)
      return next
    })
    setRound(r => r + 1)
  }
  return (
    <div className="compare" data-check-tag="مقارنة">
      <div className="compare-head">
        <span className="badge">مقارنة</span>
        {intro.length > 0 && <p><Inlines c={intro} /></p>}
      </div>
      <div className="compare-tools" role="group" aria-label="إخفاء عمود للاختبار">
        {hideable.map(j => (
          <button key={j} type="button" className="chip" aria-pressed={hidden.has(j)} onClick={() => toggle(j)}>
            {hidden.has(j) ? 'إظهار' : 'إخفاء'}: {plain(table.head[j])}
          </button>
        ))}
      </div>
      <TableView key={round} table={table} hidden={hidden} keep={keep} />
    </div>
  )
}

// ───────── التسلسل ─────────

function Sequence({ b }: { b: Extract<Block, { t: 'seq' }> }) {
  const first = b.steps[0]
  return (
    <div className={b.circular ? 'seq circular' : 'seq'} data-check-tag="تسلسل">
      {b.intro.length > 0 && <p className="seq-intro"><Inlines c={b.intro} /></p>}
      <ol className="timeline">
        {b.steps.map((s, k) => <StepView key={k} s={s} />)}
      </ol>
      {b.circular && first && (
        <p className="loop">
          <span aria-hidden="true">↻</span> وتعود الدورة إلى البداية: {first.c[0]?.t === 'p' ? <Inlines c={first.c[0].c} /> : first.n}
        </p>
      )}
    </div>
  )
}

function StepView({ s }: { s: Step }) {
  return (
    <li className="step" data-check={s.from === 'arrow' ? 'step' : s.from}>
      <span className="dot" aria-hidden="true">{s.n}</span>
      <div className="step-body">
        {s.path && (
          <div className="path">
            {s.path.label.length > 0 && <p className="path-label"><Inlines c={s.path.label} /></p>}
            <ol className="path-steps">
              {s.path.parts.map((p, k) => <li key={k}><Inlines c={p} /></li>)}
            </ol>
          </div>
        )}
        {s.cells && (
          <dl className="cells">
            {s.cells.map((x, k) => (
              <div key={k}>
                <dt><Inlines c={x.label} /></dt>
                <dd><Inlines c={x.c} /></dd>
              </div>
            ))}
          </dl>
        )}
        <Blocks blocks={s.c} />
      </div>
    </li>
  )
}

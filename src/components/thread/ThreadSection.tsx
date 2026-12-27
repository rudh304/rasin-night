// «الخيط الأحمر» (التعديل 2): القسم مشهد مفتوح بلا بوكسات، يربطه خيط تحقيق أحمر.
// النص كاملًا ظاهر دائمًا، والرسم يخدمه. علامات data-check نفسها التي يعدّها check:content.
import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Icon } from '@phosphor-icons/react'
import { ArrowsLeftRight, CheckCircle, EyeSlash, Eye, Question } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { Block, Cell, Inline, Section, Step, Table } from '../../content/types'
import { annOf, chapterOfSection, CHAPTER_COLOR, type SectionAnn } from '../../content/annotations'
import { setDone, useDone } from '../../progress'
import { ChaptersContext } from '../Blocks'
import { settingState, Switch, ThreadArt } from './ThreadArt'
import { autoTerm, isLabel, leadsEnglish } from '../../content/terms'
import { ConceptMap, Simply } from './Aids'
import { RedactContext } from '../Inlines'
import { chapterOf, ReportButton, reportText } from '../Report'

const plain = (c: Inline[]): string =>
  c.map(i => (i.t === 'text' || i.t === 'code' ? i.v : i.t === 'br' ? ' ' : 'c' in i ? plain(i.c) : '')).join('')

interface Ctx {
  ann: SectionAnn
  /** رقم الفصل: بعض المصطلحات تُلوَّن في فصلها فقط */
  ch: number
  trap?: boolean
  example?: boolean
}
const AnnCtx = createContext<Ctx>({ ann: { icon: Question }, ch: 0 })

// ───────── السطور: مصطلح، كلمة مميزة، مثال، رقم ─────────

// رقم كلمة كاملة فقط (لا داخل «1080p» أو «2FA» أو «9هـ»)، فلا تنقسم الكلمة
const NUM = /(?<!ص\s?)(?<![\p{L}\d])\d+(?:[.,:/–-]\d+)*%?(?![\p{L}\d])/u

/** أول موضع للعبارة لا يقع داخل كلمة */
const isL = (c: string | undefined) => !!c && /\p{L}/u.test(c)
function wordAt(text: string, p: string) {
  for (let at = text.indexOf(p); at >= 0; at = text.indexOf(p, at + 1)) {
    if (!isL(text[at - 1]) && !isL(text[at + p.length])) return at
  }
  return -1
}

/** الإنجليزي داخل المصطلح بجانبه، LTR */
function withEnglish(text: string): ReactNode {
  const parts = text.split(/((?<!\p{L})[A-Za-z][A-Za-z0-9 ()&/'.-]*[A-Za-z0-9)])/u)
  return parts.map((p, i) => (i % 2 ? <span key={i} className="en" dir="ltr">{p}</span> : <Fragment key={i}>{p}</Fragment>))
}

function segments(text: string, ctx: Ctx): ReactNode[] {
  const out: ReactNode[] = []
  const phrases: [string, string][] = [
    ...(ctx.ann.terms ?? []).map(t => [t, 'term'] as [string, string]),
    ...(ctx.ann.keys ?? []).map(t => [t, 'key'] as [string, string]),
  ]
  let rest = text
  let k = 0
  while (rest) {
    let best: { at: number; len: number; kind: string } | null = null
    for (const [p, kind] of phrases) {
      const at = wordAt(rest, p)
      if (at >= 0 && (!best || at < best.at || (at === best.at && p.length > best.len))) best = { at, len: p.length, kind }
    }
    // مصطلحات المقرر كلها، غامقة كانت أو لا (terms.ts)
    const auto = autoTerm(rest, ctx.ch)
    if (auto && (!best || auto.at < best.at || (auto.at === best.at && auto.len > best.len && best.kind === 'term'))) best = { ...auto, kind: 'auto' }
    const ex = rest.indexOf('مثال:')
    if (ex >= 0 && !ctx.example && (!best || ex < best.at)) best = { at: ex, len: rest.length - ex, kind: 'example' }
    const m = NUM.exec(rest)
    if (m && (!best || m.index < best.at)) best = { at: m.index, len: m[0].length, kind: 'num' }
    if (!best) { out.push(rest); break }
    if (best.at > 0) out.push(rest.slice(0, best.at))
    const piece = rest.slice(best.at, best.at + best.len)
    if (best.kind === 'term') out.push(<span key={k++} className="ink-term">{withEnglish(piece)}</span>)
    else if (best.kind === 'auto') out.push(<span key={k++} className="ink-term soft">{piece}</span>)
    else if (best.kind === 'key') out.push(<span key={k++} className="ink-key">{piece}</span>)
    else if (best.kind === 'num') out.push(<span key={k++} className="ink-num">{piece}</span>)
    else out.push(<span key={k++} className="ink-example"><HandArrow />{segments(piece, { ...ctx, example: true })}</span>)
    rest = rest.slice(best.at + best.len)
  }
  return out
}

/** لطخة حبر تُمسح بالنقر («احجبي الكلمات») */
function Blot({ children, label }: { children: ReactNode; label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button type="button" className={open ? 'blot on' : 'blot'} data-check="b" aria-label={open ? label : 'كلمة محجوبة بالحبر، الضغط لمسحها'} onClick={() => setOpen(o => !o)}>
      {children}
    </button>
  )
}

/** lead: الغامق أول البند أو الصف، فهو اسم المصطلح نفسه */
function boldKind(text: string, ctx: Ctx, lead: boolean) {
  const t = text.replace(/[:：]\s*$/, '').trim()
  if (ctx.trap) return 'ink-circle'
  if ((ctx.ann.terms ?? []).some(x => t.includes(x) || x.includes(t))) return 'ink-term'
  if ((ctx.ann.keys ?? []).some(x => t.includes(x) || x.includes(t))) return 'ink-key'
  if (/^[\d\s.,:/–%-]+$/.test(t)) return 'ink-num'
  if (isLabel(t, ctx.ch)) return 'ink-bold'
  if (lead || leadsEnglish(t)) return 'ink-term'
  return 'ink-bold'
}

export function ThreadInlines({ c, lead = false }: { c: Inline[]; lead?: boolean }) {
  const ctx = useContext(AnnCtx)
  const redact = useContext(RedactContext)
  return (
    <>
      {c.map((i, k) => {
        switch (i.t) {
          case 'text': return <Fragment key={k}>{segments(i.v, ctx)}</Fragment>
          case 'br': return <br key={k} />
          case 'code': return <code key={k}>{i.v}</code>
          case 'i': return <em key={k}><ThreadInlines c={i.c} /></em>
          case 'b': {
            const next = c[k + 1]
            // «أ. **تحديد المخاطر:**»: الترقيم قبل الاسم لا يغيّر أنه الاسم
            const p0 = c[0]
            const named = lead && (k === 0 || (k === 1 && p0.t === 'text' && /^\S{1,2}[.)]\s*$/.test(p0.v)))
            const beforeEnglish = next?.t === 'text' && /^\s*[A-Z]/.test(next.v)
            const kind = boldKind(plain(i.c), ctx, named || beforeEnglish)
            const inner = kind === 'ink-term' ? withEnglish(plain(i.c)) : <ThreadInlines c={i.c} />
            return redact ? (
              <Blot key={k} label={plain(i.c)}>{inner}</Blot>
            ) : (
              <strong key={k} data-check="b" className={kind}>{inner}</strong>
            )
          }
        }
      })}
    </>
  )
}

/** سهم مرسوم باليد للأمثلة */
function HandArrow() {
  return (
    <svg className="hand-arrow" viewBox="0 0 40 20" aria-hidden="true">
      <path d="M38 12c-8-6-18-8-30-3M14 3 7 9l8 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ───────── الأيقونات ─────────

function itemIcon(ann: SectionAnn, text: string): Icon | null {
  const t = text.trim()
  const hit = (ann.items ?? []).find(([k]) => t.startsWith(k))
  return hit ? hit[1] : null
}

function Ico({ icon: I, size = 26, className = '' }: { icon: Icon; size?: number; className?: string }) {
  const [wig, setWig] = useState(false)
  return (
    <span className={`ico ${className} ${wig ? 'wig' : ''}`} aria-hidden="true" onPointerDown={() => setWig(true)} onAnimationEnd={() => setWig(false)}>
      <I size={size} weight="duotone" />
    </span>
  )
}

// ───────── الكتل ─────────

/** item: داخل بند قائمة، فأول غامق فيه اسم البند */
function ThreadBlocks({ blocks, item = false }: { blocks: Block[]; item?: boolean }) {
  return <>{blocks.map((b, k) => <ThreadBlock key={k} b={b} item={item && k === 0} />)}</>
}

/** ترقيم التسلسلات داخل القسم (لأيقونات محطاتها) */
const SeqIndex = createContext<WeakMap<Block, number>>(new WeakMap())

function ThreadBlock({ b, item = false }: { b: Block; item?: boolean }) {
  const ctx = useContext(AnnCtx)
  switch (b.t) {
    case 'p':
      {
      const first = b.c[0]
      // تعريف: «**المصطلح:** …» أول الفقرة
      const defines = first?.t === 'b' && /[:：]\s*$/.test(plain(first.c))
      // بند كله اسم قصير بلا شرح («القوة الغاشمة» بين إخوته)
      const t = plain(b.c).trim()
      if (item && first?.t === 'text' && b.c.length === 1 && t.split(/\s+/).length <= 5 && itemIcon(ctx.ann, t)) return <p className="t-p"><span className="ink-term">{withEnglish(t)}</span></p>
      return <p className="t-p"><ThreadInlines c={b.c} lead={item || defines} /></p>
    }
    case 'list': {
      const names = b.items.some(it => it[0]?.t === 'p' && it[0].c[0]?.t === 'b')
      const items = b.items.map((it, k) => {
        const first = it[0]
        const ic = first?.t === 'p' ? itemIcon(ctx.ann, plain(first.c)) : null
        return (
          <li key={k} data-check="li" className={ic ? 't-item has-ico' : 't-item'}>
            {ic && <Ico icon={ic} className="item-ico" />}
            <ThreadBlocks blocks={it} item={names} />
          </li>
        )
      })
      return b.ordered ? <ol className="t-list t-ol" start={b.start}>{items}</ol> : <ul className="t-list">{items}</ul>
    }
    case 'table':
      return ctx.ann.columns ? <ColumnsTable table={b.table} /> : <OpenTable table={b.table} />
    case 'compare':
      return <Compare intro={b.intro} table={b.table} />
    case 'compareNote':
      return (
        <p className="t-cmpnote" data-check-tag="مقارنة">
          <Ico icon={ArrowsLeftRight} size={22} />
          <span><ThreadInlines c={b.c} /></span>
        </p>
      )
    case 'seq':
      return <Sequence b={b} />
    case 'study':
      return (
        <div className="t-trap" data-check-tag="مذاكرة">
          <span className="hand-label">انتباه</span>
          <AnnCtx.Provider value={{ ...ctx, trap: true }}><ThreadBlocks blocks={b.c} /></AnnCtx.Provider>
        </div>
      )
    case 'discuss':
      return (
        <div className="t-discuss" data-check-tag="نقاش">
          <span className="big-q" aria-hidden="true">؟</span>
          <span className="hand-label">سؤال نقاش</span>
          <ThreadBlocks blocks={b.c} />
        </div>
      )
    case 'xref':
      return <XRef n={b.ch} c={b.c} />
    case 'sub': {
      const t = plain(b.title)
      const d = (ctx.ann.drawings ?? []).find(([k]) => t.startsWith(k))?.[1]
      // الأطول أولًا: «لا يحق» قبل «يحق»
      const stamp = [...(ctx.ann.stamps ?? [])].sort((x, y) => y[0].length - x[0].length).find(([k]) => t.startsWith(k))
      return (
        <>
          <h3 className="t-h3" data-check="sub">
            {stamp && <span className={`t-stamp ${stamp[1]}`} aria-hidden="true">{stamp[0]}</span>}
            <ThreadInlines c={b.title} />
          </h3>
          {d && <Drawing d={d} />}
        </>
      )
    }
  }
}

function XRef({ n, c }: { n: number; c: Inline[] }) {
  const target = useContext(ChaptersContext).find(x => x.n === n)
  return (
    <p className="t-xref" data-check-tag="رابط">
      <ThreadInlines c={c} />{' '}
      <Link to={`/ch/${n}`} className="t-link">الانتقال إلى {target ? target.title : `الفصل ${n}`}</Link>
    </p>
  )
}

/** رسمة هجوم كبيرة حرة، وكلمته المميزة تحتها */
function Drawing({ d }: { d: { icon: Icon; with?: Icon; key: string } }) {
  return (
    <div className="drawing" aria-hidden="true">
      <span className="draw-main"><d.icon size={84} weight="duotone" /></span>
      {d.with && <span className="draw-with"><d.with size={40} weight="duotone" /></span>}
      <span className="draw-key">{d.key}</span>
    </div>
  )
}

// ───────── الجداول بلا شبكة ─────────

/** على الجوال كل صف فقرة مفتوحة (اسمه كبير بأيقونته وتفاصيله تحته)؛ على العريض أعمدة مصطفة بالمسافات */
function OpenTable({ table, tones = false }: { table: Table; tones?: boolean }) {
  const ctx = useContext(AnnCtx)
  const numericFirst = table.rows.every(r => /^[\d\s]+$/.test(plain(r[0])))
  const nameCol = numericFirst && table.head.length > 1 ? 1 : 0
  return (
    <div className={numericFirst ? 't-table num-first' : 't-table'} role="table" style={{ ['--cols' as string]: table.head.length, ['--rest' as string]: table.head.length - 1 }}>
      <div className="t-thead" role="rowgroup">
        <div className="t-tr t-headrow" role="row">
          {table.head.map((h, j) => <span key={j} className="t-th" role="columnheader"><ThreadInlines c={h} /></span>)}
        </div>
      </div>
      <div role="rowgroup">
        {table.rows.map((row, r) => {
          const name = plain(row[nameCol])
          const ic = itemIcon(ctx.ann, name)
          const d = (ctx.ann.drawings ?? []).find(([k]) => name.trim().startsWith(k))?.[1]
          return (
            <div key={r} className={`t-tr ${tones ? (r % 2 ? 'tone-b' : 'tone-a') : ''}`} role="row" data-check="row">
              {d && <Drawing d={d} />}
              {row.map((cell, j) => (
                <span key={j} className={`t-td ${j === nameCol ? 't-name' : ''} ${/مثال/.test(plain(table.head[j])) ? 't-ex' : ''} ${!cell.length ? 'empty' : ''}`} role="cell">
                  {j !== nameCol && /\p{L}/u.test(plain(table.head[j])) && <span className="t-label" aria-hidden="true">{plain(table.head[j])}</span>}
                  {j === nameCol && ic && <Ico icon={ic} size={30} className="row-ico" />}
                  {j === nameCol && ctx.ann.switches && settingState(name) && <Switch state={settingState(name)!} />}
                  <CellInk cell={cell} example={/مثال/.test(plain(table.head[j]))} lead={j === nameCol} />
                </span>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CellInk({ cell, example, lead }: { cell: Cell; example: boolean; lead: boolean }) {
  const ctx = useContext(AnnCtx)
  if (!example) return <ThreadInlines c={cell} lead={lead} />
  return (
    <span className="ink-example">
      <HandArrow />
      <AnnCtx.Provider value={{ ...ctx, example: true }}><ThreadInlines c={cell} /></AnnCtx.Provider>
    </span>
  )
}

/** جدول رؤوسه أصناف (مثل التهديدات الثلاثة): كل عمود مجموعة؛ والجدول الدلالي نفسه لقارئ الشاشة */
function ColumnsTable({ table }: { table: Table }) {
  const ctx = useContext(AnnCtx)
  return (
    <div className="t-cols" role="table">
      <div role="rowgroup" className="sr-rows">
        <div role="row">{table.head.map((h, j) => <span key={j} role="columnheader"><ThreadInlines c={h} /></span>)}</div>
      </div>
      <div role="rowgroup" className="t-cols-grid">
        {table.head.map((h, j) => {
          const H = ctx.ann.heads?.[j]
          return (
            <div key={j} className="t-col" aria-hidden="true" style={{ ['--o' as string]: j * 1000, ['--c' as string]: j + 1, ['--r' as string]: 1 }}>
              <p className="t-col-h">{H && <Ico icon={H} size={34} className="row-ico" />}<span>{plain(h)}</span></p>
            </div>
          )
        })}
        {/* الصفوف بترتيبها، وكل خلية في عمودها على الشاشة العريضة */}
        {table.rows.map((row, r) => (
          <div key={r} role="row" data-check="row" className="t-cols-row">
            {row.map((cell, j) => {
              const ic = itemIcon(ctx.ann, plain(cell))
              return (
                <span key={j} role="cell" className={`t-cell col-${j} ${!cell.length ? 'empty' : ''}`} style={{ ['--o' as string]: j * 1000 + r + 1, ['--c' as string]: j + 1, ['--r' as string]: r + 2 }}>
                  {cell.length > 0 && ic && <Ico icon={ic} size={24} className="item-ico" />}
                  <ThreadInlines c={cell} lead />
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

/** [مقارنة]: وجهًا لوجه بلونين وأيقونتين والخيط بينهما؛ ويبقى إخفاء عمود للاختبار */
function Compare({ intro, table }: { intro: Inline[]; table: Table }) {
  const ctx = useContext(AnnCtx)
  const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set())
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())
  const labelCol = plain(table.head[0]).trim() === '' ? 0 : -1
  const faces = table.head.map((_, j) => j).filter(j => j !== labelCol)
  const twoFaced = faces.length === 2 && (labelCol === 0 || table.head.length === 2)
  // العمود الأول أسماء كلها (استراتيجيات 7.3) لا نصوص مقارنة
  const nameFirst = !twoFaced || table.rows.every(r => r[0].length === 1 && r[0][0].t === 'b')
  const toggle = (j: number) => {
    setHidden(h => {
      const n = new Set(h)
      if (n.has(j)) n.delete(j)
      else n.add(j)
      return n
    })
    setShown(new Set())
  }
  const veil = (r: number, j: number, cell: Cell) =>
    hidden.has(j) && !shown.has(`${r}:${j}`) ? (
      <button type="button" className="blot-cell" aria-label={`${plain(table.head[j])}: مخفي، الضغط لكشفه`} onClick={() => setShown(s => new Set(s).add(`${r}:${j}`))}>
        <span aria-hidden="true"><ThreadInlines c={cell} /></span>
      </button>
    ) : (
      <ThreadInlines c={cell} lead={j === 0 && nameFirst} />
    )
  return (
    <div className="t-compare" data-check-tag="مقارنة">
      {intro.length > 0 && (
        <p className="t-cmp-intro">
          <Ico icon={ArrowsLeftRight} size={24} />
          <span><ThreadInlines c={intro} /></span>
        </p>
      )}
      <p className="t-tools" role="group" aria-label="إخفاء عمود للاختبار">
        {faces.map(j => (
          <button key={j} type="button" className="t-toggle" aria-pressed={hidden.has(j)} onClick={() => toggle(j)}>
            {hidden.has(j) ? <Eye size={18} /> : <EyeSlash size={18} />} {hidden.has(j) ? 'إظهار' : 'إخفاء'}: {plain(table.head[j])}
          </button>
        ))}
      </p>
      {twoFaced ? (
        <div className={labelCol === 0 ? 'faces labeled' : 'faces'} role="table">
          <div role="rowgroup">
            <div role="row" className="face-heads">
              {labelCol === 0 && <span role="columnheader" className="face-label-h" />}
              {faces.map((j, k) => {
                const ic = itemIcon(ctx.ann, plain(table.head[j]))
                return (
                  <span key={j} role="columnheader" className={`face-h ${k ? 'tone-b' : 'tone-a'}`}>
                    {ic && <Ico icon={ic} size={36} />}
                    <ThreadInlines c={table.head[j]} />
                  </span>
                )
              })}
            </div>
          </div>
          <div role="rowgroup">
            {table.rows.map((row, r) => (
              <div key={r} role="row" data-check="row" className="face-row">
                {labelCol === 0 && <span role="rowheader" className="face-label"><ThreadInlines c={row[0]} /></span>}
                {faces.map((j, k) => (
                  <span key={j} role="cell" className={`face-cell ${k ? 'tone-b' : 'tone-a'}`}>{veil(r, j, row[j])}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="t-table" role="table" style={{ ['--cols' as string]: table.head.length }}>
          <div role="rowgroup">
            <div className="t-tr t-headrow" role="row">
              {table.head.map((h, j) => <span key={j} className="t-th" role="columnheader"><ThreadInlines c={h} /></span>)}
            </div>
          </div>
          <div role="rowgroup">
            {table.rows.map((row, r) => {
              const ic = itemIcon(ctx.ann, plain(row[0]))
              return (
                <div key={r} className={`t-tr ${r % 2 ? 'tone-b' : 'tone-a'}`} role="row" data-check="row">
                  {row.map((cell, j) => (
                    <span key={j} className={`t-td ${j === 0 ? 't-name' : ''}`} role="cell">
                      {j > 0 && <span className="t-label" aria-hidden="true">{plain(table.head[j])}</span>}
                      {j === 0 && ic && <Ico icon={ic} size={30} className="row-ico" />}
                      {veil(r, j, cell)}
                    </span>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// ───────── [تسلسل]: الخيط المتعرج ومحطاته ─────────

function Sequence({ b }: { b: Extract<Block, { t: 'seq' }> }) {
  const ctx = useContext(AnnCtx)
  const idx = useContext(SeqIndex).get(b) ?? 0
  const icons = ctx.ann.steps?.[idx] ?? []
  const [lit, setLit] = useState<number | null>(null)
  return (
    <div className={`t-seq ${b.circular ? 'circular' : ''} ${ctx.ann.ladder?.includes(idx) ? 'ladder' : ''}`} data-check-tag="تسلسل">
      {b.intro.length > 0 && <p className="t-seq-intro"><ThreadInlines c={b.intro} /></p>}
      <ol className="stations">
        {b.steps.map((s, k) => {
          const I = icons[k]
          return (
            <li key={k} className={`station ${k % 2 ? 'zig' : 'zag'} ${lit === k ? 'lit' : ''}`} data-check={s.from === 'arrow' ? 'step' : s.from}>
              <button type="button" className="station-mark" aria-label={`المحطة ${s.n}`} aria-pressed={lit === k} onClick={() => setLit(l => (l === k ? null : k))}>
                {I ? <I size={34} weight="duotone" /> : null}
                <span className="station-n">{s.n}</span>
              </button>
              <div className="station-body"><StepBody s={s} /></div>
            </li>
          )
        })}
      </ol>
      {b.circular && b.steps[0]?.c[0]?.t === 'p' && (
        <p className="t-loop">↻ وتعود الدورة إلى البداية: <ThreadInlines c={(b.steps[0].c[0] as { c: Inline[] }).c} /></p>
      )}
    </div>
  )
}

function StepBody({ s }: { s: Step }) {
  return (
    <>
      {s.path && (
        <>
          {s.path.label.length > 0 && <p className="t-p"><ThreadInlines c={s.path.label} /></p>}
          <ol className="t-path">{s.path.parts.map((p, k) => <li key={k}><ThreadInlines c={p} /></li>)}</ol>
        </>
      )}
      {s.cells && (
        <dl className="t-cells">
          {s.cells.map((x, k) => (
            <div key={k}><dt><ThreadInlines c={x.label} /></dt><dd><ThreadInlines c={x.c} /></dd></div>
          ))}
        </dl>
      )}
      <ThreadBlocks blocks={s.c} item />
    </>
  )
}

// ───────── القسم ─────────

/** خيط أحمر متعرج على حافة القسم، يُرسم مع التمرير (والنص ظاهر دائمًا) */
function ThreadLine() {
  return <span className="thread-line" aria-hidden="true" />
}

export function ThreadSection({ s }: { s: Section }) {
  const ann = annOf(s.id)!
  const ch = chapterOfSection(s.id)
  const [redact, setRedact] = useState(false)
  const done = useDone().has(s.id)
  const ref = useRef<HTMLElement>(null)
  const [drawn, setDrawn] = useState(false)
  const seqIdx = useMemo(() => {
    const m = new WeakMap<Block, number>()
    let n = 0
    const walk = (bs: Block[]) => bs.forEach(b => {
      if (b.t === 'seq') m.set(b, n++)
      if (b.t === 'list') b.items.forEach(walk)
      if (b.t === 'study' || b.t === 'discuss') walk(b.c)
    })
    walk(s.blocks)
    return m
  }, [s])

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setDrawn(true); return }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setDrawn(true); io.disconnect() } }, { rootMargin: '0px 0px -20% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id={s.id} ref={ref} className={`thread-sec ${drawn ? 'drawn' : ''} ${done ? 'done' : ''}`} style={{ ['--ch' as string]: CHAPTER_COLOR[ch] }} aria-labelledby={`${s.id}-h`}>
      <ThreadLine />
      <header className="t-head">
        <span className="t-pin" aria-hidden="true" />
        <Ico icon={ann.icon} size={64} className="sec-ico" />
        <h2 id={`${s.id}-h`} data-check="section">
          <span className="num">{s.num}</span> {s.title}
        </h2>
        <p className="t-meta">
          {s.study && <span className="hand-label" data-check-tag="مذاكرة">للتذكر</span>}
          <button type="button" className="t-btn" aria-pressed={redact} onClick={() => setRedact(r => !r)}>
            {redact ? <Eye size={20} /> : <EyeSlash size={20} />} {redact ? 'كشف الكلمات' : 'حجب الكلمات'}
          </button>
        </p>
        {done && <span className="stamp-done" aria-hidden="true">تم</span>}
      </header>
      <Simply id={s.id} />
      {ann.art && <ThreadArt art={ann.art} s={s} />}
      <AnnCtx.Provider value={{ ann, ch }}>
        <SeqIndex.Provider value={seqIdx}>
          <RedactContext.Provider value={redact}>
            <div className="t-body"><ThreadBlocks blocks={s.blocks} /></div>
          </RedactContext.Provider>
        </SeqIndex.Provider>
      </AnnCtx.Provider>
      <ConceptMap id={s.id} />
      <p className="t-foot">
        <button type="button" className="t-btn t-done" aria-pressed={done} onClick={() => setDone(s.id, !done)}>
          <CheckCircle size={22} weight={done ? 'fill' : 'regular'} /> {done ? 'أنهيت القسم' : 'أنهيت القسم'}
        </button>
        <ReportButton text={reportText.section(chapterOf(s), s.title)} />
      </p>
    </section>
  )
}

/** مفتاح ألوان صغير أعلى الفصل */
export function InkLegend() {
  return (
    <p className="ink-legend" aria-label="مفتاح الألوان">
      <span className="ink-term">مصطلح</span>
      <span className="ink-key">كلمة مميزة</span>
      <span className="ink-example"><HandArrow />مثال</span>
      <span className="t-trap-sample">انتباه</span>
      <span className="ink-num">رقم</span>
      <span className="t-discuss-sample">؟ نقاش</span>
    </p>
  )
}

export const hasThread = (sectionId: string) => !!annOf(sectionId)

/** كتل مختارة من قسم (ليلة الاختبار، المقارنات) بحبر قسمها نفسه؛ ترقيم التسلسلات من القسم كاملًا */
export function ThreadBody({ section, blocks }: { section: Section; blocks: Block[] }) {
  const ann = annOf(section.id) ?? { icon: Question }
  const seqIdx = useMemo(() => {
    const m = new WeakMap<Block, number>()
    let n = 0
    const walk = (bs: Block[]) => bs.forEach(b => {
      if (b.t === 'seq') m.set(b, n++)
      if (b.t === 'list') b.items.forEach(walk)
      if (b.t === 'study' || b.t === 'discuss') walk(b.c)
    })
    walk(section.blocks)
    return m
  }, [section])
  return (
    <div className="t-body" style={{ ['--ch' as string]: CHAPTER_COLOR[chapterOfSection(section.id)] }}>
      <AnnCtx.Provider value={{ ann, ch: chapterOfSection(section.id) }}>
        <SeqIndex.Provider value={seqIdx}>
          <RedactContext.Provider value={false}><ThreadBlocks blocks={blocks} /></RedactContext.Provider>
        </SeqIndex.Provider>
      </AnnCtx.Provider>
    </div>
  )
}

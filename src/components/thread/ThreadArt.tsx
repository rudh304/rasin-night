// «الحياة» (التعديل 2): رسوم تفاعلية تخدم النص ولا تحل محله. كل كلمة فيها تُقرأ من المحتوى نفسه وقت العرض،
// والنص الكامل يبقى ظاهرًا تحتها. الرسوم مخفية عن قارئ الشاشة (النص يكفيه)، وأزرارها لها أسماء.
import { useContext, useState } from 'react'
import { Key, LockKey, LockKeyOpen, EnvelopeSimple } from '@phosphor-icons/react'
import type { Block, Inline, Section, Table } from '../../content/types'
import type { Art } from '../../content/annotations'
import { ChaptersContext } from '../Blocks'

const plain = (c: Inline[]): string =>
  c.map(i => (i.t === 'text' || i.t === 'code' ? i.v : i.t === 'br' ? ' ' : 'c' in i ? plain(i.c) : '')).join('')

/** كل الجداول في القسم (العادية والمقارنات) بترتيبها */
function tables(bs: Block[]): Table[] {
  const out: Table[] = []
  for (const b of bs) {
    if (b.t === 'table' || b.t === 'compare') out.push(b.table)
    if (b.t === 'list') b.items.forEach(it => out.push(...tables(it)))
    if (b.t === 'study' || b.t === 'discuss') out.push(...tables(b.c))
  }
  return out
}
const findRow = (s: Section, start: string) => {
  for (const t of tables(s.blocks)) {
    const r = t.rows.find(r => plain(r[0]).trim().startsWith(start))
    if (r) return r.map(c => plain(c).trim())
  }
  return null
}
const firstSeq = (s: Section) => s.blocks.find((b): b is Extract<Block, { t: 'seq' }> => b.t === 'seq') ??
  s.blocks.flatMap(b => (b.t === 'list' ? b.items.flat() : [])).find((b): b is Extract<Block, { t: 'seq' }> => b.t === 'seq')

export function ThreadArt({ art, s }: { art: Art; s: Section }) {
  switch (art.kind) {
    case 'cia': return <Cia side={art.side} s={s} />
    case 'crypto': return <Crypto s={s} />
    case 'gates': return <Gates s={s} />
    case 'cameras': return <Cameras s={s} />
    case 'matrix': return <Matrix s={s} />
  }
}

// ───────── 2.3–2.5: المثلث، يضيء الضلع المختار وينكسر عند «اختراق» ─────────

function Cia({ side, s }: { side: 0 | 1 | 2; s: Section }) {
  const chapters = useContext(ChaptersContext)
  const [broken, setBroken] = useState(false)
  const all = chapters.flatMap(c => c.parts.flatMap(p => p.sections))
  const names = ['s-2.3', 's-2.4', 's-2.5'].map(id => all.find(x => x.id === id)?.title.split(/\s[A-Za-z]/)[0] ?? '')
  const breach = s.blocks.find((b): b is Extract<Block, { t: 'sub' }> => b.t === 'sub' && plain(b.title).startsWith('اختراقات'))
  const breachLabel = breach ? plain(breach.title).split(/[(:]/)[0].trim() : ''
  // الأضلاع: يسار (السرية)، يمين (السلامة)، القاعدة (التوافر)
  const P = { top: [110, 18], left: [22, 168], right: [198, 168] }
  const sides = [[P.top, P.left], [P.top, P.right], [P.left, P.right]] as const
  const lab = [[38, 84, 'end'], [182, 84, 'start'], [110, 194, 'middle']] as const
  return (
    <figure className={`art art-cia ${broken ? 'broken' : ''}`}>
      <svg viewBox="0 0 220 206" aria-hidden="true">
        {sides.map(([a, b], k) => {
          const on = k === side
          const mx = (a[0] + b[0]) / 2
          const my = (a[1] + b[1]) / 2
          return on && broken ? (
            <g key={k} className="side on crack">
              <path d={`M${a[0]} ${a[1]} L${mx - 6} ${my - 4} l6 9`} />
              <path d={`M${b[0]} ${b[1]} L${mx + 6} ${my + 4} l-6 -9`} />
            </g>
          ) : (
            <path key={k} className={on ? 'side on' : 'side'} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} />
          )
        })}
        {lab.map(([x, y, anchor], k) => (
          <text key={k} x={x} y={y} textAnchor={anchor} className={k === side ? 'lab on' : 'lab'} transform={k === 0 ? `rotate(-55 ${x} ${y})` : k === 1 ? `rotate(55 ${x} ${y})` : undefined}>{names[k]}</text>
        ))}
      </svg>
      {breachLabel && (
        <button type="button" className="t-btn art-btn" aria-pressed={broken} onClick={() => setBroken(b => !b)}>
          {broken ? `إصلاح الضلع` : breachLabel}
        </button>
      )}
    </figure>
  )
}

// ───────── 3.2: رسالة تُقفل وتُفتح بمفتاح واحد أو مفتاحين ─────────

function Crypto({ s }: { s: Section }) {
  const [two, setTwo] = useState(false)
  const [locked, setLocked] = useState(true)
  const sym = findRow(s, 'المتماثل')
  const asym = findRow(s, 'غير المتماثل')
  if (!sym || !asym) return null
  const name = (r: string[]) => r[0].split(/\s[A-Za-z]/)[0]
  return (
    <figure className={`art art-crypto ${two ? 'two' : 'one'} ${locked ? 'locked' : 'open'}`}>
      <p className="art-tabs" role="group" aria-label="نوع التشفير">
        <button type="button" className="t-toggle" aria-pressed={!two} onClick={() => setTwo(false)}>{name(sym)}</button>
        <button type="button" className="t-toggle" aria-pressed={two} onClick={() => setTwo(true)}>{name(asym)}</button>
      </p>
      <div className="crypto-row" aria-hidden="true">
        <span className="c-key k1"><Key size={40} weight="duotone" /><small>{two ? 'العام' : 'واحد'}</small></span>
        <button type="button" className="c-msg" aria-label={locked ? 'فتح الرسالة' : 'قفل الرسالة'} onClick={() => setLocked(l => !l)}>
          <EnvelopeSimple size={56} weight="duotone" />
          {locked ? <LockKey size={30} weight="fill" className="c-lock" /> : <LockKeyOpen size={30} weight="fill" className="c-lock" />}
        </button>
        <span className="c-key k2"><Key size={40} weight="duotone" /><small>{two ? 'الخاص' : 'واحد'}</small></span>
      </div>
      <figcaption className="art-cap">{two ? asym[1] : sym[1]}</figcaption>
    </figure>
  )
}

// ───────── 3.3: بوابتان، التوثيق ثم التفويض ─────────

function Gates({ s }: { s: Section }) {
  const seq = firstSeq(s)
  const [at, setAt] = useState(0)
  if (!seq) return null
  const names = seq.steps.slice(0, 2).map(st => {
    const p = st.c[0]
    const b = p?.t === 'p' ? p.c.find(i => i.t === 'b') : undefined
    return b && 'c' in b ? plain(b.c).replace(/[:：]\s*$/, '').split(/\s[A-Za-z]/)[0] : ''
  })
  const asks = ['من أنت؟', 'ماذا يُسمح لك؟']
  return (
    <figure className="art art-gates">
      <div className="gates" aria-hidden="true">
        {names.map((n, k) => (
          <span key={k} className={`gate ${at > k ? 'passed' : ''} ${at === k ? 'here' : ''}`}>
            <span className="gate-n">{k + 1}</span>
            <strong>{n}</strong>
            <small>{asks[k]}</small>
          </span>
        ))}
        <span className="walker" style={{ ['--at' as string]: at }} />
      </div>
      <button type="button" className="t-btn art-btn" onClick={() => setAt(a => (a + 1) % 3)}>
        {at === 2 ? 'من البداية' : `العبور: ${names[at]}`}
      </button>
    </figure>
  )
}

// ───────── 5.3: مخطط المسافات والارتفاعات بأرقام السلايدات ─────────

function Cameras({ s }: { s: Section }) {
  const rows = ['الممرات', 'المداخل', 'مواقف السيارات', 'الأماكن المحيطة', 'الارتفاع'].map(k => findRow(s, k))
  if (rows.some(r => !r)) return null
  const [corr, door, park, around, height] = rows as string[][]
  const cam = (x: number, y: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y})`} className="cam"><circle r="7" /><path d="M0 0 L16 -9 L16 9 Z" /></g>
  )
  return (
    <figure className="art art-cams">
      {/* كل النصوص في الوسط (textAnchor «middle» لا ينقلب مع RTL) */}
      <svg viewBox="0 0 320 236" aria-hidden="true">
        {/* داخل: ممر بكاميرات متباعدة، ومدخل بكاميرتين */}
        <text x="160" y="16" textAnchor="middle" className="zone">داخل</text>
        <rect x="20" y="26" width="280" height="36" className="floor" />
        {[52, 152, 252].map((x, k) => cam(x, 44, k))}
        <path d="M52 72 H152" className="dim" />
        <text x="102" y="90" textAnchor="middle" className="num">{corr[1]}</text>
        <text x="232" y="90" textAnchor="middle" className="lab">{corr[0].replace(/\s*\(.*\)/, '')}</text>
        <rect x="140" y="102" width="40" height="28" className="door" />
        {cam(126, 116, 7)}{cam(194, 116, 8)}
        <text x="160" y="148" textAnchor="middle" className="lab">{door[1]}</text>
        {/* خارج: مواقف، والعمود بارتفاعه */}
        <text x="160" y="176" textAnchor="middle" className="zone">خارج</text>
        <rect x="20" y="184" width="190" height="26" className="park" />
        {[30, 200].map((x, k) => cam(x, 197, 10 + k))}
        <text x="115" y="228" textAnchor="middle" className="num">{park[1]}</text>
        <path d="M270 232 V180" className="pole" />{cam(270, 180, 20)}
        <text x="270" y="170" textAnchor="middle" className="num">{height[1].split(/\s(?=لتجنب)/)[0]}</text>
      </svg>
      <figcaption className="art-cap">{around[0]}: {around[1]} · {height[0]}: {height[1]}</figcaption>
    </figure>
  )
}

// ───────── 7.10: مصفوفة 5×5 تُضغط فتظهر الدرجة والمستوى والإجراء ─────────

const LEVEL_COLOR: Record<string, string> = { 'أحمر': '#B8321C', 'برتقالي غامق': '#E0702C', 'برتقالي فاتح': '#F0A05A', 'أصفر': '#F2C94C', 'أخضر': '#5FCFB0' }

function Matrix({ s }: { s: Section }) {
  const [pick, setPick] = useState<[number, number] | null>(null)
  const ts = tables(s.blocks)
  const scale = ts.find(t => t.head.some(h => plain(h).includes('التأثير')))
  const levels = ts.find(t => t.head.some(h => plain(h).includes('الخلايا')))
  if (!scale || !levels) return null
  const byScore = new Map<number, { level: string; action: string; color: string }>()
  for (const r of levels.rows) {
    const [level, action, color, cells] = r.map(c => plain(c).trim())
    for (const n of cells.split(/[،,]/).map(x => Number(x.trim()))) byScore.set(n, { level, action, color: LEVEL_COLOR[color] ?? '#888' })
  }
  const label = (score: number, col: 1 | 2) => plain(scale.rows.find(r => Number(plain(r[0])) === score)?.[col] ?? []).split(/\s[A-Za-z]/)[0]
  const sel = pick && byScore.get(pick[0] * pick[1])
  return (
    <figure className="art art-matrix">
      <div className="mx" role="group" aria-label="مصفوفة تقييم المخاطر: التأثير في الصفوف والاحتمالية في الأعمدة">
        <span className="mx-axis mx-y" aria-hidden="true">التأثير</span>
        <span className="mx-axis mx-x" aria-hidden="true">الاحتمالية</span>
        {[5, 4, 3, 2, 1].map(i => [1, 2, 3, 4, 5].map(l => {
          const n = i * l
          const v = byScore.get(n)
          const on = pick?.[0] === i && pick?.[1] === l
          return (
            <button key={`${i}-${l}`} type="button" className={`mx-cell ${on ? 'on' : ''}`} style={{ background: v?.color, color: v?.color === LEVEL_COLOR['أحمر'] ? '#fff' : undefined, gridRow: 6 - i, gridColumn: l + 1 }}
              aria-pressed={on} aria-label={`${label(i, 1)} × ${label(l, 2)} = ${n}`} onClick={() => setPick(on ? null : [i, l])}>
              {n}
            </button>
          )
        }))}
        {[5, 4, 3, 2, 1].map(i => <span key={`r${i}`} className="mx-h" style={{ gridRow: 6 - i, gridColumn: 1 }} aria-hidden="true">{i}</span>)}
        {[1, 2, 3, 4, 5].map(l => <span key={`c${l}`} className="mx-h" style={{ gridRow: 6, gridColumn: l + 1 }} aria-hidden="true">{l}</span>)}
      </div>
      <p className="art-cap mx-out" aria-live="polite">
        {pick && sel ? (
          <>
            <span>{label(pick[0], 1)} ({pick[0]}) × {label(pick[1], 2)} ({pick[1]}) = </span>
            <strong className="ink-num">{pick[0] * pick[1]}</strong>
            <span className="mx-level" style={{ color: sel.color }}> · {sel.level} · {sel.action}</span>
          </>
        ) : 'الضغط على خلية'}
      </p>
    </figure>
  )
}

/** مفتاح الإعداد في 6.4: «تفعيل» و«تلقائيًا» تشغيل، و«إيقاف» إيقاف (من اسم الصف نفسه)، وإلا لا مفتاح */
export function settingState(name: string): 'on' | 'off' | null {
  if (/إيقاف/.test(name)) return 'off'
  if (/تفعيل|تلقائيًا/.test(name)) return 'on'
  return null
}

export function Switch({ state }: { state: 'on' | 'off' }) {
  return <span className={`t-switch ${state}`} aria-hidden="true"><i /></span>
}

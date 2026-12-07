// يشتق أدوات غرفة التحقيق من بيانات content/ نفسها، دون كتابة أي محتوى جديد:
// البطاقات والقاموس من التعريفات والجداول، والمقارنات من [مقارنة]، والترتيب من [تسلسل].
import type { Block, Cell, Chapter, Inline, Section, Step, Table } from '../content/types'

export const plain = (c: Inline[]): string =>
  c.map(i => (i.t === 'text' || i.t === 'code' ? i.v : i.t === 'br' ? ' ' : 'c' in i ? plain(i.c) : '')).join('').trim()

/** مكان العنصر في المذاكرة، لرابط «راجعي القسم» */
export interface Source {
  ch: number
  sectionId: string
  num: string
  title: string
  pages: string | null
}

const sourceOf = (ch: Chapter, s: Section): Source => ({ ch: ch.n, sectionId: s.id, num: s.num, title: s.title, pages: s.pages })

function* sectionsOf(chapters: Chapter[]): Generator<[Chapter, Section]> {
  for (const ch of chapters) for (const p of ch.parts) for (const s of p.sections) yield [ch, s]
}

// ───────── الصفحة ← القسم ─────────

function ranges(pages: string | null): [number, number][] {
  if (!pages) return []
  return pages.split('،').map(part => {
    const [a, b] = part.split(/[–-]/).map(x => Number(x.trim()))
    return [a, Number.isFinite(b) ? b : a]
  })
}

/** القسم الذي يغطي صفحة السؤال؛ عند التداخل الأضيق نطاقًا */
export function sectionForPage(chapters: Chapter[], ch: number, page: number): Source | null {
  let best: { src: Source; span: number } | null = null
  for (const [c, s] of sectionsOf(chapters)) {
    if (c.n !== ch) continue
    for (const [a, b] of ranges(s.pages)) {
      if (page >= a && page <= b && (!best || b - a < best.span)) best = { src: sourceOf(c, s), span: b - a }
    }
  }
  return best?.src ?? null
}

// ───────── المشي على الكتل ─────────

/** كل الكتل في القسم، بما فيها داخل القوائم والتسلسلات والملاحظات */
function* walk(blocks: Block[]): Generator<Block> {
  for (const b of blocks) {
    yield b
    if (b.t === 'list') for (const it of b.items) yield* walk(it)
    if (b.t === 'study' || b.t === 'discuss') yield* walk(b.c)
    if (b.t === 'seq') for (const s of b.steps) yield* walk(s.c)
  }
}

const tableOfStepCells = (steps: Step[]): Table | null =>
  steps.every(s => s.cells)
    ? { head: steps[0].cells!.map(x => x.label), rows: steps.map(s => s.cells!.map(x => x.c)) }
    : null

/** أول عمود قيمه كلها مختلفة وغير فارغة وليست أرقامًا فقط: هو اسم الصف */
function keyColumn(t: Table): number {
  const distinct = (j: number, numeric: boolean) => {
    const vals = t.rows.map(r => plain(r[j]))
    return vals.every(Boolean) && new Set(vals).size === vals.length && (numeric || !vals.every(v => /^[\d\s–-]+$/.test(v)))
  }
  const k = t.head.findIndex((_, j) => distinct(j, false))
  if (k >= 0) return k
  const n = t.head.findIndex((_, j) => distinct(j, true))
  return n < 0 ? 0 : n
}

type Orientation = 'columns' | 'rows' | null

/** هل الكيانات في رؤوس الأعمدة أم في أول عمود؟ */
function orientation(t: Table, compare: boolean): Orientation {
  const firstLens = t.rows.map(r => plain(r[0]).length)
  const avgFirst = firstLens.reduce((a, b) => a + b, 0) / firstLens.length
  if (t.rows.length === 1) return 'columns'
  if (plain(t.head[0]) === '') return 'columns'
  // رؤوس طويلة كلها: الرؤوس هي الأصناف (مثل جدول التهديدات الثلاثة)
  if (t.head.every(h => plain(h).length > 25)) return 'columns'
  // مقارنة بعمودين خلاياها جمل: الكيانان في الرأس
  if (compare && t.head.length === 2 && avgFirst > 20) return 'columns'
  if (Math.max(...firstLens) <= 70) return 'rows'
  return null
}

// ───────── البطاقات والقاموس ─────────

export interface CardLine {
  label?: Cell
  c: Cell
}

export interface Card {
  id: string
  src: Source
  front: Inline[]
  back: CardLine[]
}

/** عناوين عامة ليست مصطلحات */
const SKIP_LABEL = /^(مثال|أمثلة|الفوائد|احذر|ملاحظتان|الإجابة|التوصيات|طريقة|الخطة تحدد|منع الاحتيال|الأنواع|أهدافها|الإجراءات)/
/** عناوين تخص موضوع القسم: تُعرض مع عنوانه */
const CONTEXT_LABEL = /^(معناها|معناه|تسمى أيضًا|الهدف|المخاطر)$/

const stripEnd = (c: Inline[], re: RegExp): Inline[] => {
  const out = [...c]
  const last = out[out.length - 1]
  if (last?.t === 'text') out[out.length - 1] = { t: 'text', v: last.v.replace(re, '') }
  else if (last?.t === 'b') out[out.length - 1] = { t: 'b', c: stripEnd(last.c, re) }
  return out
}

const trimStart = (c: Inline[]): Inline[] => {
  const out = [...c]
  while (out[0]?.t === 'br') out.shift()
  if (out[0]?.t === 'text') out[0] = { t: 'text', v: out[0].v.replace(/^[\s:·،]+/, '') }
  return out.filter(i => !(i.t === 'text' && !i.v))
}

function lines(c: Inline[]): Inline[][] {
  const out: Inline[][] = [[]]
  for (const i of c) {
    if (i.t === 'br') out.push([])
    else out[out.length - 1].push(i)
  }
  return out.map(trimStart).filter(l => l.length)
}

/** «**المصطلح:** التعريف» أو «**سؤال؟** جواب» */
function definition(c: Inline[], s: Section): Omit<Card, 'id' | 'src'> | null {
  const head = c[0]
  if (head?.t !== 'b') return null
  const label = plain(head.c)
  if (!/[:؟]$/.test(label)) return null
  const term = label.replace(/:$/, '').trim()
  if (SKIP_LABEL.test(term)) return null
  const back = trimStart(c.slice(1))
  if (!plain(back)) return null
  const front: Inline[] = CONTEXT_LABEL.test(term)
    ? [{ t: 'text', v: `${s.title} — ${term}` }]
    : stripEnd(head.c, /:\s*$/)
  return { front, back: [{ c: back }] }
}

function tableCards(t: Table, compare: boolean): Omit<Card, 'id' | 'src'>[] {
  const o = orientation(t, compare)
  if (o === 'columns') {
    const labelCol = plain(t.head[0]) === '' ? 0 : -1
    return t.head.flatMap((h, j) => {
      if (j === labelCol || !plain(h)) return []
      const back = t.rows
        .map(r => ({ label: labelCol === 0 ? r[0] : undefined, c: r[j] }))
        .filter(x => plain(x.c))
      return back.length ? [{ front: h, back }] : []
    })
  }
  if (o === 'rows') {
    const k = keyColumn(t)
    return t.rows.map(r => ({
      front: r[k],
      back: r.flatMap((c, j) => (j !== k && plain(c) ? [{ label: t.head[j], c }] : [])),
    })).filter(x => plain(x.front) && x.back.length)
  }
  return []
}

export function deriveCards(chapters: Chapter[]): Card[] {
  const out: Card[] = []
  for (const [ch, s] of sectionsOf(chapters)) {
    const src = sourceOf(ch, s)
    let k = 0
    const push = (x: Omit<Card, 'id' | 'src'>) => out.push({ id: `${s.id}:${k++}`, src, ...x })
    for (const b of walk(s.blocks)) {
      if (b.t === 'p') {
        // كل سطر في الفقرة قد يكون تعريفًا مستقلًا («**تسمى أيضًا:** …» ثم «**معناها:** …»)
        for (const line of lines(b.c)) {
          const d = definition(line, s)
          if (d) push(d)
        }
      } else if (b.t === 'table' || b.t === 'compare') tableCards(b.table, b.t === 'compare').forEach(push)
      else if (b.t === 'seq') {
        const t = tableOfStepCells(b.steps)
        if (t) tableCards(t, false).forEach(push)
      }
    }
  }
  return out
}

// ───────── المقارنات: «أي المتشابهين هو؟» ─────────

export interface CompareItem {
  id: string
  src: Source
  /** وصف يُقرأ */
  label?: Cell
  clue: Cell
  options: Cell[]
  answer: number
}

export function deriveCompareItems(chapters: Chapter[]): CompareItem[] {
  const out: CompareItem[] = []
  for (const [ch, s] of sectionsOf(chapters)) {
    const src = sourceOf(ch, s)
    let k = 0
    for (const b of walk(s.blocks)) {
      if (b.t !== 'compare') continue
      const t = b.table
      const o = orientation(t, true)
      if (o === 'columns') {
        const labelCol = plain(t.head[0]) === '' ? 0 : -1
        const cols = t.head.map((_, j) => j).filter(j => j !== labelCol)
        t.rows.forEach(r =>
          cols.forEach((j, ans) => {
            if (plain(r[j])) {
              out.push({ id: `${s.id}:${k++}`, src, label: labelCol === 0 ? r[0] : undefined, clue: r[j], options: cols.map(c => t.head[c]), answer: ans })
            }
          }),
        )
      } else if (o === 'rows') {
        const key = keyColumn(t)
        t.rows.forEach((r, ri) =>
          r.forEach((c, j) => {
            if (j !== key && plain(c)) {
              out.push({ id: `${s.id}:${k++}`, src, label: t.head[j], clue: c, options: t.rows.map(x => x[key]), answer: ri })
            }
          }),
        )
      }
    }
  }
  return out.filter(x => x.options.length >= 2)
}

// ───────── الترتيب: كل [تسلسل] ─────────

export interface OrderPuzzle {
  id: string
  src: Source
  prompt: string
  items: string[]
}

const dropNumber = (s: string) => s.replace(/^\s*\d+\s*[.)]\s*/, '').trim()

function stepLabel(s: Step, keyCol: number): string {
  if (s.cells) return dropNumber(plain(s.cells[keyCol].c))
  const p = s.c.find(b => b.t === 'p')
  if (!p || p.t !== 'p') return ''
  const head = p.c[0]
  const text = head?.t === 'b' && /:$/.test(plain(head.c)) ? plain(head.c) : plain(p.c)
  return dropNumber(text.replace(/:$/, ''))
}

export function deriveOrderPuzzles(chapters: Chapter[]): OrderPuzzle[] {
  const out: OrderPuzzle[] = []
  for (const [ch, s] of sectionsOf(chapters)) {
    const src = sourceOf(ch, s)
    let k = 0
    let sub = ''
    for (const b of walk(s.blocks)) {
      if (b.t === 'sub') sub = dropNumber(plain(b.title))
      if (b.t !== 'seq') continue
      const add = (prompt: string, items: string[]) => {
        if (items.length >= 3 && items.every(Boolean) && new Set(items).size === items.length) {
          out.push({ id: `${s.id}:seq${k++}`, src, prompt, items })
        }
      }
      // العنوان الفرعي ثم مقدمة التسلسل، وإلا عنوان القسم
      const prompt = [sub, plain(b.intro).replace(/:$/, '')].filter(Boolean).join(' · ') || s.title
      if (b.steps.some(x => x.path)) {
        // كل مسار (مثل iPhone) تسلسل مستقل؛ ترتيب المنصات نفسه ليس تسلسلًا
        for (const st of b.steps) {
          if (st.path) add(`${prompt} · ${plain(st.path.label).replace(/:$/, '')}`, st.path.parts.map(plain))
        }
        continue
      }
      const t = tableOfStepCells(b.steps)
      const keyCol = t ? keyColumn(t) : 0
      add(prompt, b.steps.map(st => stepLabel(st, keyCol)))
    }
  }
  return out
}

// ───────── ليلة الاختبار ─────────

export interface NightSection {
  src: Source
  /** المقارنات والتسلسلات و[مذاكرة] كما هي */
  blocks: Block[]
  /** الجمل والصفوف التي فيها أرقام */
  numbers: Cell[]
}

const hasNumber = (c: Inline[]) => /\d/.test(plain(c).replace(/\(ص[^)]*\)/g, ''))

function rowCell(t: Table, r: Cell[]): Cell {
  const out: Inline[] = []
  r.forEach((c, j) => {
    if (!plain(c)) return
    if (out.length) out.push({ t: 'text', v: ' · ' })
    const h = plain(t.head[j])
    if (h && j > 0) out.push({ t: 'text', v: `${h}: ` })
    out.push(...c)
  })
  return out
}

function collectNumbers(blocks: Block[], out: Cell[]) {
  for (const b of blocks) {
    if (b.t === 'p' && hasNumber(b.c)) out.push(b.c)
    if (b.t === 'list') for (const it of b.items) collectNumbers(it, out)
    if (b.t === 'table') for (const r of b.table.rows) if (r.some(hasNumber)) out.push(rowCell(b.table, r))
  }
}

export function deriveNight(chapters: Chapter[]): { ch: Chapter; sections: NightSection[] }[] {
  return chapters.map(ch => ({
    ch,
    sections: ch.parts.flatMap(p => p.sections).flatMap(s => {
      const blocks = s.study
        ? s.blocks
        : s.blocks.flatMap(function pick(b: Block): Block[] {
            if (b.t === 'compare' || b.t === 'compareNote' || b.t === 'seq' || b.t === 'study') return [b]
            if (b.t === 'list') return b.items.flatMap(it => it.flatMap(pick))
            return []
          })
      const numbers: Cell[] = []
      if (!s.study) collectNumbers(s.blocks, numbers)
      return blocks.length || numbers.length ? [{ src: sourceOf(ch, s), blocks, numbers }] : []
    }),
  }))
}

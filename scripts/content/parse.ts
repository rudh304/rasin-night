// يحوّل content/ch1.md … ch7.md إلى بيانات (src/content/types.ts) وقت البناء.
// أي بنية غير متوقعة توقف البناء بدل أن تُسقط محتوى بصمت.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import { toString } from 'mdast-util-to-string'
import type * as M from 'mdast'
import type { Block, Cell, Chapter, Inline, Part, Section, Step, Table } from '../../src/content/types'

export const CONTENT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../content')
export const CHAPTERS = [1, 2, 3, 4, 5, 6, 7]
export const chapterFile = (n: number) => resolve(CONTENT_DIR, `ch${n}.md`)

/** الوسوم المعروفة؛ «تسلسل دائري» صيغة من «تسلسل» */
export const TAG_RE = /\[(تسلسل دائري|تسلسل|مقارنة|مذاكرة|نقاش|رابط)\]/g
const TAG_TEST = new RegExp(TAG_RE.source)
type Tag = 'تسلسل دائري' | 'تسلسل' | 'مقارنة' | 'مذاكرة' | 'نقاش' | 'رابط'

// أرقام صفحات ملف PDF: تُقرأ من عنوان القسم لربط الأسئلة بأقسامها، ولا تظهر في الموقع
const PAGE_RE = /\s*\(ص\s*([0-9][0-9\s–\-،]*)\)/g
/** سطر «صفحات الملف: …» تحت عنوان الفصل */
const FILE_PAGES_RE = /^صفحات الملف:/

/** يحذف كل رقم صفحة من النص: «(ص 71)»، و«(الفصل 3، ص 115)»، و«(شكر ص 142: …)»، و«(في الرسم ص 147 …)» */
export const stripPages = (s: string) => s.replace(PAGE_RE, '').replace(/،?\s*(?<!\p{L})ص\s*[0-9][0-9–\-]*/gu, '')

class ContentError extends Error {
  constructor(ch: number, msg: string) {
    super(`[content ch${ch}] ${msg}`)
  }
}

/** الجدول الملاصق لفقرة قبله يحتاج سطرًا فارغًا ليُقرأ جدولًا */
function separateTables(md: string): string {
  const lines = md.split(/\r?\n/)
  const out: string[] = []
  const isRow = (l: string | undefined) => !!l && /^\s*\|/.test(l)
  const isDelim = (l: string | undefined) => !!l && /^\s*\|?\s*:?-{3,}/.test(l)
  lines.forEach((l, i) => {
    const prev = out[out.length - 1]
    if (isRow(l) && isDelim(lines[i + 1]) && prev !== undefined && prev.trim() !== '' && !isRow(prev)) out.push('')
    out.push(l)
  })
  return out.join('\n')
}

// ───────── السطور الداخلية ─────────

function inlines(ch: number, nodes: M.PhrasingContent[]): Inline[] {
  const out: Inline[] = []
  for (const n of nodes) {
    switch (n.type) {
      case 'text': {
        stripPages(n.value).split('\n').forEach((part, i) => {
          if (i > 0) out.push({ t: 'br' })
          if (part) out.push({ t: 'text', v: part })
        })
        break
      }
      case 'strong': out.push({ t: 'b', c: inlines(ch, n.children) }); break
      case 'emphasis': out.push({ t: 'i', c: inlines(ch, n.children) }); break
      case 'inlineCode': out.push({ t: 'code', v: n.value }); break
      case 'break': out.push({ t: 'br' }); break
      // لا روابط خارجية في المحتوى؛ إن ظهر رابط تلقائي يبقى نصه
      case 'link': out.push(...inlines(ch, n.children)); break
      default: throw new ContentError(ch, `عنصر سطري غير متوقع: ${n.type}`)
    }
  }
  return out
}

const plain = (c: Inline[]): string =>
  c.map(i => (i.t === 'text' || i.t === 'code' ? i.v : i.t === 'br' ? '\n' : 'c' in i ? plain(i.c) : '')).join('')

function trimInlines(c: Inline[]): Inline[] {
  const out = c.filter(i => !(i.t === 'text' && i.v === ''))
  while (out[0]?.t === 'br') out.shift()
  while (out[out.length - 1]?.t === 'br') out.pop()
  const first = out[0], last = out[out.length - 1]
  if (first?.t === 'text') out[0] = { t: 'text', v: first.v.trimStart() }
  if (last?.t === 'text') out[out.length - 1] = { t: 'text', v: (out[out.length - 1] as { v: string }).v.trimEnd() }
  return out.filter(i => !(i.t === 'text' && i.v === ''))
}

/** يقسم السطر عند فاصل نصي (لا يدخل داخل الغامق) */
function splitInlines(c: Inline[], sep: string): Inline[][] {
  const parts: Inline[][] = [[]]
  for (const i of c) {
    if (i.t !== 'text' || !i.v.includes(sep)) { parts[parts.length - 1].push(i); continue }
    i.v.split(sep).forEach((piece, k) => {
      if (k > 0) parts.push([])
      if (piece) parts[parts.length - 1].push({ t: 'text', v: piece })
    })
  }
  return parts.map(trimInlines)
}

/** يفصل «مقدمة:» عن أول خطوة إن وُجدت نقطتان في أول جزء نصي من المستوى الأعلى */
function splitIntro(c: Inline[]): [Inline[], Inline[]] {
  for (let k = 0; k < c.length; k++) {
    const i = c[k]
    if (i.t !== 'text') continue
    const at = i.v.indexOf(':')
    if (at < 0) continue
    return [
      trimInlines([...c.slice(0, k), { t: 'text', v: i.v.slice(0, at + 1) }]),
      trimInlines([{ t: 'text', v: i.v.slice(at + 1) }, ...c.slice(k + 1)]),
    ]
  }
  return [[], c]
}

interface FoundTag { tag: Tag; before: Inline[]; after: Inline[] }

function findTag(ch: number, c: Inline[]): FoundTag | null {
  let found: FoundTag | null = null
  c.forEach((i, k) => {
    if (i.t !== 'text') return
    const m = [...i.v.matchAll(TAG_RE)]
    if (!m.length) return
    if (m.length > 1 || found) throw new ContentError(ch, `أكثر من وسم في فقرة واحدة: ${plain(c)}`)
    const at = m[0].index!
    found = {
      tag: m[0][1] as Tag,
      before: trimInlines([...c.slice(0, k), { t: 'text', v: i.v.slice(0, at) }]),
      after: trimInlines([{ t: 'text', v: i.v.slice(at + m[0][0].length) }, ...c.slice(k + 1)]),
    }
  })
  if (c.some(i => 'c' in i && TAG_TEST.test(plain(i.c)))) throw new ContentError(ch, `وسم داخل نص منسق: ${plain(c)}`)
  return found
}

// ───────── الكتل ─────────

function tableOf(ch: number, node: M.Table): Table {
  const [head, ...rows] = node.children.map(r => r.children.map(cell => trimInlines(inlines(ch, cell.children))))
  if (!head || !rows.length) throw new ContentError(ch, 'جدول بلا صفوف')
  for (const r of rows) {
    if (r.length !== head.length) throw new ContentError(ch, `صف بعدد خلايا مختلف: ${r.map(plain).join(' | ')}`)
  }
  return { head, rows }
}

function stepsFromList(ch: number, list: M.List): Step[] {
  const start = list.start ?? 1
  return list.children.map((li, k) => {
    const c = blocks(ch, li.children)
    const step: Step = { n: start + k, from: 'li', c }
    // مسار بخطوات مفصولة بـ «>»: «**iPhone:** الإعدادات > … > متابعة»
    const only = c.length === 1 && c[0].t === 'p' ? c[0].c : null
    if (only && plain(only).includes(' > ')) {
      const label = only[0]?.t === 'b' ? [only[0]] : []
      const parts = splitInlines(only.slice(label.length), ' > ')
      step.path = { label, parts }
      step.c = []
    }
    return step
  })
}

function stepsFromTable(table: Table): Step[] {
  return table.rows.map((row, k) => ({
    n: k + 1,
    from: 'row' as const,
    c: [],
    cells: row.map((c, j) => ({ label: table.head[j], c })),
  }))
}

function stepsFromArrows(ch: number, c: Inline[]): { intro: Inline[]; steps: Step[] } {
  const pieces = splitInlines(c, '←')
  if (pieces.length < 2) throw new ContentError(ch, `[تسلسل] بلا قائمة ولا أسهم: ${plain(c)}`)
  const [intro, first] = splitIntro(pieces[0])
  pieces[0] = first
  const steps = pieces.map((p, k): Step => {
    let n = k + 1
    const head = p[0]
    if (head?.t === 'text') {
      const m = head.v.match(/^(\d+)\)\s*/)
      if (m) {
        n = Number(m[1])
        p = [{ t: 'text', v: head.v.slice(m[0].length) }, ...p.slice(1)]
      }
    }
    return { n, from: 'arrow', c: [{ t: 'p', c: trimInlines(p) }] }
  })
  return { intro, steps }
}

function otherChapter(ch: number, c: Inline[]): number {
  const n = [...plain(c).matchAll(/الفصل\s*(\d+)/g)].map(m => Number(m[1])).find(x => x !== ch)
  if (!n) throw new ContentError(ch, `[رابط] بلا فصل آخر: ${plain(c)}`)
  return n
}

function blocks(ch: number, nodes: M.RootContent[]): Block[] {
  const out: Block[] = []
  for (let k = 0; k < nodes.length; k++) {
    const node = nodes[k]
    const next = nodes[k + 1]
    switch (node.type) {
      case 'heading': {
        if (node.depth !== 3) throw new ContentError(ch, `عنوان غير متوقع هنا: ${toString(node)}`)
        // العنوان الفرعي يبقى بتنسيقه (فيه غامق في الفصل 2)
        const text = toString(node)
        const tags = [...text.matchAll(TAG_RE)].map(m => m[1])
        if (tags.some(t => t !== 'تسلسل')) throw new ContentError(ch, `وسم غير مدعوم في عنوان فرعي: ${text}`)
        const seq = tags.length > 0
        const title = inlines(ch, node.children).map(i => (i.t === 'text' ? { t: 'text' as const, v: i.v.replace(TAG_RE, '') } : i))
        out.push({ t: 'sub', title: trimInlines(title) })
        if (seq) {
          if (next?.type !== 'list') throw new ContentError(ch, `[تسلسل] في عنوان بلا قائمة بعده: ${text}`)
          out.push({ t: 'seq', intro: [], circular: false, steps: stepsFromList(ch, next) })
          k++
        }
        break
      }
      case 'paragraph': {
        let c = trimInlines(inlines(ch, node.children))
        // السطور التي تسبق سطر الوسم في الفقرة نفسها تبقى فقرة مستقلة
        const lineStarts = [0, ...c.flatMap((i, k) => (i.t === 'br' ? [k + 1] : []))]
        const tagLine = lineStarts.findLastIndex(s => c.slice(s).some(i => i.t === 'text' && TAG_TEST.test(i.v)))
        if (tagLine > 0) {
          out.push({ t: 'p', c: trimInlines(c.slice(0, lineStarts[tagLine])) })
          c = c.slice(lineStarts[tagLine])
        }
        const f = findTag(ch, c)
        if (!f) { out.push({ t: 'p', c }); break }
        let rest = trimInlines([...f.before, { t: 'text', v: ' ' }, ...f.after])
        switch (f.tag) {
          case 'مذاكرة':
          case 'نقاش': {
            // «([مذاكرة] …)» بين قوسين: القوسان من صياغة الوسم
            const p = plain(rest)
            if (p.startsWith('(') && p.endsWith(')') && plain(f.before) === '(') {
              rest = trimInlines(f.after)
              const last = rest[rest.length - 1]
              if (last?.t === 'text') rest[rest.length - 1] = { t: 'text', v: last.v.replace(/\)\s*$/, '') }
            }
            const t = f.tag === 'مذاكرة' ? 'study' : 'discuss'
            if (rest.length) out.push({ t, c: [{ t: 'p', c: rest }] })
            else {
              if (!next) throw new ContentError(ch, `[${f.tag}] بلا محتوى`)
              out.push({ t, c: blocks(ch, [next]) })
              k++
            }
            break
          }
          case 'مقارنة': {
            if (next?.type === 'table') {
              out.push({ t: 'compare', intro: rest, table: tableOf(ch, next) })
              k++
            } else {
              if (!rest.length) throw new ContentError(ch, '[مقارنة] بلا جدول ولا نص')
              out.push({ t: 'compareNote', c: rest })
            }
            break
          }
          case 'رابط':
            out.push({ t: 'xref', ch: otherChapter(ch, rest), c: rest })
            break
          case 'تسلسل':
          case 'تسلسل دائري': {
            const circular = f.tag === 'تسلسل دائري'
            if (plain(f.after).includes('←')) {
              const { intro, steps } = stepsFromArrows(ch, f.after)
              out.push({ t: 'seq', intro: trimInlines([...f.before, { t: 'text', v: ' ' }, ...intro]), circular, steps })
            } else if (next?.type === 'list') {
              out.push({ t: 'seq', intro: rest, circular, steps: stepsFromList(ch, next) }); k++
            } else if (next?.type === 'table') {
              out.push({ t: 'seq', intro: rest, circular, steps: stepsFromTable(tableOf(ch, next)) }); k++
            } else throw new ContentError(ch, `[تسلسل] بلا قائمة ولا جدول ولا أسهم: ${plain(c)}`)
            break
          }
        }
        break
      }
      case 'list':
        out.push({
          t: 'list',
          ordered: !!node.ordered,
          start: node.start ?? 1,
          items: node.children.map(li => blocks(ch, li.children)),
        })
        break
      case 'table':
        out.push({ t: 'table', table: tableOf(ch, node) })
        break
      default:
        throw new ContentError(ch, `كتلة غير متوقعة: ${node.type}`)
    }
  }
  return out
}

function splitPages(text: string): { title: string; pages: string | null } {
  const m = [...text.matchAll(PAGE_RE)]
  if (!m.length) return { title: text, pages: null }
  const pages = m.map(x => x[1].trim()).join('، ')
  return { title: stripPages(text).trim(), pages }
}

// ───────── الفصل ─────────

export function parseChapter(n: number, md: string): Chapter {
  const root = unified().use(remarkParse).use(remarkGfm).parse(separateTables(md)) as M.Root
  let title = ''
  const intro: M.RootContent[] = []
  const parts: { title: string | null; sections: { head: M.Heading; nodes: M.RootContent[] }[] }[] = [
    { title: null, sections: [] },
  ]

  for (const node of root.children) {
    const part = parts[parts.length - 1]
    const sec = part.sections[part.sections.length - 1]
    if (node.type === 'heading' && node.depth === 1) {
      if (!title) title = toString(node)
      else parts.push({ title: toString(node), sections: [] })
    } else if (node.type === 'heading' && node.depth === 2) {
      part.sections.push({ head: node, nodes: [] })
    } else if (sec) sec.nodes.push(node)
    else if (node.type === 'paragraph' && FILE_PAGES_RE.test(toString(node))) continue
    else if (parts.length === 1) intro.push(node)
    else throw new ContentError(n, `محتوى بين عنوان جزء وأول قسم فيه: ${toString(node)}`)
  }
  if (!title) throw new ContentError(n, 'لا عنوان للفصل')

  const outParts: Part[] = parts
    .filter(p => p.title !== null || p.sections.length)
    .map(p => ({
      title: p.title,
      sections: p.sections.map(({ head, nodes }): Section => {
        let text = toString(head)
        const tags = [...text.matchAll(TAG_RE)].map(m => m[1])
        if (tags.some(t => t !== 'مذاكرة')) throw new ContentError(n, `وسم غير مدعوم في عنوان قسم: ${text}`)
        const study = tags.length > 0
        text = text.replace(TAG_RE, '').replace(/\s+/g, ' ').trim()
        const m = text.match(/^(\d+\.\d+)\s+(.+)$/)
        if (!m) throw new ContentError(n, `قسم بلا رقم: ${text}`)
        const { title, pages } = splitPages(m[2])
        if (!pages && !study) throw new ContentError(n, `القسم ${m[1]} بلا رقم صفحة`)
        return { id: `s-${m[1]}`, num: m[1], title, pages, study, blocks: blocks(n, nodes) }
      }),
    }))

  return { n, title, intro: blocks(n, intro), parts: outParts }
}

export const readChapter = (n: number) => readFileSync(chapterFile(n), 'utf8')

export function parseAll(): Chapter[] {
  return CHAPTERS.map(n => parseChapter(n, readChapter(n)))
}

export const plainText = plain
export type { Cell }

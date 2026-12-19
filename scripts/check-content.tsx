// npm run check:content
// يقارن الماركداون الخام بما يرسمه الموقع فعلًا (المكونات نفسها، مرسومة إلى HTML).
// يفشل عند أي نقص: عنوان، بند، صف، نص غامق، وسم، أو كلمة؛ وعند ظهور رقم صفحة من ملف PDF.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { CHAPTERS, TAG_RE, parseAll, readChapter } from './content/parse'
import { ChapterView } from '../src/pages/ChapterView'
import { IndexView } from '../src/pages/IndexView'

// ───────── عدّ الخام: قراءة سطر بسطر، مستقلة عن المحلل ─────────

interface Counts {
  chapter: number
  part: number
  section: number
  sub: number
  li: number
  row: number
  b: number
  tags: Record<string, number>
}

const TAG_NAMES = ['تسلسل', 'مقارنة', 'مذاكرة', 'نقاش', 'رابط']
const tagName = (t: string) => (t === 'تسلسل دائري' ? 'تسلسل' : t)
const zeroTags = () => Object.fromEntries(TAG_NAMES.map(t => [t, 0]))

function rawCounts(md: string): Counts {
  const c: Counts = { chapter: 0, part: 0, section: 0, sub: 0, li: 0, row: 0, b: 0, tags: zeroTags() }
  let inTable = false
  for (const line of md.split(/\r?\n/)) {
    if (/^# /.test(line)) c.chapter ? c.part++ : c.chapter++
    else if (/^## /.test(line)) c.section++
    else if (/^### /.test(line)) c.sub++
    else if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) c.li++
    if (/^\s*\|/.test(line)) {
      // أول سطر في الجدول رأس، والثاني فاصل
      if (!inTable) inTable = true
      else if (!/^\s*\|?\s*:?-{3,}/.test(line)) c.row++
    } else inTable = false
    c.b += (line.match(/\*\*(.+?)\*\*/g) ?? []).length
    for (const m of line.matchAll(TAG_RE)) c.tags[tagName(m[1])]++
  }
  return c
}

/** كلمات النص الخام بعد حذف رموز الماركداون والوسوم وأرقام القوائم */
/** أرقام صفحات PDF في الخام: «(ص 71)»، و«ص 142» كلمةً مستقلة. لا تظهر في الموقع */
const RAW_PAGE_RE = /\(ص\s*[0-9][^)]*\)|(?<!\p{L})ص\s*[0-9][0-9–-]*/gu
/** رقم صفحة ظاهر في نص الموقع */
const SHOWN_PAGE_RE = /صفحات الملف|(?<!\p{L})ص\s*[0-9٠-٩]/gu

function rawWords(md: string): string[] {
  const text = md
    .split(/\r?\n/)
    .filter(l => !/^صفحات الملف:/.test(l))
    .map(l => l.replace(RAW_PAGE_RE, ' ').replace(/^\s*([-*+]|\d+[.)])\s+/, ' '))
    .join('\n')
    .replace(TAG_RE, ' ')
  return words(text)
}

const words = (s: string) => s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)

// ───────── عدّ المرسوم ─────────

const count = (html: string, attr: string, value: string) =>
  (html.match(new RegExp(`${attr}="${value}"`, 'g')) ?? []).length

function htmlText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
}

function siteCounts(html: string): Counts {
  return {
    chapter: count(html, 'data-check', 'chapter'),
    part: count(html, 'data-check', 'part'),
    section: count(html, 'data-check', 'section'),
    sub: count(html, 'data-check', 'sub'),
    li: count(html, 'data-check', 'li'),
    row: count(html, 'data-check', 'row'),
    b: count(html, 'data-check', 'b'),
    tags: Object.fromEntries(TAG_NAMES.map(t => [t, count(html, 'data-check-tag', t)])),
  }
}

function multiset(ws: string[]) {
  const m = new Map<string, number>()
  for (const w of ws) m.set(w, (m.get(w) ?? 0) + 1)
  return m
}

// ───────── التشغيل ─────────

const chapters = parseAll()
const failures: string[] = []
const rows: string[] = []

for (const n of CHAPTERS) {
  const md = readChapter(n)
  const chapter = chapters.find(c => c.n === n)!
  const html = renderToStaticMarkup(
    <StaticRouter location={`/ch/${n}`}>
      <ChapterView chapter={chapter} chapters={chapters} />
    </StaticRouter>,
  )
  const raw = rawCounts(md)
  const site = siteCounts(html)
  const fail = (msg: string) => failures.push(`الفصل ${n}: ${msg}`)

  for (const k of ['chapter', 'part', 'section', 'sub', 'li', 'row', 'b'] as const) {
    if (raw[k] !== site[k]) fail(`${k}: في الملف ${raw[k]}، في الموقع ${site[k]}`)
  }
  for (const t of TAG_NAMES) {
    if (raw.tags[t] !== site.tags[t]) fail(`[${t}]: في الملف ${raw.tags[t]}، في الموقع ${site.tags[t]}`)
  }

  // رقم الصفحة يبقى في البيانات لكل قسم (لربط الأسئلة بأقسامها)، إلا أقسام [مذاكرة]
  const sections = chapter.parts.flatMap(p => p.sections)
  for (const s of sections) if (!s.pages && !s.study) fail(`القسم ${s.num} بلا رقم صفحة`)

  // نص الوسوم وأرقام الصفحات لا يظهران للمستخدمة
  const text = htmlText(html)
  const leaked = text.match(TAG_RE)
  if (leaked) fail(`نص وسم ظاهر: ${leaked.join('، ')}`)
  const pagesShown = text.match(SHOWN_PAGE_RE) ?? []
  if (pagesShown.length) fail(`أرقام صفحات ظاهرة: ${pagesShown.length}`)

  // كل كلمة في الملف تظهر في الموقع بالعدد نفسه على الأقل
  const have = multiset(words(text))
  const missing: string[] = []
  for (const [w, k] of multiset(rawWords(md))) {
    const got = have.get(w) ?? 0
    if (got < k) missing.push(`${w} (${k - got})`)
  }
  if (missing.length) fail(`كلمات ناقصة: ${missing.slice(0, 30).join('، ')}${missing.length > 30 ? '…' : ''}`)

  rows.push(
    `| ${n} | ${raw.section} | ${site.section} | ${raw.sub}/${site.sub} | ${raw.li}/${site.li} | ${raw.row}/${site.row} | ${raw.b}/${site.b} | ${pagesShown.length} |`,
  )
}

// الفهرس يعرض كل قسم
const indexHtml = renderToStaticMarkup(
  <StaticRouter location="/">
    <IndexView chapters={chapters} />
  </StaticRouter>,
)
const totalSections = chapters.reduce((a, c) => a + c.parts.reduce((b, p) => b + p.sections.length, 0), 0)
const indexed = count(indexHtml, 'data-check', 'index-section')
if (indexed !== totalSections) failures.push(`الفهرس: ${indexed} قسمًا من ${totalSections}`)

console.log('| الفصل | أقسام الملف | أقسام الموقع | فرعية | بنود | صفوف | غامق | أرقام صفحات ظاهرة |')
console.log('|---|---|---|---|---|---|---|---|')
rows.forEach(r => console.log(r))
console.log(`\nالفهرس: ${indexed} / ${totalSections} قسمًا`)

if (failures.length) {
  console.error(`\n✗ check:content فشل (${failures.length}):`)
  failures.forEach(f => console.error('  - ' + f))
  process.exit(1)
}
console.log('\n✓ check:content: كل المحتوى ظاهر في الموقع')

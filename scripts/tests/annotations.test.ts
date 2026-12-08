// npm test — «لغة الحبر» (التعديل 2): كل كلمة في annotations.ts موجودة حرفيًا في قسمها، فلا يُضاف نص ولا يضيع لون.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseAll } from '../content/parse'
import { ANNOTATIONS } from '../../src/content/annotations'
import type { Block, Inline, Section } from '../../src/content/types'

const chapters = parseAll()
const sections = new Map<string, Section>(chapters.flatMap(c => c.parts.flatMap(p => p.sections)).map(s => [s.id, s]))

const plain = (c: Inline[]): string =>
  c.map(i => (i.t === 'text' || i.t === 'code' ? i.v : i.t === 'br' ? ' ' : 'c' in i ? plain(i.c) : '')).join('')

/** نصوص القسم كما يطابقها العرض: عقد النص، والغامق، و«سطور» تبدأ بها البنود والصفوف والعناوين */
function collect(s: Section) {
  const texts: string[] = []
  const bolds: string[] = []
  const lines: string[] = []
  const seqs: number[] = []
  const subs: string[] = []
  const inl = (c: Inline[]) => {
    for (const i of c) {
      if (i.t === 'text') texts.push(i.v)
      else if (i.t === 'b') { bolds.push(plain(i.c).replace(/[:：]\s*$/, '').trim()); inl(i.c) }
      else if ('c' in i) inl(i.c)
    }
  }
  const cells = (c: Inline[]) => { lines.push(plain(c).trim()); inl(c) }
  const walk = (bs: Block[]) => {
    for (const b of bs) {
      switch (b.t) {
        case 'p': case 'compareNote': cells(b.c); break
        case 'list': b.items.forEach(it => walk(it)); break
        case 'table': b.table.head.forEach(cells); b.table.rows.forEach(r => r.forEach(cells)); break
        case 'compare': cells(b.intro); b.table.head.forEach(cells); b.table.rows.forEach(r => r.forEach(cells)); break
        case 'seq':
          seqs.push(b.steps.length)
          cells(b.intro)
          for (const st of b.steps) {
            walk(st.c)
            st.path?.parts.forEach(cells)
            if (st.path) cells(st.path.label)
            st.cells?.forEach(x => { cells(x.label); cells(x.c) })
          }
          break
        case 'study': case 'discuss': walk(b.c); break
        case 'xref': cells(b.c); break
        case 'sub': subs.push(plain(b.title).trim()); cells(b.title); break
      }
    }
  }
  walk(s.blocks)
  return { texts, bolds, lines, seqs, subs }
}

test('كل قسم من الأقسام الـ75 له لغة حبر', () => {
  for (const id of sections.keys()) assert.ok(ANNOTATIONS[id], `بلا حبر: ${id}`)
})

for (const [id, ann] of Object.entries(ANNOTATIONS)) {
  test(`حبر ${id} من نص قسمه حرفيًا`, () => {
    const s = sections.get(id)
    assert.ok(s, `قسم غير موجود: ${id}`)
    const { texts, bolds, lines, seqs, subs } = collect(s)
    // كما يرسمها العرض: كلمة كاملة في النص (لا داخل كلمة)، أو داخل غامق
    const isL = (c: string | undefined) => !!c && /\p{L}/u.test(c)
    const whole = (t: string, w: string) => {
      for (let at = t.indexOf(w); at >= 0; at = t.indexOf(w, at + 1)) if (!isL(t[at - 1]) && !isL(t[at + w.length])) return true
      return false
    }
    const found = (w: string) => texts.some(t => whole(t, w)) || bolds.some(b => b.includes(w))
    for (const w of [...(ann.terms ?? []), ...(ann.keys ?? [])]) assert.ok(found(w), `${id}: «${w}» ليست في القسم`)
    for (const [, d] of ann.drawings ?? []) assert.ok(found(d.key), `${id}: رسمة «${d.key}»`)
    for (const [k] of ann.items ?? []) assert.ok(lines.some(l => l.startsWith(k)), `${id}: لا بند يبدأ بـ«${k}»`)
    for (const [k] of ann.drawings ?? []) assert.ok(lines.some(l => l.startsWith(k)), `${id}: لا عنوان يبدأ بـ«${k}»`)
    for (const [k] of ann.stamps ?? []) assert.ok(subs.some(l => l.startsWith(k)), `${id}: لا عنوان فرعي يبدأ بـ«${k}»`)
    ;(ann.steps ?? []).forEach((icons, i) => assert.equal(icons.length, seqs[i], `${id}: أيقونات التسلسل ${i + 1}`))
    for (const i of ann.ladder ?? []) assert.ok(seqs[i] !== undefined, `${id}: سلّم بلا تسلسل`)
  })
}

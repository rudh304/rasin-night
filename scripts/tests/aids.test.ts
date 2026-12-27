// npm test — خرائط المفاهيم: كل كلمة فيها من فصلها نفسه، وكل قسم في خريطة الفصل مرة واحدة.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseAll, readChapter } from '../content/parse'
import { CHAPTER_GROUPS, MAPS, SIMPLY } from '../../src/content/aids'

const chapters = parseAll()
const ids = new Set(chapters.flatMap(c => c.parts.flatMap(p => p.sections)).map(s => s.id))
/** يطابق مع ما يلتصق بالكلمة: ال، و، ب، ل */
const norm = (w: string) => w.replace(/^(?:[وبلف]?ال|لل|[وبلف](?=\p{L}{3}))/u, '')
const words = (s: string) => s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(norm)
/** كلمات ربط في الخرائط */
const GLUE = new Set(words('حين تنكسر ينكسر اسمها الآخر تحقيقها تحقيقه نحمي أرقام من منفصل'))

for (const [id, m] of Object.entries(MAPS)) {
  test(`خريطة ${id} من كلمات فصلها`, () => {
    assert.ok(ids.has(id))
    const have = new Set(words(readChapter(Number(id[2]))))
    const missing = words([m.root, ...m.branches.flat()].join(' ')).filter(w => !have.has(w) && !GLUE.has(w))
    assert.deepEqual(missing, [])
  })
}
test('«ببساطة» لأقسام موجودة', () => { for (const id of Object.keys(SIMPLY)) assert.ok(ids.has(id), id) })
test('خريطة كل فصل فيها أقسامه كلها مرة واحدة', () => {
  for (const c of chapters) assert.deepEqual(CHAPTER_GROUPS[c.n].flatMap(([, ...n]) => n).sort(), c.parts.flatMap(p => p.sections.map(s => s.num)).sort())
})

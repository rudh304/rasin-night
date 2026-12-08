// الحفظ: الأبواب المفتوحة وحدها دائمة من القصة؛ الباقي للزيارة. والحفظ القديم يُنقل مرة ثم يُحذف.
import { test } from 'node:test'
import assert from 'node:assert/strict'

/** تخزين في الذاكرة بواجهة Storage */
function fakeStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init))
  return {
    get length() { return m.size },
    key: i => [...m.keys()][i] ?? null,
    getItem: k => m.get(k) ?? null,
    setItem: (k, v) => { m.set(k, String(v)) },
    removeItem: k => { m.delete(k) },
    clear: () => m.clear(),
  }
}

const local = fakeStorage({
  'rasin-night:story:v1': JSON.stringify({ introSeen: true, arrived: true, card: true, doors: [1, 2, 3], papers: [1, 2], gates: [2, 3], light: true }),
  'rasin-night:phone:v1': JSON.stringify({ sosi: [1], alarm: true, checks: {} }),
  'rasin-night:done:v1': JSON.stringify(['s-1.1']),
  'rasin-night:mistakes:v1': JSON.stringify({ q1: { n: 1 } }),
  'rasin-night:cards:v1': JSON.stringify({}),
  'rasin-night:history:v1': JSON.stringify([]),
})
const session = fakeStorage()
Object.assign(globalThis, { localStorage: local, sessionStorage: session })
const { story, patch, DEFAULT_STORY } = await import('../../src/story/state')

test('الترقية: الأبواب المفتوحة تبقى، وبقية القصة القديمة والجوال يُحذفان', () => {
  assert.deepEqual(story.get().doors, [1, 2, 3])
  assert.equal(local.getItem('rasin-night:story:v1'), null)
  assert.equal(local.getItem('rasin-night:phone:v1'), null)
  // زيارة جديدة: من البداية، لا بطاقة ولا أوراق ولا مداخل ولا نسخة خفيفة
  const s = story.get()
  assert.equal(s.introSeen, false)
  assert.equal(s.arrived, false)
  assert.equal(s.card, false)
  assert.deepEqual(s.papers, [])
  assert.deepEqual(s.gates, [])
  assert.equal(s.light, false)
})

test('تقدم الفصول والاختبارات لا يُمس', () => {
  for (const k of ['done', 'mistakes', 'cards', 'history']) assert.ok(local.getItem(`rasin-night:${k}:v1`), k)
})

test('باب جديد يُحفظ في الجهاز، والباقي في الجلسة فقط', () => {
  patch(st => ({ doors: [...st.doors, 4], card: true, papers: [4], introSeen: true }))
  assert.deepEqual(JSON.parse(local.getItem('rasin-night:doors:v1')!), [1, 2, 3, 4])
  assert.equal(local.getItem('rasin-night:story:v2'), null)
  const v = JSON.parse(session.getItem('rasin-night:story:v2')!)
  assert.equal(v.card, true)
  assert.deepEqual(v.papers, [4])
  assert.notEqual(story.get(), DEFAULT_STORY)
  // المرجع ثابت ما لم يتغير شيء (useSyncExternalStore)
  assert.equal(story.get(), story.get())
})

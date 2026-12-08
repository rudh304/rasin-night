// الحفظ: التقدم كله دائم في الجهاز، وشاشة البداية تعود مع كل تحميل. والحفظ القديم لا يضيع.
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
const session = fakeStorage({
  // حفظ زيارة قبل هذا التعديل (sessionStorage): يُنقل إلى الحفظ الدائم
  'rasin-night:story:v2': JSON.stringify({ introSeen: true, arrived: true, card: true, doors: [], papers: [1], gates: [2], lastCh: 0 }),
  'rasin-night:phone:v1': JSON.stringify({ sosi: [2], alarm: false, checks: {} }),
})
Object.assign(globalThis, { localStorage: local, sessionStorage: session })
const { story, patch, DEFAULT_STORY } = await import('../../src/story/state')

test('الترقية: الأبواب القديمة تبقى، وحفظ الزيارة والجوال يُنقلان إلى الحفظ الدائم', () => {
  assert.deepEqual(story.get().doors, [1, 2, 3])
  assert.equal(local.getItem('rasin-night:story:v1'), null)
  const s = story.get()
  assert.equal(s.arrived, true)
  assert.equal(s.card, true)
  assert.deepEqual(s.papers, [1])
  assert.deepEqual(s.gates, [2])
  assert.deepEqual(JSON.parse(local.getItem('rasin-night:phone:v2')!).sosi, [2])
  // شاشة البداية تظهر من جديد في كل زيارة
  assert.equal(s.introSeen, false)
})

test('تقدم الفصول والاختبارات لا يُمس', () => {
  for (const k of ['done', 'mistakes', 'cards', 'history']) assert.ok(local.getItem(`rasin-night:${k}:v1`), k)
})

test('كل التقدم يُحفظ في الجهاز بشكل دائم', () => {
  patch(st => ({ doors: [...st.doors, 4], card: true, papers: [4], lastCh: 4, pos: [1, 2, 3], introSeen: true }))
  assert.deepEqual(JSON.parse(local.getItem('rasin-night:doors:v1')!), [1, 2, 3, 4])
  const v = JSON.parse(local.getItem('rasin-night:story:v3')!)
  assert.equal(v.card, true)
  assert.deepEqual(v.papers, [4])
  assert.equal(v.lastCh, 4)
  assert.deepEqual(v.pos, [1, 2, 3])
  assert.notEqual(story.get(), DEFAULT_STORY)
  // المرجع ثابت ما لم يتغير شيء (useSyncExternalStore)
  assert.equal(story.get(), story.get())
})

test('«تصفير التقدم» يمسح كل ما يخص الموقع فقط', async () => {
  const { resetSite } = await import('../../src/persist')
  local.setItem('other-site', 'x')
  resetSite()
  for (let i = 0; i < local.length; i++) assert.ok(!local.key(i)!.startsWith('rasin-night:'), local.key(i)!)
  for (let i = 0; i < session.length; i++) assert.ok(!session.key(i)!.startsWith('rasin-night:'), session.key(i)!)
  assert.equal(local.getItem('other-site'), 'x')
})

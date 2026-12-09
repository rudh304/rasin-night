// الحفظ (CHANGES-8): في الجهاز تقدم المنهج والأبواب والاختبارات والقضايا فقط، حتى «تصفير التقدم».
// كل ما سواه في الذاكرة ويبدأ من الصفر مع كل فتح، وما خزّنه الموقع سابقًا خارج ذلك يُحذف عند الفتح.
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

// جهاز فيه حفظ قديم من كل الإصدارات: v1 كله في الجهاز، وv3 الدائم، وحفظ الزيارة في sessionStorage
const local = fakeStorage({
  'rasin-night:story:v1': JSON.stringify({ doors: [1, 2, 3] }),
  'rasin-night:story:v3': JSON.stringify({ arrived: true, phone: true, card: true, tray: 2, doors: [1, 2, 3], papers: [1, 2], gates: [2, 3], evidence: ['s-1.1'], pos: [43, 33, 0] }),
  'rasin-night:phone:v2': JSON.stringify({ sosi: [1], alarm: true, checks: {}, read: ['mail:0'] }),
  'rasin-night:poster:v1': JSON.stringify('اسم الفيلم'),
  'rasin-night:done:v1': JSON.stringify(['s-1.1']),
  'rasin-night:mistakes:v1': JSON.stringify({ q1: { n: 1 } }),
  'rasin-night:cards:v1': JSON.stringify({}),
  'rasin-night:history:v1': JSON.stringify([]),
  'rasin-night:cases:v1': JSON.stringify({ c1: 'solved' }),
  'other-site': 'x',
})
const session = fakeStorage({
  'rasin-night:story:v2': JSON.stringify({ arrived: true, doors: [] }),
  'rasin-night:phone:v1': JSON.stringify({ sosi: [2] }),
})
Object.assign(globalThis, { localStorage: local, sessionStorage: session })
const { story, patch, poster } = await import('../../src/story/state')
const { memory, markRead } = await import('../../src/story/phoneMemory')
const { KEEP } = await import('../../src/persist')

const siteKeys = (s: Storage) => Array.from({ length: s.length }, (_, i) => s.key(i)!).filter(k => k.startsWith('rasin-night:'))

test('عند الفتح: يُحذف كل ما خزّنه الموقع خارج المحفوظ، ويبقى تقدم المنهج والاختبارات والقضايا', () => {
  assert.deepEqual(siteKeys(session), [])
  for (const k of siteKeys(local)) assert.ok(KEEP.includes(k), `بقي ما لا يُحفظ: ${k}`)
  for (const k of ['done', 'mistakes', 'cards', 'history', 'cases', 'doors']) assert.ok(local.getItem(`rasin-night:${k}:v1`), k)
  assert.equal(local.getItem('other-site'), 'x')
})

test('الأبواب المفتوحة تبقى، و«باب الردهة» لا يُعاد لمن أجابت أسئلة الفصل الأول قبل CHANGES-6', () => {
  assert.deepEqual(story.get().doors, [1, 2, 3])
  assert.equal(story.get().hall, true)
  assert.equal(local.getItem('rasin-night:hall:v1'), 'true')
})

test('مسار البداية يبدأ من الصفر: البوابة والرسالة والصينية والبطاقة والجوال والملصق والموضع', () => {
  const s = story.get()
  assert.equal(s.arrived, false)
  assert.equal(s.phone, false)
  assert.equal(s.tray, 0)
  assert.equal(s.card, false)
  assert.equal(s.omMet, false)
  assert.deepEqual(s.papers, [])
  assert.deepEqual(s.evidence, [])
  assert.deepEqual(s.gates, [])
  assert.equal(s.pos, null)
  assert.equal(s.introSeen, false)
  assert.deepEqual(memory.get().read, [])
  assert.equal(poster.get(), '')
})

test('أثناء الزيارة: القصة والجوال والملصق في الذاكرة فقط، والأبواب في الجهاز', () => {
  patch(st => ({ doors: [...st.doors, 4], hall: true, card: true, phone: true, tray: 2, papers: [1], pos: [1, 2, 3], introSeen: true }))
  markRead('mail:1')
  poster.set(() => 'لماذا دخلت المطبخ')
  assert.equal(story.get().card, true)
  assert.deepEqual(memory.get().read, ['mail:1'])
  assert.deepEqual(JSON.parse(local.getItem('rasin-night:doors:v1')!), [1, 2, 3, 4])
  for (const k of siteKeys(local)) assert.ok(KEEP.includes(k), `كُتب ما لا يُحفظ: ${k}`)
  assert.deepEqual(siteKeys(session), [])
  // المرجع ثابت ما لم يتغير شيء (useSyncExternalStore)
  assert.equal(story.get(), story.get())
})

test('«باب الردهة» المقفل يبقى مقفلًا: الباب الأول (لغز الاستقبال) وحده لا يفتحه في الزيارات التالية', async () => {
  const { migrateOldSave } = await import('../../src/story/state')
  const ls = fakeStorage({ 'rasin-night:story:v3': JSON.stringify({ hall: false, doors: [1] }), 'rasin-night:doors:v1': '[1]' })
  migrateOldSave(ls, fakeStorage())
  assert.equal(ls.getItem('rasin-night:hall:v1'), null)
  assert.equal(ls.getItem('rasin-night:story:v3'), null)
  // الزيارة التالية: لا حفظ قصة قديم، فلا شيء يُحسب
  migrateOldSave(ls, fakeStorage())
  assert.equal(ls.getItem('rasin-night:hall:v1'), null)
})

test('«تصفير التقدم» يمسح كل ما يخص الموقع فقط', async () => {
  const { resetSite } = await import('../../src/persist')
  resetSite()
  assert.deepEqual(siteKeys(local), [])
  assert.deepEqual(siteKeys(session), [])
  assert.equal(local.getItem('other-site'), 'x')
})

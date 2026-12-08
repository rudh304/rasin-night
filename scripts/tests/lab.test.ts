// npm test — اختبارات غرفة التحقيق: الخلط، التصحيح بالأنواع الأربعة، «أخطائي»، والمشتقات من المحتوى.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import bank from '../../content/questions.json'
import { parseAll } from '../content/parse'
import { deriveCards, deriveCompareItems, deriveOrderPuzzles, plain, sectionForPage } from '../../src/lab/derive'
import { MISTAKE_EXIT, grade, normalize, pickQuiz, prepare, recordMistake, seeded, shuffle, verdict, type Mistakes } from '../../src/lab/logic'
import { mistakes, recordAnswer } from '../../src/lab/store'
import { splitBank, type BankEntry, type Question } from '../../src/lab/types'
import { fogLevels } from '../../src/story/fogLevels'

const { questions, cases, caseParts } = splitBank(bank as BankEntry[])
const of = <T extends Question['type']>(t: T) => questions.filter((q): q is Extract<Question, { type: T }> => q.type === t)
const sorted = <T,>(a: T[]) => [...a].sort()

// ───────── الخلط ─────────

test('mcq: الخيارات تُخلط، والصحيح (المخزن أولًا) لا يبقى أولًا', () => {
  const mcqs = of('mcq')
  assert.ok(mcqs.length > 0)
  let first = 0
  let trials = 0
  const positions = new Set<number>()
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed)
    for (const q of mcqs) {
      const p = prepare(q, rng)
      // تبديل كامل للخيارات: لا ضياع ولا تكرار
      assert.deepEqual(sorted(p.mcqOrder!), q.options.map((_, i) => i))
      const pos = p.mcqOrder!.indexOf(q.answer)
      positions.add(pos)
      if (pos === 0) first++
      trials++
    }
  }
  // 4 خيارات: المتوقع 25% أولًا. لو لم يُخلط لكان 100%
  assert.ok(first / trials < 0.35, `الصحيح ظهر أولًا في ${Math.round((first / trials) * 100)}%`)
  assert.deepEqual(sorted([...positions]), [0, 1, 2, 3])
})

test('mcq: الصحيح يبقى صحيحًا بعد الخلط، وكل خيار آخر خطأ', () => {
  const rng = seeded(7)
  for (const q of of('mcq')) {
    const p = prepare(q, rng)
    for (const display of p.mcqOrder!) {
      assert.equal(grade(q, { type: 'mcq', choice: display }), display === q.answer, `${q.id} الخيار ${display}`)
    }
  }
})

test('order: العناصر تُخلط دون الترتيب الصحيح، ولا يضيع عنصر', () => {
  const rng = seeded(3)
  for (const q of of('order')) {
    for (let k = 0; k < 20; k++) {
      const p = prepare(q, rng)
      assert.deepEqual(sorted(p.pool!), sorted(q.items))
      assert.notDeepEqual(p.pool, q.items, `${q.id} عُرض مرتبًا`)
    }
  }
})

test('match: الطرفان يُخلطان دون ضياع', () => {
  const rng = seeded(5)
  for (const q of of('match')) {
    const p = prepare(q, rng)
    assert.deepEqual(sorted(p.left!), q.pairs.map((_, i) => i))
    assert.deepEqual(sorted(p.right!), sorted(q.pairs.map(x => x[1])))
  }
})

test('shuffle: لا يغيّر الأصل', () => {
  const a = [1, 2, 3, 4, 5]
  shuffle(a, seeded(1))
  assert.deepEqual(a, [1, 2, 3, 4, 5])
})

// ───────── التصحيح بالأنواع الأربعة ─────────

test('tf: الصحيح والخطأ', () => {
  for (const q of of('tf')) {
    assert.equal(grade(q, { type: 'tf', value: q.answer }), true)
    assert.equal(grade(q, { type: 'tf', value: !q.answer }), false)
  }
})

test('order: الترتيب الصحيح فقط صحيح', () => {
  for (const q of of('order')) {
    assert.equal(grade(q, { type: 'order', seq: [...q.items] }), true)
    const swapped = [...q.items]
    ;[swapped[0], swapped[1]] = [swapped[1], swapped[0]]
    assert.equal(grade(q, { type: 'order', seq: swapped }), false)
    assert.equal(grade(q, { type: 'order', seq: q.items.slice(1) }), false, 'ناقص')
  }
})

test('match: التوصيل الصحيح صحيح، وأي تبديل خطأ', () => {
  for (const q of of('match')) {
    const right = q.pairs.map(p => p[1])
    assert.equal(grade(q, { type: 'match', picks: right }), true)
    const swapped = [...right]
    ;[swapped[0], swapped[1]] = [swapped[1], swapped[0]]
    assert.equal(grade(q, { type: 'match', picks: swapped }), false)
  }
})

test('match: الطرف الأيمن المتكرر، أي تطابق نصي صحيح', () => {
  const q: Question = { id: 't', ch: 1, page: 1, q: '', type: 'match', pairs: [['أ', 'س'], ['ب', 'س'], ['ج', 'ص']] }
  // الخياران «س» متطابقان نصًا: تبديلهما بين أ وب صحيح
  assert.equal(grade(q, { type: 'match', picks: ['س', 'س', 'ص'] }), true)
  assert.equal(grade(q, { type: 'match', picks: ['س', 'ص', 'س'] }), false)
})

test('نوع الإجابة المخالف لنوع السؤال خطأ', () => {
  const q = of('tf')[0]
  assert.equal(grade(q, { type: 'mcq', choice: 0 }), false)
})

// ───────── أخطائي ─────────

test('أخطائي: يدخل بالخطأ، ويخرج بعد إجابتين صحيحتين متتاليتين', () => {
  assert.equal(MISTAKE_EXIT, 2)
  let m: Mistakes = {}
  m = recordMistake(m, 'x', true)
  assert.ok(!('x' in m), 'الصحيح وحده لا يُدخل السؤال')
  m = recordMistake(m, 'x', false)
  assert.equal(m.x, 0, 'دخل بعد الخطأ')
  m = recordMistake(m, 'x', true)
  assert.equal(m.x, 1, 'باقٍ بعد صحيحة واحدة')
  m = recordMistake(m, 'x', true)
  assert.ok(!('x' in m), 'خرج بعد الثانية')
})

test('أخطائي: الخطأ بين الصحيحتين يعيد العد', () => {
  let m: Mistakes = recordMistake({}, 'y', false)
  m = recordMistake(m, 'y', true)
  m = recordMistake(m, 'y', false)
  assert.equal(m.y, 0)
  m = recordMistake(m, 'y', true)
  assert.ok('y' in m)
  m = recordMistake(m, 'y', true)
  assert.ok(!('y' in m))
})

test('أخطائي عبر المخزن (دون localStorage): المسار نفسه الذي تستعمله الأدوات', () => {
  const q = of('mcq')[0]
  const wrong = q.options.findIndex((_, i) => i !== q.answer)
  recordAnswer(q.id, grade(q, { type: 'mcq', choice: wrong }))
  assert.equal(mistakes.get()[q.id], 0)
  recordAnswer(q.id, grade(q, { type: 'mcq', choice: q.answer }))
  assert.equal(mistakes.get()[q.id], 1)
  recordAnswer(q.id, grade(q, { type: 'mcq', choice: q.answer }))
  assert.ok(!(q.id in mistakes.get()))
})

// ───────── الاختبار والنتيجة ─────────

test('pickQuiz: يحترم الفصول والأنواع والعدد', () => {
  const picked = pickQuiz(questions, { chapters: [2, 5], types: ['tf', 'order'], count: 6 }, seeded(9))
  assert.equal(picked.length, 6)
  assert.ok(picked.every(q => [2, 5].includes(q.ch) && ['tf', 'order'].includes(q.type)))
  assert.equal(new Set(picked.map(q => q.id)).size, 6, 'بلا تكرار')
  const all = pickQuiz(questions, { chapters: [1, 2, 3, 4, 5, 6, 7], types: ['mcq', 'tf', 'order', 'match'], count: 0 })
  assert.equal(all.length, questions.length)
})

test('النتيجة: حدود 60% و90%', () => {
  assert.equal(verdict(59), 'النسيان أفلت')
  assert.equal(verdict(60), 'تحت المراقبة')
  assert.equal(verdict(89), 'تحت المراقبة')
  assert.equal(verdict(90), 'اعترف بكل شيء')
})

test('البحث: الهمزات والتاء المربوطة والتشكيل والحروف الإنجليزية', () => {
  assert.equal(normalize('إدارةُ'), normalize('اداره'))
  assert.equal(normalize('Encryption'), 'encryption')
})

// ───────── المشتقات من المحتوى ─────────

const chapters = parseAll()

test('كل سؤال يرتبط بقسم حسب صفحته', () => {
  for (const q of [...questions, ...caseParts]) assert.ok(sectionForPage(chapters, q.ch, q.page), `${q.id} ص ${q.page}`)
})

test('البطاقات والقاموس: من المحتوى، ولكل بطاقة وجهان ومصدر', () => {
  const cards = deriveCards(chapters)
  assert.ok(cards.length > 200)
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length)
  for (const c of cards) {
    assert.ok(plain(c.front), c.id)
    assert.ok(c.back.some(l => plain(l.c)), c.id)
  }
  for (let n = 1; n <= 7; n++) assert.ok(cards.some(c => c.src.ch === n), `الفصل ${n} بلا بطاقات`)
  // نص البطاقات موجود حرفيًا في ملفات المحتوى: لا محتوى جديد
  const raw = chapters.map(ch => JSON.stringify(ch)).join('')
  for (const c of cards) for (const l of c.back) for (const i of l.c) if (i.t === 'text' && i.v.trim()) assert.ok(raw.includes(JSON.stringify(i.v).slice(1, -1)), `${c.id}: «${i.v}»`)
})

test('المقارنات: الإجابة ضمن الخيارات، ولكل وصف خياران فأكثر', () => {
  const items = deriveCompareItems(chapters)
  assert.ok(items.length > 20)
  for (const x of items) {
    assert.ok(x.options.length >= 2 && x.answer >= 0 && x.answer < x.options.length, x.id)
    assert.ok(plain(x.clue), x.id)
  }
})

test('الترتيب: كل تسلسل بلا أرقام تكشف ترتيبه وبلا تكرار', () => {
  const puzzles = deriveOrderPuzzles(chapters)
  assert.ok(puzzles.length >= 10)
  for (const p of puzzles) {
    assert.ok(p.items.length >= 3, p.id)
    assert.equal(new Set(p.items).size, p.items.length, p.id)
    for (const it of p.items) assert.ok(!/^\s*\d+\s*[.)]/.test(it), `${p.id}: ${it}`)
  }
})

// ───────── بنك الأسئلة الموسّع (التعديل 3) ─────────

test('البنك الجديد: 148 سؤالًا و30 قضية بـ63 جزءًا، والمعرفات القديمة كلها محفوظة', () => {
  assert.equal(questions.length, 148)
  assert.equal(cases.length, 30)
  assert.equal(caseParts.length, 63)
  const ids = new Set([...questions, ...caseParts].map(q => q.id))
  assert.equal(ids.size, questions.length + caseParts.length, 'بلا تكرار')
  // المعرفات الـ106 القديمة (c1q01 …) باقية: لا يضيع تقدّم أحد
  for (let ch = 1; ch <= 7; ch++) for (let k = 1; k <= 14; k++) {
    const id = `c${ch}q${String(k).padStart(2, '0')}`
    assert.ok(ids.has(id), id)
  }
})

test('أجزاء القضايا: اختيار من متعدد يحمل قصته، والصحيح أولًا فيُخلط', () => {
  for (const p of caseParts) {
    assert.equal(p.type, 'mcq')
    assert.ok(p.story && p.caseTitle && p.caseId, p.id)
    const rng = seeded(11)
    const positions = new Set(Array.from({ length: 30 }, () => prepare(p, rng).mcqOrder!.indexOf((p as Extract<Question, { type: 'mcq' }>).answer)))
    assert.ok(positions.size > 1, `${p.id} لا يُخلط`)
  }
})

test('«وليش مو غيره؟»: كل مفتاح في wrong خيار خاطئ موجود، ولا سطر لخيار بلا معنى', () => {
  for (const q of [...questions, ...caseParts]) {
    if (q.type !== 'mcq' || !q.wrong) continue
    for (const k of Object.keys(q.wrong)) {
      assert.ok(q.options.includes(k), `${q.id}: «${k}» ليس خيارًا`)
      assert.notEqual(k, q.options[q.answer], `${q.id}: الصحيح ليس له «wrong»`)
    }
  }
})

test('ضباب النسيان: كثيف لسؤال دخل «أخطائي» للتو، يخفّ بإجابة صحيحة، ويزول حين يخرج', () => {
  const chapters = parseAll()
  const src = (q: Question) => sectionForPage(chapters, q.ch, q.page)
  const all = [...questions, ...caseParts]
  const q = all.find(x => x.ch === 1 && src(x))!
  const id = src(q)!.sectionId
  assert.equal(fogLevels({ [q.id]: 0 }, 1, all, src)[id], 1)
  assert.equal(fogLevels({ [q.id]: 1 }, 1, all, src)[id], 1 - 1 / MISTAKE_EXIT)
  assert.equal(fogLevels({}, 1, all, src)[id], undefined)
  // فصل آخر لا يتأثر
  assert.deepEqual(fogLevels({ [q.id]: 0 }, 2, all, src), {})
  // كل أسئلة الفصل الأول تقع على أقسام لها دليل في الغرفة
  const every = fogLevels(Object.fromEntries(all.filter(x => x.ch === 1).map(x => [x.id, 0])), 1, all, src)
  for (const k of Object.keys(every)) assert.match(k, /^s-1./)
})

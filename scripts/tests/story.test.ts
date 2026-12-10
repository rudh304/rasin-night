// نصوص القصة حرفية: كل نص في src/story/script.ts موجود كما هو في CHARACTERS.md أو DESIGN.md أو CHANGES-4/5/6.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import bank from '../../content/questions.json'
import { seeded } from '../../src/lab/logic'
import { splitBank, type BankEntry } from '../../src/lab/types'
import { DOOR_PASS, DOOR_SIZE, emptyDoor, hintSection, pickDoor, pickRiddle, rankOf, recordDoor } from '../../src/story/logic'
import { ENDING, EPILOGUE, GUIDE, DOOR_NEXT, HALL, INTRO, LOST, LOST_RETURNED, LOST_TITLE, MISSION, MIZLAJ, NESYAN, OM, PHONE, POSTER, RANKS, RIDDLE, ROOM_NAMES, SCENES } from '../../src/story/script'

const { questions, caseParts } = splitBank(bank as BankEntry[])

const root = resolve(import.meta.dirname, '../..')
const sources = ['CHARACTERS.md', 'DESIGN.md', 'CHANGES-4.md', 'CHANGES-5.md', 'CHANGES-6.md', 'CHANGES-7.md', 'CHANGES-8.md', 'CHANGES-9.md'].map(f => readFileSync(resolve(root, f), 'utf8')).join('\n')

function strings(x: unknown): string[] {
  if (typeof x === 'string') return [x]
  if (Array.isArray(x)) return x.flatMap(strings)
  // who: اسم المتكلم في المشهد، ليس نصًا ظاهرًا
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => (k === 'who' ? [] : strings(v)))
  return []
}

test('كل نصوص الشخصيات والتعليمات والجوال واللغز حرفية من CHARACTERS.md وDESIGN.md وCHANGES-4/5/6.md', () => {
  // id: معرّف سؤال اللغز، ليس نصًا ظاهرًا
  const riddle = RIDDLE.questions.map(({ id: _id, ...q }) => q)
  const all = strings([INTRO, OM, MIZLAJ, LOST, LOST_TITLE, LOST_RETURNED, RANKS, NESYAN, SCENES, ENDING, EPILOGUE, ROOM_NAMES, GUIDE, PHONE, MISSION, riddle, HALL, POSTER, DOOR_NEXT])
  assert.ok(all.length > 40)
  for (const s of all) assert.ok(sources.includes(s), `غير موجود حرفيًا: «${s}»`)
})

test('التلميح يستبدل [اسم القسم] فقط', () => {
  assert.equal(MIZLAJ.hint('مقدمة'), MIZLAJ.hintTemplate.replace('[اسم القسم]', 'مقدمة'))
})

test('أوراق الغرف ست (الفصل 3 بلا ورقة)، والمفقودات سبعة', () => {
  assert.equal(OM.rooms.length, 7)
  assert.equal(OM.rooms[2], null)
  assert.equal(OM.rooms.filter(Boolean).length, 6)
  assert.equal(LOST.length, 7)
})

// ───────── منطق الأبواب ─────────

test('باب الفصل 1: خمسة أسئلة عشوائية من الفصل 1 بلا تكرار', () => {
  const seen = new Set<string>()
  for (let seed = 1; seed <= 20; seed++) {
    const qs = pickDoor(questions, 1, seeded(seed))
    assert.equal(qs.length, DOOR_SIZE)
    assert.ok(qs.every(q => q.ch === 1))
    assert.equal(new Set(qs.map(q => q.id)).size, DOOR_SIZE)
    qs.forEach(q => seen.add(q.id))
  }
  assert.ok(seen.size > DOOR_SIZE, 'الأسئلة تتغير بين المحاولات')
})

test('من الفصل الثاني: أربعة من الفصل وواحد من فصل سابق', () => {
  for (const ch of [2, 5, 7]) {
    const qs = pickDoor(questions, ch, seeded(ch))
    assert.equal(qs.length, DOOR_SIZE)
    assert.equal(qs.filter(q => q.ch === ch).length, DOOR_SIZE - 1)
    assert.equal(qs.filter(q => q.ch < ch).length, 1)
  }
})

test('الباب يُفتح بـ 4 من 5، والرسوب يُعد متتاليًا', () => {
  assert.equal(DOOR_PASS, 4)
  const r = (correct: boolean[], ids = ['s-1.1', 's-1.2', 's-1.10', 's-1.10', 's-1.3']) => correct.map((c, i) => ({ sectionId: ids[i], correct: c }))
  let { rec, passed } = recordDoor(emptyDoor(), r([true, true, false, false, true]))
  assert.equal(passed, false)
  assert.equal(rec.fails, 1)
  ;({ rec, passed } = recordDoor(rec, r([true, true, true, false, false])))
  assert.equal(rec.fails, 2)
  // الأكثر خطأ عبر المحاولتين: 1.10 (ثلاث مرات)
  assert.equal(hintSection(rec), 's-1.10')
  ;({ rec, passed } = recordDoor(rec, r([true, true, true, true, false])))
  assert.equal(passed, true)
  assert.equal(rec.fails, 0, 'النجاح يصفّر الرسوب المتتالي')
})

test('رتب البطاقة: محققة منذ استلامها ← رئيسة التحقيق بعد الباب السابع، بلا «زائرة»', () => {
  assert.equal(RANKS[rankOf([])], 'محققة')
  assert.equal(RANKS[rankOf([1])], 'محققة')
  assert.equal(RANKS[rankOf([1, 2, 3, 4, 5, 6, 7])], 'رئيسة التحقيق')
  assert.ok(!RANKS.includes('زائرة'))
})

test('الطباعة الحية: كلمة كاملة في كل خطوة، والحكمة هي الجملة الأخيرة', async () => {
  const { splitWisdom } = await import('../../src/story/pieces')
  const t = 'أهلًا بكِ في رَصين. كلّفتني رغد المرشدي باستقبالكم وتسليم البطاقات.'
  const { words, wisdomAt } = splitWisdom(t)
  assert.equal(words.length, 10)
  assert.equal(words.slice(wisdomAt).join(' '), 'كلّفتني رغد المرشدي باستقبالكم وتسليم البطاقات.')
  // جملة واحدة: لا حكمة منفصلة
  assert.equal(splitWisdom(OM.first[1]).wisdomAt, splitWisdom(OM.first[1]).words.length)
  // كل أوراق الغرف: النص كاملًا بلا نقص
  for (const r of OM.rooms.filter((x): x is string => !!x)) assert.equal(splitWisdom(r).words.join(' '), r.split(/\s+/).join(' '))
})

test('الباب: واحد من الخمسة جزء قضية من الفصل (مع قصتها)، والبقية كما كانت', () => {
  for (let ch = 1; ch <= 7; ch++) {
    for (let seed = 1; seed <= 10; seed++) {
      const qs = pickDoor(questions, ch, seeded(seed * ch), { caseParts })
      assert.equal(qs.length, DOOR_SIZE)
      const parts = qs.filter(q => q.caseId)
      assert.equal(parts.length, 1, `الفصل ${ch}`)
      assert.equal(parts[0].ch, ch)
      assert.ok(parts[0].story)
      assert.equal(qs.filter(q => q.ch === ch).length, ch === 1 ? 5 : 4)
      if (ch > 1) assert.equal(qs.filter(q => q.ch < ch).length, 1)
      assert.equal(new Set(qs.map(q => q.id)).size, DOOR_SIZE)
    }
  }
})

test('الباب: لا تكرار لأسئلة المحاولة السابقة ما أمكن', () => {
  const first = pickDoor(questions, 2, seeded(3), { caseParts })
  const second = pickDoor(questions, 2, seeded(4), { caseParts, avoid: new Set(first.map(q => q.id)) })
  const repeated = second.filter(q => first.some(f => f.id === q.id))
  assert.equal(repeated.length, 0)
})

test('بطاقة ثلاثي الأبعاد: تفتح الأسئلة قرب القارئ أو الباب مهما كان الأقرب، وإلا تمشي إليه', async () => {
  const { cardTap } = await import('../../src/story/cardTap')
  const hot = [
    { id: 's-1.3', at: [33.9, 0.3, 33.6] as [number, number, number] },
    { id: 'reader', at: [33.4, 1.2, 32.4] as [number, number, number] },
    { id: 'door', at: [32.1, 1.2, 34] as [number, number, number] },
  ]
  // أمام القارئ والدليل المجاور أقرب منه: تفتح
  assert.equal(cardTap([34.2, 33.2, 0], hot), 'open')
  // قرب الباب
  assert.equal(cardTap([33.5, 35.5, 0], hot), 'open')
  // بعيدة: تمشي ثم تفتح عند الوصول
  assert.equal(cardTap([43, 34.6, 0], hot), 'walk')
  assert.equal(cardTap([36.0, 32.4, 0], hot), 'walk')
})

test('لوحة المطلوبين: أسماء الهجمات الثلاثة عشر حرفية من ch1.md', async () => {
  const { WANTED } = await import('../../src/rasin3d/wanted')
  const ch1 = readFileSync(resolve(root, 'content/ch1.md'), 'utf8')
  assert.equal(WANTED.length, 13)
  for (const w of WANTED) assert.ok(ch1.includes(w), `غير موجود حرفيًا: «${w}»`)
})

// ───────── CHANGES-6 ─────────

test('لغز الاستقبال: ثلاثة من ستة بلا تكرار، والصحيح أول خيار، ولكل سؤال شرح، ويُفتح باثنتين', () => {
  assert.equal(RIDDLE.questions.length, 6)
  assert.equal(RIDDLE.pass, 2)
  const seen = new Set<string>()
  for (let seed = 1; seed <= 20; seed++) {
    const qs = pickRiddle(seeded(seed))
    assert.equal(qs.length, 3)
    assert.equal(new Set(qs.map(q => q.id)).size, 3)
    for (const q of qs) {
      assert.equal(q.type, 'mcq')
      assert.equal(q.ch, 0, 'ليس من المقرر')
      assert.ok(q.type === 'mcq' && q.answer === 0 && q.options.length === 3)
      assert.ok(q.why)
      seen.add(q.id)
    }
  }
  assert.equal(seen.size, 6)
  // المحاولة التالية بأسئلة أخرى
  const first = pickRiddle(seeded(5))
  const second = pickRiddle(seeded(6), new Set(first.map(q => q.id)))
  assert.equal(second.filter(q => first.some(f => f.id === q.id)).length, 0)
  const r = (c: boolean[]) => c.map(correct => ({ sectionId: null, correct }))
  assert.equal(recordDoor(emptyDoor(), r([true, false, true]), RIDDLE.pass).passed, true)
  assert.equal(recordDoor(emptyDoor(), r([true, false, false]), RIDDLE.pass).passed, false)
})

test('ورقة الغرفة 1 تبقى في العدّاد، وتُطبع في اللقاء الأول', () => {
  assert.ok(OM.rooms[0])
  assert.equal(OM.rooms.filter(Boolean).length, 6)
})

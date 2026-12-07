// منطق غرفة التحقيق: خلط، تصحيح، «أخطائي»، النتيجة، البحث. دوال نقية تُختبر آليًا.
import type { Answer, Prepared, QType, Question } from './types'

export type Rng = () => number

/** مولّد عشوائي ببذرة (للاختبارات) */
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const sameSeq = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i])

/** خلط لا يعيد الترتيب الصحيح نفسه (إن أمكن) */
export function shuffleAway(items: readonly string[], rng: Rng = Math.random): string[] {
  if (new Set(items).size < 2) return [...items]
  let out = shuffle(items, rng)
  for (let k = 0; k < 20 && sameSeq(out, items); k++) out = shuffle(items, rng)
  return out
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** في mcq الإجابة الصحيحة مخزنة أولًا، فالخلط إلزامي قبل العرض */
export function prepare(q: Question, rng: Rng = Math.random): Prepared {
  switch (q.type) {
    case 'mcq': return { q, mcqOrder: shuffle(range(q.options.length), rng) }
    case 'tf': return { q }
    case 'order': return { q, pool: shuffleAway(q.items, rng) }
    case 'match': return { q, left: shuffle(range(q.pairs.length), rng), right: shuffle(q.pairs.map(p => p[1]), rng) }
  }
}

export function grade(q: Question, a: Answer): boolean {
  if (q.type !== a.type) return false
  switch (q.type) {
    case 'mcq': return (a as Extract<Answer, { type: 'mcq' }>).choice === q.answer
    case 'tf': return (a as Extract<Answer, { type: 'tf' }>).value === q.answer
    case 'order': return sameSeq((a as Extract<Answer, { type: 'order' }>).seq, q.items)
    case 'match': {
      // الطرف الأيمن قد يتكرر، فأي تطابق نصي صحيح
      const picks = (a as Extract<Answer, { type: 'match' }>).picks
      return picks.length === q.pairs.length && q.pairs.every((p, i) => picks[i] === p[1])
    }
  }
}

// ───────── أخطائي ─────────

/** عدد الإجابات الصحيحة المتتالية التي تُخرج السؤال من «أخطائي» */
export const MISTAKE_EXIT = 2

/** id → عدد الإجابات الصحيحة المتتالية منذ آخر خطأ */
export type Mistakes = Readonly<Record<string, number>>

export function recordMistake(m: Mistakes, id: string, correct: boolean): Mistakes {
  if (!correct) return { ...m, [id]: 0 }
  if (!(id in m)) return m
  const n = m[id] + 1
  if (n < MISTAKE_EXIT) return { ...m, [id]: n }
  const rest = { ...m }
  delete rest[id]
  return rest
}

// ───────── الاختبار ─────────

export interface QuizFilter {
  chapters: readonly number[]
  types: readonly QType[]
  /** 0 = كل المتاح */
  count: number
}

export function pickQuiz(all: readonly Question[], f: QuizFilter, rng: Rng = Math.random): Question[] {
  const pool = all.filter(q => f.chapters.includes(q.ch) && f.types.includes(q.type))
  const picked = shuffle(pool, rng)
  return f.count > 0 ? picked.slice(0, f.count) : picked
}

export function verdict(pct: number): string {
  if (pct < 60) return 'النسيان أفلت'
  if (pct < 90) return 'تحت المراقبة'
  return 'اعترف بكل شيء'
}

export const percent = (correct: number, total: number) => (total ? Math.round((correct / total) * 100) : 0)

// ───────── البحث ─────────

/** توحيد للبحث: بلا تشكيل ولا تطويل، والهمزات ألف، والتاء المربوطة هاء، والإنجليزي صغير */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}

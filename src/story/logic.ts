// منطق أبواب القصة: اختيار الأسئلة، الفتح بـ 4 من 5، تتبّع الرسوب للتلميح، الرتب.
import { shuffle, type Rng } from '../lab/logic'
import type { Question } from '../lab/types'

export const DOOR_SIZE = 5
export const DOOR_PASS = 4

/**
 * 5 أسئلة عشوائية من الفصل؛ من الفصل الثاني واحد منها من فصل سابق،
 * وواحد منها جزء قضية من الفصل حين يوجد (مع قصتها). لا تكرار لأسئلة المحاولة السابقة ما أمكن.
 */
export function pickDoor(
  all: readonly Question[],
  ch: number,
  rng: Rng = Math.random,
  { caseParts = [], avoid = new Set<string>() }: { caseParts?: readonly Question[]; avoid?: ReadonlySet<string> } = {},
): Question[] {
  // الجديد أولًا، ثم المكرر إن لم يكفِ
  const fresh = (pool: readonly Question[]) => {
    const s = shuffle(pool, rng)
    return [...s.filter(q => !avoid.has(q.id)), ...s.filter(q => avoid.has(q.id))]
  }
  const casePart = fresh(caseParts.filter(q => q.ch === ch)).slice(0, 1)
  const earlier = ch === 1 ? [] : fresh(all.filter(q => q.ch < ch)).slice(0, 1)
  const own = fresh(all.filter(q => q.ch === ch)).slice(0, DOOR_SIZE - casePart.length - earlier.length)
  return shuffle([...own, ...casePart, ...earlier], rng)
}

export interface DoorRecord {
  /** رسوب متتالٍ */
  fails: number
  /** القسم ← عدد الأخطاء فيه عبر المحاولات */
  misses: Record<string, number>
  /** «أول إجابة غلط» و«أول رسوب» تظهر مرة لكل باب */
  wrongShown: boolean
  failShown: boolean
  /** أسئلة المحاولة السابقة: لا تتكرر ما أمكن */
  last?: string[]
}

export const emptyDoor = (): DoorRecord => ({ fails: 0, misses: {}, wrongShown: false, failShown: false })

export interface Result {
  sectionId: string | null
  correct: boolean
}

export function recordDoor(rec: DoorRecord, results: readonly Result[]): { rec: DoorRecord; passed: boolean } {
  const passed = results.filter(r => r.correct).length >= DOOR_PASS
  const misses = { ...rec.misses }
  for (const r of results) if (!r.correct && r.sectionId) misses[r.sectionId] = (misses[r.sectionId] ?? 0) + 1
  return { rec: { ...rec, misses, fails: passed ? 0 : rec.fails + 1 }, passed }
}

/** مِزلاج يهمس بعد رسوبين متتاليين */
export const MIZLAJ_AFTER = 2

/** الدليل (القسم) الأكثر خطأ */
export function hintSection(rec: DoorRecord): string | null {
  let best: string | null = null
  for (const [id, n] of Object.entries(rec.misses)) if (best === null || n > rec.misses[best]) best = id
  return best
}

/** زائرة ← محققة بعد أول باب ← رئيسة التحقيق بعد الباب السابع */
export const rankOf = (doors: readonly number[]) => (doors.includes(7) ? 2 : doors.length ? 1 : 0)

/** ورقة الخريجة ذهبية لمن جمعت أوراق أم ورق السبع */
export const isGold = (papers: readonly number[]) => new Set(papers).size >= 6

// ضباب النسيان (التعديل 3): الدليل الذي له أسئلة في «أخطائي» يغطيه ضباب.
// كثافته بقدر ما بقي ليخرج سؤاله: يخفّ بكل إجابة صحيحة، ويزول حين يخرج.
import type { Source } from '../lab/derive'
import { MISTAKE_EXIT } from '../lab/logic'
import type { Question } from '../lab/types'

/** كثافة الضباب لكل قسم في الفصل (0..1)، من سجل «أخطائي» (السؤال ← عدد إجاباته الصحيحة منذ دخل) */
export function fogLevels(m: Record<string, number>, ch: number, qs: Question[], source: (q: Question) => Source | null): Record<string, number> {
  const out: Record<string, number> = {}
  for (const q of qs) {
    if (q.ch !== ch || m[q.id] === undefined) continue
    const id = source(q)?.sectionId
    if (!id) continue
    out[id] = Math.max(out[id] ?? 0, 1 - m[q.id] / MISTAKE_EXIT)
  }
  return out
}

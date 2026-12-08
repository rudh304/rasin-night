// ضباب النسيان: الكثافة من «أخطائي» المحفوظة (الحساب في fogLevels.ts)
import { everyQuestion, questionSource } from '../lab/data'
import { mistakes } from '../lab/store'
import { fogLevels } from './fogLevels'

export function useFog(ch: number): Record<string, number> {
  return fogLevels(mistakes.use(), ch, everyQuestion, questionSource)
}

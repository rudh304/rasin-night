// يولّد public/final/bank.js من content/questions.json: أسئلة الاختيار والصح والخطأ لمراجعة ليلة الفاينل.
// يُشغَّل بعد أي تعديل على بنك الأسئلة: node scripts/final-bank.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const at = p => fileURLToPath(new URL(p, import.meta.url))
export const build = () => {
  const bank = JSON.parse(readFileSync(at('../content/questions.json'), 'utf8'))
  const rows = bank.filter(q => q.type === 'mcq' || q.type === 'tf').map(q =>
    q.type === 'tf' ? [q.id, q.ch, 'tf', q.q, q.answer, q.why] : [q.id, q.ch, 'mc', q.q, q.options[q.answer], q.options.filter((_, i) => i !== q.answer), q.why])
  return `// مولّد من content/questions.json بـ scripts/final-bank.mjs؛ لا يُعدّل يدويًا\nexport const BANK = [\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]\n`
}
export const OUT = at('../public/final/bank.js')
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(OUT, build())

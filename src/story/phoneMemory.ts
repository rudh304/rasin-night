// ما يُحفظ من الجوال في الجهاز: ردود سوسي، والمنبّه، ومربعات الملاحظات، وما قُرئ (CHANGES-6 §5).
// منفصل عن PhoneReal كي تعرف ☰ ما لم يُقرأ دون تحميل الجوال. لا يُرسل شيء.
import { isRecord, persisted } from '../persist'
import { QUOTE } from './quote'
import { PHONE } from './script'

export interface PhoneMemory {
  /** ردود سوسي المختارة (رقمها) */
  sosi: number[]
  alarm: boolean
  /** مربعات الملاحظات: «ملاحظة:بند» → مؤشَّر */
  checks: Record<string, boolean>
  /** ما قُرئ: «mail:رقم»، «note:رقم»، «sosi»، «cal»، «alarm» */
  read: string[]
}
const EMPTY: PhoneMemory = { sosi: [], alarm: false, checks: {}, read: [] }
export const memory = persisted<PhoneMemory>(
  'rasin-night:phone:v2',
  EMPTY,
  (x): x is PhoneMemory => isRecord(x) && Array.isArray(x.sosi),
  // حقول نسخة أقدم ناقصة: تُكمَّل بقيمها الافتراضية
  x => ({ ...EMPTY, ...x, read: Array.isArray(x.read) ? x.read : [] }),
)

export type Note = typeof PHONE.notesApp[number] & { quote?: boolean }
/** الملاحظات بترتيبها: الثابتة، ثم الاقتباس إن كُتب */
export const NOTES: Note[] = [...PHONE.notesApp, ...(QUOTE.text ? [{ title: QUOTE.author, time: PHONE.quoteTime, text: QUOTE.text, bare: true, quote: true }] : [])]

export const markRead = (key: string) => {
  if (!memory.get().read.includes(key)) memory.set(m => ({ ...m, read: [...m.read, key] }))
}

/** عدد ما لم يُقرأ في التطبيق: كل رسالة بريد وكل ملاحظة وحدها، ورسالتا سوسي تُقرآن معًا بفتح المحادثة */
export function unreadOf(app: string, read: readonly string[]): number {
  switch (app) {
    case 'البريد': return PHONE.mail.filter((_, i) => !read.includes(`mail:${i}`)).length
    case 'المحادثات': return read.includes('sosi') ? 0 : PHONE.sosi.messages.length
    case 'الملاحظات': return NOTES.filter((_, i) => !read.includes(`note:${i}`)).length
    case 'التقويم': return read.includes('cal') ? 0 : 1
    case 'المنبّه': return read.includes('alarm') ? 0 : 1
    default: return 0
  }
}

export const unreadTotal = (read: readonly string[]) => PHONE.apps.reduce((n, a) => n + unreadOf(a, read), 0)

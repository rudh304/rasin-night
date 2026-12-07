// أنواع بنك الأسئلة content/questions.json وإجابات المستخدمة عليها.

interface Base {
  id: string
  ch: number
  page: number
  q: string
  why?: string
  /** جزء من قضية: قصتها تُعرض معه */
  caseId?: string
  caseTitle?: string
  story?: string
}

export type Question =
  /** wrong: لكل خيار خاطئ معناه («وليش مو غيره؟»)، وقد يغيب لبعضها */
  | (Base & { type: 'mcq'; options: string[]; answer: number; wrong?: Record<string, string> })
  | (Base & { type: 'tf'; answer: boolean })
  | (Base & { type: 'order'; items: string[] })
  | (Base & { type: 'match'; pairs: [string, string][] })

export type QType = Question['type']

/** قضية (التعديل 3): قصة، ثم أجزاء متتابعة من فصول مختلفة، كل جزء اختيار من متعدد (الصحيح أولًا) */
export interface CaseFile {
  id: string
  type: 'case'
  title: string
  story: string
  parts: { id: string; ch: number; page: number; q: string; options: string[]; answer: number; why?: string; wrong?: Record<string, string> }[]
}

export type BankEntry = Question | CaseFile

/** بنك الأسئلة مقسومًا: الأسئلة، والقضايا، وأجزاء القضايا أسئلةً مستقلة تحمل قصتها */
export function splitBank(bank: readonly BankEntry[]) {
  const questions = bank.filter((x): x is Question => x.type !== 'case')
  const cases = bank.filter((x): x is CaseFile => x.type === 'case')
  const caseParts: Question[] = cases.flatMap(c => c.parts.map(p => ({ ...p, type: 'mcq' as const, caseId: c.id, caseTitle: c.title, story: c.story })))
  return { questions, cases, caseParts }
}

export type Answer =
  | { type: 'mcq'; choice: number }
  | { type: 'tf'; value: boolean }
  | { type: 'order'; seq: string[] }
  /** الطرف الأيمن المختار لكل زوج، بترتيب الأزواج المخزن */
  | { type: 'match'; picks: string[] }

/** السؤال جاهزًا للعرض: ترتيب عشوائي للخيارات والعناصر */
export interface Prepared {
  q: Question
  /** فهارس الخيارات الأصلية بترتيب العرض (mcq) */
  mcqOrder?: number[]
  /** العناصر مخلوطة (order) */
  pool?: string[]
  /** فهارس الأزواج بترتيب العرض، والطرف الأيمن مخلوطًا (match) */
  left?: number[]
  right?: string[]
}

export const TYPE_LABEL: Record<QType, string> = {
  mcq: 'اختيار من متعدد',
  tf: 'صح أو خطأ',
  order: 'ترتيب',
  match: 'توصيل',
}

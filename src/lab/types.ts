// أنواع بنك الأسئلة content/questions.json وإجابات المستخدمة عليها.

interface Base {
  id: string
  ch: number
  page: number
  q: string
  why?: string
}

export type Question =
  | (Base & { type: 'mcq'; options: string[]; answer: number })
  | (Base & { type: 'tf'; answer: boolean })
  | (Base & { type: 'order'; items: string[] })
  | (Base & { type: 'match'; pairs: [string, string][] })

export type QType = Question['type']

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

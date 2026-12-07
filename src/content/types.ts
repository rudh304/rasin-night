// بنية المحتوى بعد تحليل content/ch*.md وقت البناء.

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'b'; c: Inline[] }
  | { t: 'i'; c: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'br' }

export type Cell = Inline[]

export interface Table {
  head: Cell[]
  rows: Cell[][]
}

/** مصدر خطوة التسلسل: بند قائمة، أو صف جدول، أو جزء من سطر مفصول بـ «←» */
export type StepFrom = 'li' | 'row' | 'arrow'

export interface Step {
  n: number
  from: StepFrom
  c: Block[]
  /** مسار مثل «الإعدادات > [اسمك] > …» يُعرض خطًا زمنيًا صغيرًا */
  path?: { label: Inline[]; parts: Inline[][] }
  /** خطوة من صف جدول: كل خلية مع اسم عمودها */
  cells?: { label: Cell; c: Cell }[]
}

export type Block =
  | { t: 'p'; c: Inline[] }
  | { t: 'list'; ordered: boolean; start: number; items: Block[][] }
  | { t: 'table'; table: Table }
  | { t: 'compare'; intro: Inline[]; table: Table }
  | { t: 'compareNote'; c: Inline[] }
  | { t: 'seq'; intro: Inline[]; circular: boolean; steps: Step[] }
  | { t: 'study'; c: Block[] }
  | { t: 'discuss'; c: Block[] }
  | { t: 'xref'; ch: number; c: Inline[] }
  | { t: 'sub'; title: Inline[]; pages: string | null }

export interface Section {
  id: string
  num: string
  title: string
  /** null فقط لأقسام [مذاكرة] */
  pages: string | null
  study: boolean
  blocks: Block[]
}

export interface Part {
  title: string | null
  sections: Section[]
}

export interface Chapter {
  n: number
  title: string
  intro: Block[]
  parts: Part[]
}

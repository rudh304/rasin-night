// تقدّم القصة، محفوظ في الجهاز فقط.
import { isRecord, persisted } from '../persist'
import type { DoorRecord } from './logic'

export interface Story {
  /** شاشة البدء ظهرت */
  introSeen: boolean
  /** وصلت الردهة (انتهى مسار البوابة والفحص، أو تخطّته) */
  arrived: boolean
  /** التقطت الجوال: زره في الجيب متاح */
  phone: boolean
  /** آخر موضع في ثلاثي الأبعاد [x, z, الالتفات] */
  pos: [number, number, number] | null
  focus: boolean
  sound: boolean
  /** البطاقة في يدها */
  card: boolean
  /** فُتح القارئ بزر «تركيز» قبل لقاء مِزلاج: يقف بجانبه لا عليه */
  focusSkip: boolean
  omMet: boolean
  mizlajMet: boolean
  /** أوراق أم ورق المقروءة: رقم الغرفة */
  papers: number[]
  /** الأدلة المفتوحة: معرّف القسم */
  evidence: string[]
  /** الأبواب المفتوحة: رقم الفصل */
  doors: number[]
  door: Record<string, DoorRecord>
  /** مشاهد الغرف التي عُرضت: رقم الفصل */
  scenes: number[]
  /** المداخل ثلاثية الأبعاد التي عُبرت: رقم الفصل، و8 لغرفة التحقيق */
  gates: number[]
  /** الختام */
  caught: boolean
  /** اسم الخريجة: في الجهاز فقط ولا يُرسل */
  gradName: string
  finished: boolean
  /** اختارت «نسخة خفيفة» (الثنائية) */
  light: boolean
  /** ثلاثي الأبعاد لا يعمل جيدًا هنا (اكتُشف تلقائيًا) */
  weak3d: boolean
}

export const DEFAULT_STORY: Story = {
  introSeen: false,
  arrived: false,
  phone: false,
  pos: null,
  focus: false,
  sound: true,
  card: false,
  focusSkip: false,
  omMet: false,
  mizlajMet: false,
  papers: [],
  evidence: [],
  doors: [],
  door: {},
  scenes: [],
  gates: [],
  caught: false,
  gradName: '',
  finished: false,
  light: false,
  weak3d: false,
}

export const story = persisted<Story>(
  'rasin-night:story:v1',
  DEFAULT_STORY,
  (x): x is Story => isRecord(x) && Array.isArray(x.doors) && Array.isArray(x.papers),
  // حالة من نسخة أقدم: الحقول الجديدة بقيمها الافتراضية، والتقدم محفوظ
  x => ({ ...DEFAULT_STORY, ...x }),
)

export const patch = (f: (s: Story) => Partial<Story>) => story.set(s => ({ ...s, ...f(s) }))

export const addUnique = <T,>(arr: readonly T[], v: T): T[] => (arr.includes(v) ? [...arr] : [...arr, v])

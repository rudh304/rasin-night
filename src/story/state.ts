// تقدّم القصة: الأبواب المفتوحة دائمة في الجهاز، وكل ما عداها للزيارة نفسها (sessionStorage).
import { useSyncExternalStore } from 'react'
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

const isDoors = (x: unknown): x is number[] => Array.isArray(x) && x.every(n => Number.isInteger(n) && n >= 1 && n <= 7)

/** الأبواب المفتوحة: الشيء الوحيد من القصة المحفوظ دائمًا في الجهاز */
const opened = persisted<number[]>('rasin-night:doors:v1', [], isDoors)

/** بقية القصة للزيارة نفسها فقط: البداية والموقع والبطاقة واللقاءات والمشاهد والمداخل والأوراق والنسخة الخفيفة */
const visit = persisted<Story>(
  'rasin-night:story:v2',
  DEFAULT_STORY,
  (x): x is Story => isRecord(x) && Array.isArray(x.doors) && Array.isArray(x.papers),
  x => ({ ...DEFAULT_STORY, ...x }),
  'session',
)

/** حفظ ما قبل هذا التعديل (كله في الجهاز): تُنقل الأبواب المفتوحة، ويُحذف الباقي مرة واحدة */
export function migrateOldSave(ls: Pick<Storage, 'getItem' | 'removeItem'> | undefined = globalThis.localStorage) {
  try {
    const raw = ls?.getItem('rasin-night:story:v1')
    if (raw) {
      const old: unknown = JSON.parse(raw)
      const doors = isRecord(old) && isDoors(old.doors) ? old.doors : []
      if (doors.length) opened.set(d => [...new Set([...d, ...doors])].sort((a, b) => a - b))
    }
    ls?.removeItem('rasin-night:story:v1')
    ls?.removeItem('rasin-night:phone:v1')
  } catch {
    // التخزين غير متاح أو الحفظ القديم تالف: لا شيء يُنقل
  }
}
migrateOldSave()

// القصة كما تراها الواجهة: الزيارة، وأبوابها من المحفوظ الدائم (مرجع ثابت ما لم يتغير أحدهما)
let cache: { v: Story; o: number[]; s: Story } | null = null
const get = (): Story => {
  const v = visit.get(), o = opened.get()
  if (!cache || cache.v !== v || cache.o !== o) cache = { v, o, s: { ...v, doors: o } }
  return cache.s
}
const subscribe = (l: () => void) => {
  const a = visit.subscribe(l), b = opened.subscribe(l)
  return () => { a(); b() }
}
export const story = {
  get,
  set: (update: (s: Story) => Story) => {
    const next = update(get())
    if (next.doors !== get().doors) opened.set(() => [...next.doors])
    visit.set(() => next)
  },
  use: () => useSyncExternalStore(subscribe, get, () => DEFAULT_STORY),
}

export const patch = (f: (s: Story) => Partial<Story>) => story.set(s => ({ ...s, ...f(s) }))

export const addUnique = <T,>(arr: readonly T[], v: T): T[] => (arr.includes(v) ? [...arr] : [...arr, v])

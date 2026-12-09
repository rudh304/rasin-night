// تقدّم القصة محفوظ كاملًا في الجهاز بشكل دائم (localStorage): الأبواب، والمكان في القصة، والبطاقة، والجوال…
// شاشة البداية تظهر في كل زيارة، و«دخول رَصين» يبدأ من أمام البوابة: الموضع داخل المبنى لا يبقى بين الزيارات (CHANGES-7 §1).
import { useSyncExternalStore } from 'react'
import { isRecord, persisted } from '../persist'
import type { DoorRecord } from './logic'

export interface Story {
  /** شاشة البدء ظهرت في هذه الزيارة (لا يبقى بعد إعادة التحميل) */
  introSeen: boolean
  /** آخر فصل كانت فيه: «دخول رَصين» يكمل منه */
  lastCh: number
  /** وصلت الردهة (انتهى مسار البوابة والفحص، أو تخطّته) */
  arrived: boolean
  /** قرأت رسالة التحقيق أمام البوابة: الجوال في ☰ والبوابة مفتوحة */
  phone: boolean
  /** صينية التفتيش (CHANGES-6 §6): 0 لم توضع الأغراض، 1 الجوال في الصينية، 2 استُلم */
  tray: 0 | 1 | 2
  /** «باب الردهة»: أسئلة الفصل الأول أول مدخل الفصل الثاني (CHANGES-6 §3) */
  hall: boolean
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
  finished: boolean
}

export const DEFAULT_STORY: Story = {
  introSeen: false,
  lastCh: 0,
  arrived: false,
  phone: false,
  tray: 0,
  hall: false,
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
  finished: false,
}

const isDoors = (x: unknown): x is number[] => Array.isArray(x) && x.every(n => Number.isInteger(n) && n >= 1 && n <= 7)

/** الأبواب المفتوحة: مفتاحها القديم نفسه، فلا يضيع ما فُتح من قبل */
const opened = persisted<number[]>('rasin-night:doors:v1', [], isDoors)

/** بقية القصة دائمة أيضًا: الموقع والبطاقة والجوال واللقاءات والمشاهد والمداخل والأوراق. شاشة البداية تعود مع كل تحميل */
const STORY_KEY = 'rasin-night:story:v3'
const visit = persisted<Story>(
  STORY_KEY,
  DEFAULT_STORY,
  (x): x is Story => isRecord(x) && Array.isArray(x.doors) && Array.isArray(x.papers),
  x => ({
    ...DEFAULT_STORY,
    ...x,
    introSeen: false,
    // كل زيارة تبدأ من أمام البوابة خارج المبنى
    pos: null,
    // حفظ قبل CHANGES-6: من فتحت باب الفصل الأول فقد أجابت أسئلته، فلا يُعاد «باب الردهة»
    hall: typeof x.hall === 'boolean' ? x.hall : opened.get().includes(1),
  }),
)

/** ما يُكتب على ملصق «ما يسرقه منك النسيان» (CHANGES-6 §4): في الجهاز فقط، ولا يُرسل */
export const poster = persisted<string>('rasin-night:poster:v1', '', (x): x is string => typeof x === 'string')

/**
 * الحفظ القديم لا يضيع: v1 (كله في الجهاز) تُنقل أبوابه المفتوحة؛ وحفظ الزيارة (sessionStorage، v2)
 * والجوال يُنقلان إلى الحفظ الدائم مرة واحدة إن لم يكن فيه شيء بعد.
 */
export function migrateOldSave(
  ls: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = globalThis.localStorage,
  ss: Pick<Storage, 'getItem'> | undefined = globalThis.sessionStorage,
) {
  try {
    for (const [from, to] of [['rasin-night:story:v2', STORY_KEY], ['rasin-night:phone:v1', 'rasin-night:phone:v2']]) {
      const raw = ss?.getItem(from)
      if (raw && !ls?.getItem(to)) ls?.setItem(to, raw)
    }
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

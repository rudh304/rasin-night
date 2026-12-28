// القصة: الأبواب المفتوحة و«باب الردهة» وحدها محفوظة في الجهاز؛ كل ما سواها في الذاكرة ويبدأ من الصفر مع كل فتح (CHANGES-8).
// شاشة البداية تظهر في كل زيارة، و«دخول رَصين» يبدأ من أمام البوابة: الموضع داخل المبنى لا يبقى بين الزيارات (CHANGES-7 §1).
import { useSyncExternalStore } from 'react'
import { ephemeral, isRecord, persisted, purgeExtras } from '../persist'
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
  /** «باب الردهة» فُتح للتو: يبقى معروضًا بخياري ما بعد الباب حتى يُختار أحدهما (CHANGES-9 §2) */
  hallNext: boolean
  /** دخلت الفصل الثاني من المصعد: يُفتح مباشرة، وأسئلة «باب الردهة» باقية لمن تطلبها (CHANGES-11) */
  hallSkip: boolean
  /** لغز الاستقبال أُجيب في هذه الزيارة: جزء من مسار البداية، فيتكرر مع كل فتح وإن كان بابه محفوظًا مفتوحًا */
  riddle: boolean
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
  riddle: false,
  hallNext: false,
  hallSkip: false,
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

/** الأبواب المفتوحة: محفوظة في الجهاز بمفتاحها القديم نفسه */
const opened = persisted<number[]>('rasin-night:doors:v1', [], isDoors)
/** «باب الردهة» فُتح: محفوظ مع الأبواب، فلا تُعاد أسئلته (CHANGES-8 §1) */
const hallOpened = persisted<boolean>('rasin-night:hall:v1', false, (x): x is boolean => typeof x === 'boolean')

/**
 * بقية القصة في الذاكرة فقط (CHANGES-8 §2): رسالة البوابة، والصينية، والبطاقة، واللقاءات، والأدلة، والأوراق،
 * والمداخل، والموضع. تبدأ من الصفر مع كل فتح أو تحديث، ولا تُكتب في أي تخزين.
 */
const visit = ephemeral<Story>(DEFAULT_STORY)

/** ما يُكتب على ملصق «ما يسرقه منك النسيان» (CHANGES-6 §4): في الذاكرة فقط، ولا يُرسل */
export const poster = ephemeral<string>('')

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'length' | 'key'>
/**
 * عند الفتح: ما يبقى من الحفظ القديم يُنقل إلى مفاتيحه الدائمة (الأبواب، و«باب الردهة» لمن أجابت أسئلة الفصل الأول)،
 * ثم يُحذف من الجهاز كل ما خزّنه الموقع خارج KEEP (CHANGES-8 §3).
 */
export function migrateOldSave(ls: Store | undefined = globalThis.localStorage, ss: Store | undefined = globalThis.sessionStorage) {
  const read = (st: Store | undefined, key: string) => {
    try {
      const x: unknown = JSON.parse(st?.getItem(key) ?? 'null')
      return isRecord(x) ? x : null
    } catch {
      return null
    }
  }
  try {
    const v1 = read(ls, 'rasin-night:story:v1')
    if (v1 && isDoors(v1.doors) && v1.doors.length) {
      const doors = v1.doors
      opened.set(d => [...new Set([...d, ...doors])].sort((x, y) => x - y))
    }
    // «باب الردهة» من حفظ قصة قديم إن وُجد: حفظ ما قبل CHANGES-6 بلا hall يعني أن أسئلة الفصل الأول أُجيبت.
    // يُكتب إن كان مفتوحًا فقط، قبل أول قراءة لـ hallOpened؛ والحفظ القديم يُحذف بعدها فلا يُعاد الحساب
    const save = read(ls, 'rasin-night:story:v3') ?? read(ss, 'rasin-night:story:v2') ?? v1
    if (save && ls?.getItem('rasin-night:hall:v1') === null) {
      const hall = typeof save.hall === 'boolean' ? save.hall : opened.get().includes(1)
      if (hall) ls?.setItem('rasin-night:hall:v1', 'true')
    }
  } catch {
    // التخزين غير متاح أو الحفظ القديم تالف
  }
  purgeExtras([ls, ss])
}
migrateOldSave()

// القصة كما تراها الواجهة: الزيارة، وأبوابها و«باب الردهة» من المحفوظ الدائم (مرجع ثابت ما لم يتغير شيء)
let cache: { v: Story; o: number[]; h: boolean; s: Story } | null = null
const get = (): Story => {
  const v = visit.get(), o = opened.get(), h = hallOpened.get()
  if (!cache || cache.v !== v || cache.o !== o || cache.h !== h) cache = { v, o, h, s: { ...v, doors: o, hall: h } }
  return cache.s
}
const subscribe = (l: () => void) => {
  const a = visit.subscribe(l), b = opened.subscribe(l), c = hallOpened.subscribe(l)
  return () => { a(); b(); c() }
}
export const story = {
  get,
  set: (update: (s: Story) => Story) => {
    const next = update(get())
    if (next.doors !== get().doors) opened.set(() => [...next.doors])
    if (next.hall !== get().hall) hallOpened.set(() => next.hall)
    visit.set(() => next)
  },
  use: () => useSyncExternalStore(subscribe, get, () => DEFAULT_STORY),
}

export const patch = (f: (s: Story) => Partial<Story>) => story.set(s => ({ ...s, ...f(s) }))

export const addUnique = <T,>(arr: readonly T[], v: T): T[] => (arr.includes(v) ? [...arr] : [...arr, v])

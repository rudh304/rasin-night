// حالة محفوظة داخل try/catch؛ إن تعذّر التخزين تبقى في الذاكرة لهذه الجلسة.
// ما يبقى في الجهاز (CHANGES-8) هو KEEP فقط: تقدم المنهج والاختبارات والقضايا. كل ما سواه في الذاكرة (ephemeral)
// ويبدأ من الصفر مع كل فتح أو تحديث، وما خزّنه الموقع سابقًا خارج KEEP يُحذف عند الفتح (purgeExtras).
import { useSyncExternalStore } from 'react'

export type Where = 'local' | 'session'
const store = (where: Where): Storage | undefined => (where === 'local' ? globalThis.localStorage : globalThis.sessionStorage)

/** repair: يكمّل حالة محفوظة من نسخة أقدم (حقول جديدة) بدل مسحها */
export function persisted<T>(key: string, fallback: T, valid: (x: unknown) => x is T, repair: (x: T) => T = x => x, where: Where = 'local') {
  let value: T | null = null
  const listeners = new Set<() => void>()
  const get = (): T => {
    if (value !== null) return value
    try {
      const raw = store(where)?.getItem(key)
      const parsed: unknown = raw ? JSON.parse(raw) : null
      value = valid(parsed) ? repair(parsed) : fallback
    } catch {
      value = fallback
    }
    return value
  }
  const set = (update: (v: T) => T) => {
    value = update(get())
    try {
      store(where)?.setItem(key, JSON.stringify(value))
    } catch {
      // التخزين غير متاح
    }
    listeners.forEach(l => l())
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => { listeners.delete(l) }
  }
  const use = () => useSyncExternalStore(subscribe, get, () => fallback)
  return { get, set, use, subscribe }
}

/**
 * ما يُحفظ في الجهاز بشكل دائم حتى «تصفير التقدم» (CHANGES-8 §1):
 * الأقسام المقروءة والأبواب المفتوحة (و«باب الردهة»)، ونتائج الاختبارات و«أخطائي» والبطاقات، والقضايا المحلولة.
 */
export const KEEP = [
  'rasin-night:done:v1',
  'rasin-night:doors:v1',
  'rasin-night:hall:v1',
  'rasin-night:history:v1',
  'rasin-night:mistakes:v1',
  'rasin-night:cards:v1',
  'rasin-night:cases:v1',
]

/** حالة في الذاكرة فقط بواجهة persisted نفسها: لا تُكتب في أي تخزين، وتبدأ من fallback مع كل تحميل */
export function ephemeral<T>(fallback: T) {
  let value = fallback
  const listeners = new Set<() => void>()
  const get = () => value
  const set = (update: (v: T) => T) => {
    value = update(value)
    listeners.forEach(l => l())
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => { listeners.delete(l) }
  }
  const use = () => useSyncExternalStore(subscribe, get, () => fallback)
  return { get, set, use, subscribe }
}

/** يحذف كل ما خزّنه الموقع خارج KEEP، من localStorage وsessionStorage، ولا يمس KEEP ولا مواقع أخرى (CHANGES-8 §3) */
export function purgeExtras(
  stores: (Pick<Storage, 'length' | 'key' | 'removeItem'> | undefined)[] = [globalThis.localStorage, globalThis.sessionStorage],
) {
  stores.forEach((s, i) => {
    try {
      if (!s) return
      const keys: string[] = []
      for (let k = 0; k < s.length; k++) {
        const key = s.key(k)
        // sessionStorage: لا شيء يبقى فيه
        if (key?.startsWith('rasin-night:') && (i > 0 || !KEEP.includes(key))) keys.push(key)
      }
      keys.forEach(k => s.removeItem(k))
    } catch {
      // التخزين غير متاح
    }
  })
}

/** «تصفير التقدم»: يمسح كل ما يخص الموقع من هذا الجهاز، ثم يعود إلى شاشة البداية */
export function resetSite() {
  for (const s of [globalThis.localStorage, globalThis.sessionStorage]) {
    try {
      if (!s) continue
      const keys: string[] = []
      for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k?.startsWith('rasin-night:')) keys.push(k) }
      keys.forEach(k => s.removeItem(k))
    } catch {
      // التخزين غير متاح: لا شيء محفوظ أصلًا
    }
  }
  // تحميل جديد: كل الحالات في الذاكرة تبدأ من الصفر
  globalThis.location?.assign('/')
}

export const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

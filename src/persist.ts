// حالة محفوظة داخل try/catch؛ إن تعذّر التخزين تبقى في الذاكرة لهذه الجلسة.
// local: دائم في الجهاز (كل التقدم). session: للزيارة نفسها، يبقى مع التحديث والرجوع.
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

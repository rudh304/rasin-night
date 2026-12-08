// حالة محفوظة داخل try/catch؛ إن تعذّر التخزين تبقى في الذاكرة لهذه الجلسة.
// local: دائم في الجهاز (تقدم الفصول والاختبارات فقط). session: للزيارة نفسها، يبقى مع التحديث والرجوع.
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

export const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

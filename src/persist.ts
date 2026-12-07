// حالة محفوظة في localStorage داخل try/catch؛ إن تعذّر التخزين تبقى في الذاكرة لهذه الجلسة.
import { useSyncExternalStore } from 'react'

/** repair: يكمّل حالة محفوظة من نسخة أقدم (حقول جديدة) بدل مسحها */
export function persisted<T>(key: string, fallback: T, valid: (x: unknown) => x is T, repair: (x: T) => T = x => x) {
  let value: T | null = null
  const listeners = new Set<() => void>()
  const get = (): T => {
    if (value !== null) return value
    try {
      const raw = globalThis.localStorage?.getItem(key)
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
      globalThis.localStorage?.setItem(key, JSON.stringify(value))
    } catch {
      // التخزين غير متاح
    }
    listeners.forEach(l => l())
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }
  const use = () => useSyncExternalStore(subscribe, get, () => fallback)
  return { get, set, use }
}

export const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

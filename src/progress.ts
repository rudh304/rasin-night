// تقدّم المذاكرة: الأقسام المنتهية. يُحفظ في localStorage إن أمكن، ويعمل في الذاكرة إن لم يمكن.
import { useSyncExternalStore } from 'react'

const KEY = 'rasin-night:done:v1'
const EMPTY: ReadonlySet<string> = new Set()

function load(): ReadonlySet<string> {
  try {
    const raw = globalThis.localStorage?.getItem(KEY)
    const arr: unknown = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

let done: ReadonlySet<string> | null = null
const listeners = new Set<() => void>()

function snapshot() {
  return (done ??= load())
}

export function setDone(id: string, value: boolean) {
  const next = new Set(snapshot())
  if (value) next.add(id)
  else next.delete(id)
  done = next
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify([...next]))
  } catch {
    // التخزين غير متاح: يبقى التقدم لهذه الجلسة فقط
  }
  listeners.forEach(l => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useDone(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY)
}

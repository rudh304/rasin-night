// حالة غرفة التحقيق المحفوظة: البطاقات، «أخطائي»، سجل الاختبارات.
import { isRecord, persisted } from '../persist'
import { recordMistake, type Mistakes } from './logic'

//───────── البطاقات: أعرفها / أراجعها ─────────

export type CardMark = 'know' | 'review'
export const cards = persisted<Record<string, CardMark>>('rasin-night:cards:v1', {}, (x): x is Record<string, CardMark> =>
  isRecord(x) && Object.values(x).every(v => v === 'know' || v === 'review'),
)

// ───────── أخطائي ─────────

export const mistakes = persisted<Mistakes>('rasin-night:mistakes:v1', {}, (x): x is Mistakes =>
  isRecord(x) && Object.values(x).every(v => typeof v === 'number'),
)

/** كل إجابة على سؤال من البنك تمر من هنا، في أي أداة */
export const recordAnswer = (id: string, correct: boolean) => mistakes.set(m => recordMistake(m, id, correct))

// ───────── سجل الاختبارات ─────────

export interface Attempt {
  at: number
  mode: 'train' | 'sim'
  correct: number
  total: number
  /** الفصل ← [صحيح، المجموع] */
  byCh: Record<string, [number, number]>
}

export const history = persisted<Attempt[]>('rasin-night:history:v1', [], (x): x is Attempt[] => Array.isArray(x))

export const addAttempt = (a: Attempt) => history.set(h => [...h, a].slice(-100))

// ───────── القضايا: حُلّت أو مفتوحة ─────────

export type CaseStatus = 'solved' | 'open'
export const caseStatus = persisted<Record<string, CaseStatus>>('rasin-night:cases:v1', {}, (x): x is Record<string, CaseStatus> =>
  isRecord(x) && Object.values(x).every(v => v === 'solved' || v === 'open'),
)

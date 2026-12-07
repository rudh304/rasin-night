// بيانات غرفة التحقيق: المحتوى المحلَّل وقت البناء، وبنك الأسئلة، وما يُشتق منهما.
import chapters from 'virtual:content'
import bank from '../../content/questions.json'
import { deriveCards, deriveCompareItems, deriveNight, deriveOrderPuzzles, sectionForPage } from './derive'
import type { Question } from './types'

export { chapters }
export const questions = bank as Question[]
export const cardsData = deriveCards(chapters)
export const compareItems = deriveCompareItems(chapters)
export const orderPuzzles = deriveOrderPuzzles(chapters)
export const night = deriveNight(chapters)

export const questionSource = (q: Question) => sectionForPage(chapters, q.ch, q.page)
export const chapterTitle = (n: number) => chapters.find(c => c.n === n)?.title ?? `الفصل ${n}`

// بيانات غرفة التحقيق: المحتوى المحلَّل وقت البناء، وبنك الأسئلة، وما يُشتق منهما.
import chapters from 'virtual:content'
import bank from '../../content/questions.json'
import { deriveCards, deriveCompareItems, deriveNight, deriveOrderPuzzles, sectionForPage } from './derive'
import { splitBank, type BankEntry, type Question } from './types'

export { chapters }
const split = splitBank(bank as BankEntry[])
/** الأسئلة المستقلة (أنواع الاختبار الأربعة) */
export const questions = split.questions
/** القضايا (التعديل 3) */
export const cases = split.cases
/** أجزاء القضايا أسئلةً تحمل قصتها: للباب و«أخطائي» */
export const caseParts = split.caseParts
/** كل سؤال يُجاب عنه في الموقع، بمعرّفه */
export const everyQuestion: Question[] = [...questions, ...caseParts]
export const cardsData = deriveCards(chapters)
export const compareItems = deriveCompareItems(chapters)
export const orderPuzzles = deriveOrderPuzzles(chapters)
export const night = deriveNight(chapters)
/** القسم الكامل بمعرّفه (لحبره وترقيم تسلسلاته) */
export const sectionById = new Map(chapters.flatMap(c => c.parts.flatMap(p => p.sections)).map(s => [s.id, s]))

export const questionSource = (q: Question) => sectionForPage(chapters, q.ch, q.page)
export const chapterTitle = (n: number) => chapters.find(c => c.n === n)?.title ?? `الفصل ${n}`

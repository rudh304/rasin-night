// «لقيتي خطأ؟» على مقاس جوال: آخر كل قسم، وتحت السؤال بعد إجابته (الباب وغرفة التحقيق)، وفي ☰.
// النص الجاهز، النسخ ثم X، وتعذر النسخ، وأن الورقة على body ولا تمس السؤال أو الاختبار.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/report.ts
import puppeteer, { type Page } from 'puppeteer-core'
import { parseAll } from '../content/parse'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
const has = (p: Page, sel: string) => p.evaluate(s => !!document.querySelector(s), sel)
async function until(p: Page, sel: string, ms = 8000) {
  const t = Date.now()
  while (Date.now() - t < ms) { if (await has(p, sel)) return true; await wait(40) }
  return false
}
const clickText = (p: Page, sel: string, t: string) => p.evaluate((s, t) => {
  const e = [...document.querySelectorAll<HTMLElement>(s)].find(x => x.textContent!.trim().startsWith(t))
  e?.click()
  return !!e
}, sel, t)
const chapters = parseAll()
const mobile = { viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' }
/** clipboard: ok | fail؛ وwindow.open يُسجَّل بدل أن يفتح */
const STUB = (clip: 'ok' | 'fail') => `window.__name = (f) => f; window.__opened = []; window.__copied = null;
  window.open = (...a) => { window.__opened.push(a); return null };
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => ${clip === 'ok' ? 'Promise.resolve(window.__copied = t)' : "Promise.reject(new Error('denied'))"} } });`

const sheet = (p: Page) => p.evaluate(() => {
  const d = document.querySelector<HTMLDialogElement>('dialog.report-sheet')
  if (!d) return null
  const r = d.getBoundingClientRect()
  return {
    open: d.open, onBody: d.parentElement === document.body, title: d.querySelector('.report-h')?.textContent,
    text: (d.querySelector('.report-text') as HTMLTextAreaElement).value, bottom: Math.round(r.bottom), top: Math.round(r.top),
    buttons: [...d.querySelectorAll('button')].map(b => b.textContent),
  }
})

async function newPage(clip: 'ok' | 'fail') {
  const p = await browser.newPage()
  p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
  await p.evaluateOnNewDocument(STUB(clip))
  await p.emulate(mobile)
  return p
}

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true })
try {
  // ───────── ١) آخر كل قسم في صفحات الفصول ─────────
  const p = await newPage('ok')
  const perChapter: Record<number, [number, number]> = {}
  for (const c of chapters) {
    await p.goto(`${URL}/ch/${c.n}`, { waitUntil: 'load' })
    await until(p, 'main.chapter')
    perChapter[c.n] = [
      await p.evaluate(() => document.querySelectorAll('main.chapter section[id] .report-btn').length),
      c.parts.flatMap(x => x.sections).length,
    ]
  }
  out.sectionsHaveButton = Object.values(perChapter).every(([a, b]) => a === b)
  out.perChapter = perChapter
  await p.goto(`${URL}/ch/2`, { waitUntil: 'load' })
  await until(p, 'main.chapter')
  const s0 = chapters.find(c => c.n === 2)!.parts[0].sections[0]
  await p.evaluate(id => (document.querySelector(`section[id="${id}"] .report-btn`) as HTMLElement).click(), s0.id)
  await wait(400)
  const sec: Record<string, unknown> = { sheet: await sheet(p), expected: `ليلة في رَصين · الفصل 2 · ${s0.title}` }
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/rp-section.png` })
  await clickText(p, '.report-sheet .btn', 'انسخي')
  await wait(300)
  sec.copied = await p.evaluate(() => (window as unknown as { __copied: string }).__copied)
  sec.opened = await p.evaluate(() => (window as unknown as { __opened: unknown[] }).__opened)
  sec.note = await p.evaluate(() => document.querySelector('.report-note')?.textContent)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/rp-copied.png` })
  await clickText(p, '.report-sheet button', 'إغلاق')
  await wait(200)
  sec.closed = !(await has(p, 'dialog.report-sheet'))
  sec.hScroll = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  sec.btnSize = await p.evaluate(() => { const b = document.querySelector('.report-btn')!.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)] })
  out.section = sec
  await p.close()

  // تعذر النسخ: النص يبقى ظاهرًا ومحددًا، ولا تنبيه نسخ
  const f = await newPage('fail')
  await f.goto(`${URL}/ch/3`, { waitUntil: 'load' })
  await until(f, 'main.chapter')
  await f.evaluate(() => (document.querySelector('main.chapter section[id] .report-btn') as HTMLElement).click())
  await wait(300)
  await clickText(f, '.report-sheet .btn', 'انسخي')
  await wait(300)
  out.copyFails = await f.evaluate(() => {
    const t = document.querySelector<HTMLTextAreaElement>('.report-text')
    return {
      stillOpen: !!document.querySelector('dialog.report-sheet[open]'), visible: !!t && t.getBoundingClientRect().height > 30,
      selected: document.activeElement === t && t!.selectionEnd - t!.selectionStart === t!.value.length,
      note: !!document.querySelector('.report-note'), opened: (window as unknown as { __opened: unknown[] }).__opened.length,
    }
  })
  await f.close()

  // ───────── ٢) سؤال الباب: بعد الإجابة، والسؤال لا يضيع ─────────
  const d = await newPage('ok')
  await d.goto(URL + '/404', { waitUntil: 'load' })
  await d.evaluate(() => {
    localStorage.setItem('rasin-night:doors:v1', '[1,2]')
    sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({
      introSeen: true, arrived: true, phone: true, pos: null, focus: false, sound: false, card: true, focusSkip: false, omMet: true, mizlajMet: true,
      papers: [3], evidence: [], doors: [1, 2], door: {}, scenes: [3], gates: [3], caught: false, gradName: '', finished: false, light: false, weak3d: false,
    }))
  })
  await d.goto(URL + '/story/3', { waitUntil: 'load' })
  await until(d, '.story-chapter')
  await d.click('.sc-top .sc-quiz')
  await until(d, '.term-paper .q-text')
  const door: Record<string, unknown> = { beforeAnswer: await has(d, '.term .report-btn') }
  const q = await d.evaluate(() => document.querySelector('.term-paper .q-text')!.textContent)
  // إجابة أي خيار (أو تحقق للترتيب والتوصيل)
  await d.evaluate(() => {
    const o = document.querySelector<HTMLElement>('.term-paper .opt')
    if (o) return o.click()
    document.querySelectorAll<HTMLElement>('.pool-btn').forEach(b => b.click())
    // التوصيل: كل يسار ثم أي يمين
    const cols = document.querySelectorAll('.term-paper .match-col')
    if (cols.length) [...cols[0].querySelectorAll<HTMLElement>('.m-btn')].forEach(l => { l.click(); cols[1].querySelector<HTMLElement>('.m-btn:not(.linked)')?.click() })
    ;[...document.querySelectorAll<HTMLElement>('.term-paper .btn')].find(b => b.textContent!.startsWith('تحقّقي'))?.click()
  })
  await wait(300)
  const state0 = await d.evaluate(() => ({ leds: [...document.querySelectorAll('.term .leds u')].map(u => u.className).join(','), step: document.querySelector('.term .scr span:last-child')?.textContent }))
  await d.click('.term .report-btn')
  await wait(400)
  door.sheet = await sheet(d)
  door.question = q
  door.aboveQuiz = await d.evaluate(() => { const r = document.querySelector('.report-card')!.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return !!el?.closest('.report-sheet') })
  if (SHOTS) await d.screenshot({ path: `${SHOTS}/rp-door.png` })
  await d.keyboard.press('Escape')
  await wait(300)
  const state1 = await d.evaluate(() => ({ leds: [...document.querySelectorAll('.term .leds u')].map(u => u.className).join(','), step: document.querySelector('.term .scr span:last-child')?.textContent }))
  door.afterEsc = { sheetGone: !(await has(d, 'dialog.report-sheet')), quizOpen: await has(d, 'dialog.modal-term[open]'), sameState: JSON.stringify(state0) === JSON.stringify(state1) }
  await d.click('.term .report-btn'); await wait(300)
  await clickText(d, '.report-sheet button', 'إغلاق'); await wait(300)
  const state2 = await d.evaluate(() => ({ leds: [...document.querySelectorAll('.term .leds u')].map(u => u.className).join(','), step: document.querySelector('.term .scr span:last-child')?.textContent }))
  door.afterClose = { quizOpen: await has(d, 'dialog.modal-term[open]'), sameState: JSON.stringify(state0) === JSON.stringify(state2) }
  // ☰ في الفصل
  await clickText(d, '.term .btn', 'انسحبي'); await wait(300)
  await d.click('.sc-top .w-dot'); await wait(300)
  await clickText(d, '.w-menu .w-mi', 'لقيتي خطأ')
  await wait(400)
  door.menu = await sheet(d)
  door.menuClosed = !(await has(d, '.w-menu'))
  out.door = door
  await d.close()

  // ───────── ٣) غرفة التحقيق: تدريب، بعد الإجابة ─────────
  const l = await newPage('ok')
  await l.goto(URL + '/lab/quiz', { waitUntil: 'load' })
  await until(l, '.mode-btn')
  await clickText(l, '.mode-btn', 'تدريب')
  await l.evaluate(() => [...document.querySelectorAll<HTMLElement>('.btn-torch')].pop()!.click())
  await until(l, '.q-text')
  const lab: Record<string, unknown> = { beforeAnswer: await has(l, '.report-btn') }
  await l.evaluate(() => {
    const o = document.querySelector<HTMLElement>('.opt')
    if (o) return o.click()
    document.querySelectorAll<HTMLElement>('.pool-btn').forEach(b => b.click())
    const cols = document.querySelectorAll('.match-col')
    if (cols.length) [...cols[0].querySelectorAll<HTMLElement>('.m-btn')].forEach(l => { l.click(); cols[1].querySelector<HTMLElement>('.m-btn:not(.linked)')?.click() })
    ;[...document.querySelectorAll<HTMLElement>('.btn')].find(b => b.textContent!.startsWith('تحقّقي'))?.click()
  })
  await wait(300)
  const lq = await l.evaluate(() => document.querySelector('.q-text')!.textContent)
  await l.click('.feedback .report-btn')
  await wait(400)
  lab.sheet = await sheet(l)
  lab.question = lq
  await clickText(l, '.report-sheet button', 'إغلاق'); await wait(300)
  lab.answerKept = await has(l, '.feedback')
  out.lab = lab
  await l.close()
} finally {
  await browser.close()
}
console.log(JSON.stringify(out, null, 1))

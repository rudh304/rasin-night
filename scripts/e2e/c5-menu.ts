// CHANGES-5 §9–10: ☰ بكل بنودها من الفصل 2 ومن غرفة التحقيق، و«دليل المهمة»، وكتم الصوت في الجوال.
import puppeteer, { type Page } from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c5'
const W = Number(process.argv[3] ?? 360), H = Number(process.argv[4] ?? 640)
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
await p.emulate({ viewport: { width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(() => {
  localStorage.setItem('rasin-night:doors:v1', JSON.stringify([1]))
  sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({ introSeen: true, arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, gates: [2, 8], scenes: [2], papers: [2], doors: [1], evidence: [], door: {}, sound: false }))
})
const item = (p: Page, t: string) => p.evaluate(t => { const el = [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith(t)); el?.click(); return !!el }, t)
const menu = async (tag: string) => {
  await p.click('.w-dot'); await wait(300)
  const items = await p.evaluate(() => [...document.querySelectorAll('.w-mi')].map(x => x.firstChild?.textContent?.trim() || x.textContent?.trim()))
  console.log(tag, items.join(' | '))
  const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  if (over) console.log('horizontal overflow!')
  await p.screenshot({ path: `${OUT}/menu-${tag}-${W}.png` })
}
const closeAll = async () => { await p.keyboard.press('Escape'); await wait(250) }
await p.goto('http://localhost:5199/story/2', { waitUntil: 'load' })
await p.waitForSelector('.w-dot'); await wait(500)
await menu('ch2')
for (const [t, n] of [['دفتر الأدلة', 'notebook'], ['تقدمي', 'progress'], ['المصعد', 'lift'], ['درج المفقودات', 'drawer']] as const) {
  if (!(await item(p, t))) console.log('missing', t)
  await wait(400); await p.screenshot({ path: `${OUT}/sheet-${n}-${W}.png` }); await closeAll()
  await p.click('.w-dot'); await wait(250)
}
await item(p, 'دليل المهمة'); await wait(1200)
await p.screenshot({ path: `${OUT}/mission-path-${W}.png` })
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.ph-tabs button')][1]?.click()); await wait(300)
await p.screenshot({ path: `${OUT}/mission-people-${W}.png` })
await p.click('.ph-back'); await wait(400)
await p.screenshot({ path: `${OUT}/phone-home-${W}.png` })
await p.click('.ph-close'); await wait(500)
await p.goto('http://localhost:5199/lab', { waitUntil: 'load' })
await p.waitForSelector('.w-dot'); await wait(500)
await menu('lab')
await b.close()

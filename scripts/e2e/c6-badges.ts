// CHANGES-6 §5: دوائر التطبيقات على الشاشة الرئيسية من ☰ في الفصل 2.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c6'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const p = await b.newPage()
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(() => {
  localStorage.clear()
  localStorage.setItem('rasin-night:doors:v1', '[1]')
  localStorage.setItem('rasin-night:phone:v2', JSON.stringify({ sosi: [], alarm: false, checks: {}, read: ['mail:0', 'note:1', 'cal'] }))
  localStorage.setItem('rasin-night:story:v3', JSON.stringify({ introSeen: true, sound: false, arrived: true, phone: true, tray: 2, hall: true, card: true, omMet: true, mizlajMet: true, gates: [2], scenes: [2], papers: [1], evidence: [], doors: [1], door: {} }))
})
await p.goto('http://localhost:5199/story/2', { waitUntil: 'load' })
await p.waitForSelector('.w-dot'); await wait(600)
await p.click('.w-dot'); await wait(300)
await p.screenshot({ path: `${OUT}/menu-dot-360.png` })
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('الجوال'))?.click())
await wait(5200)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ph-unlock')?.click()); await wait(700)
console.log(await p.evaluate(() => [...document.querySelectorAll('.ph-apps li')].map(l => (l.querySelector('span:last-child')?.textContent ?? '') + ':' + (l.querySelector('.ph-badge')?.textContent ?? '-')).join(' ')))
await p.screenshot({ path: `${OUT}/phone-badges-360.png` })
await b.close()

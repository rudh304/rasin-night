// CHANGES-5 §1: الجوال من ☰ في الفصل 2 يظهر كاملًا فوق الصفحة، والتذكير بلا تداخل.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c5'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(() => {
  localStorage.setItem('rasin-night:doors:v1', JSON.stringify([1]))
  sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({ introSeen: true, arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, gates: [2], scenes: [2], papers: [2], doors: [1], evidence: [], door: {}, sound: false }))
})
await p.goto('http://localhost:5199/story/2', { waitUntil: 'load' })
await p.waitForSelector('.w-dot'); await wait(600)
await p.click('.w-dot'); await wait(300)
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('الجوال'))?.click())
await wait(900)
const box = await p.evaluate(() => { const r = document.querySelector('.ph-device')?.getBoundingClientRect(); return r && [r.top, r.bottom, innerHeight] })
console.log('device', box)
await p.screenshot({ path: `${OUT}/1-ch2-phone.png` })
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.ph-notice button')].find(x => x.textContent?.includes('تذكير'))?.click())
await p.click('.ph-unlock').catch(() => {}); await wait(400)
await b.close()

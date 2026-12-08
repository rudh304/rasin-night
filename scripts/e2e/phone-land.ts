// الجوال أفقيًا (CHANGES-4 §6): شاشة القفل والمحادثة بلا قص ولا زر خارج الشاشة.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/real'
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
await p.emulate({ viewport: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true, isLandscape: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
const st = { introSeen: true, arrived: true, phone: true, pos: null, card: true, omMet: true, evidence: [], papers: [], doors: [], door: {}, scenes: [], sound: false }
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(s => { localStorage.clear(); localStorage.setItem('rasin-night:story:v1', JSON.stringify(s)) }, st)
await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
await p.waitForSelector('.world3d.ready', { timeout: 90000 })
await p.click('.w-dot')
await new Promise(r => setTimeout(r, 400))
await p.click('.w-mi')
await new Promise(r => setTimeout(r, 1200))
await p.screenshot({ path: `${OUT}/844x390-lock.png` })
console.log(await p.evaluate(() => { const e = document.querySelector('.ph-unlock')!; const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [r.x, r.y, r.width, r.height, top?.className] }))
await p.click('.ph-unlock')
await new Promise(r => setTimeout(r, 600))
await p.screenshot({ path: `${OUT}/844x390-home.png` })
await b.close()

// CHANGES-7 على مقاس جوال: الزيارة تبدأ من أمام البوابة حتى لمن وصلت من قبل، ونص التحميل، وبطاقة «محققة» من يد أم ورق.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c7'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
type R = { __rasin: { where: () => number[]; place: (x: number, z: number, yaw: number) => void } }
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
// زائرة سابقة: وصلت الاستقبال وفتحت بابين، وآخر موضع لها في الردهة
await p.evaluate(() => {
  localStorage.clear()
  localStorage.setItem('rasin-night:doors:v1', '[1,2]')
  localStorage.setItem('rasin-night:story:v3', JSON.stringify({ introSeen: true, sound: false, lastCh: 3, arrived: true, phone: true, tray: 2, hall: true, card: true, omMet: true, mizlajMet: true, pos: [43.6, 33.6, -1.57], papers: [1], evidence: [], door: {}, scenes: [2, 3], gates: [2, 3], doors: [1, 2] }))
})
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
console.log('شاشة البداية بعد التحديث:', !!(await p.$('.start')))
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.start button')].find(x => x.textContent === 'دخول رَصين')?.click())
await p.waitForSelector('.world-loading, .loading', { timeout: 10000 }).catch(() => null)
console.log('نص التحميل:', await p.evaluate(() => document.querySelector('.world-loading, .loading')?.textContent))
await p.screenshot({ path: `${OUT}/loading-360.png` })
await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(1200)
console.log('المسار:', await p.evaluate(() => location.pathname), 'الموضع:', await p.evaluate(() => (window as unknown as R).__rasin.where()))
await wait(3500)
console.log('التعليمة:', await p.evaluate(() => document.querySelector('.w-guide.on')?.textContent))
await p.screenshot({ path: `${OUT}/returning-gate-360.png` })
await p.click('.w-dot'); await wait(300)
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('المصعد'))?.click()); await wait(400)
console.log('المصعد:', await p.evaluate(() => [...document.querySelectorAll('.lift-row')].map(x => x.textContent).slice(0, 4).join(' | ')))
await p.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a.lift-row')].find(x => x.getAttribute('href') === '/story/2')?.click()); await wait(1500)
console.log('الفصل 2 من المصعد:', await p.evaluate(() => location.pathname), 'باب الردهة يُعاد؟', !!(await p.$('.hall')), 'باب الفصل:', await p.evaluate(() => document.querySelector('.sc-door-p')?.textContent))

// زائرة جديدة: البطاقة من يد أم ورق «محققة»
await p.evaluate(() => {
  localStorage.clear()
  localStorage.setItem('rasin-night:story:v3', JSON.stringify({ introSeen: true, sound: false, phone: true, tray: 2, papers: [], evidence: [], door: {}, scenes: [], gates: [], doors: [] }))
})
await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(800)
await p.evaluate(() => (window as unknown as R).__rasin.place(44.3, 32.9, -Math.PI / 2))
await p.keyboard.down('KeyA'); await wait(300); await p.keyboard.up('KeyA')
for (let i = 0; i < 6 && !(await p.$('.w-gift')); i++) { await wait(700); await p.evaluate(() => document.querySelector<HTMLElement>('.w-sub button')?.click()) }
await wait(300)
console.log('البطاقة من أم ورق:', await p.evaluate(() => document.querySelector('.w-gift text')?.textContent))
await p.screenshot({ path: `${OUT}/card-gift-360.png` })
await wait(2500)
await p.click('.w-dot'); await wait(300)
console.log('البطاقة في ☰:', await p.evaluate(() => document.querySelector('.w-mi-card text')?.textContent))
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.w-mi-card')?.click()); await wait(400)
console.log('عرض البطاقة:', await p.evaluate(() => [document.querySelector('.card-view text')?.textContent, document.querySelector('.card-view-rank')?.textContent].join(' / ')))
await p.screenshot({ path: `${OUT}/card-view-360.png` })
await b.close()

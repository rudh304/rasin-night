// CHANGES-5 §9 و§12: ☰ من الاستقبال ثلاثي الأبعاد، قبل استلام البطاقة وبعده: البنود، والجوال، و«أقرب دليل» يوجّه النظر.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c5'
const W = Number(process.argv[3] ?? 360), H = Number(process.argv[4] ?? 640)
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
await p.emulate({ viewport: { width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
for (const card of [false, true]) {
  await p.evaluate(c => {
    localStorage.removeItem('rasin-night:doors:v1')
    sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({ introSeen: true, arrived: c, phone: true, card: c, omMet: c, mizlajMet: c, pos: c ? [43.6, 33.6, -1.57] : [43, 55, 0], evidence: [], papers: [], doors: [], door: {}, scenes: [], gates: [], sound: false }))
  }, card)
  await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
  await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(1500)
  await p.click('.w-dot'); await wait(300)
  const items = await p.evaluate(() => [...document.querySelectorAll('.w-mi')].map(x => (x.textContent ?? '').trim() + ((x as HTMLButtonElement).disabled ? ' [خافت]' : '')))
  console.log(card ? 'بعد البطاقة:' : 'قبل البطاقة:', items.join(' | '))
  await p.screenshot({ path: `${OUT}/rec-menu-${card ? 'card' : 'nocard'}-${W}.png` })
  if (card) {
    const before = await p.evaluate(() => (window as unknown as { __rasin: { where: () => number[] } }).__rasin.where())
    await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('أقرب دليل'))?.click())
    await wait(1500)
    const after = await p.evaluate(() => (window as unknown as { __rasin: { where: () => number[] } }).__rasin.where())
    console.log('أقرب دليل: الموضع نفسه', before[0] === after[0] && before[1] === after[1], 'والالتفات تغير', before[2] !== after[2])
    await p.screenshot({ path: `${OUT}/rec-nearest-${W}.png` })
  } else {
    await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent === 'الجوال')?.click())
    await wait(1200)
    const box = await p.evaluate(() => { const r = document.querySelector('.ph-device')?.getBoundingClientRect(); return r && [Math.round(r.top), Math.round(r.bottom), innerHeight] })
    console.log('الجوال من ☰ في الاستقبال:', box)
    await p.screenshot({ path: `${OUT}/rec-phone-${W}.png` })
  }
}
await b.close()

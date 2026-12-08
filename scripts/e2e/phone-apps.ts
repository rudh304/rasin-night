// تطبيقات الجوال (CHANGES-4 §11) على 360×640: كل تطبيق يُفتح وتعمل خياراته، بلا قص.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/real'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
const st = { introSeen: true, arrived: true, phone: true, pos: null, card: true, omMet: true, evidence: [], papers: [], doors: [], door: {}, scenes: [], sound: false }
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(s => { localStorage.clear(); localStorage.setItem('rasin-night:story:v1', JSON.stringify(s)) }, st)
await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
await p.waitForSelector('.world3d.ready', { timeout: 90000 })
await p.click('.w-dot'); await wait(300)
await p.click('.w-mi'); await wait(900)
await p.click('.ph-unlock'); await wait(400)
const app = async (name: string) => {
  const ok = await p.evaluate(n => { const el = [...document.querySelectorAll<HTMLButtonElement>('.ph-apps button')].find(x => x.textContent?.includes(n)); el?.click(); return !!el }, name)
  if (!ok) console.log('no app', name)
  await wait(500)
}
const back = async () => { await p.click('.ph-back'); await wait(300) }
const shot = (n: string) => p.screenshot({ path: `${OUT}/apps-${n}.png` })
await app('المحادثات')
for (let i = 0; i < 3; i++) { await p.click('.ph-replies button'); await wait(300) }
await wait(2600); await shot('1-sosi'); await back()
await app('التقويم'); await shot('2-cal'); await back()
await app('المنبّه'); await p.click('.ph-switch'); await wait(300); await shot('3-alarm'); await back()
await app('الملاحظات')
await p.evaluate(() => { [...document.querySelectorAll<HTMLButtonElement>('.ph-list button')].find(x => x.textContent?.includes('مهم'))?.click() }); await wait(300)
await p.click('.ph-checks input'); await wait(300); await shot('4-note'); await back(); await back()
await app('البريد')
await p.click('.ph-list button'); await wait(300)
await p.evaluate(() => { [...document.querySelectorAll<HTMLButtonElement>('.ph-btn')].find(x => x.textContent === 'رد')?.click() }); await wait(300)
await shot('5-mail')
await b.close()

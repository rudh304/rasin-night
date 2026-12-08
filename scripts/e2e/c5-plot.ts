// CHANGES-5 §5: «نظرة على الحبكة» من شاشة البدء حتى «دخول رَصين»، بلا نقر، والتقدم المحفوظ كما هو.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c5'
const W = Number(process.argv[3] ?? 360), H = Number(process.argv[4] ?? 640)
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
await p.emulate({ viewport: { width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('rasin-night:doors:v1', '[1,2]'); localStorage.setItem('rasin-night:done:v1', '["s-1.1"]') })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
const before = await p.evaluate(() => JSON.stringify(localStorage))
await p.waitForSelector('.start-plot'); await p.screenshot({ path: `${OUT}/plot-0-start-${W}.png` })
await p.click('.start-plot')
const t0 = Date.now()
const seen = new Set<string>()
while (Date.now() - t0 < 120000) {
  const cls = await p.evaluate(() => document.querySelector('.plot')?.className ?? '')
  const shot = cls.split(' ').find(c => c.startsWith('shot-')) ?? '?'
  if (shot !== '?' && !seen.has(shot)) { seen.add(shot); console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', shot); await wait(shot === 'shot-phone' ? 6000 : 1500); await p.screenshot({ path: `${OUT}/plot-${seen.size}-${shot}-${W}.png` }) }
  if (shot === 'shot-end') break
  await wait(500)
}
const after = await p.evaluate(() => JSON.stringify(localStorage))
console.log('progress unchanged:', before === after)
await p.screenshot({ path: `${OUT}/plot-end-${W}.png` })
await b.close()

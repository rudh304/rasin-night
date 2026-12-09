// CHANGES-6 §6: البوابة مغلقة أمام الجوال قبل الرسالة، ومفتوحة بعدها.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c6'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
for (const phone of [false, true]) {
  await p.evaluate(ph => { localStorage.clear(); localStorage.setItem('rasin-night:story:v3', JSON.stringify({ introSeen: true, sound: false, phone: ph, papers: [], evidence: [], door: {}, scenes: [], gates: [], doors: [], pos: [43, 62.5, 0] })) }, phone)
  await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
  await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(phone ? 2600 : 900)
  await p.screenshot({ path: `${OUT}/gate-${phone ? 'open' : 'shut'}-360.png` })
}
await b.close()

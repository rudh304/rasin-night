// قارئ الاستقبال من البداية دون أي حفظ: البوابة، الصينية، أم ورق، مِزلاج، ثم الأسئلة.
import puppeteer from 'puppeteer-core'
import { RIDDLE } from '../../src/story/script'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
type R = { __rasin: { place: (x: number, z: number, yaw: number, pitch?: number) => void; screenOf: (id: string) => [number, number] | null; focus: () => string | null } }
const place = (x: number, z: number, yaw: number, pitch = 0) => p.evaluate((a, b2, c, d) => (window as unknown as R).__rasin.place(a, b2, c, d), x, z, yaw, pitch)
const tapHot = async (id: string) => {
  const s = await p.evaluate(i => (window as unknown as R).__rasin.screenOf(i), id)
  if (!s) return console.log('لا يظهر:', id)
  await p.touchscreen.tap(s[0], s[1])
}
const doors = process.argv[2] ?? '[]'
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(d => { localStorage.clear(); localStorage.setItem('rasin-night:doors:v1', d) }, doors)
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.waitForSelector('.start button')
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.start button')].find(x => x.textContent === 'دخول رَصين')?.click())
await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(800)
// تخطي البداية من ☰
await p.click('.w-dot'); await wait(300)
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('تخطي البداية'))?.click()); await wait(1000)
for (let i = 0; i < 12; i++) { await wait(700); await p.evaluate(() => (document.querySelector<HTMLElement>('.w-sub button') ?? document.querySelector<HTMLElement>('.w-gift'))?.click()) }
await wait(1500)
// مِزلاج: طرقتان
await place(34.6, 32.4, Math.PI / 2); await wait(600)
await tapHot('mizlaj'); await wait(900); await tapHot('mizlaj'); await wait(900)
for (let i = 0; i < 4; i++) { await wait(700); await p.evaluate(() => document.querySelector<HTMLElement>('.w-sub button')?.click()) }
await wait(1500)
await place(33.9, 32.7, Math.PI / 2); await wait(800)
console.log('focus', await p.evaluate(() => (window as unknown as R).__rasin.focus()))
await tapHot('reader'); await wait(1000)
console.log('القارئ:', await p.evaluate(() => ({ path: location.pathname, dialog: document.querySelector('dialog[open]')?.getAttribute('aria-label'), q: document.querySelector('.term-paper .q-text')?.textContent, sub: document.querySelector('.w-sub button')?.getAttribute('aria-label') })))
await p.screenshot({ path: 'preview/c8/reader-' + (doors === '[]' ? 'new' : 'opened') + '-360.png' })
// الإجابة الصحيحة لكل سؤال (أول خيار في البيانات)، ثم «فتح الباب»
for (let i = 0; i < RIDDLE.size; i++) {
  const q = await p.evaluate(() => document.querySelector('.term-paper .q-text')?.textContent ?? '')
  const right = RIDDLE.questions.find(x => x.q === q)!.options[0]
  await p.evaluate(r => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .opt')].find(x => x.textContent?.startsWith(r))?.click(), right)
  await wait(250)
  await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.term .row .btn-torch')].pop()?.click())
  await wait(250)
}
console.log('النتيجة:', await p.evaluate(() => document.querySelector('.term-h')?.textContent))
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.term .btn-torch')?.click())
for (let i = 0; i < 4; i++) { await wait(700); await p.evaluate(() => document.querySelector<HTMLElement>('.w-sub button')?.click()) }
await wait(2500)
console.log('بعد الفتح:', await p.evaluate(() => ({ path: location.pathname, hall: !!document.querySelector('.hall'), doors: localStorage.getItem('rasin-night:doors:v1') })))
await b.close()

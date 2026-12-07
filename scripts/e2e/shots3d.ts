// لقطات رَصين ثلاثي الأبعاد بمقاس جوال من كل محطة.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/shots3d.ts <مجلد اللقطات>
import puppeteer, { type Page } from 'puppeteer-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const OUT = process.argv[2] ?? '.'
const URL0 = 'http://localhost:4180'
const BASE = {
  introSeen: true, arrived: false, phone: false, pos: null, focus: false, sound: false, card: false, focusSkip: false, omMet: false, mizlajMet: false,
  papers: [], evidence: [], doors: [], door: {}, scenes: [], caught: false, gradName: '', finished: false, light: false, weak3d: false,
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

async function station(page: Page, name: string, state: object, opts: { place?: [number, number, number, number?]; wait?: number; then?: (p: Page) => Promise<void> } = {}) {
  await page.goto(`${URL0}/`, { waitUntil: 'load' })
  await page.evaluate(s => { localStorage.clear(); localStorage.setItem('rasin-night:story:v1', JSON.stringify(s)) }, { ...BASE, ...state })
  await page.goto(`${URL0}/story/1`, { waitUntil: 'load' })
  await wait(2500)
  if (opts.place) await page.evaluate(`window.__rasin.place(${opts.place.join(',')})`)
  await wait(opts.wait ?? 900)
  if (opts.then) await opts.then(page)
  const calls = await page.evaluate('window.__rasin ? window.__rasin.calls() : -1')
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log(name, 'drawCalls', calls)
}

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
  await page.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  const only = process.env.ONLY?.split(',')
  const run = async (name: string, ...a: Parameters<typeof station> extends [Page, string, ...infer R] ? R : never) => {
    if (!only || only.includes(name)) await station(page, name, ...a)
  }
  await run('01-gate', {}, { wait: 300 })
  await run('02-gate-after', {}, { wait: 2600 })
  await run('03-plaza', {}, { place: [43, 55, 0] })
  await run('04-facade', {}, { place: [46, 50, 0.25, 0.12] })
  await run('05-vestibule', { pos: [43, 42.5, 0] }, { place: [43, 42.6, 0] })
  await run('06-security', { pos: [43, 39.3, 0] }, { place: [43, 39.4, -0.75, -0.45] })
  await run('07-phone', { pos: [43, 39.3, 0] }, {
    place: [43.25, 38.95, -0.62, -0.7],
    // نقرة حقيقية على موضع الجوال في الشاشة (اختبار اللمس نفسه)
    then: async p => {
      const at = (await p.evaluate("window.__rasin.screenOf('phone')")) as [number, number]
      await p.touchscreen.tap(Math.round(at[0]), Math.round(at[1]))
      await wait(5200)
    },
  })
  await run('08-om-printing', { arrived: true, phone: true, pos: [43, 34.6, 0] }, { wait: 2200 })
  await run('09-lobby-north', { arrived: true, phone: true, card: true, omMet: true, pos: [43, 35.2, 0] }, { place: [41, 35.4, 0] })
  await run('10-lobby-west', { arrived: true, phone: true, card: true, omMet: true, pos: [36, 33, 0] }, { place: [36.5, 33.2, 1.45, -0.05] })
  await run('11-lobby-east', { arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, pos: [41, 33, 0] }, { place: [41, 32.4, -1.5, -0.08] })
  await page.setViewport({ width: 740, height: 360, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await run('12-landscape', { arrived: true, phone: true, card: true, omMet: true, pos: [41, 35, 0] }, { place: [41, 35.3, 0.35] })
} finally {
  await browser.close()
}

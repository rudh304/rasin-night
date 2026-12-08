// المداخل على مقاس جوال: من باب الاستقبال (ثلاثي الأبعاد) إلى مدخل كل فصل ثم محتواه، حتى الختام.
// الأسئلة نفسها مغطاة في الاختبارات؛ هنا يُحفظ الباب مفتوحًا ثم يُنقر كما تنقره المستخدمة.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/entrances.ts
import puppeteer, { type Page } from 'puppeteer-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
// الزيارة في sessionStorage، والأبواب المفتوحة وحدها في localStorage
const KEY = 'rasin-night:story:v2'
const DOORS = 'rasin-night:doors:v1'
const base = {
  introSeen: true, arrived: true, phone: true, pos: null, focus: false, sound: false, card: true, focusSkip: false, omMet: true, mizlajMet: true,
  papers: [], evidence: [], door: {}, scenes: [2, 3, 4, 5, 6, 7], caught: false, gradName: '', finished: false, light: false, weak3d: false,
}
const setState = (p: Page, s: Record<string, unknown> & { doors?: number[] }) => p.evaluate((k, d, v) => { sessionStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(d, JSON.stringify(v.doors ?? [])) }, KEY, DOORS, s)
const getState = (p: Page) => p.evaluate((k, d) => ({ ...JSON.parse(sessionStorage.getItem(k) || '{}'), doors: JSON.parse(localStorage.getItem(d) || '[]') }), KEY, DOORS)
const has = (p: Page, sel: string) => p.evaluate(s => !!document.querySelector(s), sel)
async function until(p: Page, sel: string, ms = 15000) {
  const t = Date.now()
  while (Date.now() - t < ms) { if (await has(p, sel)) return Date.now() - t; await wait(50) }
  return -1
}
/** وسط الباب على الشاشة: الكاميرا تنظر إليه مباشرة عند البدء */
async function tapDoor(p: Page) {
  const vp = p.viewport()!
  await p.touchscreen.tap(Math.round(vp.width / 2), Math.round(vp.height * 0.55))
}

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  const p = await browser.newPage()
  p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
  await p.evaluateOnNewDocument('window.__name = (f) => f')
  await p.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  await p.goto(URL + '/', { waitUntil: 'load' })

  // ١) الاستقبال: الباب مفتوح، تقف أمامه وتنقره
  await setState(p, { ...base, doors: [1], gates: [] })
  await p.goto(URL + '/story/1', { waitUntil: 'load' })
  await until(p, '.world3d.ready', 30000)
  await p.evaluate(() => (window as unknown as { __rasin: { place: (x: number, z: number, y: number) => void } }).__rasin.place(34.2, 34.0, Math.PI / 2))
  await wait(600)
  const at = await p.evaluate(() => (window as unknown as { __rasin: { screenOf: (id: string) => [number, number] | null } }).__rasin.screenOf('door'))
  if (at) await p.touchscreen.tap(Math.round(at[0]), Math.round(at[1]))
  await wait(800)
  out.fromLobby = { path: await p.evaluate(() => location.pathname), entrance: await until(p, '.entrance.ready', 15000) >= 0 }

  // ٢) كل فصل: المدخل، نقرة الباب، المحتوى في أقل من 3 ثوانٍ؛ ثم الباب مفتوحًا إلى التالي
  for (let ch = 2; ch <= 7; ch++) {
    const r: Record<string, unknown> = {}
    r.path = await p.evaluate(() => location.pathname)
    r.ready = await until(p, '.entrance.ready', 15000)
    r.cta = await p.evaluate(() => document.querySelector('.ent-cta')?.textContent)
    r.hScroll = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    await wait(400)
    if (SHOTS && (ch === 2 || ch === 5)) await p.screenshot({ path: `${SHOTS}/ent-${ch}-door.png` })
    const t0 = Date.now()
    await tapDoor(p)
    if (SHOTS && ch === 2) { await wait(1100); await p.screenshot({ path: `${SHOTS}/ent-${ch}-open.png` }) }
    // الفصل الرابع: نقرة ثانية تتخطى
    if (ch === 4) { await wait(800); await p.touchscreen.tap(180, 300) }
    r.toContent = (await until(p, '.story-chapter', 5000)) >= 0 ? Date.now() - t0 : -1
    r.gates = (await getState(p)).gates
    // الباب: 4 من 5 محفوظة، ثم نقرة الباب المفتوح كما تنقره
    const st = await getState(p)
    await setState(p, { ...st, doors: [...new Set([...st.doors, ch])] })
    await p.reload({ waitUntil: 'load' })
    r.backDirect = (await until(p, '.story-chapter', 4000)) >= 0 && !(await has(p, '.entrance'))
    await until(p, '.sc-door .btn', 4000)
    await p.evaluate(() => (document.querySelector('.sc-door .btn') as HTMLElement)?.click())
    await wait(700)
    out['ch' + ch] = r
  }
  out.end = { path: await p.evaluate(() => location.pathname), noEntrance: !(await has(p, '.entrance')) }

  // ٣) غرفة التحقيق: مدخل أول مرة، ثم مباشرة
  await p.goto(URL + '/lab', { waitUntil: 'load' })
  const lab: Record<string, unknown> = { entrance: (await until(p, '.entrance.ready', 15000)) >= 0 }
  await tapDoor(p)
  lab.toContent = (await until(p, '.lab-shell, main h1', 5000))
  await p.goto(URL + '/lab', { waitUntil: 'load' })
  await wait(1200)
  lab.again = await has(p, '.entrance')
  out.lab = lab

  // ٤) النسخة الخفيفة: بلا مداخل
  await setState(p, { ...base, light: true, doors: [1, 2], gates: [] })
  await p.goto(URL + '/story/3', { waitUntil: 'load' })
  await wait(1500)
  out.light = { entrance: await has(p, '.entrance'), content: await has(p, '.story-chapter') }

  // ٥) حركة أقل: الباب يدخل مباشرة
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await setState(p, { ...base, doors: [1, 2], gates: [] })
  await p.goto(URL + '/story/3', { waitUntil: 'load' })
  await until(p, '.entrance.ready', 15000)
  const t0 = Date.now()
  await tapDoor(p)
  out.reduced = (await until(p, '.story-chapter', 4000)) >= 0 ? Date.now() - t0 : -1
} finally {
  await browser.close()
}
console.log(JSON.stringify(out, null, 1))

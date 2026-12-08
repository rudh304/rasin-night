// الصوت وإشعارا الأذكار على مقاس جوال: audioSession = 'playback' داخل نقرة «ادخلي رَصين» قبل AudioContext،
// والترتيب (الصلاة على النبي ﷺ أولًا ثم «رقم مجهول» بعد 3 ثوانٍ)، والأذكار واضحة لا تخفت ولا تُقص ولا تفتح شيئًا، ولا تغطي البجعة.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/adhkar.ts
import puppeteer, { type Page } from 'puppeteer-core'
import { PHONE } from '../../src/story/script'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
const has = (p: Page, sel: string) => p.evaluate(s => !!document.querySelector(s), sel)
async function until(p: Page, sel: string, ms = 8000) {
  const t = Date.now()
  while (Date.now() - t < ms) { if (await has(p, sel)) return Date.now() - t; await wait(40) }
  return -1
}
const BASE = {
  introSeen: true, arrived: false, phone: false, pos: null, focus: false, sound: true, card: false, focusSkip: false, omMet: false, mizlajMet: false,
  papers: [], evidence: [], doors: [], door: {}, scenes: [], gates: [], caught: false, gradName: '', finished: false, light: false, weak3d: false,
}
/** جلسة صوت مثل Safari: تسجّل متى ضُبطت ومتى أُنشئ AudioContext */
const SESSION = `(() => { const log = window.__audio = []; let type = 'auto';
  Object.defineProperty(navigator, 'audioSession', { value: { get type() { return type }, set type(v) { type = v; log.push('session:' + v) } }, configurable: true });
  const AC = window.AudioContext; window.AudioContext = class extends AC { constructor(...a) { super(...a); log.push('context') } } })()`

/** الإشعارات الآن: المفتاح من نصها، والشفافية، وهل فيها زر، وهل قُص النص */
const notices = (p: Page) => p.evaluate(() => [...document.querySelectorAll('.ph-lock .ph-notice')].map(li => ({
  app: li.querySelector('.ph-n-head span')?.textContent,
  body: li.querySelector('.ph-n-body')?.textContent?.slice(0, 18),
  opacity: getComputedStyle(li).opacity,
  button: !!li.querySelector(':scope > button'),
  clipped: [...li.querySelectorAll('.ph-n-body')].some(b => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1),
})))

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  // ───────── ١) الصوت ─────────
  const s = await browser.newPage()
  await s.evaluateOnNewDocument('window.__name = (f) => f')
  await s.evaluateOnNewDocument(SESSION)
  await s.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' })
  await s.goto(URL + '/', { waitUntil: 'load' })
  await until(s, '.start')
  const startButtons = await s.evaluate(() => [...document.querySelectorAll('.start button')].map(b => b.textContent))
  await s.evaluate(() => [...document.querySelectorAll<HTMLElement>('.start .btn')].find(b => b.textContent!.startsWith('ادخلي'))!.click())
  await wait(500)
  out.sound = {
    startButtons,
    order: await s.evaluate(() => (window as unknown as { __audio: string[] }).__audio),
    soundOn: await s.evaluate(() => JSON.parse(sessionStorage.getItem('rasin-night:story:v2')!).sound),
    path: await s.evaluate(() => location.pathname),
  }
  await s.close()
  // بلا audioSession (غير مدعوم): لا خطأ
  const n = await browser.newPage()
  const errs: string[] = []
  n.on('pageerror', e => errs.push(String(e)))
  await n.goto(URL + '/', { waitUntil: 'load' })
  await until(n, '.start')
  await n.evaluate(() => [...document.querySelectorAll<HTMLElement>('.start .btn')].find(b => b.textContent!.startsWith('ادخلي'))!.click())
  await wait(500)
  out.noSessionErrors = errs
  await n.close()

  // ───────── ٢) شاشة القفل الأولى، على 740 و640 ─────────
  for (const h of [740, 640]) {
    const p = await browser.newPage()
    p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
    await p.evaluateOnNewDocument('window.__name = (f) => f')
    await p.emulate({ viewport: { width: 360, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' })
    await p.goto(URL + '/404', { waitUntil: 'load' })
    await p.evaluate(s => sessionStorage.setItem('rasin-night:story:v2', JSON.stringify(s)), BASE)
    await p.goto(URL + '/story/1', { waitUntil: 'load' })
    await until(p, '.world3d.ready', 30000)
    await p.evaluate(() => (window as unknown as { __rasin: { place: (x: number, z: number, y: number) => void } }).__rasin.place(44.3, 39.2, -Math.PI / 2))
    await until(p, '.ph-layer.up', 5000)
    const t0 = Date.now()
    await wait(1200)
    const r: Record<string, unknown> = { early: await notices(p) }
    const unk = await until(p, '.ph-notice.hot', 5000)
    r.unknownAfterMs = unk >= 0 ? Date.now() - t0 + 1200 : -1
    await wait(1000)
    r.later = await notices(p)
    // الأذكار لا تفتح شيئًا
    await p.evaluate(() => (document.querySelector('.ph-notice.keep .ph-n-static') as HTMLElement)?.click())
    await wait(300)
    r.staysOnLock = await has(p, '.ph-lock')
    // الأذكار كاملة داخل القائمة المرئية (لا يقصها التمرير ولا التلاشي)
    r.adhkarFullyVisible = await p.evaluate(() => {
      const list = document.querySelector('.ph-notices')!.getBoundingClientRect()
      return [...document.querySelectorAll('.ph-notice.keep')].every(li => li.getBoundingClientRect().bottom <= list.bottom - list.height * 0.05)
    })
    // البجعة: لا يغطيها شيء
    r.swanClear = await p.evaluate(() => {
      const list = document.querySelector('.ph-notices')!.getBoundingClientRect()
      const swan = document.querySelector('.ph-lock .ph-swan svg')!.getBoundingClientRect()
      return { listBottom: Math.round(list.bottom), swanTop: Math.round(swan.top), clear: list.bottom <= swan.top + 1 }
    })
    // نبض المجهول ومؤقته يبدآن معه: تُفتح الرسالة بعد نحو 8 ثوانٍ من نزوله
    const t1 = Date.now()
    const chat = await until(p, '.ph-thread', 11000)
    r.autoOpenAfterUnknownMs = chat >= 0 ? Date.now() - t1 + 1300 : -1
    if (SHOTS) {
      await p.goto(URL + '/404', { waitUntil: 'load' })
      await p.evaluate(s => sessionStorage.setItem('rasin-night:story:v2', JSON.stringify(s)), BASE)
      await p.goto(URL + '/story/1', { waitUntil: 'load' })
      await until(p, '.world3d.ready', 30000)
      await p.evaluate(() => (window as unknown as { __rasin: { place: (x: number, z: number, y: number) => void } }).__rasin.place(44.3, 39.2, -Math.PI / 2))
      await until(p, '.ph-layer.up', 5000)
      await wait(1500)
      await p.screenshot({ path: `${SHOTS}/ad-${h}-first.png` })
      await until(p, '.ph-notice.hot', 5000)
      await wait(900)
      await p.screenshot({ path: `${SHOTS}/ad-${h}-unknown.png` })
    }
    out['lock' + h] = r
    await p.close()
  }
  out.texts = { app: PHONE.adhkarApp, salawat: PHONE.salawat, maghfira: PHONE.maghfira }
} finally {
  await browser.close()
}
console.log(JSON.stringify(out, null, 1))

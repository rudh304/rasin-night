// إصلاحات تجربة الآيفون على مقاس جوال: الجوال في التفتيش (رنة واحدة، يرتفع وحده، الإرشاد أول مرة، يطير إلى ☰)،
// الأصوات أثناء المشي، القائمة ☰ في الفصول على body، وأن ختام X لا يظهر بعد باب الفصل الأول.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/iphone-fixes.ts
import puppeteer, { type Page } from 'puppeteer-core'
import bank from '../../content/questions.json'
import { splitBank, type BankEntry } from '../../src/lab/types'
import { PHONE } from '../../src/story/script'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const split = splitBank(bank as BankEntry[])
const BANK = [...split.questions, ...split.caseParts]
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
const has = (p: Page, sel: string) => p.evaluate(s => !!document.querySelector(s), sel)
async function until(p: Page, sel: string, ms = 8000) {
  const t = Date.now()
  while (Date.now() - t < ms) { if (await has(p, sel)) return Date.now() - t; await wait(40) }
  return -1
}
const clickText = (p: Page, sel: string, t: string) => p.evaluate((s, t) => {
  const e = [...document.querySelectorAll<HTMLElement>(s)].find(x => x.textContent!.trim().startsWith(t))
  e?.click()
  return !!e
}, sel, t)
const mobile = { viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' }
const BASE = {
  introSeen: true, arrived: false, phone: false, pos: null, focus: false, sound: true, card: false, focusSkip: false, omMet: false, mizlajMet: false,
  papers: [], evidence: [], doors: [], door: {}, scenes: [], gates: [], caught: false, gradName: '', finished: false, light: false, weak3d: false,
}
/** كل نغمة تُعزف (التردد ووقتها) */
const TONES = `window.__tones = []; if (!window.__toneHook) { window.__toneHook = 1; const _s = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (v, t) { if (v > 60 && v < 5000) window.__tones.push([Math.round(v), Math.round(performance.now())]); return _s.call(this, v, t) } }`
const tones = (p: Page) => p.evaluate(() => (window as unknown as { __tones: [number, number][] }).__tones)
const place = (p: Page, x: number, z: number, yaw: number) => p.evaluate((x, z, yaw) => (window as unknown as { __rasin: { place: (x: number, z: number, y: number) => void } }).__rasin.place(x, z, yaw), x, z, yaw)

async function open(p: Page, path: string, state: object, doors: number[] = []) {
  await p.goto(URL + '/404', { waitUntil: 'load' })
  await p.evaluate((s, d) => { sessionStorage.setItem('rasin-night:story:v2', JSON.stringify(s)); localStorage.setItem('rasin-night:doors:v1', JSON.stringify(d)) }, state, doors)
  await p.goto(URL + path, { waitUntil: 'load' })
}

async function answerAll(p: Page) {
  for (let k = 0; k < 5; k++) {
    await until(p, '.term-paper .q-text', 4000)
    await p.evaluate(async BANK => {
      const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
      const d = document
      const byText = (sel: string, t: string) => [...d.querySelectorAll<HTMLElement>(sel)].find(e => e.textContent!.trim().startsWith(t))
      const qt = d.querySelector('.term-paper .q-text')?.textContent, st = d.querySelector('.term-paper .q-story')?.textContent
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q: any = (BANK as any[]).find(x => x.q === qt && (!st || x.story === st))
      if (q.type === 'mcq' || q.type === 'tf') {
        const want = q.type === 'mcq' ? q.options[q.answer] : q.answer ? 'صح' : 'خطأ'
        ;[...d.querySelectorAll<HTMLElement>('.term-paper .opt')].find(o => o.textContent!.startsWith(want))!.click()
      } else if (q.type === 'order') {
        for (const it of q.items) { [...d.querySelectorAll<HTMLElement>('.pool-btn')].find(b => b.textContent === it)!.click(); await sleep(30) }
        byText('.term-paper .btn', 'تحقّقي')!.click()
      } else {
        const col = (i: number) => [...d.querySelectorAll('.match-col')[i].querySelectorAll<HTMLElement>('.m-btn')]
        for (const [a, b] of q.pairs) { col(0).find(x => x.textContent!.includes(a))!.click(); await sleep(30); col(1).find(x => x.textContent!.trim().endsWith(b) && !x.classList.contains('linked'))!.click(); await sleep(30) }
        byText('.term-paper .btn', 'تحقّقي')!.click()
      }
      await sleep(150)
    }, BANK)
    await clickText(p, '.term .btn', k < 4 ? 'التالي' : 'النتيجة')
    await wait(200)
  }
}

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] })
try {
  // ───────── ١ و٢) الجوال في التفتيش، والمشي ─────────
  const p = await browser.newPage()
  p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
  await p.evaluateOnNewDocument('window.__name = (f) => f')
  await p.evaluateOnNewDocument(TONES)
  await p.emulate(mobile)
  await open(p, '/story/1', BASE)
  await until(p, '.world3d.ready', 30000)
  const vp = p.viewport()!
  await p.touchscreen.tap(vp.width / 2, vp.height / 2) // أول لمسة تشغّل الصوت
  await wait(500)
  const a: Record<string, unknown> = {}
  // المشي: لا نغمة
  const n0 = (await tones(p)).length
  await p.keyboard.down('KeyW'); await wait(3000); await p.keyboard.up('KeyW')
  a.walkTones = (await tones(p)).slice(n0)
  // لا وصول إلى الاستقبال قبل الجوال: تقف عند أم ورق مباشرة
  await place(p, 43.6, 33.6, -Math.PI / 2)
  await p.keyboard.down('KeyW'); await wait(400); await p.keyboard.up('KeyW')
  await wait(1200)
  a.arrivedBeforePhone = (await p.evaluate(() => JSON.parse(sessionStorage.getItem('rasin-night:story:v2')!).arrived))
  // الجوال: كان في الردهة فاتصل؛ نعيد التجربة من التفتيش في جلسة نظيفة
  await open(p, '/story/1', BASE)
  await until(p, '.world3d.ready', 30000)
  await p.touchscreen.tap(vp.width / 2, vp.height / 2)
  await wait(400)
  await p.evaluate(() => { (window as unknown as { __tones: unknown[] }).__tones = [] })
  const t0 = Date.now()
  await place(p, 44.3, 39.2, -Math.PI / 2)
  a.area = await p.evaluate(() => (window as unknown as { __rasin: { area: () => string } }).__rasin.area())
  const up = await until(p, '.ph-layer.up', 5000)
  a.raisedAfterMs = up >= 0 ? Date.now() - t0 : -1
  a.onBody = await p.evaluate(() => document.querySelector('.ph-layer')?.parentElement === document.body)
  a.dimmed = await p.evaluate(() => getComputedStyle(document.querySelector('.ph-layer.first')!).backgroundColor)
  a.closeBeforeOpen = await has(p, '.ph-close')
  await until(p, '.ph-hint', 6000)
  a.hint = await p.evaluate(() => document.querySelector('.ph-notice.hot .ph-hint')?.textContent)
  a.othersDim = await p.evaluate(() => [...document.querySelectorAll('.ph-lock.guided .ph-notice:not(.hot)')].map(e => getComputedStyle(e).opacity))
  a.menuOverPhone = await p.evaluate(() => document.querySelector('.w-dot.over-phone')?.parentElement === document.body)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ip-lock.png` })
  // لا نقر: تُفتح الرسالة وحدها بعد 8 ثوانٍ
  const t1 = Date.now()
  const chat = await until(p, '.ph-thread', 11000)
  a.autoOpenMs = chat >= 0 ? Date.now() - t1 : -1
  a.closeAfterOpen = await has(p, '.ph-close')
  // تنتهي الرسائل: التذكير ينبض، ثم «أكملي إلى الاستقبال»
  await until(p, '.ph-notice.hot .ph-go', 20000)
  a.reminderGuided = await p.evaluate(() => document.querySelector('.ph-lock.guided .ph-notice.hot .ph-n-head')?.textContent)
  a.goBtn = await p.evaluate(() => document.querySelector('.ph-go')?.textContent)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ip-reminder.png` })
  a.rings = (await tones(p)).filter(([f]) => f === 880).length
  await p.click('.ph-go')
  await wait(250)
  a.flying = await has(p, '.ph-layer.flying')
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ip-fly.png` })
  await wait(700)
  a.closed = !(await has(p, '.ph-layer'))
  a.tip = await p.evaluate(() => document.querySelector('.w-dot-tip')?.textContent)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ip-tip.png` })
  a.phoneSaved = await p.evaluate(() => JSON.parse(sessionStorage.getItem('rasin-night:story:v2')!).phone)
  out.phone = a

  // نقرة قبل الثانيتين تفتحه فورًا، و«تخطي» في ☰ فوق الجوال
  await open(p, '/story/1', BASE)
  await until(p, '.world3d.ready', 30000)
  await place(p, 44.3, 39.2, -Math.PI / 2)
  await wait(500)
  const at = await p.evaluate(() => (window as unknown as { __rasin: { screenOf: (id: string) => [number, number] | null } }).__rasin.screenOf('phone'))
  const t2 = Date.now()
  if (at) await p.touchscreen.tap(Math.round(at[0]), Math.round(at[1]))
  const quick = await until(p, '.ph-layer', 3000)
  const b: Record<string, unknown> = { tapOpenMs: quick >= 0 ? Date.now() - t2 : -1 }
  await p.click('.w-dot.over-phone')
  await wait(300)
  b.menuOnBody = await p.evaluate(() => document.querySelector('.w-menu')?.parentElement === document.body)
  b.skip = await clickText(p, '.w-menu .w-mi', 'تخط')
  await wait(500)
  b.afterSkip = { phone: await has(p, '.ph-layer'), arrived: await p.evaluate(() => JSON.parse(sessionStorage.getItem('rasin-night:story:v2')!).arrived) }
  out.tapAndSkip = b
  await p.close()

  // ───────── ٤) ☰ في الفصول: على body، تملأ الشاشة وتُمرَّر ─────────
  const m = await browser.newPage()
  await m.evaluateOnNewDocument('window.__name = (f) => f')
  await m.emulate({ ...mobile, viewport: { ...mobile.viewport, height: 560 } })
  await open(m, '/story/3', { ...BASE, arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, scenes: [3], papers: [3], gates: [3] }, [1, 2])
  await until(m, '.story-chapter', 8000)
  await m.click('.sc-top .w-dot')
  await wait(300)
  out.chapterMenu = await m.evaluate(() => {
    const menu = document.querySelector('.w-menu')!, card = document.querySelector<HTMLElement>('.w-menu-card')!
    const r = menu.getBoundingClientRect()
    const before = card.scrollTop
    card.scrollTop = 400
    return {
      onBody: menu.parentElement === document.body,
      full: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      items: [...card.querySelectorAll('.w-mi')].map(e => e.textContent!.trim().split(/\d|[٠-٩]/)[0]),
      scrolls: card.scrollHeight > card.clientHeight && card.scrollTop > before,
    }
  })
  if (SHOTS) { await m.evaluate(() => { document.querySelector('.w-menu-card')!.scrollTop = 0 }); await m.screenshot({ path: `${SHOTS}/ip-menu.png` }) }
  // المصعد من القائمة: نافذة على body
  await clickText(m, '.w-menu .w-mi', 'المصعد')
  await wait(300)
  out.liftOnBody = await m.evaluate(() => document.querySelector('dialog.modal')?.parentElement === document.body)
  await m.close()

  // ───────── ٥) باب الفصل الأول: إلى مدخل الفصل الثاني، لا ختام X ─────────
  const d = await browser.newPage()
  await d.evaluateOnNewDocument('window.__name = (f) => f')
  await d.emulate(mobile)
  await open(d, '/story/1', { ...BASE, arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, papers: [1] })
  await until(d, '.world3d.ready', 30000)
  await d.click('.w-dot')
  await wait(200)
  await d.click('.w-mi-card')
  await until(d, '.term-paper', 8000)
  await answerAll(d)
  await clickText(d, '.term .btn', 'افتحي الباب')
  const t3 = Date.now()
  let sawEpilogue = false
  while (Date.now() - t3 < 9000) {
    if (await has(d, '.ep-lock, .ep-post')) sawEpilogue = true
    if ((await d.evaluate(() => location.pathname)) === '/story/2') break
    await wait(100)
  }
  out.door1 = { path: await d.evaluate(() => location.pathname), entrance: (await until(d, '.entrance', 8000)) >= 0, sawEpilogue: sawEpilogue || (await has(d, '.ep-lock, .ep-post')) }
  // الختام نفسه يحتاج باب الفصل السابع
  await d.goto(URL + '/story/end', { waitUntil: 'load' })
  await wait(800)
  out.endWithout7 = { path: await d.evaluate(() => location.pathname), epilogue: await has(d, '.ep-lock') }
  await d.close()
  out.texts = { here: PHONE.here, openMessage: PHONE.openMessage, toReception: PHONE.toReception }
} finally {
  await browser.close()
}
console.log(JSON.stringify(out, null, 1))

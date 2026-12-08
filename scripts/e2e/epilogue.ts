// ختام رغد على مقاس جوال: من باب مِزلاج إلى قفل الفجر، والبجعة إلى صورة الحساب، والمنشور، ثم «إغلاق».
// ومع «تقليل الحركة»، ومع صورة لا تُحمَّل.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/epilogue.ts
import puppeteer, { type Page } from 'puppeteer-core'
import { EPILOGUE, X_URL } from '../../src/story/script'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
const has = (p: Page, sel: string) => p.evaluate(s => !!document.querySelector(s), sel)
async function until(p: Page, sel: string, ms = 8000) {
  const t = Date.now()
  while (Date.now() - t < ms) { if (await has(p, sel)) return true; await wait(50) }
  return false
}
const clickText = (p: Page, sel: string, t: string) => p.evaluate((s, t) => {
  const e = [...document.querySelectorAll<HTMLElement>(s)].find(x => x.textContent!.trim().startsWith(t))
  e?.click()
  return !!e
}, sel, t)
/** ورقة أم ورق: لمسة تكملها، والثانية تقطعها */
async function tear(p: Page) {
  await until(p, '.ending-paper')
  await p.click('.ending-paper'); await wait(120); await p.click('.ending-paper').catch(() => {}); await wait(600)
}

async function toEpilogue(p: Page) {
  await p.goto(URL + '/', { waitUntil: 'load' })
  await p.evaluate(() => {
    localStorage.setItem('rasin-night:doors:v1', '[1,2,3,4,5,6,7]')
    sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({
      introSeen: true, arrived: true, phone: true, pos: null, focus: false, sound: false, card: true, focusSkip: false, omMet: true, mizlajMet: true,
      papers: [1, 2, 3, 4, 5, 6, 7], evidence: [], doors: [1, 2, 3, 4, 5, 6, 7], door: {}, scenes: [2, 3, 4, 5, 6], gates: [2, 3, 4, 5, 6, 7], caught: false, gradName: '', finished: false, light: false, weak3d: false,
    }))
  })
  await p.goto(URL + '/story/end', { waitUntil: 'load' })
  await tear(p)
  await until(p, '.catch-shadow'); await p.click('.catch-shadow'); await wait(300)
  await clickText(p, '.catch .btn', 'التالي'); await wait(300)
  await tear(p)
  await until(p, '#gname'); await p.type('#gname', 'سارة'); await clickText(p, '.grad .btn', 'التالي'); await wait(300)
  await clickText(p, '.raghad .btn', 'اخرجي'); await wait(300)
  await p.click('.exit'); await wait(300)
  await p.click('.exit'); await wait(300)
}

const mobile = { viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' }
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true })
try {
  // ١) الحركة كاملة
  const p = await browser.newPage()
  p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
  await p.evaluateOnNewDocument('window.__name = (f) => f')
  await p.emulate(mobile)
  await toEpilogue(p)
  const r: Record<string, unknown> = {}
  r.risen = await until(p, '.ph-layer.up .ep-lock', 3000)
  await wait(1400)
  r.lock = await p.evaluate(() => ({
    time: document.querySelector('.ep-lock .ph-time')?.textContent,
    notices: document.querySelectorAll('.ep-lock .ph-notice').length,
    head: document.querySelector('.ep-lock .ph-n-head')?.textContent,
    body: document.querySelector('.ep-lock .ph-n-body')?.textContent,
    avatar: (document.querySelector('.ep-lock img.ep-avatar') as HTMLImageElement | null)?.naturalWidth ?? 0,
    swan: !!document.querySelector('.ep-lock .ph-swan svg'),
  }))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ep-lock.png` })
  await p.click('.ep-notice button')
  await wait(250)
  r.flying = await has(p, '.ep-fly')
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ep-fly.png` })
  const t0 = Date.now()
  while (Date.now() - t0 < 2000 && (await has(p, '.ep-fly'))) await wait(40)
  r.flyMs = Date.now() - t0 + 250
  r.avatarAtTop = await p.evaluate(() => {
    const a = document.querySelector('.ep-who')!.getBoundingClientRect(), post = document.querySelector('.ep-post')!.getBoundingClientRect()
    return a.top - post.top < 120 && Math.abs(a.width - a.height) < 1
  })
  await wait(1800)
  r.paced = await p.evaluate(() => document.querySelectorAll('.ep-p').length)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ep-post-mid.png` })
  await p.click('.ep-body')
  await wait(300)
  r.post = await p.evaluate(() => {
    const ps = [...document.querySelectorAll('.ep-p')].map(e => e.textContent)
    const last = document.querySelector('.ep-last')
    const x = document.querySelector<HTMLAnchorElement>('a.ep-x')
    const post = document.querySelector('.ep-post')!
    return {
      ps, lastColor: last && getComputedStyle(last).color,
      name: document.querySelector('.ep-names b')?.textContent, handle: document.querySelector('.ep-names span')?.textContent,
      handleDir: document.querySelector('.ep-names span')?.getAttribute('dir'),
      x: x && { text: x.textContent, href: x.href, target: x.target },
      avatarHref: document.querySelector<HTMLAnchorElement>('a.ep-who')?.href, nameHref: document.querySelector<HTMLAnchorElement>('a.ep-names')?.href,
      buttons: document.querySelectorAll('.ep-post a.ep-x, .ep-post button').length,
      scrolls: post.scrollHeight > post.clientHeight,
      hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      small: [...document.querySelectorAll('.ep-post a, .ep-post button')].filter(e => { const b = e.getBoundingClientRect(); return b.height < 44 }).map(e => e.className),
    }
  })
  const post = r.post as { ps: string[] }
  r.textExact = JSON.stringify(post.ps) === JSON.stringify([...EPILOGUE.paragraphs, EPILOGUE.last])
  if (SHOTS) {
    await p.evaluate(() => { const e = document.querySelector('.ep-post')!; e.scrollTop = e.scrollHeight })
    await wait(300)
    await p.screenshot({ path: `${SHOTS}/ep-post-end.png` })
  }
  await clickText(p, '.ep-close', EPILOGUE.close)
  await wait(500)
  r.done = await has(p, '.done') && !(await has(p, '.ph-layer'))
  r.finished = await p.evaluate(() => JSON.parse(sessionStorage.getItem('rasin-night:story:v2')!).finished)
  r.url = X_URL
  out.motion = r
  await p.close()

  // ٢) تقليل الحركة، وصورة لا تُحمَّل
  const q = await browser.newPage()
  q.on('pageerror', e => { out.pageerror2 = String(e).slice(0, 300) })
  await q.evaluateOnNewDocument('window.__name = (f) => f')
  await q.emulate(mobile)
  await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await q.setRequestInterception(true)
  q.on('request', req => (req.url().endsWith('/avatar.jpg') ? req.respond({ status: 404, body: '' }) : req.continue()))
  await toEpilogue(q)
  await until(q, '.ep-lock', 3000)
  await wait(300)
  const s: Record<string, unknown> = { fallbackLock: await has(q, '.ep-lock .ep-avatar-alt') }
  await q.click('.ep-notice button')
  await wait(100)
  s.noFly = !(await has(q, '.ep-fly'))
  s.fade = await has(q, '.ep-post.ep-fade')
  s.allAtOnce = await q.evaluate(() => document.querySelectorAll('.ep-p').length)
  s.fallbackPost = await q.evaluate(() => document.querySelector('.ep-who .ep-avatar-alt')?.textContent)
  if (SHOTS) await q.screenshot({ path: `${SHOTS}/ep-fallback.png` })
  out.reduced = s
} finally {
  await browser.close()
}
console.log(JSON.stringify(out, null, 1))

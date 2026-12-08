// فصول القصة 2–7 على مقاس جوال: المدخل، صفحة الفصل، الترجمة، القائمة، والباب بإجابات فعلية
// (إخفاق يعيد إلى القسم مع تلميح، ثم نجاح ينقل وحده إلى المدخل التالي) حتى الختام.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/story-pages.ts
import puppeteer, { type Page } from 'puppeteer-core'
import bank from '../../content/questions.json'
import { splitBank, type BankEntry } from '../../src/lab/types'
import { LOST_TITLE, MIZLAJ, OM } from '../../src/story/script'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const FAIL_FIRST = [2, 5]
const split = splitBank(bank as BankEntry[])
const BANK = [...split.questions, ...split.caseParts]
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
const KEY = 'rasin-night:story:v1'
const has = (p: Page, sel: string) => p.evaluate(s => !!document.querySelector(s), sel)
const path = (p: Page) => p.evaluate(() => location.pathname)
async function until(p: Page, sel: string, ms = 15000) {
  const t = Date.now()
  while (Date.now() - t < ms) { if (await has(p, sel)) return true; await wait(60) }
  return false
}
const clickText = (p: Page, sel: string, t: string) => p.evaluate((s, t) => {
  const e = [...document.querySelectorAll<HTMLElement>(s)].find(x => x.textContent!.trim().startsWith(t))
  e?.click()
  return !!e
}, sel, t)

/** يجيب أسئلة الباب الخمسة كلها صحيحة أو كلها خاطئة، ويعيد فصول الأسئلة */
async function answerDoor(p: Page, correct: boolean) {
  const chs: number[] = []
  for (let k = 0; k < 5; k++) {
    await until(p, '.term-paper .q-text', 4000)
    const ch = await p.evaluate(async (BANK, correct) => {
      const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
      const d = document
      const byText = (sel: string, t: string) => [...d.querySelectorAll<HTMLElement>(sel)].find(e => e.textContent!.trim().startsWith(t))
      const qt = d.querySelector('.term-paper .q-text')?.textContent
      const st = d.querySelector('.term-paper .q-story')?.textContent
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q: any = (BANK as any[]).find(x => x.q === qt && (!st || x.story === st))
      if (!q) throw new Error('q? ' + qt)
      const opts = () => [...d.querySelectorAll<HTMLElement>('.term-paper .opt')]
      if (q.type === 'mcq' || q.type === 'tf') {
        const want = q.type === 'mcq' ? q.options[q.answer] : q.answer ? 'صح' : 'خطأ'
        opts().find(o => (correct ? o.textContent!.startsWith(want) : !o.textContent!.startsWith(want)))!.click()
      } else if (q.type === 'order') {
        if (correct) for (const it of q.items) { [...d.querySelectorAll<HTMLElement>('.pool-btn')].find(b => b.textContent === it)!.click(); await sleep(30) }
        else [...d.querySelectorAll<HTMLElement>('.pool-btn')].forEach(b => b.click())
        await sleep(60)
        byText('.term-paper .btn', 'تحقّقي')!.click()
      } else if (q.type === 'match') {
        const col = (i: number) => [...d.querySelectorAll('.match-col')[i].querySelectorAll<HTMLElement>('.m-btn')]
        const pairs: [string, string][] = correct ? q.pairs : q.pairs.map((pp: [string, string], i: number) => [pp[0], q.pairs[(i + 1) % q.pairs.length][1]])
        for (const [a, b] of pairs) {
          col(0).find(x => x.textContent!.includes(a))!.click(); await sleep(30)
          col(1).find(x => x.textContent!.trim().endsWith(b) && !x.classList.contains('linked'))!.click(); await sleep(30)
        }
        byText('.term-paper .btn', 'تحقّقي')!.click()
      }
      await sleep(150)
      return q.ch as number
    }, BANK, correct)
    chs.push(ch)
    await clickText(p, '.term .btn', k < 4 ? 'التالي' : 'النتيجة')
    await wait(200)
  }
  return chs
}

/** نصوص الترجمة التي تظهر خلال مدة */
async function watchSubs(p: Page, ms: number) {
  const seen = new Set<string>()
  const t = Date.now()
  while (Date.now() - t < ms) {
    const s = await p.evaluate(() => document.querySelector('.w-sub.on-page button')?.getAttribute('aria-label'))
    if (s) seen.add(s)
    await wait(150)
  }
  return [...seen]
}

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  const p = await browser.newPage()
  p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
  // tsx يضيف __name للدوال المسماة داخل evaluate
  await p.evaluateOnNewDocument('window.__name = (f) => f')
  await p.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  await p.goto(URL + '/', { waitUntil: 'load' })
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify({
    introSeen: true, arrived: true, phone: true, pos: null, focus: false, sound: false, card: true, focusSkip: false, omMet: true, mizlajMet: true,
    papers: [1], evidence: [], doors: [1], door: {}, scenes: [], gates: [], caught: false, gradName: '', finished: false, light: false, weak3d: false,
  })), KEY)
  await p.goto(URL + '/story/2', { waitUntil: 'load' })

  for (let ch = 2; ch <= 7; ch++) {
    const r: Record<string, unknown> = { path: await path(p) }
    r.entrance = await until(p, '.entrance.ready', 15000)
    await wait(300)
    const vp = p.viewport()!
    await p.touchscreen.tap(vp.width / 2, Math.round(vp.height * 0.55))
    r.page = await until(p, '.story-chapter', 5000)
    r.noRoom2d = !(await has(p, '.story .hud'))
    r.doorCard = await has(p, '.sc-door')
    r.quizBtn = await has(p, '.sc-top .sc-quiz')
    r.hScroll = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    // الكلام: ترجمة فقط، لا ورق ولا طبقة
    r.subs = await watchSubs(p, 3500)
    if (SHOTS && ch === 2) await p.screenshot({ path: `${SHOTS}/sp-2-sub.png` })
    r.noPaper = !(await has(p, '.printout, .beat-layer, .note-paper'))
    if (SHOTS && ch === 2) await p.screenshot({ path: `${SHOTS}/sp-${ch}-top.png` })
    // القائمة
    await p.click('.sc-top .w-dot')
    await wait(200)
    const items = await p.evaluate(() => [...document.querySelectorAll('.w-menu .w-mi')].map(e => e.textContent!.trim()))
    r.menu = [OM.counter, LOST_TITLE, 'المصعد'].every(t => items.some(i => i.startsWith(t)))
    await clickText(p, '.w-menu .w-mi', LOST_TITLE)
    await wait(200)
    r.drawer = await has(p, '.modal-drawer .lost')
    await clickText(p, '.modal-drawer .btn', 'أغلقي')
    await wait(200)

    if (FAIL_FIRST.includes(ch)) {
      await p.click('.sc-top .sc-quiz')
      r.failChapters = await answerDoor(p, false)
      await clickText(p, '.term .btn', 'ارجعي')
      await wait(900)
      const f: Record<string, unknown> = {}
      f.stayed = (await path(p)) === `/story/${ch}`
      f.hint = await p.evaluate(() => document.querySelector('.sc-hint')?.textContent?.trim())
      f.scrolled = await p.evaluate(() => scrollY > 200)
      f.subs = await watchSubs(p, 16000)
      f.mizlajHint = f.subs && (f.subs as string[]).some(s => s.includes(MIZLAJ.hint('').slice(0, 8)))
      if (SHOTS && ch === 2) {
        await p.evaluate(() => document.querySelector('.sc-door')?.scrollIntoView({ block: 'center' }))
        await wait(300)
        await p.screenshot({ path: `${SHOTS}/sp-${ch}-hint.png` })
      }
      r.fail = f
    }

    // النجاح من زر آخر الصفحة
    await p.evaluate(() => document.querySelector('.sc-door')?.scrollIntoView({ block: 'center' }))
    await clickText(p, '.sc-door .btn', 'افتحي الباب')
    r.passChapters = await answerDoor(p, true)
    if (SHOTS && ch === 3) await p.screenshot({ path: `${SHOTS}/sp-${ch}-pass.png` })
    await clickText(p, '.term .btn', 'افتحي الباب')
    const t0 = Date.now()
    const want = ch < 7 ? `/story/${ch + 1}` : '/story/end'
    while (Date.now() - t0 < 15000 && (await path(p)) !== want) await wait(100)
    r.autoNext = (await path(p)) === want ? Date.now() - t0 : -1
    out['ch' + ch] = r
  }
  out.end = { path: await path(p), ending: await until(p, '.ending, main', 5000) }
  const st = await p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY)
  out.state = { doors: st.doors, gates: st.gates, papers: st.papers, scenes: st.scenes }

  // لوحة المطلوبين في الاستقبال
  if (SHOTS) {
    await p.goto(URL + '/story/1', { waitUntil: 'load' })
    await until(p, '.world3d.ready', 30000)
    await p.evaluate(() => (window as unknown as { __rasin: { place: (x: number, z: number, y: number, pi?: number) => void } }).__rasin.place(34.2, 32.0, 0, 0.12))
    await wait(1500)
    await p.screenshot({ path: `${SHOTS}/sp-wanted.png` })
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(out, null, 1))

// تفاعل ثلاثي الأبعاد بنقرات ومفاتيح حقيقية على مقاس جوال: المسار، الجوال، الردهة، الأدلة، القارئ، النسخة الخفيفة.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/flow3d.ts
import puppeteer, { type Page } from 'puppeteer-core'
import { INTRO, MIZLAJ, OM } from '../../src/story/script'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const out: Record<string, unknown> = {}
const state = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('rasin-night:story:v1') || '{}'))
const text = (p: Page, sel: string) => p.evaluate(s => document.querySelector(s)?.textContent?.trim() ?? null, sel)
const tapAt = async (p: Page, id: string) => {
  const at = (await p.evaluate(`window.__rasin.screenOf('${id}')`)) as [number, number] | null
  if (at) await p.touchscreen.tap(Math.round(at[0]), Math.round(at[1]))
  await wait(500)
}
/** يمر على الحوار: الورق يُكمل ثم يُقطع، والبطاقة تُسحب، وغير ذلك لمسة */
async function drain(p: Page, max = 12) {
  const said: string[] = []
  for (let k = 0; k < max; k++) {
    const kind = await p.evaluate(() => (document.querySelector('.printout') ? 'paper' : document.querySelector('.card-out') ? 'card' : document.querySelector('.beat-layer') ? 'other' : null))
    if (!kind) break
    if (kind === 'paper') {
      said.push((await text(p, '.printout .sr-only')) ?? '')
      await p.click('.printout'); await wait(80); await p.click('.printout').catch(() => {}); await wait(500)
    } else if (kind === 'card') { said.push('CARD'); await p.click('.card-out'); await wait(600) }
    else { said.push((await text(p, '.w-speech')) ?? '?'); await p.click('.catcher'); await wait(500) }
  }
  return said
}

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  const p = await browser.newPage()
  p.on('pageerror', e => { out.pageerror = String(e).slice(0, 300) })
  await p.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  await p.goto('http://localhost:4180/', { waitUntil: 'load' })
  await p.evaluate(() => localStorage.clear())
  await p.goto('http://localhost:4180/', { waitUntil: 'load' })
  await wait(800)
  // شاشة البدء ← ادخلي رَصين
  await p.evaluate(t => [...document.querySelectorAll<HTMLButtonElement>('.start-actions button')].find(b => b.textContent === t)?.click(), INTRO.enter)
  await wait(2000)
  out.gateTitle = (await text(p, '.w-title')) === INTRO.gate
  await wait(1500)
  out.canvas = !!(await p.$('.world-canvas'))
  out.gateGoal = (await text(p, '.w-goal')) === INTRO.goalGate
  // المشي بالمفاتيح عبر البوابة
  await p.keyboard.down('ArrowUp'); await wait(2500); await p.keyboard.up('ArrowUp'); await wait(1300)
  out.walkedThroughGate = ((await state(p)).pos?.[1] ?? 99) < 62
  await p.evaluate('window.__rasin.place(43, 45.2, 0)'); await wait(400)
  out.plazaGoal = await text(p, '.w-goal')
  // البهو العازل: يُغلق الباب الخارجي، ويُفتح الداخلي
  await p.evaluate('window.__rasin.place(43, 42.5, 0)'); await wait(2200)
  await p.keyboard.down('ArrowUp'); await wait(2400); await p.keyboard.up('ArrowUp'); await wait(1200)
  out.reachedSecurity = await p.evaluate('window.__rasin.area()')
  out.phoneGoal = (await text(p, '.w-goal')) === INTRO.goalPhone
  // لا دخول للردهة قبل الجوال
  await p.evaluate('window.__rasin.place(43, 37.2, 0)'); await wait(300)
  await p.keyboard.down('ArrowUp'); await wait(1800); await p.keyboard.up('ArrowUp'); await wait(1200)
  out.lobbyBlockedBeforePhone = (await p.evaluate('window.__rasin.area()')) === 'security'
  // الجوال: نقرة حقيقية عليه
  await p.evaluate('window.__rasin.place(43.25, 38.95, -0.62, -0.7)'); await wait(600)
  await tapAt(p, 'phone')
  out.phoneOpened = !!(await p.$('.phone-ui'))
  await p.evaluate(t => [...document.querySelectorAll<HTMLButtonElement>('.ip-actions button')].find(b => b.textContent === t)?.click(), INTRO.skip)
  await wait(1300)
  out.reminder = (await text(p, '.notice strong')) === INTRO.reminder
  await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.ip-actions button')].find(b => b.textContent?.startsWith('ضعي'))?.click())
  await wait(600)
  out.phoneInPocket = (await state(p)).phone === true && !!(await p.$('.w-phone'))
  // الآن تمر إلى الردهة مشيًا
  await p.evaluate('window.__rasin.place(43, 37.2, 0)'); await wait(300)
  await p.keyboard.down('ArrowUp'); await wait(2200); await p.keyboard.up('ArrowUp'); await wait(1500)
  out.arrived = (await state(p)).arrived === true
  // لقاء أم ورق الأول: طباعة حية، والبطاقة بلا سطر تحتها
  await wait(800)
  const omSaid = await drain(p)
  out.omMeeting = JSON.stringify(omSaid) === JSON.stringify([OM.first[0], OM.first[1], 'CARD', OM.afterCard, OM.startTomorrow])
  if (!out.omMeeting) out.omSaid = omSaid
  out.card = (await state(p)).card === true
  out.noCredit = !(await p.$('.card-credit'))
  // مِزلاج: طقتان
  await p.evaluate('window.__rasin.place(35.2, 32.4, 1.57)'); await wait(700)
  await tapAt(p, 'mizlaj'); out.knock1 = (await text(p, '.w-speech')) === MIZLAJ.knock1
  await tapAt(p, 'mizlaj')
  const miz = await drain(p)
  out.mizlajMeeting = JSON.stringify(miz) === JSON.stringify(MIZLAJ.first)
  if (!out.mizlajMeeting) out.mizSaid = miz
  out.mizlajMet = (await state(p)).mizlajMet === true
  await wait(800)
  // ورقة الغرفة: طرف الورقة يبقى حتى يُسحب
  await p.evaluate('window.__rasin.place(44.0, 31.4, -1.57)'); await wait(800)
  await tapAt(p, 'om')
  const paper = await drain(p)
  out.roomPaper = paper[0] === OM.rooms[0] && JSON.stringify((await state(p)).papers) === '[1]'
  if (!out.roomPaper) out.paperDbg = { paper, papers: (await state(p)).papers, omAt: await p.evaluate("window.__rasin.screenOf('om')"), bubble: await text(p, '.w-om-bubble') }
  // أقرب دليل ثم نقرة عليه
  await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-pill')].find(b => b.textContent === 'أقرب دليل')?.click())
  await wait(2500)
  const near = (await p.evaluate(`(() => { const ids = ['s-1.1','s-1.2','s-1.3','s-1.4','s-1.5','s-1.6','s-1.7','s-1.8','s-1.9','s-1.10']; const [x,z] = [window.__rasin.screenOf, 0]; return ids })()`)) as string[]
  let opened: string | null = null
  for (const id of near) {
    const at = (await p.evaluate(`window.__rasin.screenOf('${id}')`)) as [number, number]
    if (at[0] > 10 && at[0] < 350 && at[1] > 120 && at[1] < 600) { await tapAt(p, id); opened = await text(p, '.modal-paper h2'); if (opened) break }
  }
  out.evidenceOpened = opened
  if (opened) { await p.click('.modal-close'); await wait(400) }
  out.evidenceSaved = (await state(p)).evidence.length >= 1
  // القارئ: نقرة البطاقة قرب القارئ تفتح الأسئلة
  await p.evaluate('window.__rasin.place(33.6, 32.4, 1.57)'); await wait(700)
  await p.click('.w-card'); await wait(700)
  out.quizOpened = !!(await p.$('.modal-term'))
  if (out.quizOpened) { await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.term .btn')].find(b => b.textContent === 'انسحبي')?.click()); await wait(400) }
  // النسخة الخفيفة: التقدم نفسه
  const ev = (await state(p)).evidence.length
  await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-btn')].find(b => b.textContent === 'نسخة خفيفة')?.click())
  await wait(1500)
  out.light2D = !!(await p.$('.story .wall')) && !(await p.$('.world-canvas'))
  out.sameProgress = ((await text(p, '.counts span')) ?? '').includes(ev.toLocaleString('ar-SA'))
  out.back3D = !!(await p.$('.lift-btn'))
  console.log(JSON.stringify(out, null, 1))
} finally {
  await browser.close()
}

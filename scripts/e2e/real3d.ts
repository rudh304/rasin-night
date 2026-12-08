// لقطات الطابق الأرضي (CHANGES-4 §5) بمقاسات جوال، مع نقر حقيقي على الجوال والإشعارات.
// الاستعمال: npx vite --port 5199 ثم: npx tsx scripts/e2e/real3d.ts <مجلد> [360x640,390x844,430x932]
import { mkdirSync } from 'node:fs'
import puppeteer, { type Page } from 'puppeteer-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const OUT = process.argv[2] ?? 'preview/real'
const SIZES = (process.argv[3] ?? '390x844').split(',').map(s => s.split('x').map(Number) as [number, number])
const URL0 = 'http://localhost:5199'
const BASE = {
  introSeen: true, arrived: false, phone: false, pos: null, focus: false, sound: false, card: false, focusSkip: false, omMet: false, mizlajMet: false,
  papers: [], evidence: [], doors: [], door: {}, scenes: [], caught: false, gradName: '', finished: false, light: false, weak3d: false,
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
mkdirSync(OUT, { recursive: true })

async function open(page: Page, state: object, place?: [number, number, number, number?]) {
  await page.goto(`${URL0}/`, { waitUntil: 'load' })
  await page.evaluate(s => { localStorage.clear(); localStorage.setItem('rasin-night:story:v1', JSON.stringify(s)) }, { ...BASE, ...state })
  await page.goto(`${URL0}/story/1`, { waitUntil: 'load' })
  await page.waitForSelector('.world3d.ready', { timeout: 90000 })
  if (place) await page.evaluate(`window.__rasin.place(${place.join(',')})`)
  await wait(1200)
}
const shot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png` })

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  for (const [w, h] of SIZES) {
    const page = await browser.newPage()
    page.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
    await page.emulate({ viewport: { width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
    const tag = `${w}x${h}`
    // 1. أمام البوابة: التعليمة الأولى
    await open(page, {})
    await wait(3600)
    await shot(page, `${tag}-1-gate`)
    // 2. الفحص: الجوال يرن في الصينية
    await open(page, {}, [44.35, 39.45, -1.62, -0.6])
    await shot(page, `${tag}-2-ring`)
    // 3. نقرة حقيقية على الجوال: يرتفع، وشاشة القفل، وينزل «رقم مجهول»
    const at = (await page.evaluate("window.__rasin.screenOf('phone')")) as [number, number] | null
    if (at) await page.touchscreen.tap(Math.round(at[0]), Math.round(at[1]))
    await wait(1800)
    await shot(page, `${tag}-3-lock`)
    await page.click('.ph-notice.hot button')
    await wait(3500)
    await shot(page, `${tag}-4-chat`)
    await wait(5000)
    await shot(page, `${tag}-5-reminder`)
    // 4. الاستقبال: أم ورق تتكلم (ترجمة سينمائية)
    await open(page, { phone: true }, [44.2, 33.2, -1.45, -0.12])
    await page.evaluate('window.__rasin.place(43.9, 32.9, -1.5, -0.1)')
    await wait(300)
    await page.keyboard.press('KeyW')
    await wait(2500)
    await shot(page, `${tag}-6-om`)
    // 5. بعد البطاقة: أول دليل يلمع، والقائمة
    await open(page, { phone: true, arrived: true, card: true, omMet: true }, [40, 33.4, 0.9, 0])
    await shot(page, `${tag}-7-clue`)
    await page.click('.w-dot')
    await wait(500)
    await shot(page, `${tag}-8-menu`)
    // 6. الباب: مِزلاج نائم على القارئ
    await open(page, { phone: true, arrived: true, card: true, omMet: true, evidence: ['s-1.1'] }, [35.2, 32.6, 1.5707, -0.05])
    await shot(page, `${tag}-9-door`)
    // 7. الردهة من الفتحة: إنارة دافئة وأطراف مؤثثة ومركز فارغ
    await open(page, { phone: true, arrived: true, card: true, omMet: true, evidence: ['s-1.1', 's-1.2', 's-1.3'] }, [43, 35.3, 0.35, -0.08])
    await shot(page, `${tag}-10-lobby`)
    // 8. لوحة المطلوبين من موقفها، ولوحة الإرشاد من موقفها
    await open(page, { phone: true, arrived: true, card: true, omMet: true, evidence: ['s-1.1'] }, [34.2, 33.8, 0, 0.1])
    await shot(page, `${tag}-11-wanted`)
    await open(page, { phone: true, arrived: true, card: true, omMet: true }, [38.85, 31.2, Math.PI, 0.12])
    await shot(page, `${tag}-12-sign`)
    await page.close()
  }
} finally {
  await browser.close()
}

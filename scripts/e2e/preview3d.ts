// لقطات معاينة الأسلوب (preview3d.html) بمقاس جوال عمودي.
// الاستعمال: npx vite --port 5199 ثم: npx tsx scripts/e2e/preview3d.ts <مجلد> [gate,reception]
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const OUT = process.argv[2] ?? 'preview/style'
const shots = (process.argv[3] ?? 'gate,reception').split(',')
mkdirSync(OUT, { recursive: true })
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const page = await browser.newPage()
page.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.text().slice(0, 200)) })
await page.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
for (const s of shots) {
  await page.goto(`http://localhost:5199/preview3d.html?shot=${s}`, { waitUntil: 'load' })
  await page.waitForFunction('window.__ready === true', { timeout: 90000 })
  await new Promise(r => setTimeout(r, 1500))
  await page.screenshot({ path: `${OUT}/${s}.png` })
  console.log('✓', s)
}
await browser.close()

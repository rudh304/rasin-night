// اختبار مشي المعاينة: نقرة، ثم لقطة بعد 10 ث وأخرى عند الوصول. الاستعمال: npx tsx scripts/e2e/walk3d.ts <مجلد>
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e)))
await p.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/preview3d.html', { waitUntil: 'load' })
await p.waitForFunction('window.__ready === true', { timeout: 90000 })
const out = process.argv[2] ?? 'preview/walk'
await import('node:fs').then(f => f.mkdirSync(out, { recursive: true }))
await p.screenshot({ path: out + '/walk0.png' })
await p.touchscreen.tap(180, 400)
await new Promise(r => setTimeout(r, 10000))
await p.screenshot({ path: out + '/walk1.png' })
await new Promise(r => setTimeout(r, 22000))
await p.screenshot({ path: out + '/walk2.png' })
await b.close()

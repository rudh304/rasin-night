// صورة المشاركة (1200×630) وأيقونات الموقع، من مشهد شاشة البدء نفسه.
// الاستعمال: npx tsx scripts/og.tsx  (يكتب في public/)
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import puppeteer from 'puppeteer-core'
import { NightScene } from '../src/story/NightScene'

const scene = renderToStaticMarkup(<NightScene doors={[1, 2, 3]} align="xMidYMid" />)
const font = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@400;700&display=swap'
const og = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${font}">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#05080a;font-family:Alexandria,sans-serif}
svg{position:absolute;inset:0;width:1200px;height:630px}
.t{position:absolute;inset:auto 0 48px 0;text-align:center;color:#e6e9e4}
h1{margin:0;line-height:1.2;font-size:96px;font-weight:700;text-shadow:0 4px 30px #000}
p{margin:46px 0 0;font-size:30px;color:#cfd8d6;text-shadow:0 2px 14px #000}
.band{position:absolute;inset:auto 0 0 0;height:300px;background:linear-gradient(transparent,rgb(5 8 10 / .8) 60%,rgb(5 8 10 / .97))}</style></head>
<body>${scene}<div class="band"></div><div class="t"><h1>ليلة في رَصين</h1><p>أمن المعلومات وإدارة المخاطر</p></div></body></html>`
const icon = readFileSync('public/favicon.svg', 'utf8')
const iconPage = (n: number) => `<!doctype html><html><body style="margin:0;width:${n}px;height:${n}px;background:#0f1416">${icon.replace('<svg ', `<svg width="${n}" height="${n}" `)}</body></html>`

const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
try {
  const p = await b.newPage()
  await p.setViewport({ width: 1200, height: 630 })
  await p.setContent(og, { waitUntil: 'networkidle0' })
  await p.evaluate('document.fonts.ready')
  await p.screenshot({ path: 'public/og.png' })
  for (const [n, name] of [[180, 'apple-touch-icon.png'], [512, 'icon-512.png'], [192, 'icon-192.png']] as const) {
    await p.setViewport({ width: n, height: n })
    await p.setContent(iconPage(n))
    await p.screenshot({ path: `public/${name}` })
  }
} finally {
  await b.close()
}

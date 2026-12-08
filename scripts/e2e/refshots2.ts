// لقطات إضافية: لوحة الموقع العام، والنموذج مكبّرًا على الدور الأرضي
import puppeteer from 'puppeteer-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const clickText = (t: string) => page.evaluate((t) => {
  const el = [...document.querySelectorAll('button,[role=tab],a')].find(b => b.textContent?.includes(t)) as HTMLElement | undefined
  el?.click(); return !!el
}, t)
await page.goto(pathToFileURL(resolve('reference/rasin/plans.html')).href, { waitUntil: 'networkidle0' })
console.log('site tab', await clickText('الموقع العام'))
await new Promise(r => setTimeout(r, 600))
await page.screenshot({ path: 'preview/ref/plans-site.png', clip: { x: 400, y: 200, width: 1040, height: 800 } })
await page.goto(pathToFileURL(resolve('reference/rasin/model.html')).href, { waitUntil: 'networkidle0' })
console.log('ground', await clickText('أ'))
await new Promise(r => setTimeout(r, 600))
const svg = await page.$('#scene')
await svg!.screenshot({ path: 'preview/ref/model-ground.png' })
await browser.close()

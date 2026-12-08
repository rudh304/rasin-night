// لقطات صفحات مرجع رَصين المعماري (reference/rasin) للمقارنة بصور Blender
import puppeteer from 'puppeteer-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage()
for (const name of ['model', 'plans', 'security']) {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(pathToFileURL(resolve('reference/rasin', name + '.html')).href, { waitUntil: 'networkidle0' })
  await new Promise(r => setTimeout(r, 800))
  await page.screenshot({ path: `preview/ref/${name}.png`, fullPage: true })
}
await browser.close()

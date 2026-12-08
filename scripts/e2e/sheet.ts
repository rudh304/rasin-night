// لوحة مراجعة: تضع صور مجلد معاينة متجاورة في صورة واحدة (للنقد السريع)
import puppeteer from 'puppeteer-core'
import { readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dir = resolve(process.argv[2] ?? 'preview')
const out = process.argv[3] ?? resolve(dir, '_sheet.png')
const only = process.argv[4] ? new RegExp(process.argv[4]) : /./
const files = readdirSync(dir).filter(f => f.endsWith('.png') && !f.startsWith('_') && only.test(f)).sort()
const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;padding:6px;font:14px sans-serif;color:#ccc">${
  files.map(f => `<figure style="margin:0"><img src="${pathToFileURL(resolve(dir, f)).href}" style="height:${/_l(_|.)/.test(f) ? 300 : 520}px"><figcaption>${f}</figcaption></figure>`).join('')}</body>`
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--allow-file-access-from-files'] })
const p = await b.newPage()
await p.setViewport({ width: 1900, height: 1000 })
const tmp = resolve(dir, '_sheet.html')
writeFileSync(tmp, html)
await p.goto(pathToFileURL(tmp).href, { waitUntil: 'load' })
await p.screenshot({ path: out, fullPage: true })
await b.close()

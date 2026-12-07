// لقطات أقسام فصل بأسلوب «الخيط الأحمر» بمقاس جوال.
// الاستعمال: vite preview --port 4180، ثم: npx tsx scripts/e2e/shots-thread.ts <مجلد> [الفصل]
import puppeteer from 'puppeteer-core'

const OUT = process.argv[2] ?? '.'
const CH = Number(process.argv[3] ?? 1)
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
try {
  const p = await browser.newPage()
  p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
  await p.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  await p.goto('http://localhost:4180/', { waitUntil: 'load' })
  await p.evaluate(() => localStorage.setItem('rasin-night:story:v1', JSON.stringify({ introSeen: true, arrived: false, phone: false, pos: null, focus: false, sound: false, card: false, focusSkip: false, omMet: false, mizlajMet: false, papers: [], evidence: [], doors: [], door: {}, scenes: [], caught: false, gradName: '', finished: false, light: false, weak3d: false })))
  await p.goto(`http://localhost:4180/ch/${CH}`, { waitUntil: 'networkidle0' })
  await new Promise(r => setTimeout(r, 1200))
  await p.screenshot({ path: `${OUT}/ch${CH}-top.png` })
  const ids = await p.$$eval('section[id^="s-"]', els => els.map(e => e.id))
  for (const id of ids) {
    const el = await p.$(`[id="${id}"]`)
    await el!.scrollIntoView()
    await new Promise(r => setTimeout(r, 900))
    await el!.screenshot({ path: `${OUT}/${id}.png` })
  }
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  console.log(JSON.stringify({ sections: ids.length, overflow }))
} finally {
  await browser.close()
}

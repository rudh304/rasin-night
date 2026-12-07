// قياس الأداء بمحاكاة جوال متوسط (مأخوذ من فرع experiment-3d ومعدّل للمحرك الجديد):
// 360×740، كثافة 2.625، لمس، والمعالج أبطأ 4 مرات (CPU=4). أصعب حالة: رسم في كل إطار كأن الحركة لا تتوقف.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/perf/fps.ts
import puppeteer from 'puppeteer-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const CPU = Number(process.env.CPU ?? 4)
const BASE = {
  introSeen: true, arrived: false, phone: false, pos: null, focus: false, sound: false, card: false, focusSkip: false, omMet: true, mizlajMet: true,
  papers: [], evidence: [], doors: [], door: {}, scenes: [], caught: false, gradName: '', finished: false, light: false, weak3d: false,
}
const STATIONS: [string, object, [number, number, number]][] = [
  ['البوابة والساحة', {}, [43, 62, 0]],
  ['الفحص الأمني', { pos: [43, 39, 0] }, [43, 39.2, -0.6]],
  ['الردهة', { arrived: true, phone: true, card: true, pos: [41, 35, 0] }, [41, 35, 0.3]],
]

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  const page = await browser.newPage()
  await page.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  const cdp = await page.createCDPSession()
  for (const [name, st, at] of STATIONS) {
    await page.goto('http://localhost:4180/', { waitUntil: 'load' })
    await page.evaluate(s => { localStorage.clear(); localStorage.setItem('rasin-night:story:v1', JSON.stringify(s)) }, { ...BASE, ...st })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
    await page.goto('http://localhost:4180/story/1', { waitUntil: 'load' })
    await new Promise(r => setTimeout(r, 6000))
    await page.evaluate(`window.__rasin.place(${at.join(',')})`)
    await new Promise(r => setTimeout(r, 800))
    // نص لا دالة: tsx يحقن مساعدات لا يعرفها المتصفح
    const res = (await page.evaluate(`new Promise(res => {
      const r = window.__rasin
      r.force(true)
      const f0 = r.frames()
      const t0 = performance.now()
      setTimeout(() => {
        const fps = (r.frames() - f0) * 1000 / (performance.now() - t0)
        r.force(false)
        res({ fps: Math.round(fps * 10) / 10, calls: r.calls(), dpr: r.dpr() })
      }, 6000)
    })`)) as { fps: number; calls: number; dpr: number }
    const weak = await page.evaluate(() => JSON.parse(localStorage.getItem('rasin-night:story:v1') || '{}').weak3d)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    console.log(JSON.stringify({ station: name, cpu: CPU, ...res, weak3d: weak }))
  }
} finally {
  await browser.close()
}

// قياس الإطارات في الثانية لغرفة القصة بمحاكاة جوال متوسط:
// 360×740، كثافة 2.625، لمس، والمعالج أبطأ 4 مرات (معيار «جوال متوسط» الشائع).
// الاستعمال: npm run build ثم vite preview --port 4178، ثم: npx tsx scripts/perf/fps.ts [الغرفة]
import puppeteer from 'puppeteer-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const ch = Number(process.argv[2] ?? 1)
const state = {
  introSeen: true, focus: false, sound: false, card: true, focusSkip: false, omMet: true, mizlajMet: true,
  papers: [1, 2, 3, 4, 5, 6, 7], evidence: [], doors: [1, 2, 3, 4, 5, 6], door: {}, scenes: [2, 3, 4, 5, 6],
  caught: false, gradName: "", finished: false, light: process.env.LIGHT === "1", weak3d: false,
}

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=d3d11'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
  page.on('error', e => console.error('crash', String(e).slice(0, 200)))
  page.on('console', m => m.type() === 'error' && console.error('console', m.text().slice(0, 200)))
  await page.emulate({ viewport: { width: 360, height: 740, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
  await page.goto('http://localhost:4178/', { waitUntil: 'load' })
  await page.evaluate(s => localStorage.setItem('rasin-night:story:v1', JSON.stringify(s)), state)
  const cdp = await page.createCDPSession()
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU ?? 4) })
  await page.goto(`http://localhost:4178/story/${ch}`, { waitUntil: 'load' })
  await new Promise(r => setTimeout(r, 6000))
  const info = await page.evaluate(() => {
    const c = document.querySelector('canvas')
    const gl = c?.getContext('webgl2') ?? c?.getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    return { canvas: !!c, renderer: ext && gl ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null, light: document.querySelector('.view-btn')?.textContent }
  })
  console.error('info', JSON.stringify(info))
  // أصعب حالة: رسم إطار جديد في كل إطار للمتصفح (كسحب لا يتوقف)، ونعدّ الإطارات المرسومة فعلًا
  const fps = (await page.evaluate(`new Promise(res => {
    const f0 = window.__r3fFrames || 0
    const t0 = performance.now()
    const tick = () => {
      window.__r3fInvalidate && window.__r3fInvalidate()
      if (performance.now() - t0 < 6000) requestAnimationFrame(tick)
      else res(((window.__r3fFrames || 0) - f0) * 1000 / (performance.now() - t0))
    }
    requestAnimationFrame(tick)
  })`)) as number
  const after = await page.evaluate(() => ({ canvas: !!document.querySelector('canvas'), weak: JSON.parse(localStorage.getItem('rasin-night:story:v1') || '{}').weak3d }))
  console.log(JSON.stringify({ room: ch, fps: Math.round(fps * 10) / 10, ...info, after }))
} finally {
  await browser.close()
}

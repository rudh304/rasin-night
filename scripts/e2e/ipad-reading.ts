// قراءة الشرح على الآيباد (DESIGN.md «القراءة على الآيباد»): خط 18px، عمود في المنتصف 60–70 حرفًا،
// والجداول العريضة وحدها تتمرر داخل حاويتها، وزر الحجب ومفتاح الألوان كما هما. والجوال والكمبيوتر بلا تغيير.
// الاستعمال: npm run build ثم vite preview --port 4180، ثم: npx tsx scripts/e2e/ipad-reading.ts (SHOTS=مجلد/ للقطات)
import puppeteer from 'puppeteer-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://localhost:4180'
const SHOTS = process.env.SHOTS
const b = await puppeteer.launch({ executablePath: EDGE, headless: true })
const errors: string[] = []
const fails: string[] = []

const sizes: [number, number, boolean][] = [
  [768, 1024, true], [1024, 768, true], [820, 1180, true], [1180, 820, true], [1024, 1366, true], [1366, 1024, true],
  [360, 740, true], [1440, 900, false], [1024, 768, false],
]
for (const [w, h, touch] of sizes) {
  const tablet = touch && w >= 768
  const tag = `${w}x${h}${touch ? '' : ' mouse'}`
  const p = await b.newPage()
  p.on('pageerror', e => errors.push(String(e).slice(0, 200)))
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
  await p.evaluateOnNewDocument('window.__name = (f) => f')
  await p.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch })
  let chars = 0, lines = 0
  for (const ch of [1, 2, 3, 4, 5, 6, 7]) {
    await p.goto(`${URL}/ch/${ch}`, { waitUntil: 'networkidle0' })
    const r = await p.evaluate(() => {
      let chars = 0, lines = 0
      for (const el of document.querySelectorAll<HTMLElement>('.thread-chapter .t-body > .t-p, .thread-chapter .t-list > li > .t-p')) {
        const lh = parseFloat(getComputedStyle(el).lineHeight), n = Math.round(el.getBoundingClientRect().height / lh)
        if (n >= 3) { chars += el.textContent!.length; lines += n - 0.5 }
      }
      const body = document.querySelector('.thread-chapter .t-body')!.getBoundingClientRect()
      const li = document.querySelector<HTMLElement>('.thread-chapter .t-list:not(.t-ol) > li')!
      const dot = getComputedStyle(li, '::before')
      return {
        chars, lines, fs: parseFloat(getComputedStyle(document.querySelector('.thread-sec')!).fontSize),
        balance: Math.round(Math.abs(innerWidth - body.right - body.left)),
        dot: Math.abs(parseFloat(dot.top) + parseFloat(dot.height) / 2 - parseFloat(getComputedStyle(li).lineHeight) / 2),
        scrolling: [...document.querySelectorAll<HTMLElement>('.thread-chapter .t-table')].filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.className),
        overflow: document.documentElement.scrollWidth > innerWidth, legend: !!document.querySelector('.ink-legend'),
      }
    })
    chars += r.chars; lines += r.lines
    const fail = (m: string) => fails.push(`${tag} ch${ch}: ${m}`)
    if (r.overflow) fail('تمرير أفقي في الصفحة')
    if (!r.legend) fail('لا مفتاح ألوان')
    if (r.fs !== (tablet ? 18 : 16)) fail(`خط ${r.fs}px`)
    if (tablet && r.balance > 2) fail(`العمود غير متوازن ${r.balance}px`)
    if (tablet && r.dot > 0.5) fail(`النقطة بعيدة عن منتصف السطر ${r.dot}px`)
    if (tablet && r.scrolling.some(c => !c.includes('num-first'))) fail(`جدول يتمرر بلا داع: ${r.scrolling}`)
    if (ch === 1) {
      const red = await p.evaluate(async () => {
        const btn = document.querySelector('.thread-sec .t-btn') as HTMLButtonElement
        btn.click(); await new Promise(r => setTimeout(r, 150))
        const on = document.querySelectorAll('.thread-sec .blot').length
        btn.click(); await new Promise(r => setTimeout(r, 150))
        return on > 0 && document.querySelectorAll('.thread-sec .blot').length === 0
      })
      if (!red) fail('زر «حجب الكلمات» لا يعمل')
      if (SHOTS && tablet) {
        await p.screenshot({ path: `${SHOTS}ipad-${w}x${h}-top.png` })
        await p.evaluate(() => { document.querySelector('.thread-chapter .t-table.num-first')!.scrollIntoView({ block: 'start' }) })
        await p.screenshot({ path: `${SHOTS}ipad-${w}x${h}-table.png` })
      }
    }
  }
  const cpl = Math.round(chars / lines)
  console.log(`${tag}: ${cpl} حرفًا في السطر`)
  if (tablet && (cpl < 55 || cpl > 70)) fails.push(`${tag}: ${cpl} حرفًا في السطر`)
  await p.close()
}
await b.close()
if (errors.length) fails.push(...errors.map(e => `console: ${e}`))
if (fails.length) {
  console.error(`\n✗ ipad-reading (${fails.length}):`)
  fails.forEach(f => console.error('  - ' + f))
  process.exit(1)
}
console.log('\n✓ ipad-reading')

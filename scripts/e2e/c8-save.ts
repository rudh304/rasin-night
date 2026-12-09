// CHANGES-8 §5 على مقاس جوال: افتح، أكمل حتى الاستقبال، حدّث، فتظهر البداية والرسالة والصينية من جديد،
// والأبواب والاختبارات المحفوظة باقية. ثم «تصفير التقدم» فيرجع كل شيء للصفر.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c8'
const URL = 'http://localhost:5199'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
type R = { __rasin: { where: () => number[]; place: (x: number, z: number, yaw: number, pitch?: number) => void; screenOf: (id: string) => [number, number] | null } }
const place = (x: number, z: number, yaw: number, pitch = 0) => p.evaluate((a, b2, c, d) => (window as unknown as R).__rasin.place(a, b2, c, d), x, z, yaw, pitch)
const tapHot = async (id: string) => {
  const s = await p.evaluate(i => (window as unknown as R).__rasin.screenOf(i), id)
  if (!s) throw new Error('لا يظهر: ' + id)
  await p.touchscreen.tap(s[0], s[1])
}
const guide = () => p.evaluate(() => document.querySelector('.w-guide.on')?.textContent ?? '')
const keys = () => p.evaluate(() => ({
  local: Object.keys(localStorage).filter(k => k.startsWith('rasin-night:')).sort(),
  session: Object.keys(sessionStorage).filter(k => k.startsWith('rasin-night:')),
}))
const menuItem = (label: string) => p.evaluate(l => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith(l))?.click(), label)
const ok = (name: string, cond: boolean) => console.log(`${cond ? '✓' : '✗'} ${name}`)

/** من شاشة البداية إلى البوابة: يرتفع الجوال وحده، تُقرأ الرسالة، ثم يُغلق */
async function gate() {
  await p.waitForSelector('.start', { timeout: 15000 })
  await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.start button')].find(x => x.textContent === 'دخول رَصين')?.click())
  await p.waitForSelector('.world3d.ready', { timeout: 90000 })
  const pos = await p.evaluate(() => (window as unknown as R).__rasin.where())
  await p.waitForSelector('.ph-layer.first', { timeout: 15000 })
  const first = !!(await p.$('.ph-layer.first'))
  await wait(4200)
  await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ph-notice.hot button')?.click())
  for (let i = 0; i < 6; i++) { await wait(300); await p.evaluate(() => document.querySelector<HTMLElement>('.ph-thread')?.click()) }
  await p.waitForSelector('.ph-go-alone', { timeout: 10000 })
  await p.click('.ph-go-alone'); await wait(1200)
  return { pos, first }
}

// ───────── جهاز فيه تقدم محفوظ، وحفظ قديم من الإصدارات السابقة ─────────
await p.goto(URL, { waitUntil: 'load' })
await p.evaluate(() => {
  localStorage.clear(); sessionStorage.clear()
  localStorage.setItem('rasin-night:doors:v1', '[1,2]')
  localStorage.setItem('rasin-night:hall:v1', 'true')
  localStorage.setItem('rasin-night:done:v1', JSON.stringify(['s-1.1', 's-2.1']))
  localStorage.setItem('rasin-night:history:v1', JSON.stringify([{ at: 1, correct: 8, total: 10, byCh: { 1: [8, 10] } }]))
  localStorage.setItem('rasin-night:mistakes:v1', JSON.stringify({ 'q-1': 0 }))
  localStorage.setItem('rasin-night:cases:v1', JSON.stringify({ 'case-1': 'solved' }))
  // حفظ قديم يجب أن يُحذف
  localStorage.setItem('rasin-night:story:v3', JSON.stringify({ arrived: true, phone: true, tray: 2, card: true, omMet: true, mizlajMet: true, doors: [1, 2], papers: [1], gates: [2], evidence: [], door: {}, scenes: [] }))
  localStorage.setItem('rasin-night:phone:v2', JSON.stringify({ sosi: [], alarm: false, checks: {}, read: ['mail:0'] }))
  localStorage.setItem('rasin-night:poster:v1', JSON.stringify('اسم الفيلم'))
  sessionStorage.setItem('rasin-night:story:v2', '{}')
})
const saved = ['rasin-night:cases:v1', 'rasin-night:done:v1', 'rasin-night:doors:v1', 'rasin-night:hall:v1', 'rasin-night:history:v1', 'rasin-night:mistakes:v1']

await p.goto(URL, { waitUntil: 'load' }); await wait(800)
let k = await keys()
ok('عند الفتح: حُذف الحفظ القديم ويبقى المحفوظ وحده ' + JSON.stringify(k.local), JSON.stringify(k.local) === JSON.stringify(saved) && k.session.length === 0)

// ───────── الزيارة الأولى: حتى الاستقبال ─────────
let g = await gate()
ok(`البداية من أمام البوابة ${JSON.stringify(g.pos)}، والجوال يرتفع وحده`, g.pos[1] > 60 && g.first)
await place(44.3, 39.2, -Math.PI / 2, -0.35); await wait(900)
ok('التفتيش: ' + await guide(), (await guide()) === 'ضع أغراضك في الصينية')
await tapHot('tray'); await wait(9500)
// العبور مشيًا من بوابة المعادن
await place(42.2, 38.9, 0)
await p.keyboard.down('KeyW'); await wait(1500); await p.keyboard.up('KeyW')
await place(44.3, 36.85, -Math.PI / 2, -0.35); await wait(900)
ok('بعد العبور: ' + await guide(), (await guide()) === 'استلم أغراضك')
await tapHot('tray'); await wait(600)
await place(44.3, 32.9, -Math.PI / 2)
await p.keyboard.down('KeyA'); await wait(300); await p.keyboard.up('KeyA')
for (let i = 0; i < 10; i++) { await wait(700); await p.evaluate(() => (document.querySelector<HTMLElement>('.w-sub button') ?? document.querySelector<HTMLElement>('.w-gift'))?.click()) }
await wait(800)
await p.click('.w-dot'); await wait(300)
const cardHeld = await p.evaluate(() => !document.querySelector<HTMLButtonElement>('.w-mi-card')?.disabled)
ok('في الاستقبال: البطاقة في اليد', cardHeld)
await p.screenshot({ path: `${OUT}/1-reception-360.png` })
await p.click('.w-menu-x'); await wait(200)
k = await keys()
ok('أثناء الزيارة: لم يُكتب في الجهاز إلا المحفوظ ' + JSON.stringify(k.local), k.local.every(x => saved.includes(x)) && k.session.length === 0)

// ───────── تحديث الصفحة ─────────
await p.reload({ waitUntil: 'load' }); await wait(600)
ok('بعد التحديث: شاشة البداية', !!(await p.$('.start')))
g = await gate()
ok(`بعد التحديث: البوابة ${JSON.stringify(g.pos)} والرسالة من جديد`, g.pos[1] > 60 && g.first)
await place(44.3, 39.2, -Math.PI / 2, -0.35); await wait(900)
ok('بعد التحديث: الصينية من جديد: ' + await guide(), (await guide()) === 'ضع أغراضك في الصينية')
await p.screenshot({ path: `${OUT}/2-after-reload-tray-360.png` })
await p.click('.w-dot'); await wait(300)
ok('☰: البطاقة غير مستلمة بعد التحديث', await p.evaluate(() => !!document.querySelector<HTMLButtonElement>('.w-mi-card')?.disabled))
ok('☰: «تخطي البداية» متاح قبل الاستقبال', await p.evaluate(() => [...document.querySelectorAll('.w-mi')].some(x => x.textContent?.startsWith('تخطي البداية'))))
await menuItem('تقدمي'); await wait(500)
const prog = await p.evaluate(() => [...document.querySelectorAll('.w-progress li small')].slice(0, 2).map(x => x.textContent).join(' | '))
ok('تقدمي: الأبواب والاختبارات المحفوظة باقية: ' + prog, /الباب مفتوح/.test(prog) && /أفضل اختبار/.test(prog))
await p.screenshot({ path: `${OUT}/3-progress-360.png` })
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.modal .modal-close')?.click()); await wait(300)

// تخطي البداية من ☰، ثم المصعد إلى الفصل 2 دون إعادة أسئلته
await p.click('.w-dot'); await wait(300)
await menuItem('تخطي البداية'); await wait(1200)
const at = await p.evaluate(() => (window as unknown as R).__rasin.where())
ok(`تخطي البداية: إلى الاستقبال ${JSON.stringify(at)}`, at[1] < 36)
await p.click('.w-dot'); await wait(300)
await menuItem('المصعد'); await wait(400)
await p.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a.lift-row')].find(x => x.getAttribute('href') === '/story/2')?.click())
await wait(2500)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ent-cta')?.click()); await wait(2500)
ok('الفصل 2 من المصعد: لا «باب الردهة»، وبابه مفتوح', !(await p.$('.hall')) && (await p.evaluate(() => document.querySelector('.sc-door-p')?.textContent)) === 'الباب مفتوح.')
await p.screenshot({ path: `${OUT}/4-ch2-from-lift-360.png` })
await p.goto(`${URL}/lab/progress`, { waitUntil: 'load' }); await wait(800)
ok('غرفة التحقيق: الاختبارات والقضايا باقية', await p.evaluate(() => !!localStorage.getItem('rasin-night:history:v1') && !!localStorage.getItem('rasin-night:cases:v1')))

// ───────── تصفير التقدم ─────────
// «تصفير التقدم» آخر «تقدمي» في ☰
await p.click('.w-dot'); await wait(300)
await menuItem('تقدمي'); await wait(500)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.reset-in-sheet')?.click()); await wait(400)
await p.screenshot({ path: `${OUT}/5-reset-confirm-360.png` })
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.reset-dialog button')].find(x => x.classList.contains('reset-yes'))?.click())
await p.waitForNavigation({ waitUntil: 'load', timeout: 15000 }).catch(() => null); await wait(800)
k = await keys()
ok('بعد التصفير: لا شيء محفوظ ' + JSON.stringify(k), k.local.length === 0 && k.session.length === 0)
ok('بعد التصفير: شاشة البداية', !!(await p.$('.start')))
// فتح صفحة القصة مباشرة يمر بشاشة البداية أيضًا
await p.goto(`${URL}/story/2`, { waitUntil: 'load' }); await wait(800)
ok('فتح /story/2 مباشرة: شاشة البداية أولًا', !!(await p.$('.start')) && (await p.evaluate(() => location.pathname)) === '/')
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.start button')].find(x => x.textContent === 'دخول رَصين')?.click())
await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(5000)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ph-close')?.click())
await p.click('.w-dot'); await wait(300)
await menuItem('المصعد'); await wait(400)
const lift = await p.evaluate(() => [...document.querySelectorAll('.lift-row')].slice(0, 3).map(x => x.textContent).join(' | '))
ok('بعد التصفير: الأبواب مقفلة من جديد: ' + lift, /مقفلة/.test(lift) && !/بابها مفتوح/.test(lift))
await p.screenshot({ path: `${OUT}/6-after-reset-lift-360.png` })
await b.close()

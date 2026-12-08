// الحفظ الدائم، و«تصفير التقدم»، وحذف رمز المقرر، و«غرفة التحقيق» في ☰، والبطاقة للعرض فقط، والباب المفتوح من قبل. على مقاس جوال.
import puppeteer, { type Page } from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c5'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 200)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
const ok = (name: string, v: boolean) => console.log(v ? '✓' : '✗', name)
const click = (pg: Page, sel: string, text: string) => pg.evaluate((s, t) => { const el = [...document.querySelectorAll<HTMLElement>(s)].find(x => x.textContent?.trim().startsWith(t)); el?.click(); return !!el }, sel, text)
const BASE = 'http://localhost:5199'

// حفظ زيارة قديم في sessionStorage فقط: يُنقل ولا يضيع
await p.goto(BASE + '/', { waitUntil: 'load' })
await p.evaluate(() => {
  localStorage.clear(); sessionStorage.clear()
  localStorage.setItem('rasin-night:doors:v1', '[1,2]')
  localStorage.setItem('rasin-night:done:v1', '["s-1.1"]')
  sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({ introSeen: true, arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, gates: [2, 3, 8], scenes: [2, 3], papers: [2], doors: [], evidence: [], door: {}, sound: false }))
})
await p.goto(BASE + '/', { waitUntil: 'load' }); await wait(500)
ok('حفظ الزيارة القديم نُقل إلى الحفظ الدائم', await p.evaluate(() => !!localStorage.getItem('rasin-night:story:v3')))
ok('لا رمز مقرر في الفهرس', await p.evaluate(() => !document.body.textContent?.includes('603417')))
ok('شاشة البداية تظهر', !!(await p.$('.start')))

// الفصل 2 ثم إعادة تحميل جلسة جديدة تمامًا: شاشة البداية، و«دخول رَصين» يكمل من الفصل 2
await p.goto(BASE + '/story/2', { waitUntil: 'load' }); await p.waitForSelector('.w-dot'); await wait(400)
await p.evaluate(() => sessionStorage.clear())
await p.goto(BASE + '/', { waitUntil: 'load' }); await wait(500)
ok('شاشة البداية بعد إعادة التحميل', !!(await p.$('.start')))
await click(p, '.start button', 'دخول رَصين'); await wait(1200)
ok('«دخول رَصين» يكمل من الفصل 2: ' + p.url(), p.url().endsWith('/story/2'))

// ☰: غرفة التحقيق بعد تقدمي، والبطاقة للعرض فقط
await p.click('.w-dot'); await wait(300)
const items = await p.evaluate(() => [...document.querySelectorAll('.w-mi')].map(x => x.firstChild?.textContent?.trim()))
console.log('  ☰:', items.join(' | '))
ok('غرفة التحقيق بعد تقدمي مباشرة', items.indexOf('غرفة التحقيق') === items.indexOf('تقدمي') + 1)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.w-mi-card')?.click()); await wait(500)
ok('البطاقة تُعرض ولا تفتح الأسئلة', !!(await p.$('.card-view')) && !(await p.$('.modal-term')))
console.log('  ', await p.evaluate(() => document.querySelector('.card-view')?.textContent))
await p.screenshot({ path: `${OUT}/c6-card-360.png` })
await p.mouse.click(20, 600); await wait(300)
ok('البطاقة تُغلق بالنقر خارجها', !(await p.$('.card-view')))

// غرفة التحقيق من ☰، ثم البند خافت مع «هنا الآن»، والمكان في القصة باقٍ
await p.click('.w-dot'); await wait(300)
await click(p, '.w-mi', 'غرفة التحقيق'); await wait(1500)
ok('غرفة التحقيق تُفتح: ' + p.url(), p.url().includes('/lab'))
await p.waitForSelector('.w-dot'); await p.click('.w-dot'); await wait(300)
ok('في غرفة التحقيق: خافت مع «هنا الآن»', await p.evaluate(() => { const el = [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('غرفة التحقيق')); return !!el?.disabled && !!el.textContent?.includes('هنا الآن') }))
await p.screenshot({ path: `${OUT}/c6-lab-menu-360.png` })
ok('المكان في القصة باقٍ (lastCh = 2)', await p.evaluate(() => JSON.parse(localStorage.getItem('rasin-night:story:v3')!).lastCh === 2))

// باب الفصل 2 مفتوح من قبل: «الباب» ينقل إلى التالي ولا يعيد الأسئلة
await p.evaluate(() => localStorage.setItem('rasin-night:doors:v1', '[1,2]'))
await p.goto(BASE + '/story/2', { waitUntil: 'load' }); await p.waitForSelector('.sc-door'); await wait(400)
ok('بلا «الباب ←» حين يكون مفتوحًا، وزر الباب ينقل', !(await p.$('.sc-quiz')) && await click(p, '.sc-door button', 'دخول'))
await wait(800)
ok('انتقل إلى الفصل 3 دون أسئلة: ' + p.url(), p.url().endsWith('/story/3') && !(await p.$('.modal-term')))

// باب الفصل 3 مقفل: «الباب ←» يذهب إلى الباب فقط، و«فتح الباب» يفتح الأسئلة
await p.waitForSelector('.sc-quiz'); await p.click('.sc-quiz'); await wait(800)
ok('«الباب ←» لا يفتح الأسئلة', !(await p.$('.modal-term')))
await click(p, '.sc-door button', 'فتح الباب'); await wait(600)
ok('«فتح الباب» يفتح الأسئلة', !!(await p.$('.modal-term')))
await p.keyboard.press('Escape'); await wait(300)

// تصفير التقدم من «تقدمي»
await p.click('.w-dot'); await wait(300)
await click(p, '.w-mi', 'تقدمي'); await wait(500)
await p.evaluate(() => document.querySelector<HTMLElement>('.modal-drawer')?.scrollTo(0, 99999)); await wait(200)
await click(p, '.reset-btn', 'تصفير التقدم'); await wait(400)
console.log('  ', await p.evaluate(() => document.querySelector('.reset-dialog')?.textContent))
await p.screenshot({ path: `${OUT}/c6-reset-360.png` })
await click(p, '.reset-dialog button', 'إلغاء'); await wait(300)
ok('«إلغاء» لا يمسح شيئًا', await p.evaluate(() => !!localStorage.getItem('rasin-night:doors:v1')))
await click(p, '.reset-btn', 'تصفير التقدم'); await wait(300)
await click(p, '.reset-dialog button', 'تصفير'); await wait(1500)
ok('بعد التصفير: لا شيء من الموقع في التخزين', await p.evaluate(() => Object.keys(localStorage).every(k => !k.startsWith('rasin-night:')) || Object.keys(localStorage).filter(k => k.startsWith('rasin-night:')).every(k => k === 'rasin-night:story:v3' && !JSON.parse(localStorage.getItem(k)!).arrived)))
ok('بعد التصفير: شاشة البداية ' + p.url(), !!(await p.$('.start')))
ok('زر التصفير آخر الفهرس', await p.evaluate(() => !!document.querySelector('.index-reset .reset-btn')))
console.log('  ', await p.evaluate(() => Object.keys(localStorage).join(', ')))
await b.close()

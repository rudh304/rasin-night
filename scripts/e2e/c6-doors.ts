// CHANGES-6 §1–§5 على مقاس جوال: لغز الاستقبال، والملصق، و«باب الردهة»، ودوائر الجوال، وشرح الإجابة بلا رقم قسم.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c6'
const W = Number(process.argv[3] ?? 360), H = Number(process.argv[4] ?? 640)
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
await p.emulate({ viewport: { width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
type R = { __rasin: { place: (x: number, z: number, yaw: number, pitch?: number) => void; screenOf: (id: string) => [number, number] | null } }
const place = (x: number, z: number, yaw: number, pitch = 0) => p.evaluate((a, b2, c, d) => (window as unknown as R).__rasin.place(a, b2, c, d), x, z, yaw, pitch)
const tapHot = async (id: string) => {
  const s = await p.evaluate(i => (window as unknown as R).__rasin.screenOf(i), id)
  if (!s) throw new Error('لا يظهر: ' + id)
  await p.touchscreen.tap(s[0], s[1])
}
const hScroll = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
const save = (st: object, doors: number[] = []) => p.evaluate((x, d) => {
  localStorage.clear()
  localStorage.setItem('rasin-night:doors:v1', JSON.stringify(d))
  localStorage.setItem('rasin-night:story:v3', JSON.stringify(x))
}, { introSeen: true, sound: false, papers: [1], evidence: [], door: {}, scenes: [], gates: [], doors, ...st }, doors)
/** يجيب سؤال الباب الحالي: الخيار الأول المعروض */
const answerAll = async (n: number) => {
  for (let i = 0; i < n; i++) {
    await p.evaluate(() => {
      const opt = document.querySelector<HTMLButtonElement>('.term-paper .opt:not(:disabled)')
      if (opt) { opt.click(); return }
      // ترتيب أو توصيل: إرسال ما على اللوحة كما هو
      const btns = [...document.querySelectorAll<HTMLButtonElement>('.term-paper button:not(:disabled)')]
      btns.forEach(x => { if (!/تبليغ/.test(x.textContent ?? '')) x.click() })
    })
    await wait(250)
    if (i === 0) {
      console.log('  تحت الشرح:', await p.evaluate(() => {
        const f = document.querySelector('.term-paper .feedback')
        return f ? { قسم: /مراجعة القسم|ص \d/.test(f.textContent ?? ''), سبب: !!f.querySelector('.why'), meta: document.querySelector('.term-paper .q-meta')?.textContent } : null
      }))
      await p.screenshot({ path: `${OUT}/${await p.evaluate(() => document.querySelector('.term-paper .q-meta')?.textContent?.includes('الفصل') ? 'hall' : 'riddle')}-answer-${W}.png` })
    }
    await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.term .row .btn-torch')].pop()?.click())
    await wait(200)
  }
}

await p.goto('http://localhost:5199/', { waitUntil: 'load' })

// ───────── 1) لغز الاستقبال ─────────
await save({ arrived: true, phone: true, tray: 2, card: true, omMet: true, mizlajMet: true, pos: [33.9, 32.7, Math.PI / 2] })
await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(1200)
await place(33.9, 32.7, Math.PI / 2)
await wait(500)
await tapHot('reader'); await wait(700)
console.log('قارئ الاستقبال:', await p.evaluate(() => ({ عدد: document.querySelector('.scr span:last-child')?.textContent, سؤال: document.querySelector('.term-paper .q-text')?.textContent })))
await p.screenshot({ path: `${OUT}/riddle-q-${W}.png` })
await answerAll(3)
console.log('نتيجة اللغز:', await p.evaluate(() => [document.querySelector('.term-h')?.textContent, document.querySelector('.term-p')?.textContent].join(' — ')))
await p.screenshot({ path: `${OUT}/riddle-result-${W}.png` })
console.log('«أخطائي» بلا أسئلة اللغز:', await p.evaluate(() => !Object.keys(JSON.parse(localStorage.getItem('rasin-night:mistakes:v1') ?? '{}')).some(k => k.startsWith('r-'))))
console.log('تمرير أفقي:', await hScroll())

// ───────── 2) الملصق ─────────
await save({ arrived: true, phone: true, tray: 2, card: true, omMet: true, mizlajMet: true, pos: [35.95, 32.6, 0] })
await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(1500)
await place(35.6, 32.4, 0.1, 0.12)
await wait(800)
await p.screenshot({ path: `${OUT}/poster-blank-${W}.png` })
await tapHot('poster'); await wait(500)
await p.type('.poster-in', 'لماذا دخلت المطبخ')
await p.screenshot({ path: `${OUT}/poster-form-${W}.png` })
await p.click('.poster-form .btn-torch'); await wait(1200)
await p.screenshot({ path: `${OUT}/poster-saved-${W}.png` })
console.log('الملصق محفوظ في الجهاز:', await p.evaluate(() => localStorage.getItem('rasin-night:poster:v1')))

// ───────── 3) باب الردهة ─────────
await save({ arrived: true, phone: true, tray: 2, card: true, omMet: true, mizlajMet: true, hall: false }, [1])
await p.goto('http://localhost:5199/story/2', { waitUntil: 'load' })
await p.waitForSelector('.hall', { timeout: 20000 }); await wait(600)
console.log('باب الردهة:', await p.evaluate(() => document.querySelector('.hall-door')?.textContent), 'تمرير أفقي:', await hScroll())
await p.screenshot({ path: `${OUT}/hall-${W}.png` })
await p.click('.hall-door .btn-torch'); await wait(700)
console.log('أسئلته:', await p.evaluate(() => document.querySelector('.scr span:last-child')?.textContent), await p.evaluate(() => document.querySelector('.term-paper .q-meta')?.textContent))
await answerAll(5)
console.log('نتيجته:', await p.evaluate(() => document.querySelector('.term-h')?.textContent))
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.term .btn-torch')?.click()); await wait(800)
await p.screenshot({ path: `${OUT}/hall-after-${W}.png` })
// باب فُتح من قبل (حفظ قديم): لا يُعاد
await save({ arrived: true, phone: true, tray: 2, card: true, omMet: true, mizlajMet: true, gates: [2], scenes: [2] }, [1])
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('rasin-night:story:v3')!); delete v.hall; localStorage.setItem('rasin-night:story:v3', JSON.stringify(v)) })
await p.goto('http://localhost:5199/story/2', { waitUntil: 'load' }); await wait(2500)
console.log('حفظ قديم فتح باب الفصل 1: بلا باب الردهة؟', !(await p.$('.hall')))

// ───────── 4) الجوال من ☰: الدوائر والنقاط والمنبثق ─────────
await p.click('.w-dot'); await wait(300)
console.log('☰ الجوال:', await p.evaluate(() => !!document.querySelector('.w-mi-dot')))
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.w-mi')].find(x => x.textContent?.startsWith('الجوال'))?.click())
await wait(900)
console.log('منبثق دعاء الموتى:', !!(await p.$('.ph-banner')))
await p.screenshot({ path: `${OUT}/phone-lock-${W}.png` })
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.ph-notice button')].find(x => x.textContent?.includes('البريد'))?.click())
await wait(500)
console.log('إشعار البريد يفتح الرسالة:', await p.evaluate(() => document.querySelector('.ph-mail-subj')?.textContent))
await p.click('.ph-back'); await wait(200); await p.click('.ph-back'); await wait(200); await p.click('.ph-back'); await wait(300)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ph-unlock')?.click()); await wait(600)
console.log('الدوائر:', await p.evaluate(() => [...document.querySelectorAll('.ph-apps li')].map(l => (l.querySelector('span:last-child')?.textContent ?? '') + ':' + (l.querySelector('.ph-badge')?.textContent ?? '0')).join(' ')))
await p.screenshot({ path: `${OUT}/phone-home-${W}.png` })
console.log('المحفوظ:', await p.evaluate(() => JSON.parse(localStorage.getItem('rasin-night:phone:v2')!).read))

// ───────── 5) غرفة التحقيق: شرح الإجابة بلا رقم قسم أو صفحة ─────────
await p.goto('http://localhost:5199/lab/quiz', { waitUntil: 'load' }); await wait(800)
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('button')].find(x => /ابدأ|بدء/.test(x.textContent ?? ''))?.click()); await wait(600)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.opt:not(:disabled)')?.click()); await wait(300)
console.log('الاختبار التدريبي:', await p.evaluate(() => { const f = document.querySelector('.feedback'); return f ? { قسم: /مراجعة القسم|ص \d/.test(f.textContent ?? '') } : 'لا شرح (سؤال غير اختيار)' }))
await p.screenshot({ path: `${OUT}/lab-feedback-${W}.png` })
await b.close()

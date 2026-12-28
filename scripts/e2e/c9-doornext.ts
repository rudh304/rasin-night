// CHANGES-9 على مقاس جوال: لا انتقال دون باب، وبعد فتح الباب خياران بلا انتقال تلقائي:
// قضايا الفصل في غرفة التحقيق (والعودة إلى الرحلة)، أو المتابعة. و«باب الردهة» كذلك.
import puppeteer from 'puppeteer-core'
import bank from '../../content/questions.json'
import { splitBank, type BankEntry, type Question } from '../../src/lab/types'
const OUT = process.argv[2] ?? 'preview/c9'
const URL = 'http://localhost:5199'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const { questions, caseParts, cases } = splitBank(bank as BankEntry[])
const all = [...questions, ...caseParts]
const ok = (name: string, cond: boolean) => console.log(`${cond ? '✓' : '✗'} ${name}`)

const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
const path = () => p.evaluate(() => location.pathname + location.search)
const clickText = (sel: string, text: string) => p.evaluate((s, t) => { const el = [...document.querySelectorAll<HTMLElement>(s)].find(x => (x.textContent ?? '').trim().startsWith(t)); el?.click(); return !!el }, sel, text)
const menuItem = async (label: string) => { await p.click('.w-dot'); await wait(300); await clickText('.w-mi', label); await wait(400) }

/** يجيب سؤال الباب الحالي: صحيحًا أو خطأً، بأي نوع */
async function answer(right: boolean) {
  const text = await p.evaluate(() => document.querySelector('.term-paper .q-text')?.textContent ?? '')
  const story = await p.evaluate(() => document.querySelector('.term-paper .q-story')?.textContent ?? '')
  const q = all.find(x => x.q === text && (!story || x.story === story)) as Question
  if (!q) throw new Error('سؤال غير معروف: ' + text)
  if (q.type === 'mcq') {
    const want = right ? q.options[q.answer] : q.options.find((_, i) => i !== q.answer)!
    await p.evaluate(w => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .opt')].find(x => x.textContent === w)?.click(), want)
  } else if (q.type === 'tf') {
    await clickText('.term-paper .opt', (q.answer === right) ? 'صح' : 'خطأ')
  } else if (q.type === 'order') {
    const seq = right ? q.items : [...q.items].reverse()
    for (const it of seq) { await p.evaluate(t => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .pool-btn')].find(x => x.textContent === t)?.click(), it); await wait(60) }
    await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .board .row .btn-torch')].pop()?.click())
  } else {
    const rights = q.pairs.map(x => x[1])
    const picks = right ? rights : [...rights.slice(1), rights[0]]
    for (let i = 0; i < q.pairs.length; i++) {
      await p.evaluate(l => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .m-btn:not(.m-right)')].find(x => x.textContent?.startsWith(l) || x.textContent?.endsWith(l))?.click(), q.pairs[i][0])
      await wait(60)
      await p.evaluate(r => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .m-right:not(:disabled)')].find(x => x.textContent?.endsWith(r))?.click(), picks[i])
      await wait(60)
    }
    await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.term-paper .board .row .btn-torch')].pop()?.click())
  }
  await wait(250)
  await p.evaluate(() => document.querySelector<HTMLButtonElement>('.term > .row .btn-torch')?.click())
  await wait(250)
}
/** يفتح القارئ ويجيب الخمسة، ثم زر النتيجة */
async function door(start: string, right: boolean) {
  await p.evaluate(s => document.querySelector<HTMLButtonElement>(s)?.click(), start); await wait(700)
  for (let i = 0; i < 5; i++) await answer(right)
  const head = await p.evaluate(() => document.querySelector('.term-h')?.textContent)
  await p.evaluate(() => document.querySelector<HTMLButtonElement>('.term .btn-torch')?.click()); await wait(600)
  return head
}
/** من شاشة البداية إلى الاستقبال (تخطي البداية)، ثم المصعد إلى الفصل */
async function enterAt(ch: number) {
  await p.goto(URL, { waitUntil: 'load' })
  await p.waitForSelector('.start button')
  await clickText('.start button', 'دخول رَصين')
  await p.waitForSelector('.world3d.ready', { timeout: 90000 }); await wait(600)
  await menuItem('تخطي البداية'); await wait(800)
  await menuItem('المصعد')
  await p.evaluate(c => [...document.querySelectorAll<HTMLAnchorElement>('a.lift-row')].find(x => x.getAttribute('href') === `/story/${c}`)?.click(), ch)
  await wait(2500)
  await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ent-cta')?.click()); await wait(2500)
}

await p.goto(URL, { waitUntil: 'load' })
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('rasin-night:doors:v1', '[1]'); localStorage.setItem('rasin-night:hall:v1', 'true') })

// ───────── 1) لا انتقال دون باب ─────────
await enterAt(2)
ok('الفصل 2 من المصعد: ' + await path(), (await path()) === '/story/2')
await p.evaluate(() => { history.pushState({}, '', '/story/3'); dispatchEvent(new PopStateEvent('popstate')) }); await wait(800)
ok('الفصل 3 قبل فتح باب الفصل 2: متاح (CHANGES-11) ' + await path(), (await path()) === '/story/3')
await p.evaluate(() => { history.pushState({}, '', '/story/2'); dispatchEvent(new PopStateEvent('popstate')) }); await wait(800)
await p.evaluate(() => document.querySelector('.sc-door')?.scrollIntoView({ block: 'center' })); await wait(400)
ok('باب الفصل المقفل: لا رابط إلى الفصل التالي', !(await p.$('.door-next')))
console.log('  رسوب:', await door('.sc-door .btn-torch', false))
await wait(1500)
ok('بعد الرسوب: الفصل نفسه، والباب مقفل ' + await path(), (await path()) === '/story/2' && !(await p.$('.door-next')))
await menuItem('المصعد')
ok('المصعد: كل الفصول متاحة دون حل (CHANGES-11)', await p.evaluate(() => document.querySelectorAll('a.lift-row[href^="/story/"]').length === 6 && !document.querySelector('.lift-row.locked')))
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.modal .modal-close')?.click()); await wait(300)

// ───────── 2) النجاح: خياران، بلا انتقال تلقائي ─────────
console.log('  نجاح:', await door('.sc-door .btn-torch', true))
await wait(7000)
ok('بعد فتح الباب: لا انتقال تلقائي ' + await path(), (await path()) === '/story/2')
const opts = await p.evaluate(() => [...document.querySelectorAll('.door-next-opt')].map(x => x.textContent))
console.log('  الخياران:', opts.join(' | '))
const ch2 = cases.filter(c => c.parts.some(x => x.ch === 2)).length
ok(`خيار القضايا بعدد المحلول (٠ من ${ch2}) وخيار المتابعة`, opts.length === 2 && opts[0]!.includes('قضايا هذا الفصل في غرفة التحقيق') && opts[1]!.includes('المتابعة إلى الفصل التالي'))
await p.screenshot({ path: `${OUT}/1-door-opened-360.png` })

// إلى القضايا: قضايا الفصل 2 فقط، ويُحل واحد منها
await clickText('.door-next-opt', 'قضايا هذا الفصل'); await wait(1500)
ok('القضايا من الباب: ' + await path(), (await path()).startsWith('/lab/cases?ch=2') && !(await p.$('.entrance')))
const shelf = await p.evaluate(() => ({ h: document.querySelector('.cases-head h1')?.textContent, n: document.querySelectorAll('.shelf li').length, back: document.querySelector('.journey-back')?.textContent, chips: !!document.querySelector('.cases-filter') }))
ok(`قضايا الفصل 2 فقط (${shelf.n} ملفًا)، و«العودة إلى الرحلة» في أعلاها، بلا تصفية فصول`, shelf.n === ch2 && shelf.back === 'العودة إلى الرحلة' && !shelf.chips)
await p.screenshot({ path: `${OUT}/2-cases-ch2-360.png` })
const first = await p.evaluate(() => document.querySelector('.shelf .case-title')?.textContent ?? '')
const file = cases.find(c => c.title === first)!
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.shelf .case-file')?.click()); await wait(400)
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.run-go')?.click()); await wait(300)
for (const part of file.parts) {
  await p.evaluate(w => [...document.querySelectorAll<HTMLButtonElement>('.run-opt')].find(x => x.textContent?.includes(w))?.click(), part.options[part.answer]); await wait(200)
  await p.evaluate(() => document.querySelector<HTMLButtonElement>('.run-fb .btn-torch')?.click()); await wait(250)
}
ok('القضية حُلّت: ' + await p.evaluate(() => document.querySelector('.big-stamp')?.textContent), (await p.evaluate(() => document.querySelector('.big-stamp')?.textContent)) === 'حُلّت')
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.journey-back')?.click()); await wait(2500)
ok('العودة إلى الرحلة: مدخل الفصل التالي ' + await path(), (await path()) === '/story/3' && !!(await p.$('.entrance')))
await p.screenshot({ path: `${OUT}/3-back-to-journey-360.png` })
ok('القضية المحلولة محفوظة', await p.evaluate(id => JSON.parse(localStorage.getItem('rasin-night:cases:v1') ?? '{}')[id] === 'solved', file.id))

// المتابعة من باب الفصل 2 المفتوح (محفوظ): العدد ١ من …، ثم إلى الفصل 3
await p.evaluate(() => document.querySelector<HTMLButtonElement>('.ent-cta')?.click()); await wait(2500)
await menuItem('المصعد')
await p.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a.lift-row')].find(x => x.getAttribute('href') === '/story/2')?.click()); await wait(2500)
await p.evaluate(() => document.querySelector('.sc-door')?.scrollIntoView({ block: 'center' })); await wait(400)
const count = await p.evaluate(() => document.querySelector('.door-next-opt small')?.textContent)
ok('الباب المحفوظ بلا أسئلة، والعدد: ' + count, !!(await p.$('.door-next')) && count === `حُلّت ١ من ${ch2.toLocaleString('ar-SA')}`)
await clickText('.door-next-opt', 'المتابعة إلى الفصل التالي'); await wait(1500)
ok('المتابعة: ' + await path(), (await path()) === '/story/3')

// ───────── 3) «باب الردهة»: الخياران بقضايا الفصل الأول ─────────
await p.evaluate(() => { localStorage.removeItem('rasin-night:hall:v1'); localStorage.setItem('rasin-night:doors:v1', '[1]') })
await enterAt(2)
ok('الفصل 2 من المصعد مباشرة، وباب الردهة باقٍ لمن تطلبه', !(await p.$('.hall')) && (await path()) === '/story/2')
await clickText('.sc-pass', 'باب الردهة'); await wait(800)
ok('باب الردهة', !!(await p.$('.hall')))
console.log('  نجاح:', await door('.hall-door .btn-torch', true))
await wait(6000)
const hallOpts = await p.evaluate(() => [...document.querySelectorAll('.door-next-opt')].map(x => x.textContent))
ok('باب الردهة بعد الفتح: يبقى بالخيارين ' + hallOpts.join(' | '), (await path()) === '/story/2' && !!(await p.$('.hall')) && hallOpts.length === 2)
await p.screenshot({ path: `${OUT}/4-hall-opened-360.png` })
await clickText('.door-next-opt', 'المتابعة إلى الفصل التالي'); await wait(2000)
ok('المتابعة من باب الردهة: مدخل الفصل 2', !(await p.$('.hall')) && !!(await p.$('.entrance')))
await b.close()

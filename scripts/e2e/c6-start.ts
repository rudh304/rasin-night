// CHANGES-6 §6–§8 على مقاس جوال: الجوال أمام البوابة، ثم الصينية عند التفتيش، ثم أم ورق وورقتها، ودعاء الموتى منبثقًا.
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2] ?? 'preview/c6'
const W = Number(process.argv[3] ?? 360), H = Number(process.argv[4] ?? 640)
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
p.on('pageerror', e => console.error('pageerror', String(e).slice(0, 300)))
await p.emulate({ viewport: { width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
type R = { __rasin: { where: () => number[]; place: (x: number, z: number, yaw: number, pitch?: number) => void; screenOf: (id: string) => [number, number] | null; focus: () => string | null } }
const rasin = <T,>(f: (r: R['__rasin']) => T) => p.evaluate(f as never, undefined as never) as Promise<T>
const where = () => p.evaluate(() => (window as unknown as R).__rasin.where())
const place = (x: number, z: number, yaw: number, pitch = 0) => p.evaluate((a, b2, c, d) => (window as unknown as R).__rasin.place(a, b2, c, d), x, z, yaw, pitch)
const guide = () => p.evaluate(() => document.querySelector('.w-guide.on')?.textContent ?? '')
const tapHot = async (id: string) => {
  const s = await p.evaluate(i => (window as unknown as R).__rasin.screenOf(i), id)
  if (!s) throw new Error('لا يظهر: ' + id)
  await p.touchscreen.tap(s[0], s[1])
}
const menu = async () => {
  await p.click('.w-dot'); await wait(300)
  const items = await p.evaluate(() => [...document.querySelectorAll('.w-mi')].slice(0, 2).map(x => (x.textContent ?? '').trim() + ((x as HTMLButtonElement).disabled ? ' [خافت]' : '') + (x.querySelector('.w-mi-dot') ? ' [نقطة]' : '')))
  return items
}
const closeMenu = async () => { await p.click('.w-menu-x'); await wait(250) }
void rasin

await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('rasin-night:story:v3', JSON.stringify({ introSeen: true, sound: false, doors: [], papers: [], evidence: [], door: {}, scenes: [], gates: [] })) })
await p.goto('http://localhost:5199/story/1', { waitUntil: 'load' })
await p.waitForSelector('.world3d.ready', { timeout: 90000 })
console.log('البداية:', await where())
// يرتفع الجوال وحده أمام البوابة
await p.waitForSelector('.ph-layer.first', { timeout: 12000 })
await wait(4200)
await p.screenshot({ path: `${OUT}/1-gate-phone-${W}.png` })
console.log('إشعارات القفل:', await p.evaluate(() => [...document.querySelectorAll('.ph-notice')].map(n => n.querySelector('.ph-n-head span')?.textContent + (n.querySelector('.ph-unread') ? '•' : ''))).then(x => x.join(' | ')))
console.log('منبثق قبل الرسالة؟', !!(await p.$('.ph-banner')))
await p.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.ph-notice.hot button')][0]?.click())
for (let i = 0; i < 6; i++) { await wait(300); await p.evaluate(() => document.querySelector<HTMLElement>('.ph-thread')?.click()) }
await wait(2400)
console.log('منبثق بعد الرسالة؟', !!(await p.$('.ph-banner')), await p.evaluate(() => document.querySelector('.ph-banner')?.textContent))
await p.screenshot({ path: `${OUT}/2-after-message-${W}.png` })
await wait(4500)
console.log('المنبثق اختفى بعد 4 ثوانٍ؟', !(await p.$('.ph-banner')))
// البوابة مغلقة قبل الإغلاق؛ بعده تنفتح
await p.click('.ph-go-alone'); await wait(2600)
console.log('تلميح ☰:', await p.evaluate(() => document.querySelector('.w-dot-tip')?.textContent))
console.log('القائمة:', (await menu()).join(' | ')); await closeMenu()
await place(43, 61.2, 0)
await p.keyboard.down('KeyW'); await wait(1600); await p.keyboard.up('KeyW')
console.log('عبور البوابة بعد فتحها (z < 60):', (await where())[1] < 60)
await p.screenshot({ path: `${OUT}/3-gate-open-${W}.png` })

// التفتيش: لا عبور قبل وضع الأغراض
await place(43.2, 38.9, 0)
await wait(500)
await p.keyboard.down('KeyW'); await wait(1800); await p.keyboard.up('KeyW')
console.log('لا عبور قبل الصينية (z ≥ 37.9):', (await where())[1] >= 37.9, await where())
await place(44.3, 39.2, -Math.PI / 2, -0.35)
await wait(900)
console.log('التعليمة عند الصينية:', await guide())
await p.screenshot({ path: `${OUT}/4-tray-${W}.png` })
await tapHot('tray')
await wait(1300)
await p.screenshot({ path: `${OUT}/5-tray-drop-${W}.png` })
console.log('القائمة والجوال في الصينية:', (await menu()).join(' | '))
await p.screenshot({ path: `${OUT}/6-menu-tray-${W}.png` }); await closeMenu()
await wait(8000)
await place(43.2, 38.9, 0)
await p.keyboard.down('KeyW'); await wait(1800); await p.keyboard.up('KeyW')
console.log('العبور بعد وضع الأغراض:', (await where())[1] < 37.9)
await place(44.3, 36.85, -Math.PI / 2, -0.35)
await wait(900)
console.log('التعليمة بعد العبور:', await guide())
await p.screenshot({ path: `${OUT}/7-collect-${W}.png` })
await tapHot('tray'); await wait(600)
console.log('بعد الاستلام:', await p.evaluate(() => document.querySelector('.w-dot-tip')?.textContent))
await p.screenshot({ path: `${OUT}/8-collected-${W}.png` })
console.log('القائمة بعد الاستلام:', (await menu()).join(' | ')); await closeMenu()

// الاستقبال: أم ورق، والبطاقة ثم ورقة الغرفة 1 مباشرة
await place(44.3, 32.9, -Math.PI / 2)
await p.keyboard.down('KeyA'); await wait(300); await p.keyboard.up('KeyA')
const lines: string[] = []
for (let i = 0; i < 14; i++) {
  await wait(700)
  const t = await p.evaluate(() => document.querySelector('.w-sub button')?.getAttribute('aria-label') ?? (document.querySelector('.w-gift') ? '[البطاقة]' : ''))
  if (t && lines[lines.length - 1] !== t) lines.push(t)
  await p.evaluate(() => (document.querySelector<HTMLElement>('.w-sub button') ?? document.querySelector<HTMLElement>('.w-gift'))?.click())
}
console.log('لقاء أم ورق:\n  ' + lines.join('\n  '))
console.log('الأوراق:', await p.evaluate(() => JSON.parse(localStorage.getItem('rasin-night:story:v3')!).papers))
await b.close()

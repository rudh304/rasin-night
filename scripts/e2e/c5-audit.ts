// CHANGES-5 §12: لا خطاب مؤنث في تعليمات الواجهة، ولا ذكر للنسخة الخفيفة. يقرأ النص الظاهر وaria وplaceholder.
import puppeteer from 'puppeteer-core'
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const p = await b.newPage()
await p.emulate({ viewport: { width: 360, height: 640, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' })
await p.goto('http://localhost:5199/', { waitUntil: 'load' })
await p.evaluate(() => {
  localStorage.setItem('rasin-night:doors:v1', '[1]')
  sessionStorage.setItem('rasin-night:story:v2', JSON.stringify({ introSeen: false, arrived: true, phone: true, card: true, omMet: true, mizlajMet: true, gates: [2, 8], scenes: [2], papers: [], doors: [1], evidence: [], door: {}, sound: false }))
})
// إشارات الخطاب المؤنث في التعليمات (أفعال أمر وضمائر)، وكلام الشخصيات مستثنى بأسمائه
const BAD = /(^|[\s«(:،])((ا|أ|إ)[ء-ي]{1,7}ي|[ء-ي]+يها|ت[ء-ي]{2,6}ين|[ء-ي]+تِ|أنتِ)(?=$|[\s».،؟!:)])/u
const OK = /^(الأصلي|الإنجليزي|العربي|الأمني|الثاني|الحالي|التالي|الماضي|الآلي|الأساسي|الخارجي|الداخلي|النهائي|الأعلى|أشتري|أبدأ|أنهيت|أعرفها|أراجعها|أخطائي|اللي|المرشدي|السري|الذاتي|الإلكتروني|الفعلي|المادي|التقني|القانوني|الأمامي|الخلفي|الافتراضي|الشخصي|الإداري|العملي|الضوئي|البشري|الجغرافي|الإضافي|الاحتياطي|التلقائي|الوظيفي|الجزئي|الكلي|اليدوي|المالي|المرئي|التنظيمي|الحقيقي|المنطقي|التعليمي|المهني|العلمي|اليومي|الدولي|الفني|الكافي|الرئيسي|المتبقي|السفلي|العلوي|الأولي|الانتقالي|المستقبلي|القياسي|الاستراتيجي|التشغيلي|الأخلاقي|الاجتماعي|الإجرائي|الاستباقي|الدوري|التصحيحي|الوقائي|الكشفي|الرادع|المعياري|المؤسسي|الإجمالي|التفاعلي|الآني|الأدنى|الإحصائي|التجاري|الحكومي|الصناعي|الطبيعي|الإقليمي|الوطني|المحلي|الأوروبي|العالمي|الرقمي|السيبراني|الجنائي|المدني|الإلزامي|الاختياري|الكمي|النوعي|الاتصالي|الإعلامي|الاستثنائي)$/
const pages = ['/', '/ch/1', '/ch/4', '/lab', '/lab/quiz', '/lab/cards', '/lab/cases', '/lab/compare', '/lab/order', '/lab/match', '/lab/mistakes', '/lab/glossary', '/lab/night', '/lab/progress', '/story/2', '/plot']
const hits = new Map<string, Set<string>>()
for (const url of pages) {
  await p.goto('http://localhost:5199' + url, { waitUntil: 'load' }); await wait(700)
  // نصوص الواجهة فقط: لا محتوى الفصول (.paper/.thread-sec/.lab question text) ولا كلام الشخصيات
  // نص لا دالة: tsx يضيف __name إلى الدوال المسماة فلا تعمل في المتصفح
  const texts = await p.evaluate(`(() => {
    const sel = '.paper, .thread-sec, .chapter-intro, .q-text, .q-opts, .w-sub, .speech, .ph-bubble, .ph-screen, .flash, .case-story, .tool-object, .glossary-list, .night, .ix-sections, .ix-title'
    const out = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let n
    while ((n = walker.nextNode())) { const el = n.parentElement; if (el && !el.closest(sel) && n.textContent.trim()) out.push(n.textContent.trim()) }
    for (const el of document.querySelectorAll('[aria-label], [placeholder], [title]')) if (!el.closest(sel)) out.push(el.getAttribute('aria-label') || '', el.getAttribute('placeholder') || '', el.getAttribute('title') || '')
    return out.filter(Boolean)
  })()`) as string[]
  for (const t of texts) {
    if (/خفيفة/.test(t)) (hits.get(url) ?? hits.set(url, new Set()).get(url)!).add('خفيفة: ' + t)
    for (const w of t.split(/[\s«»(),.،؟!:]+/)) if (BAD.test(' ' + w + ' ') && !OK.test(w)) (hits.get(url) ?? hits.set(url, new Set()).get(url)!).add(w + ' ← ' + t.slice(0, 70))
  }
}
for (const [u, s] of hits) console.log(u, '\n  ' + [...s].join('\n  '))
if (!hits.size) console.log('لا شيء')
await b.close()

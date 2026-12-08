// صور تُلصق على أسطح المشهد (شاشة الجوال، شاشة الاستقبال، لوحة الإرشاد...)
// تُرسم من HTML ليتشكل الخط العربي صحيحًا. التشغيل: npx tsx tools/blender/make_textures.ts
import puppeteer from 'puppeteer-core'
import { mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'textures')
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;600;700&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet">`
const base = `*{margin:0;box-sizing:border-box}body{font-family:Alexandria,sans-serif;direction:rtl;overflow:hidden}`

// أيقونات أصلية بعمق وتدرج (لا تقلد تطبيقًا معروفًا)
const icon = (id: string, a: string, b: string, glyph: string) => `<svg width="72" height="72" viewBox="0 0 72 72">
  <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
  <linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="72" height="72" rx="20" fill="url(#g${id})"/>${glyph}<rect width="72" height="72" rx="20" fill="url(#s${id})"/></svg>`
const ICONS: Record<string, string> = {
  unknown: icon('u', '#6b6f80', '#3b3f4f', `<circle cx="36" cy="28" r="11" fill="#f2c94c"/><path d="M16 58c3-12 12-17 20-17s17 5 20 17z" fill="#f2c94c"/>`),
  chat: icon('c', '#4fd1a5', '#1f8f6c', `<path d="M18 22h36a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H34l-10 8v-8h-6a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" fill="#fff"/><circle cx="28" cy="35" r="3" fill="#1f8f6c"/><circle cx="36" cy="35" r="3" fill="#1f8f6c"/><circle cx="44" cy="35" r="3" fill="#1f8f6c"/>`),
  cal: icon('k', '#ffffff', '#dfe3ea', `<rect x="0" y="0" width="72" height="22" rx="0" fill="#e5484d"/><text x="36" y="58" font-size="30" font-weight="700" text-anchor="middle" fill="#222" font-family="Alexandria">30</text>`),
  alarm: icon('a', '#ffb05c', '#e0661f', `<circle cx="36" cy="39" r="17" fill="#fff"/><path d="M36 39V28M36 39l8 5" stroke="#e0661f" stroke-width="4" stroke-linecap="round"/><path d="M17 22l8-6M55 22l-8-6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  notes: icon('n', '#ffe27a', '#f2b632', `<rect x="18" y="16" width="36" height="42" rx="5" fill="#fffdf2"/><path d="M24 28h24M24 36h24M24 44h16" stroke="#d9a520" stroke-width="3" stroke-linecap="round"/>`),
  mail: icon('m', '#6aa8ff', '#2f63d8', `<rect x="14" y="22" width="44" height="30" rx="5" fill="#fff"/><path d="M15 25l21 15 21-15" stroke="#2f63d8" stroke-width="3.5" fill="none" stroke-linejoin="round"/>`),
}

const pages: Record<string, { w: number; h: number; html: string }> = {
  // شاشة قفل الجوال (CHANGES-4 §10–11): بجعة على بحيرة ليلية، 1:47 والطائف 17°،
  // الإشعارات القديمة حرفيًا، وفوقها «رقم مجهول» مميزًا بالأصفر لحظة الرنين. تصميم وأيقونات أصلية.
  phone_lock: {
    w: 900, h: 1950, html: `<style>${base}
      body{width:900px;height:1950px;color:#f3f5fa;background:#070b18}
      .wall{position:absolute;inset:0}
      .t{position:absolute;top:150px;width:100%;text-align:center;font-weight:300;font-size:250px;letter-spacing:-6px;direction:ltr;text-shadow:0 6px 40px rgba(0,0,0,.35)}
      .w{position:absolute;top:118px;width:100%;text-align:center;font-size:40px;opacity:.85}
      .list{position:absolute;top:500px;left:40px;right:40px;display:flex;flex-direction:column;gap:18px}
      .n{display:flex;gap:24px;align-items:flex-start;padding:24px 28px;border-radius:40px;background:rgba(28,34,58,.55);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.12)}
      .n.hot{background:rgba(242,201,76,.92);color:#1b1505;border:0;box-shadow:0 10px 40px rgba(242,201,76,.35)}
      .n .ic{flex:none;width:72px;height:72px;border-radius:20px;display:grid;place-items:center}
      .n .tx{flex:1;min-width:0}
      .n .h{display:flex;justify-content:space-between;font-size:26px;opacity:.75}
      .n .b{margin-top:6px;font-size:32px;line-height:1.35}
      .n.hot .b{font-weight:700;font-size:38px}
    </style>
    <svg class="wall" viewBox="0 0 900 1950" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1330"/><stop offset=".55" stop-color="#1c2b5a"/><stop offset=".62" stop-color="#2a3b6e"/></linearGradient>
        <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2c58"/><stop offset="1" stop-color="#050916"/></linearGradient>
        <radialGradient id="glow"><stop offset="0" stop-color="#fff6dc" stop-opacity=".9"/><stop offset=".25" stop-color="#f6e7b8" stop-opacity=".35"/><stop offset="1" stop-color="#f6e7b8" stop-opacity="0"/></radialGradient>
        <linearGradient id="swan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d2e6"/></linearGradient>
      </defs>
      <rect width="900" height="1640" fill="url(#sky)"/>
      <circle cx="700" cy="1500" r="200" fill="url(#glow)"/>
      <circle cx="700" cy="1500" r="52" fill="#fbf3dc"/>
      <rect y="1630" width="900" height="320" fill="url(#lake)"/>
      <ellipse cx="700" cy="1700" rx="30" ry="80" fill="#f6e7b8" opacity=".2"/>
      <g stroke="#9fb3e6" stroke-opacity=".25" stroke-width="3" fill="none">
        <path d="M80 1760 q60 -10 120 0"/><path d="M560 1820 q80 -12 160 0"/><path d="M200 1880 q70 -10 140 0"/>
      </g>
      <g transform="translate(250 1715) scale(.78)">
        <path d="M0 0 C 40 -70 150 -80 230 -40 C 260 -30 280 -10 290 0 Z" fill="url(#swan)"/>
        <path d="M60 -30 C 10 -60 -10 -120 40 -190 C 70 -230 120 -230 128 -195 C 132 -175 118 -160 100 -168 C 80 -176 70 -150 74 -120 C 80 -80 110 -55 120 -40 Z" fill="url(#swan)"/>
        <path d="M128 -200 l40 14 l-36 6 z" fill="#e2913b"/>
        <circle cx="114" cy="-198" r="5" fill="#1b2340"/>
        <g opacity=".28" transform="scale(1 -1)"><path d="M0 0 C 40 -70 150 -80 230 -40 C 260 -30 280 -10 290 0 Z" fill="#dfe6f5"/><path d="M60 -30 C 10 -60 -10 -120 40 -190 C 70 -230 120 -230 128 -195 C 132 -175 118 -160 100 -168 C 80 -176 70 -150 74 -120 C 80 -80 110 -55 120 -40 Z" fill="#dfe6f5"/></g>
      </g>
    </svg>
    <div class="w">الطائف <span dir="ltr">17°</span></div><div class="t">1:47</div>
    <div class="list">
      ${[
        ['hot', 'unknown', 'رقم مجهول', 'الآن', 'رسالة جديدة'],
        ['', 'notes', 'الملاحظات', '11:58 م', 'لازم أستأنف النادي. من الأحد إن شاء الله'],
        ['', 'alarm', 'المنبّه', '10:30 م', '«أبدأ المذاكرة». أُجّل 6 مرات'],
        ['', 'chat', 'سوسي · واتساب', '9:13 م', 'لا تقولين عندي مذاكرة'],
        ['', 'chat', 'سوسي · واتساب', '9:12 م', 'يناسبك الخميس نروح السينما؟'],
        ['', 'cal', 'التقويم', '8:00 م', 'فاينل أمن معلومات، 30 ديسمبر'],
        ['', 'mail', 'البريد', '4:05 م', 'بخصوص طلبك رقم 47 للتدريب التعاوني'],
      ].map(([cls, ic, app, time, body]) => `<div class="n ${cls}"><div class="ic">${ICONS[ic]}</div><div class="tx"><div class="h"><span>${app}</span><span>${time}</span></div><div class="b">${body}</div></div></div>`).join('')}
    </div>`,
  },
  // شاشة الاستقبال: تسجيل الزوار
  reception_screen: {
    w: 960, h: 600, html: `<style>${base}
      body{width:960px;height:600px;background:#0f1724;color:#dfe7f1;padding:34px 40px}
      h1{font-size:34px;font-weight:600}.sub{font-size:20px;opacity:.6;margin-top:6px}
      .row{display:flex;justify-content:space-between;align-items:center;margin-top:18px;padding:18px 22px;border-radius:14px;background:#182235;font-size:22px}
      .ok{color:#6fcf97}.wait{color:#f2c94c}.id{font-family:'IBM Plex Mono';opacity:.7;direction:ltr}
    </style><h1>تسجيل الزوار</h1><div class="sub">الردهة والاستقبال · G-06</div>
    <div class="row"><span>زيارة مسجلة مسبقًا</span><span class="id">V-0147</span><span class="wait">بانتظار البطاقة</span></div>
    <div class="row"><span>المرافق</span><span class="id">--:--</span><span class="ok">متاح</span></div>
    <div class="row"><span>البوابات الدوارة</span><span class="id">TS-G01</span><span class="ok">مقفلة</span></div>`,
  },
  // لوحة إرشاد الردهة
  sign_lobby: {
    w: 1200, h: 520, html: `<style>${base}
      body{width:1200px;height:520px;background:#1d1a17;color:#efe6d6;padding:46px 60px}
      .r{display:flex;align-items:center;gap:30px;font-size:46px;padding:22px 0;border-bottom:2px solid #3a332b}
      .r:last-child{border:0}.a{font-size:54px;color:#d9a441;width:60px;text-align:center}
      .e{font-size:24px;opacity:.55;margin-inline-start:auto;direction:ltr;font-family:'IBM Plex Mono'}
    </style>
    <div class="r"><span class="a">→</span><span>قاعات الاجتماعات والتدريب</span><span class="e">G-01 · G-02 · G-03</span></div>
    <div class="r"><span class="a">↑</span><span>البوابات الدوارة · الموظفون</span><span class="e">TS-G01</span></div>
    <div class="r"><span class="a">←</span><span>الاستقبال</span><span class="e">G-06</span></div>`,
  },
  // لافتة فوق الباب الغربي للردهة (12,20): يؤدي إلى ممر الزوار G-04
  sign_door: {
    w: 1000, h: 170, html: `<style>${base}
      body{width:1000px;height:170px;background:#1d1a17;color:#efe6d6;display:flex;align-items:center;justify-content:space-between;padding:0 44px;font-size:52px}
      span{font-size:30px;opacity:.55;direction:ltr;font-family:'IBM Plex Mono'}
    </style>ممر الزوار<span>G-04</span>`,
  },
  // لافتة الاستقبال الصغيرة على المكتب
  sign_reception: {
    w: 800, h: 160, html: `<style>${base}
      body{width:800px;height:160px;background:#16130f;color:#e8d9b8;display:flex;align-items:center;justify-content:center;gap:28px;font-size:64px;font-weight:600}
      span{font-size:30px;opacity:.6;font-weight:400;direction:ltr}
    </style>الاستقبال<span>RECEPTION</span>`,
  },
  // شاشات غرفة التحكم خلف النافذة المقاومة: صور كاميرات مجردة
  control_wall: {
    w: 1200, h: 400, html: `<style>${base}
      body{width:1200px;height:400px;background:#05080c;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(2,1fr);gap:10px;padding:10px}
      div{border-radius:4px;background:linear-gradient(160deg,#1f3b4d,#0d1a24);position:relative;overflow:hidden}
      div::after{content:attr(data-id);position:absolute;bottom:8px;left:10px;font:500 16px 'IBM Plex Mono';color:#9fd3c7}
      div:nth-child(3n){background:linear-gradient(200deg,#2d3a2a,#10160f)}div:nth-child(4n){background:linear-gradient(120deg,#3b3326,#14110c)}
      i{position:absolute;inset:30% 20% 20% 30%;border:2px solid rgba(160,220,200,.35)}
    </style>${['CF-G01', 'CF-G02', 'CF-G03', 'CF-G04', 'CF-G15', 'CF-S1', 'CF-S3', 'CF-S4', 'CP-S3', 'CP-S4', 'CF-G05', 'CF-G08'].map(id => `<div data-id="${id}"><i></i></div>`).join('')}`,
  },
  // شاشة أم ورق: عينان قوسان أخضران (رايقة) كما في reference/characters.html
  printer_eyes: {
    w: 600, h: 180, html: `<style>${base}
      body{width:600px;height:180px;background:radial-gradient(80% 120% at 50% 40%,#1d2523,#0c100f)}
      svg{position:absolute;inset:0}
    </style><svg viewBox="0 0 600 180"><g fill="none" stroke="#6fcf97" stroke-width="20" stroke-linecap="round">
      <path d="M150 112 Q200 52 250 112"/><path d="M350 112 Q400 52 450 112"/></g></svg>`,
  },
  // لوحتان فنيتان أصليتان للردهة: حصن وقمر، والخيط الأحمر
  art_moon: {
    w: 900, h: 600, html: `<style>${base}body{width:900px;height:600px;background:linear-gradient(#0b1330,#22395A)}</style>
    <svg viewBox="0 0 900 600" style="position:absolute;inset:0">
      <circle cx="640" cy="170" r="150" fill="#F2C94C" opacity=".08"/><circle cx="640" cy="170" r="90" fill="#F2C94C" opacity=".9"/>
      <path d="M0 470 L180 470 L180 330 L260 330 L260 300 L300 300 L300 330 L420 330 L420 260 L520 260 L520 470 L900 470 L900 600 L0 600Z" fill="#0F1416"/>
      <g fill="#E1B04F"><rect x="210" y="380" width="22" height="30"/><rect x="450" y="310" width="22" height="30"/><rect x="360" y="400" width="22" height="30"/></g>
      <path d="M0 520 Q450 480 900 530" stroke="#6CC296" stroke-width="4" fill="none" opacity=".7"/>
    </svg>`,
  },
  art_thread: {
    w: 600, h: 800, html: `<style>${base}body{width:600px;height:800px;background:#EFE6D2}</style>
    <svg viewBox="0 0 600 800" style="position:absolute;inset:0">
      <g fill="#22395A"><circle cx="150" cy="160" r="40"/><rect x="360" y="120" width="90" height="90" rx="8"/><path d="M120 560 l70 -120 l70 120z"/></g>
      <circle cx="430" cy="620" r="55" fill="none" stroke="#22395A" stroke-width="14"/>
      <path d="M150 160 L405 165 L190 500 L430 620" stroke="#AE3F2A" stroke-width="6" fill="none"/>
      <g fill="#F2C94C"><circle cx="150" cy="160" r="9"/><circle cx="405" cy="165" r="9"/><circle cx="190" cy="500" r="9"/><circle cx="430" cy="620" r="9"/></g>
    </svg>`,
  },
  // شاشة جهاز الأشعة عند الحارس
  xray_screen: {
    w: 640, h: 400, html: `<style>${base}
      body{width:640px;height:400px;background:#0a0f14;padding:20px}
      .v{height:300px;border-radius:8px;background:linear-gradient(90deg,#1b3a5c,#4f7fa8 40%,#e0a64a 55%,#3a6e9e 70%,#14304e);opacity:.85}
      .t{margin-top:14px;font-size:24px;color:#cfe0ee;display:flex;justify-content:space-between}
      .t b{color:#6fcf97;font-weight:600}
    </style><div class="v"></div><div class="t"><span>XR-G01</span><b>جاهز</b></div>`,
  },
}

await mkdir(OUT, { recursive: true })
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage()
for (const [name, p] of Object.entries(pages)) {
  await page.setViewport({ width: p.w, height: p.h })
  await page.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${FONTS}</head><body>${p.html}</body></html>`, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: join(OUT, `${name}.png`) })
  console.log('✓', name)
}
await browser.close()

import { S } from './data-b.js'
import { ESS, SORT, NIGHT } from './data-c.js'
import { BANK } from './bank.js'
import { MAPS, EXTRA } from './data-m.js'
import { ICONS } from './icons.js'

const $ = i => document.getElementById(i), view = $('view'), tabs = $('tabs')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/3-2-1|https?:\/\/|M0H@mM@D/g, m => `<bdi dir="ltr">${m}</bdi>`)
const ic = n => `<svg class="i" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`
const CI = { 1: 'magnifying-glass', 2: 'shield-check', 3: 'lock-key', 4: 'identification-badge', 5: 'camera', 6: 'device-mobile', 7: 'chart-line-up' }
const Z = { 1: '#6CC296', 2: '#7FA9DE', 3: '#E1B04F', 4: '#E1B04F', 5: '#F08A72', 6: '#6CC296', 7: '#E1B04F' }
const ROOM = { 1: ['الردهة والاستقبال', 'الأرضي'], 2: ['قاعة التوعية والتدريب', 'الأرضي'], 3: ['حماية المعلومات والأنظمة', 'الأول'], 4: ['إدارة البيانات والخصوصية', 'الثاني'], 5: ['غرفة الحراسة والتحكم الأمني', 'الأرضي'], 6: ['خزائن أمانات الزوار', 'الأرضي'], 7: ['مخاطر وأصول المعلومات', 'الثاني'] }
const SHORT = { 1: 'المقدمة والهجمات', 2: 'المثلث الأمني', 3: 'الاستراتيجيات', 4: 'نظام PDPL', 5: 'الأمن المادي', 6: 'حماية الأفراد', 7: 'إدارة المخاطر' }

/* ترتيب ثابت للخيارات حسب رقم السؤال */
function seeded(a, seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); a = [...a]; for (let i = a.length - 1; i > 0; i--) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; const j = (h >>> 0) % (i + 1);[a[i], a[j]] = [a[j], a[i]] } return a }
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

const TF = ['صح', 'خطأ'], all = [], by = {}
for (const c of [1, 2, 3, 4, 5, 6, 7]) {
  const l = []
  const add = (id, k, q, a, w, e) => l.push(k === 'tf' ? { id, c, k, q, o: TF, a: a ? TF[0] : TF[1], e } : { id, c, k, q, o: seeded([a, ...w], id + 'x'), a, e })
  S[c].tf.forEach(([q, a, e], i) => add(`${c}t${i}`, 'tf', q, a, null, e))
  S[c].mc.forEach(([q, a, w, e], i) => add(`${c}m${i}`, 'mc', q, a, w, e))
  for (const b of BANK) if (b[1] === c) b[2] === 'tf' ? add(b[0], 'tf', b[3], b[4], null, b[5]) : add(b[0], 'mc', b[3], b[4], b[5], b[6])
  by[c] = seeded(l, 'ch' + c); all.push(...by[c])
}
const QI = Object.fromEntries(all.map(q => [q.id, q])), EI = Object.fromEntries(ESS.map(e => [e.id, e]))
const PARTS = [['tf', 'صح وخطأ'], ['mc', 'اختيار من متعدد']]

/* الحفظ في الجهاز فقط، والصفحة تعمل بدونه */
const KEY = 'rasin-final:v1'
let st = { ans: {}, ess: {}, sort: {}, exam: null, ec: 5, m: {}, fl: {} }
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.ans) st = { ...st, ...v } } catch { /* التخزين غير متاح */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)) } catch { /* التخزين غير متاح */ } }

const right = q => st.ans[q.id] === q.a
const pct = c => Math.round(by[c].filter(right).length * 100 / by[c].length)
const essOk = e => (st.ess[e.id]?.p || []).length === e.p.length
const wrongs = () => all.filter(q => st.ans[q.id] !== undefined && !right(q))
const verdict = p => p < 60 ? ['النسيان أفلت', '#F07467'] : p < 90 ? ['تحت المراقبة', '#F2C94C'] : ['اعترف بكل شيء', '#6CC296']

const R = [['home', 'الواجهة', 0, 'house'], ...[1, 2, 3, 4, 5, 6, 7].map(c => ['ch' + c, String(c), c]), ['essay', 'المقالي', 0, 'pencil-line'], ['sort', 'المشتبه بهم', 0, 'users-three'], ['night', 'لوحة الأدلة', 0, 'push-pin'], ['wrong', 'أخطائي', 0, 'archive'], ['exam', 'الاختبار', 0, 'exam']]
const route = () => { const h = location.hash.slice(1); return R.some(r => r[0] === h) ? h : 'home' }
let tick, redo = null, cell = null, ask = null

const table = (rows, hd) => `<table class="c${rows[0].length}">${hd ? `<thead><tr>${hd.map(x => `<th scope="col">${fmt(x)}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map((c, j) => j ? `<td>${fmt(c)}</td>` : `<th scope="row">${fmt(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`
const IC = [[/^ببساطة/, 'lightbulb'], [/فخاخ|×/, 'warning'], [/كم عدد|أرقام|مؤشر/, 'hash'], [/تواريخ|القوانين/, 'calendar-dots'], [/المسؤول|منصة/, 'buildings'], [/مثال|تهديد|IDS|OTP|علامات/, 'siren'], [/الهجمات|القوة الغاشمة|يخترق/, 'bug'], [/كلمة المرور/, 'password'], [/تشفير|الوصول|IAM/, 'key'], [/حقوق|2FA/, 'user-gear'], [/يحق|الأسس|المبادئ|الحوكمة/, 'gavel'], [/المراقبة/, 'camera'], [/الحواجز|القيود/, 'wall'], [/البيئية/, 'thermometer'], [/النسخ|التحديثات/, 'floppy-disk'], [/الروابط/, 'link'], [/الهاتف|إعدادات/, 'device-mobile'], [/الصمود|أهميت|استمرارية/, 'chart-line-up'], [/أهداف|يحقق/, 'target'], [/خطوات|تسلسل|عملية|السبع|الستة|الست$/, 'list-numbers'], [/تعريف|مصطلحات/, 'book-open']]
const cardIcon = h => (IC.find(([r]) => r.test(h)) || [0, 'note'])[1]
function card([h, items, mode = 0, hd]) {
  const easy = h === 'ببساطة', tag = mode ? 'ol' : 'ul'
  return `<div class="card pp${easy ? ' easy' : /^فخاخ|×/.test(h) ? ' trap' : ''}"><h4>${ic(cardIcon(h))}<span>${fmt(h.replace(/ ×$/, ''))}</span></h4>${mode > 1 ? table(items, hd) : `<${tag}>${items.map(i => `<li>${fmt(i)}</li>`).join('')}</${tag}>`}${easy ? '<small>تشبيه للفهم، وليس تعريفًا من المنهج.</small>' : ''}</div>`
}
function qHTML(q, n, ex) {
  const pick = (ex ? st.exam.ans : st.ans)[q.id], show = ex ? st.exam.done : pick !== undefined
  const opts = q.o.map((t, i) => `<button class="opt${show ? t === q.a ? ' ok' : t === pick ? ' bad' : '' : t === pick ? ' pick' : ''}" data-q="${q.id}" data-i="${i}"${show ? ' disabled' : ''}>${fmt(t)}</button>`).join('')
  const g = pick === q.a
  return `<div class="q pp" id="q-${q.id}" data-n="${n}"><div class="qt"><i>${n}</i><span>${fmt(q.q)}</span></div><div class="opts ${q.k}">${opts}</div>${show ? `<div class="ex ${g ? 'g' : 'w'}"><strong>${pick === undefined ? 'بدون إجابة.' : g ? 'إجابة صحيحة.' : 'إجابة خاطئة.'}</strong> ${g ? '' : `الصحيح: ${fmt(q.a)}. `}${fmt(q.e)}</div>` : ''}</div>`
}
function qList(l, ex) { let n = 0; return PARTS.map(([k, t]) => { const p = l.filter(q => q.k === k); return p.length ? `<h3 class="part">${t}</h3>${p.map(q => qHTML(q, ++n, ex)).join('')}` : '' }).join('') }
const head = (t, p, tools = '', place = '', z = '') => `<div class="head"${z ? ` style="--z:${z}"` : ''}><div>${place ? `<p class="place">${place}</p>` : ''}<h2>${t}</h2><p>${p}</p></div>${tools ? `<div class="tools">${tools}</div>` : ''}</div>`
const btn = (t, a, x = '', c = '') => `<button class="btn ${c}" data-act="${a}" ${x}>${t}</button>`

function home() {
  const ok = all.filter(right).length, w = wrongs().length
  const win = c => `<a class="win${pct(c) >= 60 ? ' lit' : ''}" href="#ch${c}" style="--z:${Z[c]};--p:${pct(c)}"><b>${c}${ic(CI[c])}</b>${SHORT[c]}<small>${pct(c)}%</small></a>`
  const room = (h, t, s) => `<a class="win" href="#${h}">${ic(R.find(r => r[0] === h)[3])}${t}<small>${s}</small></a>`
  view.innerHTML = `<div class="home"><div><h1>ليلة الفاينل في رَصين</h1><p class="lede">النسيان داخل المبنى، والنوافذ السبع مطفأة. كل إجابة صحيحة تضيء نافذة فصلها أكثر.</p>
  <dl class="stats"><div><dt>${ic('check')}الأسئلة الصحيحة</dt><dd>${ok} من ${all.length}</dd></div><div><dt>${ic('pencil-line')}المقالي المتقن (الفصول 5 و6 و7)</dt><dd>${ESS.filter(essOk).length} من ${ESS.length}</dd></div><div><dt>${ic('archive')}أخطاء تحتاج مراجعة</dt><dd>${w}</dd></div></dl>
  <div class="tools"><a class="btn go" href="#ch${[1, 2, 3, 4, 5, 6, 7].find(c => by[c].some(q => st.ans[q.id] === undefined)) || 1}">${Object.keys(st.ans).length ? 'متابعة المراجعة' : 'بدء المراجعة'}</a><a class="btn" href="#essay">المقالي</a></div></div>
  <nav class="rasin" aria-label="غرف رَصين"><div class="fl roof"><a class="win" href="#exam">${ic('exam')}الاختبار التجريبي</a></div>
  <div class="fl top">${win(7)}${win(4)}</div><div class="fl">${win(3)}${room('essay', 'غرفة التحقيق', 'المقالي')}${room('sort', 'المشتبه بهم', 'فرز سريع')}</div><div class="fl">${win(1)}${win(2)}${win(5)}${win(6)}</div>
  <div class="fl base">${room('night', 'لوحة الأدلة', 'أرقام ومتشابهات')}${room('wrong', 'القضايا المعلقة', 'أخطائي')}</div></nav></div>`
}

/* مصفوفة الفصل السابع */
const IM = ['ضئيل', 'منخفض', 'متوسط', 'كبير', 'كارثي'], LK = ['غير محتمل', 'بعيد', 'عرضي', 'مرجح', 'متكرر']
const LV = [['مرغوب', 'لا إجراء No Action'], ['مقبول', 'مراقبة Monitor'], ['غير مرغوب', 'تنفيذ إجراء Action'], ['غير مقبول', 'إجراء عاجل Urgent Action'], ['كارثي', 'توقف Stop']]
const lv = s => s <= 3 ? 0 : s <= 6 ? 1 : s <= 12 ? 2 : s === 15 ? 3 : 4
function matrix() {
  const info = cell ? `${IM[cell[0] - 1]} (${cell[0]}) × ${LK[cell[1] - 1]} (${cell[1]}) = <b>${cell[0] * cell[1]}</b>. المستوى: <b>${LV[lv(cell[0] * cell[1])][0]}</b>. الإجراء: ${LV[lv(cell[0] * cell[1])][1]}.` : 'اختيار أي خلية يعرض حسابها ومستواها وإجراءها.'
  const a = ask, s = a && a.i * a.l
  return `<h3 class="part">مصفوفة تقييم المخاطر</h3><div class="q pp"><div class="mx"><table><thead><tr><th>التأثير ↓<br>الاحتمالية ←</th>${LK.map((x, j) => `<th scope="col">${x}<br>${j + 1}</th>`).join('')}</tr></thead><tbody>${[5, 4, 3, 2, 1].map(i => `<tr><th scope="row">${IM[i - 1]} ${i}</th>${[1, 2, 3, 4, 5].map(l => `<td><button class="l${lv(i * l)}" data-cell="${i},${l}" aria-pressed="${!!cell && cell[0] === i && cell[1] === l}" aria-label="${IM[i - 1]} في ${LK[l - 1]}: ${i * l}">${i * l}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="ex" aria-live="polite">${info}</div></div>
  <div class="q pp"><div class="qt"><i>؟</i><span>${a ? `تأثير ${IM[a.i - 1]} واحتمالية: ${LK[a.l - 1]}. ما المستوى؟` : 'تحدي المصفوفة: حساب الدرجة وتحديد المستوى من الذاكرة.'}</span></div>${a ? `<div class="opts flow">${LV.map((x, i) => `<button class="opt${a.p === undefined ? '' : i === lv(s) ? ' ok' : i === a.p ? ' bad' : ''}" data-lv="${i}"${a.p === undefined ? '' : ' disabled'}>${x[0]}</button>`).join('')}</div>${a.p === undefined ? '' : `<div class="ex">${a.i} × ${a.l} = ${s}، والإجراء: ${LV[lv(s)][1]}.</div>`}` : ''}<p style="margin-top:10px">${btn(a ? 'خطر آخر' : 'بدء التحدي', 'ask', '', 'go')}</p></div>`
}
const newAsk = () => { ask = { i: 1 + Math.floor(Math.random() * 5), l: 1 + Math.floor(Math.random() * 5) } }

const score = c => { const d = by[c].filter(q => st.ans[q.id] !== undefined); return `${d.filter(right).length} صح من ${d.length} · المجموع ${by[c].length}` }
/* خريطة المفاهيم: التفاصيل تُخفى للتذكر، والنقر على الفرع يكشفها */
let shut = new Set()
function mapHTML(c) {
  const [root, br] = MAPS[c], half = Math.ceil(br.length / 2)
  const one = ([t, i, l], k) => `<div class="br"><button data-br="${k}" aria-expanded="${!shut.has(k)}">${ic(i)}<span>${fmt(t)}</span></button>${shut.has(k) ? `<p>${l.length === 1 ? 'نقطة واحدة' : l.length === 2 ? 'نقطتان' : l.length + ' نقاط'}: من الذاكرة أولًا، ثم النقر.</p>` : `<ul>${l.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`}</div>`
  return `<div class="tools" style="margin-bottom:12px">${btn(shut.size ? ic('eye') + 'إظهار التفاصيل' : ic('eye-slash') + 'إخفاء التفاصيل للتذكر', 'maphide', `data-c="${c}"`, 'go')}</div><div class="map"><svg></svg><div class="side">${br.slice(0, half).map((b, k) => one(b, k)).join('')}</div><div class="root">${fmt(root)}</div><div class="side">${br.slice(half).map((b, k) => one(b, k + half)).join('')}</div></div>`
}
function threads() {
  const m = view.querySelector('.map'); if (!m) return
  const o = m.querySelector('svg').getBoundingClientRect(), r = m.querySelector('.root').getBoundingClientRect(), cx = r.left + r.width / 2 - o.left, cy = r.top - o.top
  m.querySelector('svg').innerHTML = [...m.querySelectorAll('.br')].map(b => { const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - o.left, y = q.top - o.top; return `<path d="M${cx} ${cy}Q${(cx + x) / 2} ${Math.max(cy, y) + 26} ${x} ${y}"/>` }).join('')
}
addEventListener('resize', threads); document.fonts?.ready.then(threads)

/* البطاقات: من جداول الملخص، ومعها بطاقات إضافية */
const DECK = {}
for (const c of [1, 2, 3, 4, 5, 6, 7]) DECK[c] = [
  ...S[c].sum.flatMap(([h, r, m]) => m === 2 && !h.includes('×') && !/^(الخطة|الفوائد)/.test(h) ? r.map((x, i) => ({ id: `${c}|${h}|${i}`, h, f: x[0], b: x[1] })) : []),
  ...EXTRA.filter(x => x[0] === c).map((x, i) => ({ id: `${c}|+|${i}`, h: x[1], f: x[2], b: x[3] }))]
let q4 = {}, flip = false
function cardsHTML(c) {
  const d = DECK[c], known = d.filter(x => st.fl[x.id]).length, q = q4[c] || (q4[c] = shuffle(d.filter(x => !st.fl[x.id]))), x = q[0]
  return `<div class="fc"><p>أعرفها ${known} من ${d.length}. البطاقة التي تُراجع تعود في آخر المجموعة.</p><div class="fbar"><i style="width:${known * 100 / d.length}%"></i></div>${x
    ? `<button class="fcard${flip ? ' back' : ''}" data-act="flip"><small>${fmt(x.h)}</small>${flip ? `<span>${fmt(x.b)}</span>` : `<strong>${fmt(x.f)}</strong><small>ما المقصود؟ النقر يقلب البطاقة</small>`}</button><div class="ftools">${flip ? btn(ic('check') + 'أعرفها', 'know', '', 'go') + btn(ic('arrow-counter-clockwise') + 'أراجعها', 'later') : ''}</div>`
    : `<div class="fcard back"><strong>اكتملت بطاقات الفصل</strong></div><div class="ftools">${btn('مراجعتها من جديد', 'deck', '', 'go')}</div>`}</div>`
}
const STEPS = [['map', 'map-trifold', 'الخريطة'], ['sum', 'note', 'الملخص'], ['fc', 'cards', 'البطاقات'], ['q', 'question', 'الأسئلة']]
let redact = false
function chapter(c) {
  const s = S[c], m = st.m[c] || 'map', n = ESS.filter(e => e.c === c).length
  view.innerHTML = head(`${ic(CI[c])}الفصل ${c}: ${s.t}`, s.s, `<a class="btn" href="/ch/${c}">${ic('book-open')}الفصل كاملًا</a>${s.essay ? `<a class="btn" href="#essay" data-ec="${c}">${ic('pencil-line')}مقالي الفصل: ${n === 10 ? '10 أسئلة' : n + ' سؤالًا'}</a>` : ''}`, `${ROOM[c][0]} · الطابق ${ROOM[c][1]}`, Z[c])
    + `<div class="steps">${STEPS.map(([k, i, t]) => `<button data-act="step" data-m="${k}" data-c="${c}" aria-pressed="${k === m}">${ic(i)}${t}</button>`).join('')}</div>`
    + (m === 'map' ? mapHTML(c)
      : m === 'sum' ? `<div class="tools" style="margin-bottom:14px">${btn(redact ? ic('eye') + 'إظهار الكلمات' : ic('eye-slash') + 'حجب الكلمات المهمة', 'redact', `aria-pressed="${redact}"`)}</div>${redact ? '<p style="margin-bottom:12px;color:var(--dim)">النقر على الشريط الأسود يكشف كلمته.</p>' : ''}<div class="grid${redact ? ' redact' : ''}">${s.sum.map(card).join('')}</div>${s.matrix ? `<div id="mx">${matrix()}</div>` : ''}`
      : m === 'fc' ? cardsHTML(c)
      : `<div class="tools">${btn(ic('archive') + 'إعادة الأخطاء', 'again', `data-c="${c}"`)}${btn(ic('arrow-counter-clockwise') + 'البدء من جديد', 'reset', `data-c="${c}"`)}</div>${qList(by[c])}<div class="score"><span>الفصل ${c}</span><span id="sc">${score(c)}</span></div>`)
  if (m === 'map') threads()
}

function model(e) {
  let h = '', li = ''; const flush = () => { if (li) h += `<ul>${li}</ul>`; li = '' }
  for (const b of e.a) if (typeof b === 'string') li += `<li>${fmt(b)}</li>`; else { flush(); h += b.h ? `<h4>${fmt(b.h)}</h4>` : table(b.t, b.hd) }
  flush(); return h
}
function eHTML(e, n, ex) {
  const s = (ex ? st.exam.ess : st.ess)[e.id] || {}, show = ex ? st.exam.done : s.open, k = (s.p || []).length
  return `<div class="q pp" id="e-${e.id}" data-n="${n}"><div class="qt"><i>${n}</i><span>${fmt(e.q)}${e.tag ? `<span class="tag">${e.tag}</span>` : ''}${!ex && essOk(e) ? '<span class="tag k">متقن</span>' : ''}</span></div>
  <textarea id="t-${e.id}" data-e="${e.id}" aria-label="الإجابة" placeholder="الإفادة هنا، أو على ورقة"${ex && st.exam.done ? ' readonly' : ''}>${esc(s.t || '')}</textarea>
  ${ex ? '' : `<div class="tools">${btn(show ? 'إخفاء الإجابة' : 'الإجابة النموذجية', 'open', `data-e="${e.id}" aria-expanded="${!!show}"`, show ? '' : 'go')}${show ? '' : btn(s.hint ? 'إخفاء مفتاح الحفظ' : ic('key') + 'مفتاح الحفظ', 'hint', `data-e="${e.id}"`)}</div>`}
  ${s.hint || show ? `<p class="hook">${fmt(e.hook)}</p>` : ''}
  ${show ? `<div class="model">${model(e)}</div><div class="pts"><strong>التصحيح الذاتي: <span class="n">${k}</span> من ${e.p.length}</strong>${e.p.map((p, i) => `<label><input type="checkbox" id="p-${e.id}-${i}" data-p="${i}" data-e="${e.id}"${(s.p || []).includes(i) ? ' checked' : ''}><span>${fmt(p)}</span></label>`).join('')}</div>` : ''}</div>`
}
function essay() {
  const l = ESS.filter(e => e.c === st.ec)
  view.innerHTML = head('المقالي', 'سؤال المقالي من الفصل الخامس أو السادس أو السابع. الأفضل كتابة الإجابة أولًا، ثم مقارنتها بالنموذجية وتحديد النقاط المذكورة.', '', 'غرفة التحقيق · تُؤخذ فيها الإفادات')
    + `<div class="tools" style="margin-bottom:16px">${[5, 6, 7].map(c => btn(`الفصل ${c}: ${SHORT[c]} (${ESS.filter(e => e.c === c && essOk(e)).length}/${ESS.filter(e => e.c === c).length})`, 'ec', `data-c="${c}" aria-pressed="${st.ec === c}"`)).join('')}</div>${l.map((e, i) => eHTML(e, i + 1)).join('')}`
}

/* المشتبه بهم: كل وصف يُنسب إلى صاحبه */
const sortBox = i => { const [t, c, who, rows] = SORT[i], a = st.sort[i] || {}, d = Object.keys(a).length
  return `<div class="q pp" id="s-${i}"><div class="qt"><i>${i + 1}</i><span>${fmt(t)} <span style="font-weight:400;color:var(--pdim)">الفصل ${c}</span></span></div>${rows.map(([x, ok], j) => `<div style="padding:9px 0;border-top:1px solid var(--rule)"><p style="margin-bottom:7px">${fmt(x)}</p><div class="opts flow">${who.map((w, k) => `<button class="opt${a[j] === undefined ? '' : k === ok ? ' ok' : k === a[j] ? ' bad' : ''}" data-s="${i}" data-r="${j}" data-w="${k}"${a[j] === undefined ? '' : ' disabled'}>${fmt(w)}</button>`).join('')}</div></div>`).join('')}${d === rows.length ? `<div class="ex"><strong>${rows.filter((r, j) => a[j] === r[1]).length} من ${rows.length}.</strong> <button class="btn" data-act="sreset" data-i="${i}" style="margin-inline-start:8px">إعادة</button></div>` : ''}</div>` }
const sortView = () => { view.innerHTML = head('طابور المشتبه بهم', 'مصطلحات متشابهة تقف خلف الزجاج. المطلوب نسبة كل وصف إلى صاحبه.', '', 'فرز سريع') + SORT.map((_, i) => sortBox(i)).join('') }
const nightView = () => { view.innerHTML = head('لوحة الأدلة', 'الأعداد والتواريخ والأزواج المتشابهة والتسلسلات في صفحة واحدة، لآخر نظرة قبل القاعة.') + `<div class="grid">${NIGHT.map(card).join('')}</div>` }
const wrongView = () => { const l = redo ? redo.map(i => QI[i]) : wrongs()
  view.innerHTML = head(redo ? 'إعادة حل الأخطاء' : 'القضايا المعلقة', redo ? `عدد الأسئلة: ${l.length}` : l.length ? `أخطاء تنتظر الحل: ${l.length}. بعد قراءة السبب تُعاد من جديد.` : 'لا توجد أخطاء حتى الآن. كل سؤال يُجاب خطأ يظهر هنا.', !redo && l.length ? btn('إعادة حل الأخطاء', 'redo', '', 'go') : '') + qList(l) }

function pickN(k, n) { /* توزيع متوازن على الفصول السبعة */
  const pools = shuffle([1, 2, 3, 4, 5, 6, 7]).map(c => shuffle(by[c].filter(q => q.k === k))), out = []
  for (let i = 0; out.length < n; i++) for (const p of pools) if (p[i] && out.length < n) out.push(p[i])
  return shuffle(out)
}
function examView() {
  clearInterval(tick); const x = st.exam
  if (!x) { view.innerHTML = head('الاختبار التجريبي', 'المواجهة الأخيرة مع النسيان: أسئلة عشوائية من الفصول السبعة، ومقالي واحد من الفصل 5 أو 6 أو 7.', '', 'السطح') + `<div class="verdict"><p>عدد الأسئلة هنا للتدريب، وقد يختلف عن الاختبار الفعلي.</p><div class="tools">${btn('كامل: 40 سؤالًا ومقالي', 'start', 'data-n="20"', 'go')}${btn('نصف: 20 سؤالًا ومقالي', 'start', 'data-n="10"')}</div></div>`; return }
  const qs = x.ids.map(i => QI[i]).filter(Boolean), e = EI[x.eid]; let v = ''
  if (x.done) { const ok = qs.filter(q => x.ans[q.id] === q.a).length, p = Math.round(ok * 100 / qs.length), [t, c] = verdict(p)
    v = `<div class="verdict"><b>${p}%</b><span class="stamp" style="--sc:${c}">${t}</span><p>${ok} من ${qs.length} في الموضوعي. ${PARTS.map(([k, l]) => { const r = qs.filter(q => q.k === k); return `${l}: ${r.filter(q => x.ans[q.id] === q.a).length} من ${r.length}` }).join('، ')}. المقالي يُصحح ذاتيًا في آخر الصفحة.</p>${btn('اختبار جديد', 'newx', '', 'go')}</div>` }
  view.innerHTML = head('الاختبار التجريبي', `${qs.length} سؤالًا موضوعيًا ومقالي واحد`, x.done ? '' : btn('إلغاء الاختبار', 'newx'), 'السطح') + v + qList(qs, true) + (e ? `<h3 class="part">المقالي</h3>${eHTML(e, qs.length + 1, true)}` : '')
    + (x.done ? '' : `<p>${btn('تسليم الاختبار', 'submit', '', 'go')}</p><div class="score"><span>الوقت <span id="tm"></span></span><span id="cnt">${Object.keys(x.ans).length} من ${qs.length}</span></div>`)
  if (!x.done) { const u = () => { const s = Math.floor((Date.now() - x.t0) / 1000), el = $('tm'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }; u(); tick = setInterval(u, 1000) }
}

function lift() {
  const h = route()
  tabs.innerHTML = R.map(([r, t, c, i]) => `<a href="#${r}"${c ? ` class="n${r === h ? ' on' : ''}" style="--z:${Z[c]};--p:${pct(c)}" aria-label="الفصل ${c}: ${SHORT[c]}"` : r === h ? ' class="on"' : ''}${r === h ? ' aria-current="page"' : ''}>${i ? ic(i) : ''}${t}</a>`).join('')
}
function render() {
  const h = route(); clearInterval(tick); redo = null; shut = new Set(); flip = false; redact = false; lift()
  const on = tabs.querySelector('.on'); tabs.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - innerWidth / 2
  if (/^ch/.test(h)) chapter(+h.slice(2)); else ({ home, essay, sort: sortView, night: nightView, wrong: wrongView, exam: examView })[h]()
  document.title = h === 'home' ? 'ليلة الفاينل في رَصين' : `${/^ch/.test(h) ? 'الفصل ' + h.slice(2) : R.find(r => r[0] === h)[1]} · ليلة الفاينل في رَصين`
}
const eStore = id => { const o = route() === 'exam' ? st.exam.ess : st.ess; return o[id] || (o[id] = {}) }
const again = () => { save(); render(); scrollTo(0, 0) }
const keep = (box, html, sel) => { box.outerHTML = html; view.querySelector(sel)?.focus({ preventScroll: true }) }

view.addEventListener('input', ev => {
  const id = ev.target.dataset.e; if (!id) return; const s = eStore(id)
  if (ev.target.dataset.p !== undefined) { const i = +ev.target.dataset.p; s.p = (s.p || []).filter(x => x !== i); if (ev.target.checked) s.p.push(i); $('e-' + id).querySelector('.n').textContent = s.p.length }
  else s.t = ev.target.value
  save()
})
view.addEventListener('click', ev => {
  const lk = ev.target.closest('a[data-ec]'); if (lk) { st.ec = +lk.dataset.ec; save(); return }
  const w = ev.target.closest('.redact b'); if (w) { w.classList.add('seen'); return }
  const b = ev.target.closest('button'); if (!b) return
  const d = b.dataset, a = d.act, h = route()
  if (d.q) {
    const q = QI[d.q], box = $('q-' + q.id), ex = h === 'exam', o = ex ? st.exam.ans : st.ans
    if (ex ? st.exam.done : o[q.id] !== undefined) return
    o[q.id] = q.o[+d.i]; save()
    keep(box, qHTML(q, box.dataset.n, ex), `#q-${q.id} [data-i="${d.i}"]`)
    if (ex) $('cnt').textContent = `${Object.keys(o).length} من ${st.exam.ids.length}`
    else { if ($('sc')) $('sc').textContent = score(q.c); const x = tabs.scrollLeft; lift(); tabs.scrollLeft = x }
  } else if (d.s) { const o = st.sort[d.s] || (st.sort[d.s] = {}); if (o[d.r] === undefined) { o[d.r] = +d.w; save(); $('s-' + d.s).outerHTML = sortBox(+d.s) } }
  else if (d.cell) { cell = d.cell.split(',').map(Number); $('mx').innerHTML = matrix(); $('mx').querySelector(`[data-cell="${d.cell}"]`).focus({ preventScroll: true }) }
  else if (d.lv) { if (ask.p === undefined) { ask.p = +d.lv; $('mx').innerHTML = matrix() } }
  else if (d.br !== undefined) { const k = +d.br; shut.has(k) ? shut.delete(k) : shut.add(k); chapter(+h.slice(2)); view.querySelector(`[data-br="${k}"]`).focus({ preventScroll: true }) }
  else if (a === 'maphide') { shut = shut.size ? new Set() : new Set(MAPS[d.c][1].map((_, k) => k)); chapter(+d.c) }
  else if (a === 'step') { st.m[d.c] = d.m; save(); render(); view.querySelector(`[data-m="${d.m}"]`).focus({ preventScroll: true }) }
  else if (a === 'redact') { redact = !redact; chapter(+h.slice(2)) }
  else if (['flip', 'know', 'later', 'deck'].includes(a)) {
    const c = +h.slice(2), q = q4[c]
    if (a === 'flip') flip = !flip
    else { flip = false; if (a === 'deck') { DECK[c].forEach(x => delete st.fl[x.id]); delete q4[c] } else { const x = q.shift(); if (a === 'know') st.fl[x.id] = 1; else q.push(x) } save() }
    chapter(c); view.querySelector('.fcard')?.focus({ preventScroll: true })
  }
  else if (a === 'ask') { newAsk(); $('mx').innerHTML = matrix() }
  else if (a === 'open' || a === 'hint') { const s = eStore(d.e), box = $('e-' + d.e); s[a] = !s[a]; save(); keep(box, eHTML(EI[d.e], box.dataset.n), `#e-${d.e} [data-act="${a}"]`) }
  else if (a === 'ec') { st.ec = +d.c; again() }
  else if (a === 'sreset') { delete st.sort[d.i]; save(); $('s-' + d.i).outerHTML = sortBox(+d.i) }
  else if (a === 'reset' || a === 'again') { by[d.c].forEach(q => { if (a === 'reset' || !right(q)) delete st.ans[q.id] }); again() }
  else if (a === 'redo') { redo = wrongs().map(q => q.id); redo.forEach(i => delete st.ans[i]); save(); wrongView(); scrollTo(0, 0) }
  else if (a === 'start') { const n = +d.n; st.exam = { ids: [...pickN('tf', n), ...pickN('mc', n)].map(q => q.id), eid: shuffle(ESS)[0].id, ans: {}, ess: {}, t0: Date.now(), done: false }; again() }
  else if (a === 'submit') { st.exam.done = true; again() }
  else if (a === 'newx') { st.exam = null; again() }
})
addEventListener('hashchange', () => { render(); scrollTo(0, 0) })
render()

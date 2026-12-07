// لعب القصة آليًا في متصفح على عرض 360.
// الاستعمال: npm run build ثم npx tsx scripts/e2e/story.ts، ثم شغّلي vite preview
// وافتحي /e2e.html في متصفح (أو headless مع --dump-dom)، والنتيجة JSON في <pre id="o">.
import { writeFileSync } from 'node:fs'
import bank from '../../content/questions.json'
import { splitBank, type BankEntry } from '../../src/lab/types'
import { parseAll } from '../content/parse'
import { ENDING, INTRO, MIZLAJ, NESYAN, OM, SCENES } from '../../src/story/script'

/** الأسئلة وأجزاء القضايا (بقصتها) */
const split = splitBank(bank as BankEntry[])
const BANK = [...split.questions, ...split.caseParts]
const sections = Object.fromEntries(parseAll().map(c => [c.n, c.parts.flatMap(p => p.sections).map(s => s.num)]))
const T = { OM, MIZLAJ: { ...MIZLAJ, hint: undefined }, INTRO, NESYAN, SCENES, ENDING, sections }

const js = String.raw`
const f=document.getElementById('f'), out={rooms:{}};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=(k,v)=>{out[k]=v};
const D=()=>f.contentDocument, W=()=>f.contentWindow;
const go=async u=>{f.src=u;await new Promise(r=>f.onload=r);await sleep(1400)};
const txt=sel=>D().querySelector(sel)?.textContent?.trim();
const click=async (sel,ms=250)=>{const e=typeof sel==='string'?D().querySelector(sel):sel; if(!e) throw new Error('no '+sel); e.click(); await sleep(ms)};
const byText=(sel,t)=>[...D().querySelectorAll(sel)].find(e=>e.textContent.trim().startsWith(t));
const ls=()=>JSON.parse(W().localStorage.getItem('rasin-night:story:v1')||'{}');
/** يمر على كل الحوار الجاري، ويعيد ما قيل */
async function drain(max=20){
  const said=[];
  for(let k=0;k<max && D().querySelector('.beat-layer');k++){
    const p=D().querySelector('.printout'), c=D().querySelector('.card-out'), sp=D().querySelector('.speech');
    // الطباعة الحية: النص كاملًا لقارئ الشاشة في .sr-only
    if(p){said.push((p.querySelector('.sr-only')||p).textContent.trim()); p.click(); await sleep(100); D().querySelector('.printout')?.click(); await sleep(450)}
    else if(c){said.push('CARD'+(c.querySelector('.card-credit')?':credit':'')); c.click(); await sleep(550)}
    else {if(sp) said.push(sp.textContent.trim()); else if(D().querySelector('.nesyan')) said.push('SHADOW'); D().querySelector('.catcher').click(); await sleep(400)}
  }
  return said;
}
async function answerDoor(correct, ch){
  const qs=[];
  for(let k=0;k<5;k++){
    const d=D(); const qt=d.querySelector('.term-paper .q-text')?.textContent; const st=d.querySelector('.term-paper .q-story')?.textContent; const q=BANK.find(x=>x.q===qt && (!st || x.story===st)); if(!q) throw new Error('q? '+qt); qs.push(q.ch); if(q.caseId) out.caseInDoor=(out.caseInDoor||0)+1;
    if(q.type==='mcq'){const want=q.options[q.answer]; [...d.querySelectorAll('.term-paper .opt')].find(o=>correct? o.textContent.startsWith(want): !o.textContent.startsWith(want)).click()}
    else if(q.type==='tf'){const want=q.answer?'صح':'خطأ'; [...d.querySelectorAll('.term-paper .opt')].find(o=>correct? o.textContent.startsWith(want): !o.textContent.startsWith(want)).click()}
    else if(q.type==='order'){ if(correct){for(const it of q.items){[...d.querySelectorAll('.pool-btn')].find(b=>b.textContent===it).click(); await sleep(30)}} else {[...d.querySelectorAll('.pool-btn')].forEach(b=>b.click())} await sleep(60); byText('.term-paper .btn','تحقّقي').click()}
    else if(q.type==='match'){ const L=()=>[...d.querySelectorAll('.match-col')[0].querySelectorAll('.m-btn')]; const R=()=>[...d.querySelectorAll('.match-col')[1].querySelectorAll('.m-btn')];
      const pairs=correct? q.pairs : q.pairs.map((p,i)=>[p[0], q.pairs[(i+1)%q.pairs.length][1]]);
      for(const [a,b] of pairs){ L().find(x=>x.textContent.includes(a)).click(); await sleep(30); R().find(x=>x.textContent.trim().endsWith(b) && !x.classList.contains('linked')).click(); await sleep(30)}
      byText('.term-paper .btn','تحقّقي').click()}
    await sleep(150);
    await click(byText('.term .btn', k<4?'التالي':'النتيجة'),200);
  }
  return qs;
}
async function room(ch, opts={}){
  const r={}; out.rooms[ch]=r;
  r.path=W().location.pathname;
  r.title=txt('.hud-title h1');
  if(D().querySelector('.beat-layer')) r.catcherFocused=D().activeElement?.classList.contains('catcher');
  r.entry=await drain();
  if(ch===1 && D().querySelector('.mizlaj-spot.covering')){ await click('.mizlaj-btn',300); await click('.mizlaj-btn',300); r.mizlaj=await drain() }
  await sleep(300);
  r.tip=!!D().querySelector('.om-tip');
  if(r.tip){ await click('.om-btn',300); r.paper=(await drain())[0]===T.OM.rooms[ch-1] }
  if(opts.focus){
    await click(byText('.hud-btn','تركيز'),400);
    r.focusHides=!D().querySelector('.om-btn') && !D().querySelector('.mizlaj-btn');
  }
  // كل الأدلة: الأغراض والأرقام
  const ev=[];
  for(const b of [...D().querySelectorAll('.wall-objects .obj, .floor .tent')]){ b.click(); await sleep(250); ev.push(txt('.modal-paper h2')?.split(' ')[0]); await click('.modal-close',200) }
  r.evidence=ev.length; r.coversAll=JSON.stringify([...ev].sort())===JSON.stringify([...T.sections[ch]].sort());
  r.counter=txt('.counts span:first-child');
  if(opts.failTwice){
    await click('.id-card',400); await answerDoor(false,ch); await click(byText('.term .btn','ارجعي'),500); r.firstFail=(await drain()).includes(T.OM.firstFail);
    await click('.id-card',400); await answerDoor(false,ch); await click(byText('.term .btn','ارجعي'),700);
    r.mizlajNudge=txt('.speech'); await click('.mizlaj-btn',300); r.hint=txt('.speech'); await click('.catcher',600); r.hintOpens=!!D().querySelector('.modal-paper'); await click('.modal-close',300);
  }
  await click('.id-card',400); r.doorChapters=await answerDoor(true,ch); r.passText=txt('.term-p');
  await click(byText('.term .btn','افتحي'),600); r.doorLines=await drain();
  r.rank=D().querySelector('.id-card text')?.textContent;
  if(opts.focus){ r.focusNoLines=r.doorLines.length===0; await click(byText('.hud-btn','تركيز'),300); r.focusOff=!!D().querySelector('.om-btn') }
  await click('.doorway.open',1500);
}
(async()=>{try{
 await go('/'); W().localStorage.clear(); await go('/');
 // شاشة البدء ← القصة؛ هذه الجولة على النسخة الخفيفة (الثنائية)
 log('startButtons', [...D().querySelectorAll('.start-actions button')].map(b=>b.textContent).join(' | '));
 await click(byText('.start-actions .btn',T.INTRO.enter),1800);
 if(D().querySelector('.w-text')) await click(byText('.w-btn','نسخة خفيفة'),1200);
 // الجوال: الرسائل ثم «تذكير» بدل الظرف
 await click(byText('.ip-actions .btn',T.INTRO.skip),300);
 log('introMsgs', D().querySelectorAll('.ip-msg').length);
 await sleep(1200); log('reminderNotice', txt('.notice strong'));
 await click('.notice',300); log('reminderVerbatim', txt('.reminder .sign')===T.INTRO.letter.sign && txt('.reminder .poet')===T.INTRO.letter.poet);
 await click(byText('.reminder .btn','رجوع'),200);
 await click(byText('.ip-actions .btn','ضعي الجوال'),600);
 log('pocketPhone', !!D().querySelector('.pocket-phone'));
 for(let ch=1; ch<=7; ch++){
   await room(ch, {failTwice: ch===3, focus: ch===6});
   if(ch<7 && W().location.pathname!=='/story/'+(ch+1)) throw new Error('لم ينتقل إلى '+(ch+1)+': '+W().location.pathname);
   if(ch===4){ // إغلاق الموقع والعودة له
     const before=ls(); await go('/'); await go('/story');
     log('resume', {path: W().location.pathname, papers: ls().papers.length===before.papers.length, evidence: ls().evidence.length===before.evidence.length, introHidden: true});
   }
 }
 log('afterLastDoor', W().location.pathname);
 // الختام
 const E={};
 E.before=txt('.ending-paper .sr-only')===T.ENDING.omBefore; E.cap=!!D().querySelector('.om-cap');
 D().querySelector('.ending-paper').click(); await sleep(100); D().querySelector('.ending-paper')?.click(); await sleep(500);
 E.catchVisible=!!D().querySelector('.catch-shadow') && !!D().querySelector('.catch-mizlaj');
 await click('.catch-shadow',400); E.caught=txt('.caught-banner')===T.ENDING.caught;
 await click(byText('.catch .btn','التالي'),300);
 E.after=txt('.ending-paper .sr-only')===T.ENDING.omAfter;
 D().querySelector('.ending-paper').click(); await sleep(100); D().querySelector('.ending-paper')?.click(); await sleep(500);
 const inp=D().querySelector('.grad-input'); const setv=Object.getOwnPropertyDescriptor(W().HTMLInputElement.prototype,'value').set; setv.call(inp,'محققة الاختبار'); inp.dispatchEvent(new (W().Event)('input',{bubbles:true})); await sleep(200);
 E.gradName=txt('.grad-name'); E.gold=!!D().querySelector('.grad-paper.gold'); E.gradTitle=txt('.grad-title');
 await click(byText('.grad .btn','التالي'),300);
 E.raghad=txt('.raghad-paper')===T.ENDING.raghad;
 await click(byText('.raghad .btn','اخرجي'),300);
 E.exit1=txt('.exit .speech')===T.ENDING.mizlajExit; await click('.exit',300);
 E.exit2=txt('.exit .speech')===T.ENDING.mizlajReport; await click('.exit',400);
 E.done=!!D().querySelector('.done');
 // إغلاق الموقع والعودة له
 await go('/story/end'); E.afterReload=!!D().querySelector('.done') && txt('.done .grad-name')==='محققة الاختبار';
 // ورقة الخريجة صورة: نلتقط الملف بدل تنزيله
 W().URL.createObjectURL=b=>{W().__png={size:b.size,type:b.type};return 'blob:test'};
 await click(byText('.done-links .btn','احفظي'),2500); E.png=W().__png;
 const st2=ls(); E.saved={finished:st2.finished, caught:st2.caught, gradName:st2.gradName};
 log('ending',E);
 const st=ls(); log('state',{papers:st.papers, doors:st.doors, scenes:st.scenes, evidence:st.evidence.length});
 await go('/story/3'); await click('.drawer-btn',300); log('lostOpen', D().querySelectorAll('.lost li.open').length); log('stamp', txt('.stamp')); await click('.modal-close',300);
 await click('.lift-btn',300); log('liftRooms', D().querySelectorAll('.lift li').length); await click('.modal-close',200);
 const d=D(); log('overflowX', d.documentElement.scrollWidth>d.documentElement.clientWidth);
 log('small', [...d.querySelectorAll('.story button,.story a')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&(r.height<44||r.width<44)}).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)));
 if(window.EXTRA) await window.EXTRA({D,W,go,click,byText,txt,drain,answerDoor,log,sleep,ls});
 W().localStorage.clear();
}catch(e){out.error=String(e.stack||e)} document.getElementById('o').textContent=JSON.stringify(out,null,1)})();`

writeFileSync(
  new URL('../../dist/e2e.html', import.meta.url),
  `<!doctype html><meta charset="utf-8"><body><pre id="o">wait</pre><iframe id="f" style="width:360px;height:740px;border:0"></iframe><script>const BANK=${JSON.stringify(BANK)};const T=${JSON.stringify(T)};${js}</script>`,
)
console.log('dist/e2e.html')

// المراجعة النهائية: كل صفحة على 360 و768 و1280.
// تمرير أفقي، أهداف لمس 44px، تباين النصوص (AA)، ولوحة المفاتيح (tabindex).
// الاستعمال: npm run build ثم npx tsx scripts/e2e/audit.ts، ثم افتحي /audit.html عبر vite preview.
import { writeFileSync } from 'node:fs'

const ROUTES = ['/', '/ch/1', '/ch/7', '/lab', '/lab/quiz', '/lab/cards', '/lab/compare', '/lab/order', '/lab/match', '/lab/mistakes', '/lab/glossary', '/lab/night', '/lab/progress', '/story/1', '/story/4', '/story/7', '/story/end']
const WIDTHS = [360, 768, 1280]
const STATE = {
  introSeen: true, focus: false, sound: false, card: true, focusSkip: false, omMet: true, mizlajMet: true,
  papers: [1, 2, 3, 4, 5, 6, 7], evidence: [], doors: [1, 2, 3, 4, 5, 6, 7], door: {}, scenes: [2, 3, 4, 5, 6],
  caught: true, gradName: 'سارة', finished: true,
}

const js = String.raw`
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const lum=c=>{const v=c.map(x=>{x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]};
const rgb=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number);return {c:p.slice(0,3),a:p.length>3?p[3]:1}};
function bgOf(el,w){
  for(let e=el;e;e=e.parentElement){const cs=w.getComputedStyle(e); if(cs.backgroundImage&&cs.backgroundImage!=='none') return 'gradient'; const b=rgb(cs.backgroundColor); if(b&&b.a>0.9) return b.c}
  return [15,20,22]
}
async function check(route,width){
  const f=document.createElement('iframe'); f.style.cssText='width:'+width+'px;height:800px;border:0'; document.body.append(f);
  f.src=route; await new Promise(r=>f.onload=r); await sleep(1600);
  const d=f.contentDocument, w=f.contentWindow, r={};
  r.overflowX=d.documentElement.scrollWidth>d.documentElement.clientWidth;
  const vis=e=>{const b=e.getBoundingClientRect();if(!b.width||!b.height)return false;const cs=w.getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'&&!e.closest('.sr-only')};
  const inter=[...d.querySelectorAll('button,a[href],input,summary,select,textarea')].filter(vis);
  r.small=[...new Set(inter.filter(e=>!e.classList.contains('bar')).filter(e=>{const b=e.getBoundingClientRect();return b.width<44||b.height<44}).map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)))].slice(0,6);
  r.negTab=inter.filter(e=>e.tabIndex<0).length; r.posTab=[...d.querySelectorAll('[tabindex]')].filter(e=>e.tabIndex>0).length;
  const low=[];
  for(const e of d.querySelectorAll('body *')){
    if(!vis(e)||e.closest('svg')||e.closest('[aria-hidden="true"]')) continue;
    const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!own) continue;
    const cs=w.getComputedStyle(e); const fg=rgb(cs.color); if(!fg||fg.a<0.5||cs.color==='rgba(0, 0, 0, 0)') continue;
    if(+cs.opacity<1||e.closest('[disabled]')||e.closest('.bar')||e.closest('.veil')) continue;
    const bg=bgOf(e,w); if(bg==='gradient') continue;
    const L1=lum(fg.c),L2=lum(bg),ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    const size=parseFloat(cs.fontSize), bold=+cs.fontWeight>=600, large=size>=24||(size>=18.66&&bold);
    if(ratio<(large?3:4.5)) low.push((e.className||e.tagName)+' '+ratio.toFixed(2)+' «'+e.textContent.trim().slice(0,18)+'»');
  }
  r.lowContrast=[...new Set(low)].slice(0,6);
  f.remove(); return r;
}
(async()=>{try{
  localStorage.setItem('rasin-night:story:v1', JSON.stringify(STATE));
  for(const width of WIDTHS) for(const route of ROUTES){ out[width+' '+route]=await check(route,width) }
}catch(e){out.error=String(e.stack||e)} document.getElementById('o').textContent=JSON.stringify(out)})();`

writeFileSync(
  new URL('../../dist/audit.html', import.meta.url),
  `<!doctype html><meta charset="utf-8"><body><pre id="o">wait</pre><script>const ROUTES=${JSON.stringify(ROUTES)};const WIDTHS=${JSON.stringify(WIDTHS)};const STATE=${JSON.stringify(STATE)};${js}</script>`,
)
console.log('dist/audit.html')

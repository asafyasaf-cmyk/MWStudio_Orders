/* The look of the order site: the header with the five steps, the 3D sample of steps 2 and 3, and the picking of the job.
   No order logic here: everything goes through the buttons and lists of index.html. The styles are in theme.css. */
(function(){
const B=document.body,mk=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild;};
/* ---------- header: logo, steps, details and my area ---------- */
const top=document.querySelector('.top'),nav=$('stages'),logo=top.querySelector('img'),side=mk('<div class="tside"></div>');
window.MW_LOGO=logo.src;logo.classList.add('tlogo');top.prepend(logo);logo.after(nav);nav.after(side);side.append($('meBtn'));
// the whole system over the whole screen (not on an iPhone, which has no such thing for a site)
if(document.fullscreenEnabled||document.webkitFullscreenEnabled){const f=mk('<button type="button" class="fsb" id="fsBtn"></button>'),D=document,on=()=>D.fullscreenElement||D.webkitFullscreenElement,up=()=>{const t=on()?'יציאה ממסך מלא':'מסך מלא';f.textContent=t;f.classList.toggle('on',!!on());};
  f.onclick=()=>{const e=D.documentElement;try{const p=on()?(D.exitFullscreen||D.webkitExitFullscreen).call(D):(e.requestFullscreen||e.webkitRequestFullscreen).call(e);if(p&&p.catch)p.catch(()=>{});}catch(_){}};for(const n of ['fullscreenchange','webkitfullscreenchange'])D.addEventListener(n,up);up();side.prepend(f);}
const SHORT={'קובץ ונסטינג':'קובץ','מחיר ושליחה':'מחיר','מחיר וסטטוס':'מחיר','פרטי פרויקט':'פרטים','פרטים ושמות':'פרטים','File and nesting':'File','Price and send':'Price','Type of cutting':'Cutting','Project details':'Details','Details and names':'Details','Price and status':'Price'};
const ATT=(e,k,v)=>{if(e.getAttribute(k)!==v)e.setAttribute(k,v);};
function steps(){const v=B.classList.contains('viewing'),s=+B.dataset.stage||0;
  for(let i=1;i<=7;i++){const b=$('st'+i),m=b.textContent.match(/^\s*(\d+)\s*·\s*(.*)$/s),t=m?m[2]:b.textContent,n=m?+m[1]:i;ATT(b,'data-n',!v&&(i<s||s===7)?'✓':String(n));ATT(b,'data-t',t);ATT(b,'data-s',SHORT[t]||t);}}
new MutationObserver(steps).observe(top,{subtree:true,childList:true,characterData:true});
/* ---------- step 2: the job is marked first, and "continue" goes on with it ---------- */
const jobs=$('jobSeg');let pick='sheet';
const pressed=()=>jobs.querySelectorAll('[data-job]').forEach(b=>ATT(b,'aria-pressed',String(b.dataset.job===pick)));
jobs.addEventListener('click',e=>{const b=e.target.closest('[data-job]');if(!b||!e.isTrusted)return;e.stopImmediatePropagation();e.preventDefault();pick=b.dataset.job;pressed();sample();},true);
$('thGo').addEventListener('click',()=>jobs.querySelector(`[data-job=${pick}]`).click());
function jobText(){const L=window.MW_LIMIT||{t:{steel:20},prof:160,pipe:220},big=SHEETS[SHEETS.length-1],w=jobs.querySelector('[data-job=sheet]'),p=jobs.querySelector('[data-job=prof]'),put=(b,a,f)=>{const d=b.querySelector('.jd');d.replaceChildren(...a.flatMap((x,i)=>i?[document.createElement('br'),x]:[x]).map(x=>typeof x==='string'?document.createTextNode(x):x));b.querySelector('.jf').textContent=f;};
  put(w,[`עד ⁦${big[0]}×${big[1]}⁩`,`עובי עד ${Math.max(...Object.values(L.t))} מ״מ`],'קבצים DXF, DWG');put(p,[`פרופיל עד ${L.prof} מ״מ`,`צינור עד ⁦Ø${L.pipe}⁩`],'קבצים STEP');}
/* ---------- the 3D sample ---------- */
const I=(k,t,d)=>`<button type="button" data-v="${k}" title="${t}" aria-label="${t}"${k==='dim'||k==='edge'?' aria-pressed="true"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg><small>${t}</small></button>`;
const box=mk(`<section class="v3s" id="v3" aria-label="דוגמת החומר בתלת־ממד. גוררים כדי לסובב"><canvas id="v3c"></canvas>${['L','W','H','F','T','R'].map(k=>`<em class="d3" id="d3${k}" hidden></em>`).join('')}<em class="d3 bn" id="d3A" hidden>כיפוף 90°</em><em class="d3 bn" id="d3B" hidden>כיפוף 90°</em>
<div class="hu" id="v3b">${I('fit','התאמה למסך','<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 12l4-2 4 2-4 2z"/>')}${I('iso','מבט איזומטרי','<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>')}${I('top','מבט על','<path d="M4 7l8-4 8 4-8 4z" fill="currentColor" fill-opacity=".45"/><path d="M4 7v9l8 5 8-5V7M12 11v10"/>')}${I('flat','פריסה','<path d="M2.500 15.500l5-7h14l-5 7z"/><path d="M9.200 15.500l5-7" stroke-dasharray="2 1.600"/><path d="M5 5.500C6.500 3 9.500 2.500 12 4M12 4l-.4-2.300M12 4l-2.300.5"/>')}${I('thk','פח מלא','<path d="M2.500 15.500l5.500-7.500h13.500l-5.500 7.500z"/><path d="M2.500 15.500v1.800H16l5.500-7.500V8"/>')}${I('dim','מידות','<path d="M4 5v14M20 5v14M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3"/>')}${I('edge','קווי מתאר','<path d="M3 9l9-5 9 5-9 5zM3 9v5l9 5 9-5V9"/>')}${I('full','מסך מלא','<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>')}</div>
<div class="qb" id="v3q" role="img" aria-label="קוביית מבט" title="לחצו על צד כדי להסתכל משם"><div></div></div><svg id="v3t" hidden aria-hidden="true"></svg><i class="mf" hidden><img data-k="1" src="assets/ui/spangle.webp" alt=""></i></section>`);
document.querySelector('aside.panel').before(box);
let load=null;const bad=()=>B.classList.add('nov3');
function lib(){return load=load||new Promise(r=>{const x=document.createElement('script');x.src='sample.js?v=2';x.onload=()=>{r(!!window.V3);if(window.V3)try{MWCubeOn($('v3q'),k=>V3.view(k));}catch(e){console.warn('cube',e);}};x.onerror=()=>r(false);document.head.append(x);});}
const MI={steel:0,galv:1,ss:2,ss316:3,ss430:3,al:4,brass:6,copper:7};
let last='';
function sample(){const s=B.dataset.stage,on=!B.classList.contains('viewing')&&!B.classList.contains('nov3')&&(s==='2'||s==='3');B.classList.toggle('v3on',on);if(!on){last='';return;}
  lib().then(ok=>{if(!ok||box.classList.contains('nogl')){bad();B.classList.remove('v3on');if(B.dataset.stage==='3')requestAnimationFrame(()=>{resize();fitView();});return;}if(B.dataset.stage!==s)return;
    try{if(s==='2'){const i=pick==='prof'?1:0;if(last!=='j'+i){last='j'+i;V3.part(i);V3.show();}}
      else{const prof=S.job==='prof',b=box.querySelector('[data-v=thk]'),t=prof?'מוט מלא':'פח מלא',T=window.MW_LANG?MW_LANG.t(t):t;b.title=T;b.setAttribute('aria-label',T);b.lastElementChild.textContent=t;const mi=S.mat==='steel'&&S.grade==='DC01'?5:MI[S.mat]||0;
        if(prof){const p=profNow(),d={...p.s.d},f=p.f.id;if(S.mat==='al')d.al=true;V3.prof({f,d,m:mi});}
        else V3.set({i:mi,w:Math.min(S.sheet.w,S.sheet.h),l:Math.max(S.sheet.w,S.sheet.h),t:S.sheet.t,r:sheetR()});const k=prof?'p':'s';if(last!==k){last=k;V3.show();}}}
    catch(e){console.warn('sample',e);bad();B.classList.remove('v3on');requestAnimationFrame(()=>{resize();fitView();});}});}
/* ---------- step 3: a picture of the metal, and the kind of profile as a list on a phone ---------- */
const mim=mk('<img class="mim" alt="">');$('matSel').before(mim);
const fs=mk('<label class="fld famsel"><span>סוג פרופיל</span><select class="dd" aria-label="סוג פרופיל"></select></label>');$('famSeg').before(fs);
fs.lastElementChild.addEventListener('change',e=>{const b=$('famSeg').querySelector(`[data-fam="${e.target.value}"]`);if(b)b.click();});
function cat(){if(B.dataset.stage!=='3')return;const i=S.mat==='steel'&&S.grade==='DC01'?4:MI[S.mat]||0;ATT(mim,'src',`assets/ui/m${Math.min(i,6)}.webp`);mim.hidden=S.job==='prof'||i===7;
  if(S.job==='prof'){const e=fs.lastElementChild;e.replaceChildren(...CATALOG.map(f=>new Option(f.name,f.id)));e.value=profNow().f.id;}}
{const o=renderStockCard;renderStockCard=function(){o.apply(this,arguments);cat();sample();};}
/* ---------- follow the steps ---------- */
function stageNow(){steps();const s=B.dataset.stage;if(s==='2'){if(S.job)pick=S.job;jobText();pressed();}sample();}
new MutationObserver(stageNow).observe(B,{attributes:true,attributeFilter:['data-stage']});
{let was=B.classList.contains('viewing');new MutationObserver(()=>{const v=B.classList.contains('viewing');if(v!==was){was=v;stageNow();}}).observe(B,{attributes:true,attributeFilter:['class']});}
document.addEventListener('mwlang',steps);
stageNow();
})();

/* the light blue field with the grid lies only behind the 3D view (theme.css, "the field") */
(()=>{const R=document.documentElement,q=s=>document.querySelector(s);let raf=0;
  const set=o=>{for(const k in o)o[k]==null?R.style.removeProperty('--'+k):R.style.setProperty('--'+k,typeof o[k]==='number'?Math.round(o[k])+'px':o[k]);};
  const go=()=>{raf=0;const v=[q('.v3s'),q('#viewer')].find(e=>{if(!e||document.body.matches('[data-stage="1"],[data-stage="p"]')||document.body.classList.contains('minimal')&&e.id==='viewer')return false;const b=e.getBoundingClientRect();return b.width>40&&b.height>60;});
    if(!v||innerWidth<700){set({bx:null,by:null,bw:null,bh:null});return;}
    const b=v.getBoundingClientRect(),W=innerWidth,wide=getComputedStyle(document.body).display==='grid',pn=q('.panel'),p=wide&&pn?pn.getBoundingClientRect():null;let l=b.left,r=b.right;
    if(p){if(p.left>W/2)r=Math.min(r,p.left);else l=Math.max(l,p.right);}
    // wider than the view, so it is still light at the edges of the model; toward the buttons it ends a little after they begin
    const w=r-l,h=b.height,ex=wide?.28*w:.46*w,near=wide?150:ex,R=p&&p.left>W/2;
    set({bx:l-(p&&!R?near:ex),bw:w+(p?near+ex:2*ex),by:b.top-h*(wide?.23:.33),bh:h*(wide?1.42:1.72)});};
  const on=()=>{if(!raf)raf=requestAnimationFrame(go);};
  const o=new ResizeObserver(on);for(const e of [q('.v3s'),q('#viewer'),q('.panel'),document.body])if(e)o.observe(e);new MutationObserver(on).observe(document.body,{attributes:true,attributeFilter:['class','data-stage','style']});new MutationObserver(on).observe(R,{attributes:true,attributeFilter:['dir']});addEventListener('resize',on);on();})();

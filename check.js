/* The check step: everything the customer uploaded together is compared, and every difference waits for a decision.
   Reads: bill of quantities (a table in Word or PDF) and drawings (text of a PDF; a scanned one or a photo goes to readDrawing).
   S.docs = the documents, S.chk = {p:{key:decision}, a:{quantities taken from a document}}. Loaded after the main script of index.html and uses its functions. */
(function(){
const ck=()=>{const c=S.chk||(S.chk={});c.p=c.p||{};c.a=c.a||{};return c;},docs=()=>S.docs||(S.docs=[]),UNDO=new Map(),on=()=>stage===RENDER&&!viewBack&&!modelOn;
const num=s=>parseFloat(String(s).replace(',','.')),near=(a,b)=>Math.abs(a-b)<=.6,LTR=t=>`⁦${t}⁩`,mm=v=>fmt(v);

/* ---------- what came in ---------- */
const JUNK=/(^|\/)(__MACOSX|\.)|thumbs\.db$|desktop\.ini$/i,leaf=n=>n.replace(/^.*[\\/]/,'');
async function unzip(f){await lib('JSZip','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');const z=await JSZip.loadAsync(f),out=[];
  for(const e of Object.values(z.files)){if(e.dir||JUNK.test(e.name))continue;if(out.length>=200)break;out.push(new File([await e.async('blob')],leaf(e.name)));}return out;}
const libs={};function lib(g,u){if(window[g])return Promise.resolve();return libs[g]=libs[g]||loadScript(u).catch(e=>{delete libs[g];throw e;});}
const isDoc=f=>/\.(pdf|docx)$/i.test(f.name)||['pdf','image'].includes(kindOf(f));
async function take(list){const all=[],bad=[];
  for(const f of list){if(JUNK.test(f.name))continue;if(/\.zip$/i.test(f.name)){if(f.size>100*1024*1024){bad.push(`${f.name}: גדול מ-100MB.`);continue;}say(`פותח את ${f.name}…`);try{all.push(...await unzip(f));}catch(e){console.warn('zip',e);bad.push(`${f.name}: לא הצלחנו לפתוח את הקובץ.`);}}else all.push(f);}
  for(const f of all){if(/\.doc$/i.test(f.name)){bad.push(`${f.name}: שמרו אותו כ-DOCX או כ-PDF והעלו שוב.`);continue;}
    if(isDoc(f)){await addDoc(f);continue;}await addFile(f);const e=$('dropErr');if(!e.hidden)bad.push(e.textContent);}
  $('loading').hidden=true;showErr(bad.join(' '));fill();renderDocs();}
// quantities that are written in the documents go into the order
function fill(){if(!S.parts.length||!docs().length)return;issues();if(late){late=0;put();}}
const say=t=>{$('loading').hidden=false;$('loadingT').textContent=t;};
// a folder that is dropped comes as an entry, not as files
async function dropped(dt){const en=[...dt.items||[]].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),fl=[...dt.files];if(!en.some(e=>e.isDirectory))return fl;const out=[];
  const walk=async e=>{if(out.length>300)return;if(e.isFile)return out.push(await new Promise((a,b)=>e.file(a,b)));const r=e.createReader();for(;;){const l=await new Promise((a,b)=>r.readEntries(a,b));if(!l.length)break;for(const x of l)await walk(x);}};for(const e of en)await walk(e);return out;}

/* ---------- reading the documents ---------- */
const COL=[['qty',/כמות|כמ['׳]|^יח['׳]?$|יחידות|qty|quantity|pcs/i],['mat',/חומר|material/i],['thk',/עובי|דופן|thick|thk/i],['holes',/חור|קדח|hole/i],['clr',/צבע|גוון|\bral\b|colou?r/i],['len',/אורך|length/i],['wid',/רוחב|width/i],['dim',/מיד(ה|ות)|גודל|size|dimension/i],['no',/מק["״']?ט|מס['׳]|מספר|סעיף|קוד|^#$|^no\.?$|item|part\s*(no|num|#)/i],['name',/שם|תיאור|פריט|חלק|description|name|part/i]];
function matKey(s){s=String(s||'');return /316/.test(s)?'ss316':/430/.test(s)?'ss430':/304|נירוסטה|אל.?חלד|stainless|inox/i.test(s)?'ss':/מגולוו?|galv|dx51/i.test(s)?'galv':/אלומיניום|alumin/i.test(s)?'al':/פליז|brass/i.test(s)?'brass':/נחושת|copper/i.test(s)?'copper':/פלדה|ברזל|steel|st\s?37|s235/i.test(s)?'steel':'';}
const DIMS=/(\d+(?:[.,]\d+)?)\s*[x×✕*хX]\s*(\d+(?:[.,]\d+)?)(?:\s*[x×✕*хX]\s*(\d+(?:[.,]\d+)?))?/;
function heads(cells){const h={};cells.forEach((c,i)=>{const t=String(c).trim();if(!t||t.length>40)return;const k=COL.find(([k,r])=>!(k in h)&&r.test(t));if(k)h[k[0]]=i;});return 'qty' in h&&Object.keys(h).length>=3&&('name' in h||'no' in h||'dim' in h)?h:null;}
function rowOf(h,c){const g=k=>k in h?String(c[h[k]]||'').trim():'',q=g('qty').match(/^\D{0,4}(\d{1,5})(?:[.,]0+)?\D{0,8}$/);if(!q||!+q[1])return null;const r={no:g('no'),name:g('name'),qty:+q[1],mat:g('mat'),thk:num(g('thk'))||0,holes:g('holes').replace(/^[-–—0]*$/,''),clr:g('clr')};if(!r.no&&!r.name)return null;
  const d=(g('dim')+' '+r.name).match(DIMS);if(d){r.d=[num(d[1]),num(d[2])];if(d[3]){const a=[...r.d,num(d[3])].sort((x,y)=>y-x);if(S.job!=='prof'){r.d=a.slice(0,2);if(!r.thk)r.thk=a[2];}}}
  const L=num(g('len')),W=num(g('wid'));if(L&&W&&!r.d)r.d=[L,W];if(L)r.len=L;else if(S.job==='prof'&&!r.d)r.len=num(g('dim'))||0;if(!r.holes&&/חור|קדח|hole|[Øø⌀]/i.test(r.name))r.holes=r.name;return r;}
function table(rows){let h=null;const out=[];for(const c of rows){const n=heads(c);if(n){h=n;continue;}if(h){const r=rowOf(h,c);if(r)out.push(r);}}return out;}
async function readDocx(f){await lib('JSZip','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');const z=await JSZip.loadAsync(f),x=new DOMParser().parseFromString(await z.file('word/document.xml').async('string'),'text/xml'),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',q=(e,t)=>[...e.getElementsByTagNameNS(W,t)],txt=e=>q(e,'p').map(p=>q(p,'t').map(t=>t.textContent).join('')).join(' ').trim();
  return {rows:q(x,'tbl').flatMap(t=>table(q(t,'tr').map(r=>q(r,'tc').map(txt)))),pages:[]};}
async function readPdf(f){await lib('pdfjsLib','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const d=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise,rows=[],pages=[];let chars=0;
  for(let n=1;n<=Math.min(d.numPages,60);n++){const c=await (await d.getPage(n)).getTextContent(),it=c.items.filter(i=>i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],y:i.transform[5],w:i.width||0,h:Math.hypot(i.transform[2],i.transform[3])||8})),L=[];
    it.sort((a,b)=>b.y-a.y||a.x-b.x);for(const i of it){const l=L[L.length-1];if(l&&Math.abs(l.y-i.y)<i.h*.5)l.i.push(i);else L.push({y:i.y,i:[i]});}
    const lines=L.map(l=>{l.i.sort((a,b)=>a.x-b.x);const cells=[];for(const i of l.i){const p=cells[cells.length-1];if(p&&i.x-p.b<i.h*.75){p.t.push(i.s);p.b=i.x+i.w;}else cells.push({a:i.x,b:i.x+i.w,t:[i.s]});}return cells.map(c=>({a:c.a,b:c.b,s:(/[֐-׿]/.test(c.t.join(''))?c.t.slice().reverse():c.t).join(' ')}));});
    let H=null,hc=null,got=0,last=null;for(const l of lines){const h=heads(l.map(c=>c.s));if(h){H=h;hc=l;continue;}if(!H)continue;const c=Array(hc.length).fill('');for(const k of l){let b=0,bd=1e9;hc.forEach((q,i)=>{const d=Math.max(0,Math.max(q.a,k.a)-Math.min(q.b,k.b))+Math.abs((q.a+q.b-k.a-k.b)/2)*.01;if(d<bd){bd=d;b=i;}});c[b]+=(c[b]?' ':'')+k.s;}const r=rowOf(H,c);if(r){rows.push(r);got++;last=c;}
      else if(last&&H.qty!=null&&!c[H.qty]&&l.length<hc.length){ // a cell that went on to a second line
        last=last.map((t,i)=>c[i]?(t+' '+c[i]).trim():t);const q=rowOf(H,last);if(q)rows[rows.length-1]=q;}else last=null;}
    const t=lines.map(l=>l.map(c=>c.s).join(' ')).join('\n');chars+=t.length;if(!got)pages.push(pageOf(t,n));}
  return {rows,pages:pages.filter(Boolean),n:d.numPages,scan:chars<d.numPages*25};}
// what a drawing says in writing. Only what is written clearly is used
function pageOf(t,n){if(t.length<4)return null;const q=t.match(/(?:כמות|כמ['׳]|qty|quantity)\.?\s*[:=\-–]?\s*(\d{1,4})(?![\d.,x×])/i)||t.match(/(?:^|\s)(\d{1,4})\s*(?:יח['׳]|יחידות|pcs\b|off\b)/i),k=t.match(/(?:עובי|thk\.?|thickness|\bt\s*=)\s*(?:הפח|דופן)?\s*[:=\-–]?\s*(\d+(?:[.,]\d+)?)/i)||t.match(/(\d+(?:[.,]\d+)?)\s*(?:מ["״']{1,2}מ|mm)?\s*(?:thk\b|thick\b|עובי)/i),h={};
  for(const m of t.matchAll(/(\d{1,3})\s*(?:[x×X\-–]|חורים|holes?)\s*[Øø⌀∅Φφ]\s*(\d+(?:[.,]\d+)?)/g))h[num(m[2])]=(h[num(m[2])]||0)+ +m[1];
  for(const m of t.matchAll(/[Øø⌀∅Φφ]\s*(\d+(?:[.,]\d+)?)(?:\s*[x×X]\s*(\d{1,3})(?![\d.]))?/g)){const d=num(m[1]);if(!(d in h))h[d]=m[2]?+m[2]:0;}
  return {n,t:t.slice(0,3000),qty:q?+q[1]:0,thk:k?num(k[1]):0,mat:matKey((t.match(/(?:חומר|material)[^\n]*/i)||[''])[0]),holes:h,nums:[...new Set((t.match(/\d+(?:[.,]\d+)?/g)||[]).map(num))].slice(0,400)};}
async function addDoc(f){if(f.size>20*1024*1024){showErr(`${f.name}: גדול מ-20MB. שלחו אותו בוואטסאפ.`);return;}
  const L=docs(),i=L.findIndex(d=>d.name===f.name),D={name:f.name,file:f,rows:[],pages:[],st:'read'};if(i>=0)L[i]=D;else L.push(D);say(`קורא את ${f.name}…`);renderDocs();
  const k=kindOf(f);try{if(/\.docx$/i.test(f.name))Object.assign(D,await readDocx(f));else if(k==='pdf')Object.assign(D,await readPdf(f));else D.scan=true;D.st=D.scan?'scan':'ok';if(!D.scan&&!D.rows.length&&!D.pages.length)D.st='none';}catch(e){console.warn('doc',e);D.st='none';}
  if(D.st==='scan')D.p=ai(D,k).finally(()=>{D.p=null;fill();renderDocs();soon();gate();});}
// a scan or a photo: read by the same service that read single drawings until now
async function ai(D,k){if(DEMO||!ORDERS_ENDPOINT||!window.fetch){D.st='none';return;}
  try{const r=(await Promise.race([readDrawing(D.file,k),new Promise((a,b)=>setTimeout(()=>b(new Error('slow')),60000))])).ai,p=r.part||{},o=p.outline||{},h={};for(const x of p.holes||[])if(x.kind==='circle')h[x.d]=(h[x.d]||0)+1;
    const w=o.w||o.d||(o.points?Math.max(...o.points.map(a=>a.x)):0),g=o.h||o.d||(o.points?Math.max(...o.points.map(a=>a.y)):0);D.pages=[{n:1,ai:1,t:`${p.name||''} ${D.name}`,qty:+p.qty||0,thk:+p.thickness||0,mat:matKey(p.material),holes:h,nums:[w,g].filter(Boolean),d:w&&g?[w,g]:null}];D.st='ok';}
  catch(e){console.warn('drawing',e);D.st='none';}}

/* ---------- which document belongs to which part ---------- */
const base=n=>n.replace(/\.[^.]+$/,''),toks=s=>String(s||'').toLowerCase().match(/[a-z]+|\d+|[א-ת]+/g)||[];
// "P-01" is found in "P01_rev2" and in "P 01", and not inside "P-010"
function has(hay,needle){const k=toks(needle);if(!k.length||k.join('').length<2)return false;const h=toks(hay);for(let i=0;i<=h.length-k.length;i++)if(k.every((t,j)=>h[i+j]===t||/^\d+$/.test(t)&&/^\d+$/.test(h[i+j])&&+t===+h[i+j]))return true;return false;}
const tag=P=>{const F=fileOf(P),s=S.parts.filter(p=>p.fid===P.fid);return base(F.name||P.id)+(s.length>1?'/'+(s.indexOf(P)+1):'');};
const same=(a,b)=>a&&b&&near(Math.max(...a),Math.max(...b))&&near(Math.min(...a),Math.min(...b));
function size(P){const m=measure(P);return !m?null:S.job==='prof'?{len:m.len}:{d:[m.W,m.D]};}
// outside size of the flat part before bending, and of the finished part: a drawing may give either
function link(){const R=docs().flatMap(d=>(d.rows||[]).map(r=>({r,d}))),G=docs().flatMap(d=>(d.pages||[]).map(p=>({p,d}))),M=new Map(),PS=S.parts.filter(P=>P.kind!=='quote'&&!dropHost(P)),uR=new Set(),uG=new Set(),of=P=>{if(!M.has(P))M.set(P,{});return M.get(P);};
  const one=P=>S.parts.filter(p=>p.fid===P.fid).length===1;
  for(const P of PS){if(!one(P))continue;const n=base(fileOf(P).name||''),x=R.find(x=>!uR.has(x)&&(x.r.no&&has(n,x.r.no)||x.r.name&&(has(n,x.r.name)||has(x.r.name,n)))),g=G.find(x=>!uG.has(x)&&(has(x.p.t,n)||has(base(x.d.name),n)));if(x){of(P).b=x.r;uR.add(x);}if(g){of(P).g=g.p;uG.add(g);}}
  const fit=(P,d,len)=>{const z=size(P);return z&&(z.len?len&&near(z.len,len):same(z.d,d));};
  for(const P of PS){if(!of(P).b){const c=R.filter(x=>!uR.has(x)&&fit(P,x.r.d,x.r.len));if(c.length===1&&PS.filter(Q=>!of(Q).b&&fit(Q,c[0].r.d,c[0].r.len)).length===1){of(P).b=c[0].r;uR.add(c[0]);}}
    if(!of(P).g){const in2=x=>{const z=size(P);return z&&(z.len?x.p.nums.some(v=>near(v,z.len)):x.p.d?same(z.d,x.p.d):z.d.every(a=>x.p.nums.some(v=>near(v,a))));},b=of(P).b,c=G.filter(x=>!uG.has(x)&&(b&&(b.no&&has(x.p.t,b.no)||b.name&&has(x.p.t,b.name))||in2(x)));if(c.length===1){of(P).g=c[0].p;uG.add(c[0]);}}}
  return {M,PS,left:R.filter(x=>!uR.has(x)).map(x=>x.r),bom:R.length>0,drw:G.length>0,freeG:G.filter(x=>!uG.has(x)).length};}
// round holes of a part by diameter
function rounds(P){if(P.kind!=='flat')return null;const o={};for(const h of P.flat.holes){const b=bbox(h.pts),d=(b.w+b.h)/2;if(Math.abs(b.w-b.h)<.05*d+.05&&Math.abs(h.abs-Math.PI*d*d/4)<.03*h.abs+.2){const k=Math.round(d*10)/10;o[k]=(o[k]||0)+1;}}return o;}

/* ---------- the differences ---------- */
function issues(){const K=link(),out=new Map(),G=[],prof=S.job==='prof',add=(P,x)=>{if(!out.has(P))out.set(P,[]);out.get(P).push(x);};
  const rows=[...K.M.values()].map(m=>m.b).filter(Boolean).concat(K.left),mats=[...new Set(rows.map(r=>matKey(r.mat)).filter(Boolean))],thks=[...new Set(rows.map(r=>r.thk).filter(Boolean))],T=S.sheet.t;
  const known=m=>MM[m]&&(MM[m][prof?'prof':'sheet']||[]).some(g=>!g[6]);
  if(mats.length===1&&mats[0]!==S.mat)G.push({k:`gm|${mats[0]}|${S.mat}`,t:`בכתב הכמויות החומר הוא ${MAT_NAME[mats[0]]}, ונבחר ${MAT_NAME[S.mat]}. מה קובע?`,o:[...(known(mats[0])?[{t:MAT_NAME[mats[0]],f:()=>{const w=[S.mat,S.grade];S.mat=mats[0];S.grade='';stockChanged();return ()=>{[S.mat,S.grade]=w;stockChanged();};}}]:[]),{t:`${MAT_NAME[S.mat]}, כמו שבחרתי`}]});
  let gt=0;if(!prof&&thks.length===1&&Math.abs(thks[0]-T)>.05){gt=1;const x=thks[0],ok=THICK.includes(x)&&x<=maxT();G.push({k:`gt|${x}|${T}`,t:`בכתב הכמויות העובי הוא ${mm(x)} מ״מ, ונבחר ${mm(T)} מ״מ.${ok?' מה קובע?':' עובי כזה לא קיים בקטלוג.'}`,o:[...(ok?[{t:`${mm(x)} מ״מ`,f:()=>{const w=[S.sheet.t,S.sheet.ct];S.sheet.t=x;S.sheet.ct=false;stockChanged();return ()=>{[S.sheet.t,S.sheet.ct]=w;stockChanged();};}}]:[]),{t:`${mm(T)} מ״מ, כמו שבחרתי`}]});}
  for(const P of K.PS){const m=K.M.get(P)||{},b=m.b,g=m.g,n=tag(P),z=size(P);
    if(K.bom&&!b)add(P,{k:`nb|${n}`,f:'qty',t:'החלק לא מופיע בכתב הכמויות.',o:[{t:`להזמין ${P.qty} יח׳`},{t:'לא להזמין',f:()=>drop(P)}]});
    const qb=b&&b.qty||0,qg=g&&g.qty||0;
    if(qb&&qg&&qb!==qg)add(P,{k:`q|${n}|${qb}|${qg}`,f:'qty',t:`הכמות שונה: בשרטוט ${qg}, בכתב הכמויות ${qb}.`,o:[[qb,'כתב הכמויות'],[qg,'השרטוט']].map(([q,w])=>({t:`${q} יח׳, לפי ${w}`,f:()=>qty(P,q)}))});
    else if(qb||qg){const q=qb||qg,a=`${n}|${q}`;if(P.qty!==q&&!ck().a[a]&&P.qty===(P.n0||1)&&!fileOf(P).mult){ck().a[a]=1;P.qty=q;late=1;}else if(P.qty!==q)add(P,{k:`qo|${n}|${q}|${P.qty}`,f:'qty',t:`${qb?'בכתב הכמויות':'בשרטוט'} ${q} יח׳, ובהזמנה ${P.qty}.`,o:[{t:`${q} יח׳`,f:()=>qty(P,q)},{t:`${P.qty} יח׳`}]});}
    if(!prof){const tb=!gt&&b&&b.thk&&Math.abs(b.thk-T)>.05?b.thk:0,tg=g&&g.thk&&Math.abs(g.thk-T)>.05&&!(gt&&Math.abs(g.thk-thks[0])<.05)?g.thk:0,x=tb||tg;
      if(x)add(P,{k:`t|${n}|${x}|${T}`,f:'thk',t:`${tb?'בכתב הכמויות':'בשרטוט'} העובי הוא ${mm(x)} מ״מ${THICK.includes(x)&&x<=maxT()?'':', ועובי כזה לא קיים בקטלוג'}. כל ההזמנה היא בעובי ${mm(T)} מ״מ.`,o:[{t:`לייצר ב-${mm(T)} מ״מ`},{t:'לא להזמין כאן',f:()=>drop(P)}]});}
    const mg=b&&mats.length>1&&matKey(b.mat)||g&&!mats.length&&g.mat||'';if(mg&&mg!==S.mat)add(P,{k:`m|${n}|${mg}|${S.mat}`,f:'mat',t:`החומר במסמך הוא ${MAT_NAME[mg]||mg}. כל ההזמנה היא ב${MAT_NAME[S.mat]}.`,o:[{t:`לייצר ב${MAT_NAME[S.mat]}`},{t:'לא להזמין כאן',f:()=>drop(P)}]});
    // sizes: a bent part is drawn finished and cut flat, so it is compared only to what matches one of the two
    const bent=P.kind==='flat'&&(P.bends||[]).length>0,fix={t:'אעלה קובץ מתוקן',go:4};
    if(z&&!bent){const dd=b&&(z.len?b.len&&!near(b.len,z.len)?mm(b.len):'':b.d&&!same(b.d,z.d)?b.d.map(mm).join('×'):''),dg=!dd&&g&&(g.d?!same(g.d,z.d)&&g.d.map(mm).join('×'):g.nums.length>2&&(z.len?[z.len]:z.d).some(a=>!g.nums.some(v=>near(v,a)))&&'?');
      const me=z.len?mm(z.len):z.d.map(mm).join('×');if(dd)add(P,{k:`d|${n}|${dd}|${me}`,f:'dim',t:`המידה שונה: בקובץ ${LTR(me)}, בכתב הכמויות ${LTR(dd)}.`,o:[{t:'לפי הקובץ'},fix]});
      else if(dg)add(P,{k:`d|${n}|g|${me}`,f:'dim',t:dg==='?'?`המידה בקובץ היא ${LTR(me)}, ולא מצאנו אותה בשרטוט.`:`המידה שונה: בקובץ ${LTR(me)}, בשרטוט ${LTR(dg)}.`,o:[{t:'לפי הקובץ'},fix]});}
    if(g&&P.kind==='flat'){const a=rounds(P),h=g.holes,A=Object.keys(a).map(Number).filter(d=>!Object.keys(h).some(e=>Math.abs(e-d)<=.11)),H=Object.keys(h).map(Number).filter(e=>!Object.keys(a).some(d=>Math.abs(e-d)<=.11));
      for(const e of H){const c=A.filter(d=>h[e]?a[d]===h[e]:Math.abs(d-e)<=Math.max(2,e*.25)).sort((x,y)=>Math.abs(x-e)-Math.abs(y-e))[0];if(c==null||Math.abs(c-e)>Math.max(3,e*.3))continue;A.splice(A.indexOf(c),1);
        add(P,{k:`h|${n}|${c}|${e}`,f:'hole',t:`קוטר החורים שונה: בקובץ ${LTR('Ø'+mm(c))}, בשרטוט ${LTR('Ø'+mm(e))}. מה קובע?`,o:[{t:`לפי הקובץ, ${LTR('Ø'+mm(c))}`},canDia(P,c)?{t:`לפי השרטוט, ${LTR('Ø'+mm(e))}`,f:()=>dia(P,c,e)}:fix]});}}
  }
  const L=K.left.map(r=>{const n=r.no||r.name,mk=can(r);return {r,i:{k:`r|${n}|${r.qty}`,t:mk?S.job==='prof'?'לא צורף קובץ. אפשר לבנות את החלק לפי האורך שבכתב הכמויות, בחיתוך ישר ובלי חורים.':'לא צורף קובץ. אפשר לבנות את החלק לפי המידות שבכתב הכמויות, כמלבן בלי חורים.':r.holes?'לא צורף קובץ, ובכתב הכמויות יש חורים בלי מיקום. צריך קובץ.':S.job==='prof'&&r.len>barMax()?`ארוך מדי. ממוט של 6 מטר אפשר לחתוך חלק באורך עד ${barMax()} מ״מ.`:'לא צורף קובץ, ואין בכתב הכמויות את כל המידות.',o:[...(mk?[{t:'לבנות את החלק',f:()=>build([r])}]:[{t:'אעלה קובץ',go:4}]),{t:'לא להזמין'}]}};});
  return {K,G,P:out,L};}
let late=0;
const put=()=>{S.dwg=null;qtyChanged();renderFiles();if(nestOn())rebuildStock(true);};
function qty(P,q){const w=P.qty;P.qty=q;delete P.base;put();return ()=>{P.qty=w;put();};}
function drop(P){const one=S.parts.filter(p=>p.fid===P.fid).length===1;if(one)removeFile(P.fid);else{S.parts=S.parts.filter(p=>p!==P);renumber();S.dwg=null;S.sel=null;sceneDirty=true;afterParts();}redo();}
// the hole size in the cutting file itself: only plain circles, so nothing else in the file can move
const circ=(txt,c,e)=>{const L=txt.split(/\r\n|\n|\r/);let t='',n=0;for(let i=0;i+1<L.length;i+=2){const k=L[i].trim();if(k==='0')t=L[i+1].trim();else if(k==='40'&&t==='CIRCLE'){const r=parseFloat(L[i+1]),u=r*c.u;if(Math.abs(2*u-c.d)<=.06){n++;if(e!=null)L[i+1]=String(+(e/2/c.u).toFixed(6));}}}return {n,txt:L.join('\n')};};
function unit(F){const m=/\$INSUNITS\s*[\r\n]+\s*70\s*[\r\n]+\s*(\d+)/.exec(F.dxf||'');return {1:25.4,5:10,6:1000}[m&&+m[1]]||1;}
function canDia(P,d){const F=fileOf(P);return !!F.dxf&&F.kind!=='sm'&&S.parts.filter(p=>p.fid===P.fid).length===1&&circ(F.dxf,{d,u:unit(F)}).n===(rounds(P)[d]||0)*(P.n0||1);}
function dia(P,c,e){const F=fileOf(P),was=F.dxf,wc=F.conv;F.dxf=F.conv=circ(was,{d:c,u:unit(F)},e).txt;reparse(F);redo();return ()=>{F.dxf=was;F.conv=wc;reparse(F);redo();};}
function can(r){if(r.holes)return false;if(S.job==='prof')return r.len>0&&r.len<=barMax()&&['shs','rhs','chs','flat','round'].includes(profNow().f.id);return !!r.d&&Math.min(...r.d)>=5&&Math.max(...r.d)<=3000;}
// a part with no file, made from its line in the bill of quantities
async function build(l){for(const r of l){const n=[r.no,r.name].filter(Boolean).join(' ').slice(0,60).replace(/[\\/:*?"<>|]+/g,' ').trim()||'part';let f;
    if(S.job==='prof'){const R=await loadOCC(),{f:fm,s}=profNow(),d=s.d,q=['shs','rhs'].includes(fm.id)?tubeRadii(d.t,S.mat):null,rr=(w,h,x)=>x>.01?R.drawRoundedRectangle(w,h,x):R.drawRectangle(w,h);
      const k=q?rr(d.B,d.H,q.ro).cut(rr(d.B-2*d.t,d.H-2*d.t,q.ri)):fm.id==='chs'?R.drawCircle(d.D/2).cut(R.drawCircle(d.D/2-d.t)):fm.id==='round'?R.drawCircle(d.d/2):R.drawRectangle(d.b,d.t);f=new File([k.sketchOnPlane('XY').extrude(r.len).blobSTEP()],n+'.step');}
    else f=new File([partToDXF({outline:{w:Math.max(...r.d),h:Math.min(...r.d)},holes:[]})],n+'.dxf',{type:'image/vnd.dxf'});
    f.dropQty=r.qty;const k=S.files.length;await addFile(f);const F=S.files[k];if(!F)throw new Error('build');for(const P of S.parts)if(P.fid===F.fid){P.qty=r.qty;}F.note='נבנה מכתב הכמויות';ck().a[`${base(F.name)}|${r.qty}`]=1;}renderFiles();redo();}
function redo(){if(!S.parts.length&&stage===RENDER){go(4);return;}if(stage===RENDER){if(S.nv){rebuildStock(true);}else{if(sceneDirty)rebuildScene();partStart();setPStage(PSTAGES().length-1);fitView(null,true);}update();nestUI();}else if(stage===4)fileView();soon();}

/* ---------- the list beside the picture ---------- */
let open=null,tm=0,busyPick=false;const soon=()=>{if(!tm)tm=requestAnimationFrame(()=>{tm=0;render();});};
const openCount=I=>{const p=ck().p,c=x=>p[x.k]?0:1;return I.G.reduce((a,x)=>a+c(x),0)+[...I.P.values()].flat().reduce((a,x)=>a+c(x),0)+I.L.reduce((a,x)=>a+c(x.i),0);};
function hold(){if(!S.docs||!S.docs.length||viewBack)return '';if(S.docs.some(d=>d.p))return 'השרטוטים עדיין נקראים…';const n=openCount(issues());return n?n===1?'נשארה החלטה אחת.':`נשארו ${n} החלטות.`:'';}
function box(x,who){const d=ck().p[x.k],w=el('div','ckq'+(d?' ok':''));w.append(el('p',null,x.t));const b=el('div','btns');
  if(d){b.append(el('span','ckd',`נבחר: ${d.a}`));if(UNDO.has(x.k)||!d.x){const u=el('button',null,'שינוי');u.type='button';u.onclick=()=>{const f=UNDO.get(x.k);UNDO.delete(x.k);delete ck().p[x.k];if(f)f();soon();gate();drSoon();};b.append(u);}}
  else x.o.forEach(o=>{const u=el('button',null,o.t);u.type='button';u.onclick=()=>choose(x,o,who,w);b.append(u);});w.append(b);return w;}
async function choose(x,o,who,w){if(busyPick)return;if(o.go){go(o.go);return;}busyPick=true;for(const b of w.querySelectorAll('button'))b.disabled=true;
  try{const rec={a:o.t.replace(/[⁦⁩]/g,''),t:x.t.replace(/[⁦⁩]/g,'').replace(/ מה קובע\?$/,''),w:who||'',...(o.f?{x:1}:{})};ck().p[x.k]=rec;const u=o.f?await o.f():null;if(typeof u==='function')UNDO.set(x.k,u);}
  catch(e){console.warn('choice',e);delete ck().p[x.k];w.append(el('p','msg err','זה לא הצליח. נסו שוב.'));busyPick=false;for(const b of w.querySelectorAll('button'))b.disabled=false;return;}
  busyPick=false;const I=issues(),n=[...I.P].find(([P,l])=>l.some(x=>!ck().p[x.k]));if(n)open=tag(n[0]);soon();gate();drSoon();}
const cell=(t,v,bad)=>{const c=el(t,bad?'bad':null,v||'–');return c;};
function compare(P,m,l){const b=m.b||{},g=m.g||{},z=size(P),bad=new Set(l.filter(x=>!ck().p[x.k]).map(x=>x.f)),R=[],hs=h=>h?Object.entries(h).map(([d,n])=>LTR((n?n+'×':'')+'Ø'+mm(+d))).join(', '):'';
  if(z)R.push(['dim',z.len?'אורך':'מידות',LTR(z.len?mm(z.len):z.d.map(mm).join('×')),g.d?LTR(g.d.map(mm).join('×')):g.nums&&(z.len?[z.len]:z.d).every(a=>g.nums.some(v=>near(v,a)))?'תואם':'',LTR(z.len?b.len?mm(b.len):'':b.d?b.d.map(mm).join('×'):'').replace('⁦⁩','')]);
  const r=rounds(P);if(r&&Object.keys(r).length||hs(g.holes))R.push(['hole','חורים',hs(r),hs(g.holes),b.holes]);R.push(['qty','כמות',String(P.qty),g.qty?String(g.qty):'',b.qty?String(b.qty):'']);if(S.job!=='prof')R.push(['thk','עובי',mm(P.t),g.thk?mm(g.thk):'',b.thk?mm(b.thk):'']);if(b.mat||g.mat)R.push(['mat','חומר',MAT_NAME[S.mat],MAT_NAME[g.mat]||'',b.mat]);
  const t=el('table','ckt'),h=el('tr');for(const x of ['','קובץ','שרטוט','כתב כמויות'])h.append(el('th',null,x));t.append(h);for(const [k,n,...v] of R){const q=el('tr');q.append(el('th',null,n));for(const x of v)q.append(cell('td',x,bad.has(k)));t.append(q);}return t;}
function render(){const w=$('chkBox');if(!w)return;document.body.classList.toggle('ckon',on());w.hidden=!on();seg();if(!on()||RUN)return;
  let I=issues();if(late){late=0;S.dwg=null;qtyChanged();if(nestOn())rebuildStock(true);I=issues();}
  const p=ck().p,n=openCount(I),D=docs().length>0;w.replaceChildren();
  const h=el('div','ckh');h.append(el('h2',null,n?n===1?'נשארה החלטה אחת':`נשארו ${n} החלטות`:D?'הכול מתאים':'החלקים בהזמנה'),el('p','hint',n?'לוחצים על חלק מסומן ובוחרים מה קובע.':D?'אפשר להמשיך להזמנה.':'לא צורפו שרטוטים או כתב כמויות, ולכן אין מול מה להשוות.'));w.append(h);
  const none=docs().filter(d=>d.st==='none');if(none.length)w.append(el('p','ckn',`${none.map(d=>d.name).join(', ')}: לא נקרא אוטומטית. נבדוק אותו אצלנו.`));if(docs().some(d=>d.p))w.append(el('p','ckn','קורא שרטוט סרוק. זה יכול לקחת עד דקה.'));
  for(const x of I.G)w.append(box(x));
  const old=(who,l)=>Object.entries(p).filter(([k,d])=>d.w===who&&who&&!l.some(x=>x.k===k)).map(([k,d])=>({k,t:d.t,o:[]}));for(const x of old('*',I.G))w.append(box(x));
  for(const P of I.K.PS.length?S.parts:[]){const m=I.K.M.get(P)||{},l=I.P.get(P)||[],id=tag(P),past=old(id,l),q=l.some(x=>!p[x.k]),c=el('div','ckp'),b=el('button','ckr'),z=size(P),o=open===id,F=fileOf(P);b.type='button';b.setAttribute('aria-expanded',o);const ic=el('span','cki');ic.innerHTML=partIcon(P);const tx=el('span','ckx'),r=ralOf(P);
    tx.append(el('b',null,`${P.id} · ${base(F.name||'')}`),el('small',null,[z?z.len?`אורך ${mm(z.len)}`:LTR(z.d.map(mm).join('×')):'לבדיקה',`${P.qty} יח׳`,r?`RAL ${r.k}`:''].filter(Boolean).join(' · ')));b.append(ic,tx,el('em',q?'wa':'ok',q?'לבדיקה':'תקין'));c.append(b);
    b.onclick=()=>{open=o?null:id;render();if(!o)focusPart(P);};if(o){const d=el('div','ckd2');if(D)d.append(compare(P,m,l));for(const x of l)d.append(box(x,id));for(const x of past)d.append(box(x,id));if(P.kind!=='quote'){const y=el('button','linkbtn','כל פרטי החלק');y.type='button';y.onclick=()=>{if(S.nv)setNestView(false);enterIso(P.id);openPop(P.id);};d.append(y);}c.append(d);}w.append(c);}
  for(const {r,i} of I.L){const c=el('div','ckp'),b=el('div','ckr');b.append(el('span','cki'));const tx=el('span','ckx');tx.append(el('b',null,[r.no,r.name].filter(Boolean).join(' · ')),el('small',null,[r.len?`אורך ${mm(r.len)}`:r.d?LTR(r.d.map(mm).join('×')):'',`${r.qty} יח׳`].filter(Boolean).join(' · ')));b.append(tx,el('em',p[i.k]?'no':'wa',p[i.k]?'לא בהזמנה':'חסר קובץ'));c.append(b,box(i,[r.no,r.name].filter(Boolean).join(' · ')));w.append(c);}
  seg();}
function focusPart(P){if(AV)return;if(S.nv){const N=S.nest,B=N&&(N.sheets||N.bars)||[],u=B.map(b=>(Array.isArray(b.used)?b.used:b.cuts).find(u=>u.P===P)).find(Boolean);if(!u)return;if(!S.nestAll){const i=B.findIndex(b=>(Array.isArray(b.used)?b.used:b.cuts).includes(u));if(i!==S.nestPage){S.nestPage=i;rebuildStock(true);}}selStock(u,P.fid);}else{closePop();enterIso(P.id);}}

/* ---------- parts / nesting / assembly, in the check and order steps ---------- */
let wantAsm=false;
function seg(){const w=$('cvSeg'),y=stage>=RENDER&&stage<7&&!viewBack&&!modelOn&&S.parts.some(P=>P.kind!=='quote');w.hidden=!y||!!RUN||S.ned;document.body.classList.toggle('cvs',y);document.body.classList.toggle('cnv',!!S.nv);document.body.classList.toggle('cav',!!AV&&!viewBack);if(!y)return;const c=S.nv?'n':AV?'a':'p';for(const b of w.querySelectorAll('[data-c]'))b.setAttribute('aria-pressed',b.dataset.c===c);
  w.querySelector('[data-c=a]').hidden=!asmN()&&(bodies(S.parts)<2||stage!==RENDER);w.querySelector('[data-c=n]').hidden=!nestPages();$('cvE').hidden=!AV||stage!==RENDER&&!avOn;}
function view(c){if(RUN)return;closePop();if(c==='n'){if(AV)avSet(false,true);if(!S.nv)setNestView(true);}else{if(S.nv)setNestView(false);if(c==='a'){if(!asmN()){wantAsm=true;$('asmBtn').click();return;}avSet(true);}else if(AV){avSet(false,true);partStart();fitView(null,true);}}nestUI();seg();}
$('cvSeg').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)view(b.dataset.c);});$('cvE').addEventListener('click',()=>$('asmBtn').click());
// after the assembly window was closed with something in it
function asmDone(){if(stage===RENDER&&(wantAsm||AV)){wantAsm=false;if(S.nv)setNestView(false);if(asmN())avSet(true);else if(AV)view('p');}seg();}

/* ---------- loading: every file slides onto the sheet, and the sheet is arranged again when a tighter way is found ---------- */
let RUN=null,lastSig='';const STEP=650,FLY=720,MAXN=1500;
const sig=()=>JSON.stringify([S.job,S.files.map(F=>F.fid),docs().map(d=>d.name)]);
function enter(){open=null;if(!on()){render();return;}const s=sig();if(s===lastSig||!nestPages()||S.nest.approx){lastSig=s;render();first();return;}lastSig=s;run();}
function first(){const I=issues(),x=[...I.P].find(([P,l])=>l.some(x=>!ck().p[x.k]));if(x){open=tag(x[0]);render();}}
function run(){const n=S.files.length,step=Math.min(STEP,5200/n),R=RUN={t0:performance.now(),n,step,pose:new Map(),it:[],lines:[],f:0};document.body.classList.add('ldg');$('ckL').hidden=false;
  const w=$('chkBox');w.replaceChildren();const h=el('div','ckh');h.append(el('h2',null,'בודק את הקבצים'),el('p','hint','קורא, משווה לשרטוטים ולכתב הכמויות, ומסדר על חומר הגלם.'));w.append(h);R.rows=S.parts.filter(P=>P.kind!=='quote').map(P=>{const c=el('div','ckp'),b=el('div','ckr'),i=el('span','cki'),t=el('span','ckx'),e=el('em','no','ממתין');i.innerHTML=partIcon(P);t.append(el('b',null,`${P.id} · ${base(fileOf(P).name||'')}`));b.append(i,t,e);c.append(b);w.append(c);return {P,e};});
  document.body.classList.add('ckon');w.hidden=false;if(nestPages()>1)S.nestAll=true;setNestView(true);seg();gate();
  Promise.all([nestReady(),...docs().map(d=>d.p)]).then(()=>{R.ready=performance.now();});R.raf=requestAnimationFrame(tick);}
// called after the raw material was drawn again: keep every copy where it is now and lead it to its new place
function built(){const R=RUN;if(!R)return;const now=performance.now(),cnt=new Map(),ix=new Map(S.files.map((F,i)=>[F.fid,i])),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),m=new THREE.Matrix4(),W=S.nest.W||NEST.bar;R.it=[];R.lines=[];
  if(PICK.reduce((a,x)=>a+(x.us?x.us.length:1),0)>MAXN)return;
  const one=(P,set,tp,tq)=>{const c=cnt.get(P)||0;cnt.set(P,c+1);const k=P.id+'#'+c,o=R.pose.get(k),at=R.t0+(ix.get(P.fid)||0)*R.step+Math.min(c,8)*45,st=o&&o.go?now:at,fp=o&&o.go?o.p.clone():tp.clone().add(new THREE.Vector3(W*.9,W*.2,W*.06)),fq=o&&o.go?o.q.clone():tq.clone();const e={p:fp.clone(),q:fq.clone(),go:!!(o&&o.go)};R.pose.set(k,e);R.it.push({set,tp:tp.clone(),tq:tq.clone(),fp,fq,st,e});};
  for(const x of PICK){if(x.us)x.us.forEach((u,i)=>{x.o.getMatrixAt(i,m);m.decompose(p,q,s);one(u.P,(v)=>x.o.setMatrixAt(i,v),p,q);x.o.userData.an=1;});else{const g=x.o.parent;one(x.u.P,(v,a,b,z)=>{g.position.copy(a);g.scale.setScalar(z);},g.position,g.quaternion);}}
  R.M=PICK.filter(x=>x.us).map(x=>x.o);R.lines=stockRoot.children.filter(o=>o.isLineSegments||o.isInstancedMesh&&!o.userData.an);for(const l of R.lines)l.visible=false;move(now);}
const one3=new THREE.Vector3(1,1,1);
function move(t){const R=RUN,m=new THREE.Matrix4();let busy=false;for(const i of R.it){const u=REDUCED?1:Math.max(0,Math.min(1,(t-i.st)/FLY)),e=1-Math.pow(1-u,3),z=t<i.st&&!i.e.go?.0001:1;if(u<1)busy=true;if(t>=i.st)i.e.go=true;i.e.p.lerpVectors(i.fp,i.tp,e);if(!i.fp.equals(i.tp))i.e.p.y=i.tp.y+(i.fp.y-i.tp.y)*(1-e*e);i.e.q.copy(i.fq).slerp(i.tq,e);i.set(m.compose(i.e.p,i.e.q,z===1?one3:new THREE.Vector3(z,z,z)),i.e.p,i.e.q,z);}
  for(const M of R.M||[])M.instanceMatrix.needsUpdate=true;if(!busy)for(const l of R.lines)l.visible=true;return busy;}
function tick(t){const R=RUN;if(!R)return;if(stage!==RENDER||viewBack){stop();return;}const el0=t-R.t0,fly=R.n*R.step+FLY+400,ai=docs().some(d=>d.p),est=Math.max(fly,ai?25000:0,R.ready?0:5200),b=move(t),k=Math.min(R.n,Math.floor(el0/R.step)+1),done=R.ready&&el0>fly&&!b&&t-R.ready>FLY;
  R.f=Math.max(R.f,done?1:Math.min(.97,el0/est));$('ck1').textContent=k<R.n||el0<fly-400?R.n===1?'טוען את הקובץ':`נטענו ${k} מתוך ${R.n} קבצים`:ai?'קורא את השרטוטים הסרוקים':'מסדר את הנסטינג';const s=Math.ceil((est-el0)/1000);$('ck2').textContent=s>0?`נותרו כ-${s} שנ׳`:'עוד רגע';$('ck3').style.width=R.f*100+'%';
  const ix=new Map(S.files.map((F,i)=>[F.fid,i]));for(const r of R.rows){const i=ix.get(r.P.fid),v=i<k-1||el0>fly-400?'נקרא':i===k-1?'טוען…':'ממתין';if(r.e.textContent!==v){r.e.textContent=v;r.e.className=v==='נקרא'?'ok':'no';}}
  if(done){stop();return;}R.raf=requestAnimationFrame(tick);}
function stop(){const R=RUN;if(!R)return;cancelAnimationFrame(R.raf);RUN=null;document.body.classList.remove('ldg');$('ckL').hidden=true;if(stage!==RENDER)return;rebuildStock();render();first();nestUI();gate();}

/* ---------- the files step: the file that is marked is shown as a part ---------- */
let fv=null;
function fileView(fid){if(stage!==4)return;if(fid)fv=fid;if(sceneDirty)rebuildScene();const F=S.files.find(F=>F.fid===fv)||S.files[S.files.length-1],P=F&&S.parts.find(p=>p.fid===F.fid&&p.kind!=='quote');fv=F?F.fid:null;root.visible=true;S.sel=null;S.iso=lastIso=P?P.id:null;S.flat=false;applyLook();for(const c of document.querySelectorAll('#fileList .fcard'))c.classList.toggle('sel',+c.dataset.fid===fv);if(P)fitView(null,true);}
function renderDocs(){const w=$('docList');if(!w)return;w.replaceChildren();if(!docs().length||viewBack)return;const K=S.parts.length?link():null;w.append(el('div','grp','שרטוטים וכתב כמויות'));
  for(const d of docs()){const r=el('div','dcr'),t=el('div','dct'),n=(d.rows||[]).length,g=(d.pages||[]).length,x=el('button','x','✕');x.type='button';x.setAttribute('aria-label',`הסרה ${d.name}`);x.onclick=()=>{S.docs=docs().filter(q=>q!==d);renderDocs();gate();drSoon();};
    t.append(el('b',null,LTR(d.name)),el('small',d.st==='none'?'wa':null,d.st==='read'?'קורא…':d.p?'סרוק. קורא אותו, עד דקה':d.st==='none'?'לא נקרא אוטומטית. נבדוק אותו אצלנו':[n?`כתב כמויות · ${n===1?'שורה אחת':n+' שורות'}`:'',g?`שרטוט · ${g===1?'עמוד אחד':g+' עמודים'}`:''].filter(Boolean).join(' · ')));r.append(el('em',null,(d.name.split('.').pop()||'').toUpperCase().slice(0,5)),t,x);w.append(r);}
  const rows=K?K.left:docs().flatMap(d=>d.rows||[]),mk=rows.filter(can);if(mk.length){const b=el('button','bendb',mk.length===1?'לבנות חלק אחד מכתב הכמויות':`לבנות ${mk.length} חלקים מכתב הכמויות`);b.type='button';b.onclick=()=>{b.disabled=true;busy=busy.then(()=>build(mk)).catch(e=>{console.warn('build',e);showErr('בניית החלקים לא הצליחה. נסו שוב.');}).then(renderDocs);};w.append(b,el('p','hint',mk.length===1?'לשורה הזו אין קובץ. החלק ייבנה לפי המידות, בלי חורים.':'לשורות האלה אין קובץ. החלקים ייבנו לפי המידות, בלי חורים.'));}}

/* ---------- the order step ---------- */
function order(){const w=$('ordBox');w.replaceChildren();if(stage!==6||viewBack)return;const t=el('div','orl');for(const P of S.parts){const pp=P.kind==='quote'?null:piecePrice(P),z=size(P),r=ralOf(P),b=el('button','orr'),x=el('span','ckx'),i=el('span','cki');b.type='button';i.innerHTML=partIcon(P);x.append(el('b',null,`${P.id} · ${base(fileOf(P).name||'')}`),el('small',null,[z?z.len?`אורך ${mm(z.len)}`:LTR(z.d.map(mm).join('×')):'',`${P.qty} יח׳`,bendText(P)?P.bends.length===1?'כיפוף אחד':`${P.bends.length} כיפופים`:'',r?`RAL ${r.k}`:''].filter(Boolean).join(' · ')));b.append(i,x,el('span','orp',pp&&pp.unit!=null?money(pp.unit*P.qty):'לבדיקה'));b.onclick=()=>{if(AV)avSet(false,true);if(S.nv)setNestView(false);closePop();enterIso(P.id);openPop(P.id);seg();};t.append(b);}
  w.append(el('div','grp','החלקים בהזמנה'),t);const l=lines();if(l.length){const u=el('ul','orq');for(const x of l)u.append(el('li',null,x));w.append(el('div','grp','מה שאישרתם בבדיקה'),u);}}
const lines=()=>{const names=new Map(S.parts.map(P=>[tag(P),P.id]));return Object.values((S.chk||{}).p||{}).map(d=>`${d.w&&d.w!=='*'?`${names.get(d.w)||d.w}: `:''}${d.t} נבחר: ${d.a}.`);};

window.CHK={take,dropped,renderDocs,render,soon,hold,enter,built,fileView,asmDone,order,lines,seg,stop,running:()=>!!RUN,files:()=>docs().filter(d=>d.file),back(l){S.docs=l||[];for(const d of S.docs)if(d.st==='scan'||d.st==='read')d.st='none';lastSig=sig();},reset(){S.docs=[];S.chk={p:{},a:{}};UNDO.clear();lastSig='';fv=null;if(RUN)stop();}};
if(!S.docs)S.docs=[];
})();

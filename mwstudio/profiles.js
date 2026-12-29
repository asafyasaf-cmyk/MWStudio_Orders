/* MW Studio – profiles and tubes: the catalog and the sections of the order site (same tables, same corner radii), and the bar cut from them.
   A bar lies along X from 0 to its length; the section stands in Y (width, around 0) and Z (height, from 0). Needs the kernel in stepgeo.js. */
(function (root) {
function builtinCatalog(){
  const ALL=['steel','galv','ss','ss316','al'],STR=['steel','galv'];
  const n=x=>String(x),X=(...a)=>a.join('x'),XL=(...a)=>a.join('×');
  const beam=rows=>rows.map(([id,h,b,tw,tf,r,kgm])=>({id:n(id),label:n(id),d:{h,b,tw,tf,r},kgm}));
  return [
    {id:'shs',name:'צינור מרובע',std:'EN 10219 (SHS)',mats:ALL,stock:[6000],def:'40x40x3',dims:[['B','צלע'],['t','דופן']],
     sizes:[[20,2],[25,2],[30,2],[30,3],[40,2],[40,3],[40,4],[50,3],[50,4],[60,3],[60,4],[70,4],[80,3],[80,4],[80,5],[100,4],[100,5],[100,6],[120,5],[120,6],[150,6],[150,8],[200,8]]
       .map(([B,t])=>({id:X(B,B,t),label:XL(B,B,t),d:{B,H:B,t}}))},
    {id:'rhs',name:'צינור מלבני',std:'EN 10219 (RHS)',mats:ALL,stock:[6000],def:'60x40x3',dims:[['B','רוחב'],['H','גובה'],['t','דופן']],
     sizes:[[30,20,2],[40,20,2],[40,30,2],[50,25,2],[50,30,3],[60,30,3],[60,40,3],[80,40,3],[80,40,4],[100,40,4],[100,50,3],[100,50,4],[100,60,4],[120,60,4],[120,80,5],[150,50,5],[150,100,5],[200,100,6]]
       .map(([B,H,t])=>({id:X(B,H,t),label:XL(B,H,t),d:{B,H,t}}))},
    {id:'chs',name:'צינור עגול',std:'EN 10219 / 10255 (CHS)',mats:ALL,stock:[6000],def:'48.3x3.2',dims:[['D','קוטר חיצוני'],['t','דופן']],
     sizes:[[21.3,2.6],[26.9,2.6],[33.7,3.2],[42.4,3.2],[48.3,3.2],[60.3,3.6],[76.1,3.6],[88.9,4],[114.3,4.5],[139.7,5],[168.3,5]]
       .map(([D,t])=>({id:X(D,t),label:XL(D,t),d:{D,t}}))},
    {id:'angle',name:'זוויתן',std:'EN 10056',mats:ALL,stock:[6000],def:'40x4',dims:[['a','שוק'],['t','עובי']],
     sizes:[[20,3,3.5,0.88],[25,3,3.5,1.12],[25,4,3.5,1.45],[30,3,5,1.36],[30,4,5,1.78],[35,4,5,2.09],[40,4,6,2.42],[40,5,6,2.97],[45,5,7,3.38],[50,5,7,3.77],[50,6,7,4.47],[60,6,8,5.42],[60,8,8,7.09],[70,7,9,7.38],[80,8,10,9.63],[90,9,11,12.2],[100,10,12,15.0],[120,12,13,21.6]]
       .map(([a,t,r,kgm])=>({id:X(a,t),label:XL(a,a,t),d:{a,t,r},kgm}))},
    {id:'flat',name:'פס שטוח',std:'EN 10058',mats:ALL,stock:[6000],def:'40x5',dims:[['b','רוחב'],['t','עובי']],
     sizes:[15,20,25,30,35,40,50,60,70,80,100,120,150,200].flatMap(b=>[2,3,4,5,6,8,10,12,15,20,25].filter(t=>t<=b/2&&(t<=12||b>=40)).map(t=>({id:X(b,t),label:XL(b,t),d:{b,t}})))},
    {id:'round',name:'מוט עגול מלא',std:'EN 10060',mats:ALL,stock:[6000],def:'10',dims:[['d','קוטר']],
     sizes:[5,6,8,10,12,14,15,16,18,20].map(d=>({id:String(d),label:'Ø'+d,d:{d}}))},
    {id:'upn',name:'UPN',std:'DIN 1026-1 (U)',mats:STR,stock:[6000],def:'100',dims:[['h','גובה'],['b','רוחב כנף'],['tw','דופן'],['tf','כנף']],
     sizes:beam([[50,50,38,5,7,7,5.59],[65,65,42,5.5,7.5,7.5,7.09],[80,80,45,6,8,8,8.64],[100,100,50,6,8.5,8.5,10.6],[120,120,55,7,9,9,13.4],[140,140,60,7,10,10,16.0],[160,160,65,7.5,10.5,10.5,18.8],[180,180,70,8,11,11,22.0],[200,200,75,8.5,11.5,11.5,25.3],[220,220,80,9,12.5,12.5,29.4],[240,240,85,9.5,13,13,33.2],[260,260,90,10,14,14,37.9],[300,300,100,10,16,16,46.2]])},
    {id:'ipe',name:'IPE',std:'EN 10365',mats:STR,stock:[6000],def:'200',dims:[['h','גובה'],['b','רוחב כנף'],['tw','דופן'],['tf','כנף']],
     sizes:beam([[80,80,46,3.8,5.2,5,6.0],[100,100,55,4.1,5.7,7,8.1],[120,120,64,4.4,6.3,7,10.4],[140,140,73,4.7,6.9,7,12.9],[160,160,82,5,7.4,9,15.8],[180,180,91,5.3,8,9,18.8],[200,200,100,5.6,8.5,12,22.4],[220,220,110,5.9,9.2,12,26.2],[240,240,120,6.2,9.8,15,30.7],[270,270,135,6.6,10.2,15,36.1],[300,300,150,7.1,10.7,15,42.2],[330,330,160,7.5,11.5,18,49.1],[360,360,170,8,12.7,18,57.1],[400,400,180,8.6,13.5,21,66.3],[450,450,190,9.4,14.6,21,77.6],[500,500,200,10.2,16,21,90.7],[600,600,220,12,19,24,122]])},
    {id:'hea',name:'HEA',std:'EN 10365',mats:STR,stock:[6000],def:'200',dims:[['h','גובה'],['b','רוחב כנף'],['tw','דופן'],['tf','כנף']],
     sizes:beam([[100,96,100,5,8,12,16.7],[120,114,120,5,8,12,19.9],[140,133,140,5.5,8.5,12,24.7],[160,152,160,6,9,15,30.4],[180,171,180,6,9.5,15,35.5],[200,190,200,6.5,10,18,42.3],[220,210,220,7,11,18,50.5],[240,230,240,7.5,12,21,60.3],[260,250,260,7.5,12.5,24,68.2],[280,270,280,8,13,24,76.4],[300,290,300,8.5,14,27,88.3]])},
    {id:'heb',name:'HEB',std:'EN 10365',mats:STR,stock:[6000],def:'200',dims:[['h','גובה'],['b','רוחב כנף'],['tw','דופן'],['tf','כנף']],
     sizes:beam([[100,100,100,6,10,12,20.4],[120,120,120,6.5,11,12,26.7],[140,140,140,7,12,12,33.7],[160,160,160,8,13,15,42.6],[180,180,180,8.5,14,15,51.2],[200,200,200,9,15,18,61.3],[220,220,220,9.5,16,18,71.5],[240,240,240,10,17,21,83.2],[260,260,260,10,17.5,24,93.0],[280,280,280,10.5,18,24,103],[300,300,300,11,19,27,117]])}
  ];
}
// cross-section polygons (mm, x right / y up). Root radii are drawn; UPN flanges are drawn parallel (no taper).
const arcTo=(pts,cx,cy,r,a0,a1,k=8)=>{for(let i=0;i<=k;i++){const a=(a0+(a1-a0)*i/k)*Math.PI/180;pts.push({x:cx+r*Math.cos(a),y:cy+r*Math.sin(a)});}return pts;};
const rrectPts=(x0,y0,w,h,r)=>{if(r<=0)return[{x:x0,y:y0},{x:x0+w,y:y0},{x:x0+w,y:y0+h},{x:x0,y:y0+h}];const p=[];arcTo(p,x0+w-r,y0+r,r,-90,0);arcTo(p,x0+w-r,y0+h-r,r,0,90);arcTo(p,x0+r,y0+h-r,r,90,180);arcTo(p,x0+r,y0+r,r,180,270);return p;};
const circPts=(cx,cy,r,k=72)=>Array.from({length:k},(_,i)=>({x:cx+r*Math.cos(2*Math.PI*i/k),y:cy+r*Math.sin(2*Math.PI*i/k)}));
// Corner radii of square/rectangular tubes, by material: cold-formed steel, galvanized and stainless follow the EN 10219-2 nominal
// radii (outside 2t up to 6 mm, 2.5t up to 10 mm, 3t above; inside = outside − t); extruded aluminium is sharp
// (the Alucenter catalog weights match square corners exactly; EN 755-8 allows up to 0.8 mm of rounding on walls up to 5 mm).
function tubeRadii(t,mat){if(mat==='al')return {ro:0,ri:0};const ro=t<=6?2*t:t<=10?2.5*t:3*t;return {ro,ri:ro-t};}
function section(fam,d,mat){
  let outer,holes=[];
  if(fam==='ipe'||fam==='hea'||fam==='heb'){const{h,b,tw,tf,r}=d,xr=b/2+tw/2,xl=b/2-tw/2;outer=[{x:0,y:0},{x:b,y:0},{x:b,y:tf}];
    arcTo(outer,xr+r,tf+r,r,270,180);arcTo(outer,xr+r,h-tf-r,r,180,90);outer.push({x:b,y:h-tf},{x:b,y:h},{x:0,y:h},{x:0,y:h-tf});
    arcTo(outer,xl-r,h-tf-r,r,90,0);arcTo(outer,xl-r,tf+r,r,0,-90);outer.push({x:0,y:tf});}
  else if(fam==='upn'){const{h,b,tw,tf,r}=d;outer=[{x:0,y:0},{x:b,y:0},{x:b,y:tf}];arcTo(outer,tw+r,tf+r,r,270,180);arcTo(outer,tw+r,h-tf-r,r,180,90);outer.push({x:b,y:h-tf},{x:b,y:h},{x:0,y:h});}
  else if(fam==='angle'){const{a,t,r}=d;outer=[{x:0,y:0},{x:a,y:0},{x:a,y:t}];if(r>0)arcTo(outer,t+r,t+r,r,270,180);else outer.push({x:t,y:t});outer.push({x:t,y:a},{x:0,y:a});}
  else if(fam==='shs'||fam==='rhs'){const{B,H,t}=d,q=tubeRadii(t,mat),ro=Math.min(q.ro,Math.min(B,H)/2-.01),ri=Math.max(0,Math.min(q.ri,Math.min(B,H)/2-t-.01));outer=rrectPts(0,0,B,H,ro);holes=[rrectPts(t,t,B-2*t,H-2*t,ri)];}
  else if(fam==='chs'){const{D,t}=d;outer=circPts(D/2,D/2,D/2);holes=[circPts(D/2,D/2,D/2-t)];}
  else if(fam==='flat'){const{b,t}=d;outer=rrectPts(0,0,b,t,0);}
  else{const{d:D}=d;outer=circPts(D/2,D/2,D/2);}
  const P=q=>q.map(p=>[p.x,p.y]),x=outer.map(p=>p.x),y=outer.map(p=>p.y);return {outer:P(outer),holes:holes.map(P),w:Math.max(...x),h:Math.max(...y)};
}

  const CAT = builtinCatalog(), TUBES = ['shs', 'rhs', 'chs'], fam = id => CAT.find(f => f.id === id), CUSTOM = ['shs', 'rhs', 'chs', 'angle', 'flat', 'round'];
  const dims = f => { const c = fam(f.fam), s = c.sizes.find(s => s.id === f.size); if (s) return s.d; const d = { ...f.d }; if (f.fam === 'shs') d.H = d.B; if (f.fam === 'angle') d.r = d.r || d.t; return d; };
  const wall = d => Math.max(d.t || 0, d.tw || 0, d.tf || 0, d.d || 0), side = d => Math.max(d.B || 0, d.H || 0, d.D || 0, d.h || 0, d.b || 0, d.a || 0);
  // sizes that this laser cuts in this metal
  const sizes = (id, mat) => { const L = root.MW_LIMIT, t = L.t[mat] || 20, m = id === 'chs' ? L.pipe : L.prof; return fam(id).sizes.filter(s => wall(s.d) <= t && side(s.d) <= m); };
  const label = f => { const c = fam(f.fam), s = c.sizes.find(s => s.id === f.size), d = dims(f); return s ? (f.fam === 'chs' ? 'Ø' : '') + s.label : f.fam === 'shs' ? `${d.B}×${d.B}×${d.t}` : f.fam === 'rhs' ? `${d.B}×${d.H}×${d.t}` : f.fam === 'chs' ? `Ø${d.D}×${d.t}` : f.fam === 'angle' ? `${d.a}×${d.a}×${d.t}` : f.fam === 'flat' ? `${d.b}×${d.t}` : `Ø${d.d}`; };
  // what is wrong with the sizes, or ''
  function check(f, mat) { const d = dims(f), L = root.MW_LIMIT; if (!(f.len >= 5)) return 'האורך קצר מדי.'; if (f.len > 6000) return 'מוט הוא עד 6000 מ״מ.'; if (fam(f.fam).dims.some(([k]) => !(d[k] > 0))) return 'חסרה מידה.'; if ((f.fam === 'shs' || f.fam === 'rhs') && d.t * 2 >= Math.min(d.B, d.H) || f.fam === 'chs' && d.t * 2 >= d.D || f.fam === 'angle' && d.t >= d.a) return 'הדופן עבה מדי למידה הזו.'; if (wall(d) > (L.t[mat] || 20)) return `בחומר הזה חותכים עד עובי ${L.t[mat] || 20} מ״מ.`; const m = f.fam === 'chs' ? L.pipe : L.prof; if (side(d) > m) return `חותכים עד גודל ${m} מ״מ.`; const s = section(f.fam, d, mat), h = f.plane === 'w' ? s.w : s.h, g = [f.a1, f.a2].map(a => Math.tan(Math.abs(a || 0) * Math.PI / 180) * h); if (g[0] + g[1] >= f.len - 1) return 'הזוויות גדולות מדי לאורך הזה.'; return ''; }
  function bar(R, prism, f, mat) { const d = dims(f), S = section(f.fam, d, mat), o = [0, -S.w / 2, 0], Y = [0, 1, 0], Z = [0, 0, 1], X = [1, 0, 0]; let s = prism(S.outer, o, Y, Z, X, 0, f.len); for (const h of S.holes) s = s.cut(prism(h, o, Y, Z, X, -1, f.len + 1));
    // end cuts: the length is the long side; a minus sign turns the slope over
    const wide = f.plane === 'w', H = wide ? S.w : S.h, B = Math.max(S.w, S.h) + 10; [f.a1, f.a2].forEach((a, i) => { if (!a) return; const T = Math.tan(Math.abs(a) * Math.PI / 180) * H, q = T / H, p = [[-q, -1], [T + q, H + 1], [-5 - q, H + 1], [-5 - q, -1]].map(([x, z]) => [i ? f.len - x : x, (a < 0 ? H - z : z) - (wide ? H / 2 : 0)]); s = s.cut(prism(p, [0, 0, 0], X, wide ? Y : Z, wide ? Z : [0, -1, 0], -B, B)); }); return { s, S, d }; }
  root.MW_PROF = { CAT, TUBES, CUSTOM, fam, dims, sizes, label, check, bar, section, wall, tube: id => TUBES.includes(id) };
})(typeof self !== 'undefined' ? self : globalThis);

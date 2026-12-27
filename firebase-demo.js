/* MW Studio – demo stand-in for Firebase (used only with ?demo).
   Same calls as the Firebase compat SDK subset the site uses; data lives in this browser's localStorage.
   SMS code: 123456. Storage rule kept: the drawing opens only when the order is paid. Everyone is an admin here. */
(function(){
  const K='mwdemo_db',KU='mwdemo_user',KF='mwdemo_files';
  const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d;}catch(_){return d;}};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){console.warn('demo storage full',e);}};
  const db=()=>load(K,{users:{},orders:{},admins:{}});
  const TS=ms=>({toDate:()=>new Date(ms),toMillis:()=>ms});
  const out=v=>{if(v&&typeof v==='object'){if(v.__t)return TS(v.__t);if(Array.isArray(v))return v.map(out);const o={};for(const k in v)o[k]=out(v[k]);return o;}return v;};
  const inp=(v,old)=>{if(v&&typeof v==='object'){if(v.__fv==='ts')return {__t:Date.now()};if(v.__fv==='au')return (old||[]).concat(v.items);if(Array.isArray(v))return v.map(x=>inp(x));const o={};for(const k in v)o[k]=inp(v[k],old&&old[k]);return o;}return v;};
  const err=(code)=>Object.assign(new Error(code),{code});
  const wait=(ms=120)=>new Promise(r=>setTimeout(r,ms));
  function Doc(col,id){return {id,collection:c=>Query(col+'/'+id+'/'+c),
    async get(){await wait(60);const d=db()[col]||{};const v=d[id];return {exists:!!v,id,data:()=>out(v)};},
    async set(data,opt){await wait();const all=db();all[col]=all[col]||{};const old=all[col][id]||{};all[col][id]=opt&&opt.merge?Object.assign({},old,inp(data,old)):inp(data);save(K,all);},
    async update(data){await wait();const all=db();const old=(all[col]||{})[id];if(!old)throw err('not-found');for(const k in data)old[k]=inp(data[k],old[k]);save(K,all);},
    async delete(){const all=db();delete (all[col]||{})[id];save(K,all);}};}
  function Query(col,f){f=f||{w:[],o:null,l:0};return {
    where(a,op,v){return Query(col,{...f,w:f.w.concat([[a,v,op]])});},orderBy(a,dir){return Query(col,{...f,o:[a,dir]});},limit(n){return Query(col,{...f,l:n});},
    doc(id){return Doc(col,id||('d'+Date.now()));},
    async get(){await wait(80);let rows=Object.entries(db()[col]||{}).filter(([id,v])=>f.w.every(([a,val,op])=>op==='array-contains'?(v[a]||[]).includes(val):v[a]===val));
      if(f.o){const [a,dir]=f.o,g=v=>v&&v.__t||v||0;rows.sort((x,y)=>(g(x[1][a])-g(y[1][a]))*(dir==='desc'?-1:1));}if(f.l)rows=rows.slice(0,f.l);
      const docs=rows.map(([id,v])=>({id,exists:true,data:()=>out(v)}));return {docs,empty:!docs.length,size:docs.length,forEach:fn=>docs.forEach(fn)};}};}
  const fs=()=>({collection:c=>Query(c)});
  fs.FieldValue={serverTimestamp:()=>({__fv:'ts'}),arrayUnion:(...items)=>({__fv:'au',items})};
  const fileStore={};
  const st=()=>({ref:path=>({fullPath:path,
    put(file){return (async()=>{await wait(150);const meta=load(KF,{});
      let url=null;if(file.size<1.2e6){url=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(file);});}else{fileStore[path]=URL.createObjectURL(file);}
      meta[path]={url,size:file.size,type:file.type};save(KF,meta);return {ref:{fullPath:path},metadata:{fullPath:path}};})();},
    async getDownloadURL(){await wait(60);const m=load(KF,{})[path];
      const mo=path.match(/^orders\/([^/]+)\/drawing\//);if(mo){const o=(db().orders||{})[mo[1]];if(!o||(o.payment!=='paid'&&o.drawingOpen!==true))throw err('storage/unauthorized');}
      if(!m)throw err('storage/object-not-found');return m.url||fileStore[path]||'data:text/plain;charset=utf-8,'+encodeURIComponent('קובץ הדגמה גדול – לא נשמר בדפדפן');}})});
  let user=load(KU,null);const subs=[];
  // a phone user can connect Google; afterwards the demo Google button enters the same user
  const live=u=>u&&u.phoneNumber?Object.assign(u,{linkWithPopup:async()=>{await wait(300);const n={...u,providerData:[...(u.providerData||[]),{providerId:'google.com',email:'demo.customer@example.com'}]};localStorage.setItem('mwdemo_google',JSON.stringify(n));setUser(n);return {user:live(n)};}}):u;
  const setUser=u=>{user=live(u);save(KU,u);subs.forEach(f=>f(user));};user=live(user);
  const authObj={get currentUser(){return user;},languageCode:'he',
    onAuthStateChanged(f){subs.push(f);setTimeout(()=>f(user),0);return ()=>{};},
    async signInWithCredential(c){return (await this.signInWithPhoneNumber(c.phone)).confirm(c.code);},
    async signInWithPhoneNumber(phone){await wait(400);if(!/^\+9725\d{8}$|^\+972[2-9]\d{7,8}$/.test(phone))throw err('auth/invalid-phone-number');
      return {verificationId:'demo:'+phone,confirm:async code=>{await wait(300);if(code!=='123456')throw err('auth/invalid-verification-code');const u=load('mwdemo_phones',{})[phone]||{uid:'demo-'+phone.replace(/\D/g,''),phoneNumber:phone,displayName:null,email:null};setUser(u);return {user:u};}};},
    async signInWithPopup(){await wait(300);const u=load('mwdemo_google',null)||{uid:'demo-google',phoneNumber:null,displayName:'לקוח לדוגמה',email:'demo.customer@example.com'};setUser(u);return {user:u};},
    async signInWithRedirect(p){return this.signInWithPopup(p);},async getRedirectResult(){return null;},
    async signOut(){setUser(null);}};
  const auth=()=>authObj;
  auth.RecaptchaVerifier=function(){this.clear=()=>{};this.render=async()=>0;};
  auth.PhoneAuthProvider=function(){};auth.PhoneAuthProvider.credential=(id,code)=>({phone:id.slice(5),code});
  auth.GoogleAuthProvider=function(){this.setCustomParameters=()=>{};};
  window.firebase={apps:[],initializeApp(){this.apps.push({});return this.apps[0];},auth,firestore:fs,storage:st,demo:true};
  // a Google user proves a phone number (index.html linkCode): a number that has an account of its own moves to him
  const phones=()=>load('mwdemo_phones',{});
  window.firebase.__link=async phone=>{await wait(300);const G=user;return {confirm:async code=>{await wait(200);if(code!=='123456')throw err('auth/invalid-verification-code');const X='demo-'+phone.replace(/\D/g,''),d=db(),has=!!(d.users||{})[X]||Object.values(d.orders||{}).some(o=>o.uid===X);
    const done=()=>{const n={...G,phoneNumber:phone},m=phones();m[phone]=n;save('mwdemo_phones',m);localStorage.setItem('mwdemo_google',JSON.stringify(n));setUser(n);return {user:user};};if(!has)return {G:G.uid,res:done()};setUser({uid:X,phoneNumber:phone,displayName:null,email:null});return {G:G.uid,old:true,move:async()=>done()};}};};
  // everyone is an admin in the demo
  const all=db();all.admins=all.admins||{};save(K,all);
  window.firebase.__isDemoAdmin=true;
})();

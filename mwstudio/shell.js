/* MWstudio as an app: install button, files opened with it or shared to it, the phone's Back button. Loaded after app.js, only for whoever may enter. */
(()=>{
const sleep=t=>new Promise(r=>setTimeout(r,t)),app=async()=>{while(!window.MW_APP)await sleep(60);return window.MW_APP;},alone=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn('sw',e));
/* install: the browser says when it is possible */
let ask=null;const redraw=async()=>{const A=await app();if(document.querySelector('.st.home')&&!document.querySelector('.w-bk'))A.go();};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;redraw();});addEventListener('appinstalled',()=>{ask=null;redraw();});
window.MW_SHELL={row(){if(alone()||!ask)return null;return ['down','התקנת MWstudio','על הטלפון או המחשב, עם סמל משלו',async()=>{const a=ask;ask=null;a.prompt();try{await a.userChoice;}catch(e){}redraw();}];}};
/* files: opened from the computer with MWstudio, or shared to it on the phone */
if('launchQueue' in window)launchQueue.setConsumer(async p=>{if(!p.files||!p.files.length)return;const A=await app();A.openFile(await p.files[0].getFile());});
(async()=>{const g=new URLSearchParams(location.search).get('go');if(!g)return;history.replaceState(history.state,'','./');const A=await app();
  if(g==='shared'){try{const c=await caches.open('mwstudio-share'),r=await c.match('file');if(r){const n=decodeURIComponent(r.headers.get('x-name')||'file.dxf'),b=await r.blob();await c.delete('file');A.openFile(new File([b],n));}}catch(e){console.warn('share',e);}}
  else if(g==='new'||g==='asm')A.go(g);else if(g==='draw'){A.go();document.querySelector('.w-act button').click();}})();
/* Back: closes what is open, one step at a time; from the start screen it leaves */
const guard=()=>history.pushState({mw:1},'');guard();let out=false;
addEventListener('popstate',async()=>{if(out)return;const A=await app(),ask3=document.querySelector('.mwask'),as=document.querySelector('#asmDlg'),cad=document.querySelector('.cad'),st=document.querySelector('.st');
  if(ask3)ask3.dispatchEvent(new Event('cancel',{cancelable:true}));else if(as)as.dispatchEvent(new Event('cancel',{cancelable:true}));else if(cad)cad.querySelector('.k-ct .k-ib').click();else if(st&&!st.classList.contains('home'))await A.home();else if(document.querySelector('.w-bk'))A.go();else{out=true;history.back();return;}guard();});
})();

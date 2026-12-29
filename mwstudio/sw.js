/* MWstudio as an installed app: works without a network after the first use, and receives files shared to it from other apps.
   Its scope is this folder only, so the order site is not touched by it. */
const C='mwstudio-1',SHARE='mwstudio-share',CDN=['cdn.jsdelivr.net','cdnjs.cloudflare.com'];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('mwstudio-')&&k!==C&&k!==SHARE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url),own=u.origin===location.origin;
  if(own&&q.method==='POST'&&u.pathname.endsWith('/mwstudio/share')){e.respondWith((async()=>{try{const f=(await q.formData()).get('file');if(f&&f.name){const c=await caches.open(SHARE);await c.put('file',new Response(f,{headers:{'x-name':encodeURIComponent(f.name)}}));}}catch(x){}return Response.redirect('./?go=shared',303);})());return;}
  if(q.method!=='GET')return;
  // libraries carry their version in the address, so the first copy stays good
  if(CDN.includes(u.host)){e.respondWith((async()=>{const c=await caches.open(C),h=await c.match(q.url);if(h)return h;const r=await fetch(q);if(r.ok)c.put(q.url,r.clone()).catch(()=>{});return r;})());return;}
  // our own files: the newest from the network, the kept copy when there is none
  if(own){const key=q.mode==='navigate'?new URL('./',self.registration.scope).href:q.url;e.respondWith((async()=>{const c=await caches.open(C);try{const r=await fetch(q);if(r.ok)c.put(key,r.clone()).catch(()=>{});return r;}catch(x){return (await c.match(key))||Response.error();}})());}
});

const CACHE='moha-chess-v3';
const SF='https://unpkg.com/stockfish@19.0.1/bin/';
const ENGINE={'stockfish-19-lite-single.js':'text/javascript','stockfish-19-lite-single.wasm':'application/wasm'};
async function engine(name){
  const c=await caches.open(CACHE), key=new URL('engine/'+name,self.registration.scope).href;
  const hit=await c.match(key);if(hit)return hit;
  const res=await fetch(SF+name);if(!res.ok)return res;
  const out=new Response(await res.blob(),{headers:{'Content-Type':ENGINE[name]}});
  await c.put(key,out.clone());return out;
}
const LOCAL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
const CDN=['https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(LOCAL);
  await Promise.all(CDN.map(u=>c.add(u).catch(()=>{})));
  await Promise.all(Object.keys(ENGINE).map(n=>engine(n).catch(()=>{})));
  await self.skipWaiting();
})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(k=>Promise.all(k.filter(n=>n.startsWith('moha-chess-')&&n!==CACHE).map(n=>caches.delete(n))))
  .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const name=new URL(r.url).pathname.split('/engine/')[1];
  if(ENGINE[name])return e.respondWith(engine(name));
  const own=new URL(r.url).origin===location.origin;
  const net=()=>fetch(r).then(res=>{
    if(res.ok||res.type==='opaque'){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)))}
    return res;
  });
  /* own files: newest first, cache when offline. libraries and fonts: cache first */
  e.respondWith(own?net().catch(()=>caches.match(r,{ignoreSearch:true})):caches.match(r.url).then(h=>h||net()));
});

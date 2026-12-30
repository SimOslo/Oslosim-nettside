// Keeps a copy of what the game has fetched, so that it starts and runs without a network in the parts of the city one has been to.
// The network is always asked first, and only sends a file again if it has changed: nobody plays an old version while they are online.
const NAME='oslo-1',WAIT=4000,BASE=new URL('./',self.location).href;
// the start page has one name, whatever is written after it
const keyOf=u=>{const q=new URL(u);q.search=q.hash='';return q.href.replace(/\/index\.html$/,'/')};
const ours=u=>u.startsWith(BASE)&&/^($|index\.html$|privacy\.html$|manifest\.webmanifest$|thumb\.jpg$|[\w-]+\.(js|json)$|(data|fonts|icons)\/[\w.-]+$)/.test(keyOf(u).slice(BASE.length))&&!/\/sw\.js$/.test(keyOf(u));
const store=async(k,r)=>{try{await(await caches.open(NAME)).put(k,r)}catch(e){console.warn('not kept',k,e.message)}}; // a full disk must not stop the game
async function ask(req,ev){
  const k=keyOf(req.url),old=await caches.match(k,{cacheName:NAME}),h={},tag=old?.headers.get('ETag'),at=old?.headers.get('Last-Modified');if(tag)h['If-None-Match']=tag;else if(at)h['If-Modified-Since']=at;
  const net=fetch(k,{headers:h,cache:'no-store',credentials:'same-origin'}).then(r=>{if(r.status===304&&old)return old.clone();if(r.status===200)ev.waitUntil(store(k,r.clone()));return r});
  if(!old)return net;
  // on a poor connection the copy is used after a few seconds, and the new file is ready for next time
  ev.waitUntil(net.catch(()=>{}));let t;const late=new Promise(f=>t=setTimeout(f,WAIT));
  try{const r=await Promise.race([net,late]);return r&&r.status<500?r:old}catch(e){return old}finally{clearTimeout(t)}}
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil((async()=>{for(const n of await caches.keys())if(n.startsWith('oslo-')&&n!==NAME)await caches.delete(n);await clients.claim()})()));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&!e.request.headers.has('Range')&&ours(e.request.url))e.respondWith(ask(e.request,e))});
// on the first visit the page was loaded before this file was in place: it sends the list of what it used
addEventListener('message',e=>{const L=e.data?.keep;if(!Array.isArray(L))return;e.waitUntil((async()=>{const c=await caches.open(NAME);for(const u of L){if(typeof u!=='string'||!ours(u))continue;const k=keyOf(u);if(!await c.match(k))try{const r=await fetch(k);if(r.status===200)await store(k,r)}catch(x){}}e.source?.postMessage({kept:true})})())});

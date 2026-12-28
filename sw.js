// Serves the saved copy first (works with no signal), then refreshes it when online.
const CACHE="workouts-v3";
const PHOTOS=["monday","wednesday","pilates","other","stretch","rest"];
const FILES=["./","index.html","manifest.webmanifest","icon-180.png","icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES).then(()=>Promise.allSettled(PHOTOS.map(p=>c.add("photos/"+p+".jpg"))))))});
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=="GET"||url.origin!==location.origin||url.pathname.startsWith("/api/"))return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
    e.waitUntil(net);
    return hit||net;
  }));
});

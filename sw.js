const CACHE="daleelak-shell-v95";
const CORE=["./","./index.html","./styles.css?v=67","./app.js?v=72","./manifest.webmanifest?v=3","./icon.svg","./icon-192.png","./assets/backgrounds/images/images%20(2).jpg","./assets/backgrounds/images/approved-home-reference.webp","./assets/backgrounds/images/daleelak-intro-silent.mp4"];

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(const url of CORE){
      try{await cache.add(url)}catch(error){console.warn("Cache skipped:",url,error)}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key!==CACHE&&key!=="daleel-quran-audio-v1"&&key!=="daleel-adhan-audio-v1").map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET")return;
  /* Let the browser handle media and byte-range requests directly for reliable MP4 seeking/streaming. */
  if(req.destination==="video"||req.destination==="audio"||req.headers.has("range"))return;
  const url=new URL(req.url);
  const sameOrigin=url.origin===self.location.origin;
  // Dynamic API responses (especially prayer times) must never be served cache-first.
  // The app keeps its own dated offline prayer cache and refreshes live data on travel.
  if(sameOrigin&&url.pathname.startsWith("/api/"))return;
  const remoteCacheable=!sameOrigin&&["api.alquran.cloud","cdn.islamic.network","api.aladhan.com","upload.wikimedia.org","commons.wikimedia.org","raw.githubusercontent.com"].includes(url.hostname);
  if(!sameOrigin&&!remoteCacheable)return;

  const isDocument=sameOrigin&&(req.mode==="navigate"||url.pathname.endsWith(".html")||
    url.pathname.endsWith(".js")||url.pathname.endsWith(".css")||
    url.pathname.endsWith(".webmanifest"));

  event.respondWith((async()=>{
    if(remoteCacheable){
      try{
        const response=await fetch(req);
        if(response.ok||response.type==="opaque"){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put(req,copy));
        }
        return response;
      }catch(error){
        const cached=await caches.match(req);
        if(cached)return cached;
        return Response.error();
      }
    }
    if(isDocument){
      try{
        const response=await fetch(req,{cache:"no-store"});
        if(response.ok&&response.type==="basic"){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put(req,copy));
        }
        return response;
      }catch(error){
        const cached=await caches.match(req);
        if(cached)return cached;
        if(req.mode==="navigate"){
          return (await caches.match("./index.html"))||Response.error();
        }
        return Response.error();
      }
    }

    const cached=await caches.match(req);
    if(cached)return cached;
    try{
      const response=await fetch(req);
      if(response.ok&&response.type==="basic"){
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(req,copy));
      }
      return response;
    }catch(error){
      return Response.error();
    }
  })());
});

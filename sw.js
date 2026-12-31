const V="chemin-8a86ec55",D="chemin-textes-1",S=["./", "app.js", "credits.txt", "data.js", "f/amiri-arabic-400-normal.woff2", "f/amiri-arabic-700-normal.woff2", "f/amiri-quran-arabic-400-normal.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "jour.js", "lib/adhan.js", "manifest.webmanifest", "nawawi.json", "plus.js", "quoi.js", "recite.js", "tel.js", "themes.js", "voix.js"];
addEventListener("install",e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(S.map(u=>new Request(u,{cache:"reload"})))))});
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("chemin-")&&x!==V&&x!==D).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  const d=u.pathname.includes("/d/");
  e.respondWith((async()=>{const r=await caches.match(e.request.mode==="navigate"?"./":e.request,{ignoreSearch:true});if(r)return r;const n=await fetch(e.request);if(d&&n.status===200){const c=n.clone();e.waitUntil(caches.open(D).then(x=>x.put(e.request,c)).catch(()=>{}))}return n})())});

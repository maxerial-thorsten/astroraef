// Kosmolog service worker: makes the app available offline
const C='kosmolog-v69';
const CORE=['./','./index.html','./manifest.webmanifest','./logo.png?v=55','./logo-s.png?v=55','./icon-48.png?v=55','./icon-192.png?v=55','./icon-512.png?v=55','./boot/earth.webp','./boot/solar.webp','./boot/milkyway.webp','./sky/p/sun.webp','./sky/p/moon.webp','./sky/p/mercury.webp','./sky/p/venus.webp','./sky/p/mars.webp','./sky/p/jupiter.webp','./sky/p/saturn.webp','./sky/p/uranus.webp','./sky/p/neptune.webp',
 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js','https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!=='kosmolog-sky').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.hostname.includes('nominatim'))return;
  if(r.mode==='navigate'){e.respondWith(fetch(r.url,{cache:'no-store'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put('./index.html',cp));return res}).catch(()=>caches.match('./index.html')));return}
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok&&((u.origin===location.origin&&!u.pathname.includes('/sky/'))||u.hostname.endsWith('jsdelivr.net')||u.hostname.endsWith('gstatic.com')||u.hostname.endsWith('googleapis.com'))){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})))});

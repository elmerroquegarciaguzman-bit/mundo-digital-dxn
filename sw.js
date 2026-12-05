// Cachea solo archivos de la PWA; NO almacena productos, stock, fichas ni datos de clientes.
const CACHE='mundo-dxn-shell-v1';
const ARCHIVOS=['./','./index.html','./pwa-config.js','./pwa-bridge.js','./manifest.webmanifest','./assets/logo-dxn.png','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin) return;
  const scope=new URL(self.registration.scope);
  if(!url.pathname.startsWith(scope.pathname)) return;
  e.respondWith(fetch(req).then(res=>{
    if(res.ok && res.type==='basic'){
      const r=res.clone();caches.open(CACHE).then(c=>c.put(req,r));
    }
    return res;
  }).catch(()=>caches.match(req).then(x=>x|| (req.mode==='navigate' ? caches.match('./index.html'):Response.error()))));
});

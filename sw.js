const CACHE='moment-app-v1.4.1';
const CORE=['./','./index.html','./css/app.css','./js/frame-art.js','./js/canva-links.js','./js/demo-photos.js','./js/capture-sound.js','./js/sticker-art.js','./js/cartoon.js','./js/model.js','./js/render.js','./js/qr-matrix.js','./js/qr-share.js','./js/app.js','./js/admin.js','./manifest.json','./icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('moment-app-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!CORE.some(p=>new URL(p,self.registration.scope).pathname===u.pathname))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const clone=r.clone();caches.open(CACHE).then(c=>c.put(e.request,clone))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))))});

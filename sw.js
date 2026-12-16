// Service worker Áurea: guarda la "cáscara" de la app para abrirla rápido y sin conexión.
// NO intercepta los pedidos a Google (Apps Script): los datos siempre van en vivo.
const VERSION = 'aurea-v3';
const SHELL = ['portal.html','estilos.css','aurea-ui.css','aurea-ui.js','auth.js','favicon.png','logo aurea.png','manifest.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Google, fuentes, proxys: pasan directo
  e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; }).catch(() => caches.match(req)));
});

/* SALA DE AGENTES · funciona como app instalada (PWA). Red primero: siempre la versión más nueva; sin conexión, la copia guardada. */
const CACHE = 'sala-v14', SHELL = ['./', 'index.html', 'css/sala.css', 'js/rooms.js', 'js/engine.js', 'js/cloud.js', 'js/ai.js', 'js/tools.js', 'js/scene.js', 'js/memoria.js', 'js/app.js', 'js/voz-limpia.js', 'js/arqui.js', 'js/exito.js', 'js/conexiones.js', 'vortex/llm.js', 'vortex/botlab-engine.js', 'vortex/nova-nexus.js', 'manifest.webmanifest', 'icons/app-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

/* Avisos de Agentes del Éxito (y de toda la Sala) con la app cerrada */
self.addEventListener('push', e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { m = {title: 'Sala de agentes', body: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(m.title || 'Sala de agentes', {body: m.body || '', tag: m.tag || 'sala', icon: 'icons/app-192.png', badge: 'icons/app-192.png', data: {url: m.url || './#/exito'}, renotify: true}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || './#/exito';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => { for (const w of ws) if (w.url.includes('/sala-de-agentes/')) { w.focus(); return w.navigate(url).catch(() => {}); } return self.clients.openWindow(url); }));
});

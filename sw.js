/* SALA DE AGENTES · funciona como app instalada (PWA). Red primero: siempre la versión más nueva; sin conexión, la copia guardada. */
const CACHE = 'sala-v76', SHELL = ['zelda/zelda.js?v=2', 'zelda/zelda.webp?v=1', 'zelda/mesh.json?v=1', 'zelda/zelda-full.webp?v=1', 'zelda/zelda-head.webp?v=1', './', 'index.html', 'css/sala.css', 'css/studio.css', 'css/espacio.css', 'fonts/figtree.woff2', 'fonts/bricolage.woff2', 'js/criaturas.js', 'css/refugio.css', 'js/fotos-motor.js', 'js/refugio.js', 'css/nova.css', 'js/revisar.js', 'js/panel.js', 'js/panel-salas.js', 'refugio/plano.json?v=2', 'refugio/cuarto.webp?v=2', 'icons/fondo/noche.webp', 'icons/fondo/aurora.webp', 'js/fluidez.js', 'js/zelda-hilo.js', 'js/criaturas-3d.js', 'js/radar.js', 'js/liga.js', 'css/liga.css', 'js/dia.js', 'css/dia.css', 'js/nahual.js', 'js/vortex-redes.js', 'icons/vortex/marca.webp', 'css/nahual.css', 'icons/nahual/busto.webp', 'icons/redes/yt.svg', 'icons/redes/tt.svg', 'icons/redes/x.svg', 'icons/redes/dc.svg', 'js/opciones.js', 'js/entregas.js', 'js/brillo.js', 'js/encender.js', 'js/fabrica.js', 'js/editor.js', 'css/editor.css', 'js/rooms.js', 'js/engine.js', 'js/cloud.js', 'js/ai.js', 'js/tools.js', 'js/scene.js', 'js/memoria.js', 'js/app.js', 'js/voz-limpia.js', 'js/arqui.js', 'js/exito.js', 'js/conexiones.js', 'js/ajustes.js', 'vortex/llm.js', 'vortex/botlab-engine.js', 'vortex/nova-nexus.js', 'manifest.webmanifest', 'manifest-pc.webmanifest', 'icons/titulo.svg', 'icons/app-192.png', 'icons/app1-192.png', 'icons/app2-192.png', 'icons/app3-192.png', 'icons/app4-192.png', 'icons/app5-192.png', 'icons/app6-192.png', 'icons/app7-192.png', 'icons/app8-192.png', 'icons/app9-192.png', 'icons/app10-192.png', 'icons/pc/app5-192.png', 'icons/insignia-96.png', 'icons/sin-icono.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* Icono elegido en Configuración (1 a 10; por defecto 5): se guarda en la caché «sala-settings» */
const iconChoice = () => caches.open('sala-settings').then(c => c.match('./__app-icon-v3')).then(r => r ? r.text() : '5').then(v => /^([1-9]|10)$/.test(v) ? v : '5').catch(() => '5');
function manifestConIcono(req) {
  const pc = /\/manifest-pc\.webmanifest$/.test(new URL(req.url).pathname); // PC: icons/pc/ (sin fondo)
  return iconChoice().then(v => fetch(req).catch(() => caches.match(pc ? 'manifest-pc.webmanifest' : 'manifest.webmanifest')).then(r => r.json()).then(m => {
    if (Array.isArray(m.icons)) m.icons = m.icons.map(i => Object.assign({}, i, {src: i.src.replace(/icons\/(pc\/)?app-/, (_, p) => 'icons/' + (p || '') + 'app' + v + '-')}));
    return new Response(JSON.stringify(m), {headers: {'Content-Type': 'application/manifest+json'}});
  }));
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/manifest(-pc)?\.webmanifest$/.test(u.pathname)) { e.respondWith(manifestConIcono(e.request)); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

/* Avisos de Agentes del Éxito (y de toda la Sala) con la app cerrada */
/* En Android el icono de la app ya sale a la izquierda: el segundo, el de adentro, va transparente. En PC es el único y se queda. */
const iconoAviso = v => /Android/i.test(self.navigator.userAgent) ? 'icons/sin-icono.png' : 'icons/app' + v + '-192.png?v=4';
self.addEventListener('push', e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { m = {title: 'Nova Agents', body: e.data ? e.data.text() : ''}; }
  e.waitUntil(iconChoice().then(v => self.registration.showNotification(m.title || 'Nova Agents', {body: m.body || '', tag: m.tag || 'sala', icon: iconoAviso(v), badge: 'icons/insignia-96.png?v=4', data: {url: m.url || './#/'}, renotify: true})));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || './#/exito';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => { for (const w of ws) if (w.url.includes('/sala-de-agentes/')) { w.focus(); return w.navigate(url).catch(() => {}); } return self.clients.openWindow(url); }));
});

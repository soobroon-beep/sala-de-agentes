'use strict';
// Iconos de la app: que existan todos los tamaños de los diez, y que manifest, aviso y Configuración usen el mismo predeterminado (5).
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
const mide = f => { const b = fs.readFileSync(path.join(R, f)); return [b.readUInt32BE(16), b.readUInt32BE(20), b[25]]; }; // ancho, alto, tipo de color
test('los diez iconos traen todos sus tamaños', () => {
  for (const id of ['', ...Array.from({length: 10}, (_, i) => i + 1)]) {
    for (const [f, s] of [['192', 192], ['512', 512], ['launch-192', 192], ['apple-180', 180], ['maskable-192', 192], ['maskable-512', 512]]) assert.deepEqual(mide(`icons/app${id}-${f}.png`).slice(0, 2), [s, s]);
    for (const s of [32, 48, 96, 192, 256, 512]) assert.deepEqual(mide(`icons/pc/app${id}-${s}.png`), [s, s, 6]); // 6 = con transparencia
  }
});
test('el Service Worker entrega el manifest con el icono elegido, y el 5 si no hay ninguno', async () => {
  for (const [guardado, espera] of [[null, 5], ['10', 10], ['1', 1], ['99', 5]]) for (const m of ['manifest.webmanifest', 'manifest-pc.webmanifest']) {
    const on = {}, self = {navigator: {userAgent: ''}, addEventListener: (k, f) => { on[k] = f; }};
    new Function('self', 'caches', 'location', 'fetch', lee('sw.js'))(self, {open: async () => ({match: async () => guardado && new Response(guardado)})}, {origin: 'https://x.test'}, async () => new Response(lee(m)));
    let r; on.fetch({request: {url: 'https://x.test/' + m, method: 'GET'}, respondWith: p => { r = p; }});
    const {icons} = await (await r).json(); assert.ok(icons.length >= 4);
    for (const i of icons) { assert.ok(i.src.includes(`app${espera}-`), i.src); assert.ok(fs.existsSync(path.join(R, i.src.split('?')[0])), i.src); }
  }
});
test('Configuración ofrece los diez', () => assert.deepEqual([...lee('js/ajustes.js').matchAll(/\{id: '(\d+)', name/g)].map(m => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));

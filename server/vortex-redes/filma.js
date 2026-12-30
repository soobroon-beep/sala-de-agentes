/* Filma VORTEX cuadro por cuadro (30 por segundo): el reloj de la app y sus animaciones avanzan solo cuando se toma cada cuadro, así nunca se traba.
   guion: {kind, estilo, claro, T, pasos: [[segundo, async m => …]], precio: t => precio de ese segundo} → carpeta con 00000.jpg… y toques.json (dónde y cuándo se tocó) */
'use strict';
const fs = require('fs'), path = require('path'), {abre} = require('./app.js'), FPS = 30, PASO = 1000 / FPS;
/* animaciones y transiciones CSS: se pausan y se adelantan a mano */
const ANIM = d => { const S = window.__an || (window.__an = new Map()); for (const a of document.getAnimations()) { if (!S.has(a)) { if (a.playState === 'finished') continue; try { a.pause(); a.currentTime = 0; } catch {} S.set(a, 0); continue; } const t = S.get(a) + d; S.set(a, t); const e = a.effect && a.effect.getComputedTiming(), fin = e ? e.endTime : 0; try { if (t >= fin && fin !== Infinity) { a.finish(); S.delete(a); } else a.currentTime = t; } catch {} } };
async function filma(g, dir, {log = console.log, solo = null, calidad = 92} = {}) {
  fs.mkdirSync(dir, {recursive: true}); const a = await abre({kind: g.kind || 'movil', vp: g.vp, escala: g.escala || 3, estilo: g.estilo, claro: g.claro, reloj: true, log}), p = a.p, c = await a.cx.newCDPSession(p), movil = (g.kind || 'movil') === 'movil', toques = [], N = Math.round(g.T * FPS), t0 = Date.now(); let n = 0, cola = [];
  const punto = async q => typeof q !== 'string' ? q : p.evaluate(q => { const m = q.match(/^(.*?)(?:::(.+))?$/), L = [...document.querySelectorAll(m[1])].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.top < innerHeight && r.bottom > 0; }), e = m[2] ? L.find(e => (e.innerText || e.title || '').trim().startsWith(m[2])) : L[0]; if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; }, q);
  const T = (type, q) => c.send('Input.dispatchTouchEvent', {type, touchPoints: q ? [{x: q.x, y: q.y}] : []}), M = (type, q, b = 1) => c.send('Input.dispatchMouseEvent', {type, x: q.x, y: q.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : b, clickCount: 1});
  const m = {p, a, get t() { return n / FPS; }, vx: a.vx, luego: (cuadros, f) => cola.push([n + cuadros, f]),
    async toca(q) { const x = await punto(q); if (!x) throw new Error('no encontré ' + q); toques.push({n, ...x}); if (movil) await T('touchStart', x); else { await M('mouseMoved', x, 0); await M('mousePressed', x); } m.luego(3, () => movil ? T('touchEnd') : M('mouseReleased', x)); },
    async arrastra(q, dx, dy, cuadros = 24) { const x = await punto(q); if (!x) throw new Error('no encontré ' + q); toques.push({n, ...x, dx, dy, k: cuadros}); if (movil) await T('touchStart', x); else await M('mousePressed', x); for (let i = 1; i <= cuadros; i++) { const e = i / cuadros, s = e < .5 ? 2 * e * e : 1 - (2 - 2 * e) ** 2 / 2, z = {x: x.x + dx * s, y: x.y + dy * s}; m.luego(i + 2, () => movil ? T('touchMove', z) : M('mouseMoved', z)); } m.luego(cuadros + 6, () => movil ? T('touchEnd') : M('mouseReleased', {x: x.x + dx, y: x.y + dy})); }};
  try {
    if (g.antes) await g.antes(m); await p.clock.pauseAt(await p.evaluate(() => Date.now() + 50)); const reloj0 = await p.evaluate(() => Date.now()); let S = g.pasos.map(x => [Math.round(x[0] * FPS), x[1]]);
    for (n = 0; n < N; n++) {
      if (g.precio && n % 4 === 0) a.precio(g.precio(n / FPS).toFixed(2), Math.round(reloj0 + n * PASO));
      for (const x of S.filter(x => x[0] === n)) await x[1](m); const ya = cola.filter(x => x[0] <= n); cola = cola.filter(x => x[0] > n); for (const x of ya) await x[1]();
      await p.clock.runFor(n % 3 ? 33 : 34); await p.evaluate(ANIM, PASO);
      if (!solo || solo.some(s => Math.round(s * FPS) === n)) { const r = await c.send('Page.captureScreenshot', {format: 'jpeg', quality: calidad, optimizeForSpeed: true}); fs.writeFileSync(path.join(dir, String(n).padStart(5, '0') + '.jpg'), Buffer.from(r.data, 'base64')); }
    }
    fs.writeFileSync(path.join(dir, 'toques.json'), JSON.stringify(toques)); log(`  ${N} cuadros de la app en ${Math.round((Date.now() - t0) / 1000)} s`); return {dir, N, toques};
  } finally { await a.cierra(); }
}
module.exports = {filma, FPS};

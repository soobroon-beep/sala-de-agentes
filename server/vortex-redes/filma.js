/* Filma VORTEX cuadro por cuadro (30 por segundo): el reloj de la app y sus animaciones avanzan solo cuando se toma cada cuadro, así nunca se traba.
   guion: {kind, estilo, claro, T, pasos: [[segundo, async m => …]], precio: t => precio de ese segundo, lento: t => velocidad (.3 = cámara lenta), cada: antes de cada cuadro, vela: true para seguir la vela viva} → carpeta con 00000.jpg… y toques.json (dónde y cuándo se tocó) */
'use strict';
const fs = require('fs'), path = require('path'), {abre} = require('./app.js'), FPS = 30, PASO = 1000 / FPS;
/* animaciones y transiciones CSS: se pausan y se adelantan a mano */
const ANIM = d => { const S = window.__an || (window.__an = new Map()); for (const a of document.getAnimations()) { if (!S.has(a)) { if (a.playState === 'finished') continue; try { a.pause(); a.currentTime = 0; } catch {} S.set(a, 0); continue; } const t = S.get(a) + d; S.set(a, t); const e = a.effect && a.effect.getComputedTiming(), fin = e ? e.endTime : 0; try { if (t >= fin && fin !== Infinity) { a.finish(); S.delete(a); } else a.currentTime = t; } catch {} } };
/* «selector::texto» → su caja en la pantalla */
const CAJA = q => { const m = q.match(/^(.*?)(?:::(.+))?$/), L = [...document.querySelectorAll(m[1])].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.top < innerHeight && r.bottom > 0; }), e = m[2] ? L.find(e => (e.innerText || e.title || '').trim().startsWith(m[2])) : L[0]; if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
/* dónde está la vela viva: para que la cámara y la luz la sigan */
const VELA = `(() => { const c = candles[candles.length - 1], g = geo, b = document.querySelector('#priceCanvas').getBoundingClientRect(); if (!c || !g || !g.step) return null; const Y = v => +(b.top + g.plotTop + (g.max - v) / (g.max - g.min) * g.plotH).toFixed(2); return [+(b.left + (g.left || 0) + (candles.length - 1 - g.start + .5) * g.step).toFixed(2), Y(c.c), Y(c.o), c.c >= c.o ? 1 : 0, +g.step.toFixed(2)]; })()`;
/* encuadre del gráfico: v velas a la vista, aire a la derecha (en velas), precio de en medio y alto del rango */
const VISTA = ([v, aire, c, r]) => `stopMotion(); visible = ${v}; pan = ${-aire}; priceMan = {min: ${c - r / 2}, max: ${c + r / 2}}; render()`;
async function filma(g, dir, {log = console.log, solo = null, calidad = 92} = {}) {
  fs.mkdirSync(dir, {recursive: true}); const a = await abre({kind: g.kind || 'movil', vp: g.vp, escala: g.escala || 3, estilo: g.estilo, claro: g.claro, reloj: true, historia: g.historia, log}), p = a.p, c = await a.cx.newCDPSession(p), movil = (g.kind || 'movil') === 'movil', toques = [], focos = [], cajas = {}, N = Math.round(g.T * FPS), t0 = Date.now(); let n = 0, cola = [], datos = [], reloj = 0, ido = 0;
  const punto = async q => typeof q !== 'string' ? q : p.evaluate(CAJA, q).then(r => r && {x: r.x + r.w / 2, y: r.y + r.h / 2});
  const T = (type, q) => c.send('Input.dispatchTouchEvent', {type, touchPoints: q ? [{x: q.x, y: q.y}] : []}), M = (type, q, b = 1) => c.send('Input.dispatchMouseEvent', {type, x: q.x, y: q.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : b, clickCount: 1});
  const m = {p, a, vista: V => a.vx(VISTA(V)), get t() { return n / FPS; }, vx: a.vx, luego: (cuadros, f) => cola.push([n + cuadros, f]),
    async toca(q) { const x = await punto(q); if (!x) throw new Error('no encontré ' + q); toques.push({n, ...x}); if (movil) await T('touchStart', x); else { await M('mouseMoved', x, 0); await M('mousePressed', x); } m.luego(3, () => movil ? T('touchEnd') : M('mouseReleased', x)); if (!movil) m.luego(7, () => M('mouseMoved', {x: 620, y: 330}, 0)); },
    async foco(q, dura, aire = 6) { const r = typeof q !== 'string' ? q : await p.evaluate(CAJA, q); if (!r) throw new Error('no encontré ' + q); focos.push({n, k: Math.round(dura * FPS), x: r.x - aire, y: r.y - aire, w: r.w + aire * 2, h: r.h + aire * 2}); },
    async caja(k, q) { const r = typeof q === 'string' ? await p.evaluate(CAJA, q) : q; if (r) cajas[k] = r; return r; },
    async abre(q, f) { const x = await punto(q); if (!x) throw new Error('no encontré ' + q); toques.push({n, ...x}); m.luego(3, () => p.evaluate(f)); }, // se ve el toque, pero la función se abre directo (las que piden sesión)
    async arrastra(q, dx, dy, cuadros = 24) { const x = await punto(q); if (!x) throw new Error('no encontré ' + q); toques.push({n, ...x, dx, dy, k: cuadros}); if (movil) await T('touchStart', x); else await M('mousePressed', x); for (let i = 1; i <= cuadros; i++) { const e = i / cuadros, s = e < .5 ? 2 * e * e : 1 - (2 - 2 * e) ** 2 / 2, z = {x: x.x + dx * s, y: x.y + dy * s}; m.luego(i + 2, () => movil ? T('touchMove', z) : M('mouseMoved', z)); } m.luego(cuadros + 6, () => movil ? T('touchEnd') : M('mouseReleased', {x: x.x + dx, y: x.y + dy})); }};
  try {
    if (g.antes) await g.antes(m); await p.clock.pauseAt(await p.evaluate(() => Date.now() + 50)); const reloj0 = await p.evaluate(() => Date.now()); let S = g.pasos.map(x => [Math.round(x[0] * FPS), x[1]]);
    for (n = 0; n < N; n++) {
      if (g.precio && n % 4 === 0) a.precio(g.precio(n / FPS).toFixed(2), Math.round(reloj0 + n * PASO));
      for (const x of S.filter(x => x[0] === n)) await x[1](m); const ya = cola.filter(x => x[0] <= n); cola = cola.filter(x => x[0] > n); for (const x of ya) await x[1]();
      if (g.cada) await g.cada(m, n / FPS); const f = g.lento ? g.lento(n / FPS) : 1; reloj += PASO * f; const ms = Math.floor(reloj) - ido; ido += ms; if (ms > 0) await p.clock.runFor(ms); await p.evaluate(ANIM, PASO * f);
      datos.push(g.vela ? await a.vx(VELA).catch(() => null) : 0); if (!solo || solo.some(s => Math.round(s * FPS) === n)) { const r = await c.send('Page.captureScreenshot', {format: 'jpeg', quality: calidad, optimizeForSpeed: true}); fs.writeFileSync(path.join(dir, String(n).padStart(5, '0') + '.jpg'), Buffer.from(r.data, 'base64')); }
    }
    fs.writeFileSync(path.join(dir, 'toques.json'), JSON.stringify({toques, focos, cajas, vela: g.vela ? datos : null})); log(`  ${N} cuadros de la app en ${Math.round((Date.now() - t0) / 1000)} s`); return {dir, N, toques, cajas};
  } finally { await a.cierra(); }
}
module.exports = {filma, FPS};

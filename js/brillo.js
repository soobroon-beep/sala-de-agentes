/* NOVA AGENTS · BRILLO: la luz de «creando tu sala» (js/fabrica.js) y de «encender» (js/encender.js). Un solo lienzo para polvo de estrellas, aros, palabras y líneas.
   crea(lienzo) → {polvo, junta, aro, chispa, capa, para}. Todo va por tiempo, no por cuadro: se ve igual a 60 que a 120 Hz. */
(function () {
  'use strict';
  const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches, luces = {}, azar = (a, b) => a + Math.random() * (b - a), PI2 = Math.PI * 2;
  /* el resplandor de cada color se dibuja una vez y luego solo se copia: muchísimo más ligero que un degradado por partícula */
  function luz(c) { if (luces[c]) return luces[c]; const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const [r, v, a] = g.getImageData(0, 0, 1, 1).data, q = o => `rgba(${r},${v},${a},${o})`; g.clearRect(0, 0, 64, 64); d.addColorStop(0, '#fff'); d.addColorStop(.16, q(.95)); d.addColorStop(.42, q(.28)); d.addColorStop(1, q(0)); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return luces[c] = k; }
  const SU = {sale: t => 1 - (1 - t) ** 3, entra: t => t * t * t, va: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2};
  function crea(lienzo) {
    const g = lienzo.getContext('2d'), P = [], A = [], capas = [], F = {W: 0, H: 0, g, t: 0}; let vivo = true, antes = 0, raf = 0;
    const mide = () => { const r = lienzo.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75); F.W = lienzo.clientWidth || r.width; F.H = lienzo.clientHeight || r.height; lienzo.width = Math.round(F.W * d); lienzo.height = Math.round(F.H * d); g.setTransform(d, 0, 0, d, 0, 0); };
    F.mancha = (x, y, r, c, o = 1) => { if (o <= .004 || r <= 0) return; g.globalAlpha = Math.min(1, o); g.drawImage(luz(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
    /* sale volando desde un punto y se apaga */
    F.polvo = (x, y, n, c, v = 160, s = 1) => { if (quieto()) return; for (let i = 0; i < n && P.length < 420; i++) { const a = azar(0, PI2), k = azar(.25, 1) ** .7 * v; P.push({x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - v * .12, r: azar(2, 5.5) * s, c: Array.isArray(c) ? c[i % c.length] : c, t: 0, d: azar(.6, 1.35)}); } };
    /* llega girando desde afuera y se junta en un punto */
    F.junta = (x, y, n, c, radio, dur = .8) => { if (quieto()) return; for (let i = 0; i < n && P.length < 420; i++) P.push({jx: x, jy: y, a: azar(0, PI2), R: radio * azar(.75, 1.35), giro: azar(1.2, 2.4), r: azar(2, 5), c: Array.isArray(c) ? c[i % c.length] : c, t: -azar(0, dur * .35), d: dur * azar(.7, 1)}); };
    F.aro = (x, y, r0, r1, c, dur = .9, w = 3) => { if (!quieto()) A.push({x, y, r0, r1, c, d: dur, w, t: 0}); };
    F.capa = f => { capas.push(f); return () => { const i = capas.indexOf(f); if (i >= 0) capas.splice(i, 1); }; };
    F.para = () => { vivo = false; cancelAnimationFrame(raf); removeEventListener('resize', mide); };
    function cuadro(ahora) {
      if (!vivo || !lienzo.isConnected) return F.para(); raf = requestAnimationFrame(cuadro); const dt = Math.min(.05, antes ? (ahora - antes) / 1000 : .016); antes = ahora; F.t += dt;
      g.clearRect(0, 0, F.W, F.H); g.globalCompositeOperation = 'lighter'; for (const f of capas.slice()) f(dt, F.t);
      for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t >= p.d) { P.splice(i, 1); continue; } if (p.t < 0) continue; const k = p.t / p.d; if (p.R) { const e = SU.entra(k), R = p.R * (1 - e), a = p.a + p.giro * e; F.mancha(p.jx + Math.cos(a) * R, p.jy + Math.sin(a) * R, p.r * (1.2 - k * .5), p.c, Math.min(1, k * 5)); } else { const f = Math.exp(-2.6 * dt); p.vx *= f; p.vy = p.vy * f + 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; F.mancha(p.x, p.y, p.r * (1 - k * .6), p.c, (1 - k) ** 1.3); } }
      for (let i = A.length; i--;) { const a = A[i]; a.t += dt; const k = a.t / a.d; if (k >= 1) { A.splice(i, 1); continue; } g.globalAlpha = (1 - k) ** 1.6; g.strokeStyle = a.c; g.lineWidth = a.w * (1 - k * .8); g.beginPath(); g.arc(a.x, a.y, a.r0 + (a.r1 - a.r0) * SU.sale(k), 0, PI2); g.stroke(); g.globalAlpha = 1; }
      g.globalCompositeOperation = 'source-over';
    }
    mide(); addEventListener('resize', mide); raf = requestAnimationFrame(cuadro); return F;
  }
  /* el color que de verdad se ve en cada criatura (de su retrato), para que la luz sea la suya */
  const tonos = {};
  function tono(tipo, si) {
    const N = window.NovaBots, k = N.id(tipo); return tonos[k] = tonos[k] || new Promise(ok => { const i = new Image(); i.onerror = () => ok(si); i.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data, H = {}; for (let p = 0; p < d.length; p += 4) { const [r, v, a, o] = [d[p], d[p + 1], d[p + 2], d[p + 3]], M = Math.max(r, v, a), m = Math.min(r, v, a), s = M - m; if (o < 200 || s < 45 || M < 90) continue; const h = M === r ? ((v - a) / s + 6) % 6 : M === v ? (a - r) / s + 2 : (r - v) / s + 4, b = Math.floor(h * 2), q = H[b] = H[b] || [0, 0, 0, 0]; q[0] += r * s; q[1] += v * s; q[2] += a * s; q[3] += s; } const B = Object.values(H).sort((x, y) => y[3] - x[3])[0]; if (!B || B[3] < 2500) return ok('#b9c8f2'); const C = B.slice(0, 3).map(x => x / B[3]), f = 255 / Math.max(...C); ok(`rgb(${C.map(x => Math.round(Math.min(255, x * f))).join(',')})`); } catch { ok(si); } }; i.src = N.img(k); });
  }
  window.SalaBrillo = {crea, tono, SU, azar, quieto};
})();

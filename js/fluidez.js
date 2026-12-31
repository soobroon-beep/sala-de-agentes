/* NOVA AGENTS · fluidez y vida propia, en PC y en celular. Se carga después de zelda-hilo.js y antes de app.js.
   · Todo lo que se mueve aquí es transform, translate u opacity: lo anima la tarjeta de video a los cuadros del monitor, sin que la página trabaje.
   · Relevo: por turnos, en cada equipo a la vista una luz pasa de un agente a otro; quien la recibe brinca, los demás la siguen con los ojos y al final saluda el último. Es la misma idea de «creando tu sala» (js/fabrica.js).
   · Zelda, la de arriba, es la única que sigue el mouse. La de la tarjeta «Tareas y Pendientes» flota y mira por su cuenta.
   · En el celular, mientras el dedo desliza (y un instante al cambiar de pantalla) las criaturas 3D y Zelda se quedan quietas para que todo el equipo se dedique a mover la página. */
(function () {
  'use strict';
  const F = window.NovaFluidez = {quieto: false}, movil = matchMedia('(pointer: coarse)').matches, RM = matchMedia('(prefers-reduced-motion: reduce)');

  /* ───────── celular: quietos mientras se desliza ───────── */
  if (movil) {
    const raiz = document.documentElement; let reloj = 0, dedo = -1e9, abajo = false;
    const pon = v => { F.quieto = v; raiz.classList.toggle('quieto', v); if (window.NovaBots) window.NovaBots.quieto(v); };
    const zeldas = v => document.querySelectorAll('zelda-bot').forEach(z => { if (z.bot) z.bot.pause(v); });
    const sigue = () => { if (abajo) { reloj = setTimeout(sigue, 160); return; } pon(false); zeldas(false); };
    const calma = ms => { clearTimeout(reloj); reloj = setTimeout(sigue, ms); if (!F.quieto) pon(true); zeldas(true); };
    const op = {passive: true, capture: true};
    addEventListener('touchstart', () => { dedo = performance.now(); }, op);
    addEventListener('touchmove', () => { dedo = performance.now(); if (!abajo) { abajo = true; calma(160); } }, op);
    for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { dedo = performance.now(); if (!e.touches.length) abajo = false; }, op);
    let ult = 0; addEventListener('scroll', () => { const n = performance.now(); if (n - dedo > 4000 || (F.quieto && n - ult < 50)) return; ult = n; calma(180); }, op); // solo si lo movió el dedo (con su inercia)
    addEventListener('hashchange', () => calma(260));
    const css = document.createElement('style'); css.textContent = 'zelda-bot[play]{pointer-events:none}'; document.head.appendChild(css);
  }

  /* ───────── una luz que viaja ───────── */
  const css = document.createElement('style');
  css.textContent = '.nl{position:absolute;left:0;top:0;pointer-events:none;opacity:0;border-radius:50%;will-change:transform,opacity}.nl-l{width:64px;height:64px;margin:-32px;z-index:5;background:radial-gradient(closest-side,#fff 0 13%,color-mix(in srgb,var(--c) 40%,#fff) 24%,color-mix(in srgb,var(--c) 72%,transparent) 42%,color-mix(in srgb,var(--c) 22%,transparent) 68%,transparent)}.nl-h{width:150px;height:150px;margin:-75px;z-index:0;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 62%,#fff 12%),transparent)}.nl-a{width:120px;height:120px;margin:-60px;z-index:4;box-sizing:border-box;border:2px solid color-mix(in srgb,var(--c) 60%,#fff)}';
  document.head.appendChild(css);
  const va = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  /* paradas: [[x, y], …] dentro de «caja»; tramo(i, q) da el punto entre la parada i y la siguiente (si falta, un arco). Avisa al salir y al llegar */
  F.viaja = function (caja, paradas, o) {
    const n = paradas.length - 1, T = o.paso || 620, P = o.pausa == null ? 170 : o.pausa, total = n * T + (n - 1) * P, N = 12, G = o.k || 1, alto = o.arco == null ? 34 : o.arco;
    const punto = o.tramo || ((i, q) => { const [a, b] = paradas[i], [c, d] = paradas[i + 1]; return [a + (c - a) * q, b + (d - b) * q - Math.sin(q * Math.PI) * alto]; });
    const cam = []; for (let i = 0; i < n; i++) for (let k = 0; k <= N; k++) { const q = k / N; cam.push([...punto(i, va(q)), 1 - Math.sin(q * Math.PI) * .22, Math.min(1, (i * (T + P) + q * T) / total)]); }
    const ruta = s => cam.map(([x, y, e, offset]) => ({transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(e * s * G).toFixed(3)})`, offset}));
    const pon = c => { const e = document.createElement('i'); e.className = 'nl ' + c; caja.appendChild(e); return e; }, fin = (e, an) => { an.onfinish = an.oncancel = () => e.remove(); };
    [[1, 1], [.66, .72], [.54, .56], [.43, .42], [.33, .3], [.24, .2]].forEach(([s, op], k) => { const e = pon('nl-l'), t = {duration: total, delay: k * 34, fill: 'backwards'}; e.animate([{opacity: 0}, {opacity: op, offset: Math.min(.3, 140 / total)}, {opacity: op, offset: Math.max(.7, 1 - 120 / total)}, {opacity: 0}], t); fin(e, e.animate(ruta(s), t)); });
    const aqui = (c, i, k, op) => { const e = pon(c), [x, y] = paradas[i], t = v => `translate3d(${x}px,${y}px,0) scale(${v * G})`; fin(e, e.animate(k.map(([s, a, f]) => ({transform: t(s), opacity: a, offset: f})), op)); };
    let i = 0; const llega = () => { if (!caja.isConnected) return; aqui('nl-h', i, [[.5, 0], [1, .8, .25], [1.1, 0]], {duration: 1100, easing: 'ease-out'}); if (i === n) aqui('nl-a', i, [[.35, .9], [1.25, 0]], {duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)'}); if (o.llega) o.llega(i, i === n); if (i < n) { i++; setTimeout(llega, T + (i > 1 ? P : 0)); } };
    llega(); return total + 1100;
  };
  const brinca = e => e.animate([{translate: '0 0', scale: '1'}, {translate: '0 2px', scale: '1.05 .94', offset: .2}, {translate: '0 -11px', scale: '.97 1.04', offset: .5}, {translate: '0 1px', scale: '1.03 .97', offset: .8}, {translate: '0 0', scale: '1'}], {duration: 620, easing: 'ease-out'});
  F.brinca = brinca;

  /* ───────── por turnos: cada equipo del inicio se pasa la luz ───────── */
  const libre = () => !document.hidden && !F.quieto && !RM.matches, vistos = new WeakMap(); let sentido = 0;
  function relevo(eq) {
    let L = [...eq.querySelectorAll('.cr-f')].filter(f => f.offsetWidth > 0).map(f => ({f, b: f.firstElementChild, x: f.offsetLeft + f.offsetWidth / 2, y: f.offsetTop + f.offsetHeight * .5})); if (L.length < 2) return; if (sentido++ % 2) L.reverse();
    F.viaja(eq, L.map(m => [m.x, m.y]), {k: movil ? .68 : 1, arco: movil ? 22 : 34, llega(i, ultimo) {
      const m = L[i], sig = L[i + 1]; brinca(m.f); if (ultimo) { if (m.b.saluda) m.b.saluda(); else if (m.b.flash) m.b.flash('wave', 1900); }
      const meta = sig || m; for (const o of L) if (o !== meta && o.b.ve) o.b.ve(o.x < meta.x ? .9 : -.9, 850);
    }});
  }
  function turno() {
    setTimeout(turno, movil ? 1900 : 1250); if (!libre()) return; const H = innerHeight, ahora = performance.now();
    const L = [...document.querySelectorAll('.crew')].filter(c => { const q = c.getBoundingClientRect(); return q.height && q.top > 40 && q.bottom < H - 10; }).sort((a, b) => (vistos.get(a) || 0) - (vistos.get(b) || 0)); if (!L.length || ahora - (vistos.get(L[0]) || -1e9) < 5200) return;
    const nunca = L.filter(c => !vistos.has(c)), eq = nunca.length ? nunca[Math.random() * nunca.length | 0] : L[0]; vistos.set(eq, ahora); relevo(eq);
  }
  setTimeout(turno, 2600);

  /* las demás pantallas (sin equipos en fila): de vez en cuando saluda uno de los que están a la vista, nunca dos seguidos el mismo */
  let ya = []; const nombre = b => b.getAttribute('k') || b.getAttribute('tipo') || b;
  function saludo() {
    setTimeout(saludo, 1700 + Math.random() * 1500); if (!libre()) return;
    const L = [...document.querySelectorAll('nova-bot.vivo:not(.mini), zelda-bot.on')].filter(b => { if (b.closest('.crew')) return false; const q = b.getBoundingClientRect(); return q.width > 40 && q.top > 30 && q.bottom < innerHeight - 40 && /^(idle)?$/.test(b.getAttribute('mood') || ''); }).filter(b => movil || b.localName === 'nova-bot'), otros = L.filter(b => !ya.includes(nombre(b))), b = (otros.length ? otros : L)[Math.random() * (otros.length || L.length) | 0]; if (!b) return;
    ya = ya.concat(nombre(b)).slice(-Math.min(6, L.length >> 1)); if (b.flash) b.flash('wave', 2300); else b.saluda();
  }
  setTimeout(saludo, 1600);
})();

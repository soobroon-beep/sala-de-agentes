/* NOVA AGENTS · fluidez en el celular: mientras el dedo desliza (y un instante al cambiar de pantalla) las criaturas 3D y Zelda se quedan quietas
   para que todo el equipo se dedique a mover la página; en cuanto se detiene, siguen donde iban. Zelda además se dibuja a 30 cuadros en vez de 60–120.
   En PC no cambia nada. Se carga después de zelda.js y antes de app.js. */
(function () {
  'use strict';
  const F = window.NovaFluidez = {quieto: false}; if (!matchMedia('(pointer: coarse)').matches) return;
  const raiz = document.documentElement, zeldas = new Set(); let reloj = 0, dedo = -1e9, abajo = false;
  const sigue = () => { if (abajo) { reloj = setTimeout(sigue, 160); return; } F.quieto = false; raiz.classList.remove('quieto'); for (const b of zeldas) if (b.canvas.isConnected) b.on = true; zeldas.clear(); const z = [...document.querySelectorAll('zelda-bot')].find(x => x.bot); if (z) z.bot.pause(false); };
  const calma = ms => { clearTimeout(reloj); reloj = setTimeout(sigue, ms); if (!F.quieto) { F.quieto = true; raiz.classList.add('quieto'); } document.querySelectorAll('zelda-bot').forEach(z => { if (z.bot && z.bot.state.on) { z.bot.pause(true); zeldas.add(z.bot.state); } }); };
  const op = {passive: true, capture: true};
  addEventListener('touchstart', () => { dedo = performance.now(); }, op);
  addEventListener('touchmove', () => { dedo = performance.now(); if (!abajo) { abajo = true; calma(160); } }, op);
  for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { dedo = performance.now(); if (!e.touches.length) abajo = false; }, op);
  let ult = 0; addEventListener('scroll', () => { const n = performance.now(); if (n - dedo > 4000 || (F.quieto && n - ult < 50)) return; ult = n; calma(180); }, op); // solo si lo movió el dedo (con su inercia)
  addEventListener('hashchange', () => calma(260));
  document.addEventListener('zelda-ready', e => { // Zelda a 30 cuadros
    const z = e.target.closest && e.target.closest('zelda-bot'), s = z && z.bot && z.bot.state; if (!s || s.a30) return; s.a30 = true; s.canvas.getBoundingClientRect = () => new DOMRect(); /* sin medidas, Zelda no sigue al dedo: mira por su cuenta */ const dibuja = s.draw; s.draw = now => { if (now - s.last >= 29) dibuja(now); };
  }, true);
  /* Vida propia: cada par de segundos saluda uno de los que están a la vista (nunca dos seguidos el mismo) y sus compañeros voltean a verlo */
  const css = document.createElement('style'); css.textContent = 'zelda-bot[play]{pointer-events:none}'; document.head.appendChild(css);
  let ya = []; const espera = ms => setTimeout(turno, ms), nombre = b => b.getAttribute('k') || b.getAttribute('tipo') || b;
  function turno() {
    espera(1500 + Math.random() * 1300); if (document.hidden || F.quieto || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const L = [...document.querySelectorAll('nova-bot.vivo:not(.mini), zelda-bot.on')].filter(b => { const q = b.getBoundingClientRect(); return q.width > 40 && q.top > 30 && q.bottom < innerHeight - 40 && /^(idle)?$/.test(b.getAttribute('mood') || ''); }), libres = L.filter(b => !ya.includes(nombre(b))), b = (libres.length ? libres : L)[Math.random() * (libres.length || L.length) | 0]; if (!b) return;
    ya = ya.concat(nombre(b)).slice(-Math.min(6, L.length >> 1)); if (b.flash) b.flash('wave', 2300); else b.saluda();
    const eq = b.closest('.crew'), x = b.getBoundingClientRect().left; if (eq) for (const o of eq.querySelectorAll('nova-bot')) if (o !== b) o.ve(o.getBoundingClientRect().left < x ? .85 : -.85);
  }
  espera(1600);
})();

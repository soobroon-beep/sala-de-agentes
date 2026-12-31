/* NOVA AGENTS · fluidez y vida propia, en PC y en celular. Se carga después de zelda-hilo.js y antes de app.js.
   · Todo lo que se mueve aquí es transform, translate u opacity: lo anima la tarjeta de video a los cuadros del monitor, sin que la página trabaje.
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

  const libre = () => !document.hidden && !F.quieto && !RM.matches;
  /* de vez en cuando saluda uno de los que están a la vista, nunca dos seguidos el mismo */
  let ya = []; const nombre = b => b.getAttribute('k') || b.getAttribute('tipo') || b;
  function saludo() {
    setTimeout(saludo, movil ? 1700 + Math.random() * 1500 : 900 + Math.random() * 900); if (!libre()) return;
    const L = [...document.querySelectorAll('nova-bot.vivo:not(.mini), zelda-bot.on')].filter(b => { const q = b.getBoundingClientRect(); return q.width > 40 && q.top > 30 && q.bottom < innerHeight - 40 && /^(idle)?$/.test(b.getAttribute('mood') || ''); }).filter(b => movil || b.localName === 'nova-bot' || b.closest('.crew')), otros = L.filter(b => !ya.includes(nombre(b))), b = (otros.length ? otros : L)[Math.random() * (otros.length || L.length) | 0]; if (!b) return;
    ya = ya.concat(nombre(b)).slice(-Math.min(6, L.length >> 1)); if (b.flash) b.flash('wave', 2300); else b.saluda();
    const eq = b.closest('.crew'), x = b.getBoundingClientRect().left; if (eq) for (const o of eq.querySelectorAll('nova-bot')) if (o !== b) o.ve(o.getBoundingClientRect().left < x ? .85 : -.85); // sus compañeros voltean a verlo
  }
  setTimeout(saludo, 1600);
})();

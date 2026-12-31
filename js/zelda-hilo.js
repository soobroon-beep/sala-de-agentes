/* NOVA AGENTS · Zelda en su propio hilo. Usa zelda/zelda.js tal cual (es el mismo archivo en las cuatro apps y aquí no se toca): se carga dentro de un Worker y dibuja ahí,
   así la página, el mouse y el scroll nunca esperan a que termine un cuadro. Este archivo es las dos mitades: el hilo (arriba) y la etiqueta <zelda-bot> de la página (abajo).
   La de arriba sigue el mouse en PC; en el celular y en la tarjeta de un equipo mira por su cuenta. Si el navegador no puede, se carga zelda.js en la página como antes. */
(function () {
  'use strict';
  /* ───────── dentro del hilo ───────── */
  if (typeof document === 'undefined') {
    const Z = new Map(), hoja = {appendChild() {}};
    self.window = self; self.HTMLElement = class {}; self.matchMedia = () => ({matches: false}); // «reducir movimiento» lo decide la página: ahí se queda su imagen
    self.document = {hidden: false, currentScript: null, head: hoja, addEventListener() {}, createElement: t => t === 'canvas' ? new OffscreenCanvas(64, 64) : {}};
    const talla = (o, m) => { o.lienzo.clientWidth = m.w; o.lienzo.clientHeight = m.h; const s = o.bot && o.bot.state; if (!s) return; const d = Math.min(3, devicePixelRatio || 1), k = Math.min(1, 1400 / Math.max(1, m.w * d, m.h * d)), w = Math.round(m.w * d * k), h = Math.round(m.h * d * k); if (w && h && (w !== s.W || h !== s.H)) { s.W = o.lienzo.width = w; s.H = o.lienzo.height = h; s.dirty = true; } };
    const hace = {
      arranca(m) { self.devicePixelRatio = m.dpr; self.ZELDA_BASE = m.base; importScripts(m.base + 'zelda.js?v=2'); self.Zelda.ready().then(() => postMessage({a: 'listo'}), e => postMessage({a: 'off', x: String(e)})); },
      pon(m) {
        const l = m.lienzo, o = {lienzo: l, caja: new DOMRect()}; l.isConnected = true; l.getBoundingClientRect = () => o.caja; talla(o, m); l.addEventListener('zelda-ready', () => postMessage({a: 'vivo', id: m.id}), {once: true});
        o.bot = self.Zelda.create(l, {view: m.view}); o.bot.setMood(m.mood); talla(o, m); Z.set(m.id, o);
        /* 60 cuadros la de arriba, 30 las demás; y si el equipo va justo, dibuja menos en vez de acaparar la tarjeta de video */
        const s = o.bot.state, dibuja = s.draw, tope = m.sigue ? 12 : 29; let cuesta = 0; s.draw = now => { if (now - s.last < Math.max(tope, cuesta * 2)) return; const t = performance.now(); dibuja(now); const c = Math.min(80, performance.now() - t); cuesta += (c - cuesta) * (c > cuesta ? .2 : .05); };
      },
      talla(m) { const o = Z.get(m.id); if (o) talla(o, m); },
      animo(m) { const o = Z.get(m.id); if (o) o.bot.setMood(m.mood); },
      gira(m) { const o = Z.get(m.id); if (o) o.bot.spin(); },
      pausa(m) { const o = Z.get(m.id); if (o) { o.bot.pause(m.v); o.lienzo.isConnected = !m.v; } },
      quita(m) { const o = Z.get(m.id); if (o) { o.bot.dispose(); Z.delete(m.id); } },
      mouse(m) { for (const o of Z.values()) o.caja = new DOMRect(); for (const [id, x, y, w, h] of m.R) { const o = Z.get(id); if (o) o.caja = new DOMRect(x, y, w, h); } const e = new Event('pointermove'); e.clientX = m.x; e.clientY = m.y; self.dispatchEvent(e); }
    };
    self.onmessage = e => { try { hace[e.data.a](e.data); } catch (x) { postMessage({a: 'off', x: String(x && x.message || x)}); } }; return;
  }

  /* ───────── en la página ───────── */
  const src = document.currentScript.src, RAIZ = src.replace(/js\/zelda-hilo\.js.*$/, ''), BASE = RAIZ + 'zelda/', RM = matchMedia('(prefers-reduced-motion: reduce)').matches, movil = matchMedia('(pointer: coarse)').matches;
  if (!(typeof Worker !== 'undefined' && 'OffscreenCanvas' in window && 'transferControlToOffscreen' in HTMLCanvasElement.prototype)) { const s = document.createElement('script'); s.src = BASE + 'zelda.js?v=2'; s.async = false; document.head.appendChild(s); return; }
  const css = document.createElement('style'); css.textContent = `zelda-bot{display:inline-block;position:relative;width:64px;height:64px;vertical-align:middle;line-height:0;-webkit-tap-highlight-color:transparent}zelda-bot canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;opacity:0;transition:opacity .25s}zelda-bot.on canvas{opacity:1}zelda-bot[view=head] canvas,zelda-bot[view=head] img{-webkit-mask-image:radial-gradient(circle closest-side,#000 90%,transparent 100%);mask-image:radial-gradient(circle closest-side,#000 90%,transparent 100%)}zelda-bot img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transition:opacity .25s;animation:zeldaF 3.8s ease-in-out infinite}zelda-bot.on img{opacity:0;animation:none}@keyframes zeldaF{50%{transform:translateY(-3%)}}@media(prefers-reduced-motion:reduce){zelda-bot img{animation:none}}`; document.head.appendChild(css);
  const kept = new Map(), porId = new Map(), espera = []; let hilo = null, listo = false, mal = RM, veces = 0, sig = 0;
  const manda = (m, t) => { if (!hilo) return; if (listo) hilo.postMessage(m, t || []); else espera.push([m, t || []]); };
  function arranca() {
    if (hilo || mal) return; try { hilo = new Worker(src); } catch (e) { mal = true; return; }
    hilo.onmessage = e => { const m = e.data; if (m.a === 'listo') { listo = true; espera.splice(0).forEach(([x, t]) => hilo.postMessage(x, t)); } else if (m.a === 'vivo') { const b = porId.get(m.id); if (b) { b.vivo = true; if (b.dueno) b.dueno.classList.add('on'); } } else if (m.a === 'off') cae(m.x); };
    hilo.onerror = () => cae('hilo'); hilo.postMessage({a: 'arranca', base: BASE, dpr: devicePixelRatio || 1});
  }
  /* sin 3D se queda su imagen flotando; se intenta otra vez una sola vez */
  function cae(x) { console.warn('Zelda sin 3D:', x); if (hilo) hilo.terminate(); hilo = null; listo = false; espera.length = 0; kept.clear(); porId.clear(); mal = true; document.querySelectorAll('zelda-bot').forEach(z => { z.classList.remove('on'); const c = z.querySelector('canvas'); if (c) c.remove(); z.bot = null; }); if (!veces++) setTimeout(() => { mal = false; document.querySelectorAll('zelda-bot').forEach(z => z.monta()); }, 3000); }
  function bot(dueno, view, mood) {
    const cv = document.createElement('canvas'), l = cv.transferControlToOffscreen(), id = ++sig, b = {id, cv, dueno, sigue: !movil && !dueno.closest('.crew'), vivo: false, vista: true, para: false};
    const pausa = () => manda({a: 'pausa', id, v: b.para || !b.vista}); b.setMood = m => manda({a: 'animo', id, mood: m}); b.spin = () => manda({a: 'gira', id}); b.pause = v => { if (b.para !== v) { b.para = v; pausa(); } };
    b.io = new IntersectionObserver(L => { const v = L[L.length - 1].isIntersecting; if (v !== b.vista) { b.vista = v; pausa(); } }, {rootMargin: '60px'}); b.ro = new ResizeObserver(() => { if (cv.clientWidth) manda({a: 'talla', id, w: cv.clientWidth, h: cv.clientHeight}); });
    b.fuera = () => { b.io.disconnect(); b.ro.disconnect(); porId.delete(id); manda({a: 'quita', id}); }; porId.set(id, b); dueno.appendChild(cv); manda({a: 'pon', id, lienzo: l, view, mood, sigue: b.sigue, w: cv.clientWidth || 64, h: cv.clientHeight || 64}, [l]); b.io.observe(cv); b.ro.observe(cv); return b;
  }
  class ZeldaBot extends HTMLElement {
    static get observedAttributes() { return ['mood']; }
    connectedCallback() {
      if (!this.hasAttribute('aria-label')) this.setAttribute('aria-hidden', 'true');
      if (!this.querySelector('img')) this.innerHTML = `<img src="${BASE}${this.view === 'head' ? 'zelda-head' : 'zelda-full'}.webp?v=1" alt="" draggable="false">`;
      if (this.hasAttribute('play') && !this.tp) { this.tp = 1; this.addEventListener('click', () => { const l = ['wave', 'celebrate', 'wink', 'love']; this.n = (this.n || 0) + 1; this.flash(l[this.n % l.length], 2200); if (this.n % 3 === 0 && this.bot) this.bot.spin(); }); }
      this.monta();
    }
    get view() { return this.getAttribute('view') || 'full'; }
    get mood() { return this.getAttribute('mood') || 'idle'; }
    monta() {
      if (this.bot || mal) return; arranca(); if (!hilo) return; const k = this.getAttribute('k'), key = k && k + this.view, v = key && kept.get(key); // con k="…" se conserva el mismo cuadro cuando la app repinta la pantalla (sin parpadeo)
      if (v && !v.cv.isConnected) { this.bot = v; v.dueno = this; this.appendChild(v.cv); this.classList.toggle('on', v.vivo); v.pause(false); v.setMood(this.mood); return; }
      this.bot = bot(this, this.view, this.mood); if (key && !v) { kept.set(key, this.bot); if (kept.size > 40) for (const [n, o] of kept) if (!o.cv.isConnected) { o.fuera(); kept.delete(n); break; } } else this.suelto = true;
    }
    disconnectedCallback() { const b = this.bot; if (!b) return; this.bot = null; if (this.suelto) { b.fuera(); b.cv.remove(); this.suelto = false; } else if (b.dueno === this) b.pause(true); /* al repintar, la nueva ya lo tomó */ this.classList.remove('on'); }
    attributeChangedCallback(a, o, v) { if (this.bot && o !== v) this.bot.setMood(v || 'idle'); }
    /* gesto pasajero: vuelve solo al de siempre */
    flash(m, ms) { if (!this.bot) return; this.bot.setMood(m); clearTimeout(this.tm); this.tm = setTimeout(() => this.bot && this.bot.setMood(this.mood), ms || 1800); }
  }
  customElements.define('zelda-bot', ZeldaBot);
  /* el mouse: como mucho un aviso por cuadro, y solo si hay una Zelda a la vista que lo siga */
  if (!movil && !RM) { let x = 0, y = 0, va = 0; addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!va) va = requestAnimationFrame(() => { va = 0; const R = []; for (const b of porId.values()) if (b.sigue && b.vista && !b.para && b.cv.isConnected) { const q = b.cv.getBoundingClientRect(); R.push([b.id, q.left, q.top, q.width, q.height]); } if (R.length && listo) manda({a: 'mouse', x, y, R}); }); }, {passive: true}); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const b of porId.values()) if (b.cv.isConnected && b.vista && !b.para) manda({a: 'pausa', id: b.id, v: false}); });
})();

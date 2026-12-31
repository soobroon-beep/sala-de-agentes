/* NOVA AGENTS · criaturas espaciales en 3D: los 20 dibujos de Víctor tal cual, puestos sobre su volumen y animados.
   Uso: <nova-bot tipo="orbita" k="id-del-agente" mood="idle" style="--s:96px"></nova-bot>
   · mood: idle (respira, mira y parpadea) · think (trabaja) · talk (habla) · happy (celebra) · sad (algo salió mal)
   · Vida propia, igual en PC y celular: flotan, saludan por turnos y se pasan una luz entre compañeros (js/fluidez.js). No siguen el mouse ni el dedo: eso solo lo hace Zelda, la de arriba.
   · Fluido: se dibujan en un hilo aparte (js/criaturas-3d.js como Worker), así la página nunca espera; flotar es CSS, a los cuadros del monitor. Un solo motor para todos y solo los que están en pantalla.
   · Sin 3D (equipo viejo, «reducir movimiento» o tamaños muy chicos) se ve su retrato sin fondo: icons/nova/. */
(function () {
  'use strict';
  if (window.NovaBots) return;
  const src = (document.currentScript && document.currentScript.src) || '', BASE = src.replace(/js\/criaturas\.js.*$/, ''), VER = (src.split('?')[1] || '');
  const NAMES = {orbita: 'Órbita', asteroide: 'Magma', nebulosa: 'Nébula', saturno: 'Saturno', agujero: 'Abismo', cristal: 'Amatista', mercurio: 'Mercurio', sol: 'Sol', rover: 'Rover', cometa: 'Cometa', estrella: 'Topacio', capsula: 'Engrane', galaxia: 'Galaxia', satelite: 'Coral', brote: 'Brote', astronauta: 'Astro', prisma: 'Prisma', circuito: 'Circuito', nave: 'Nave', vortice: 'Vórtice'};
  const IDS = Object.keys(NAMES), OLD = () => (window.SalaRooms && window.SalaRooms.ICON_OLD) || {};
  const id = k => NAMES[k] ? k : OLD()[k] || 'orbita';
  const img = k => `${BASE}icons/nova/${id(k)}.webp?v=2`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const html = (k, s, o) => `<nova-bot tipo="${id(k)}"${o && o.k ? ` k="${esc(o.k)}"` : ''}${o && o.mood ? ` mood="${o.mood}"` : ''}${o && o.still ? ' still' : ''} style="--s:${typeof s === 'number' ? s + 'px' : s}"></nova-bot>`;
  const css = document.createElement('style');
  css.textContent = 'nova-bot{position:relative;display:inline-block;flex:none;width:var(--s,48px);height:var(--s,48px);vertical-align:middle;line-height:0;-webkit-tap-highlight-color:transparent}nova-bot>img,nova-bot>canvas{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain;pointer-events:none;max-width:none;margin:0!important;padding:0!important;background:none!important;border-radius:0!important}nova-bot.vivo>img{visibility:hidden}nova-bot:not(.vivo)>canvas{visibility:hidden}nova-bot.mini>img,nova-bot.mini>canvas{scale:1.22}'
    + '@media (prefers-reduced-motion:no-preference){nova-bot.flota{animation:nvflota var(--fd,6s) ease-in-out var(--fr,0s) infinite;will-change:translate,rotate}nova-bot.flota.piso{animation-name:nvpiso}nova-bot.nace{animation:nvnace .85s cubic-bezier(.3,.7,.3,1) var(--fn,0s) backwards,nvflota var(--fd,6s) ease-in-out var(--fr,0s) infinite}nova-bot.nace.piso{animation-name:nvnace,nvpiso}}'
    + '@keyframes nvflota{0%,100%{translate:0 2.2%;rotate:-1.6deg}25%{translate:1.6% -1.6%;rotate:.4deg}50%{translate:0 -4.4%;rotate:1.8deg}75%{translate:-1.6% -.8%;rotate:.2deg}}@keyframes nvpiso{0%,100%{rotate:-1deg}50%{rotate:1deg}}@keyframes nvnace{0%{opacity:0;scale:.2}55%{opacity:1;scale:1.12}78%{scale:.96}100%{opacity:1;scale:1}}';
  document.head.appendChild(css);

  const RM = matchMedia('(prefers-reduced-motion: reduce)'), MIN = 44, PISO = {rover: 1, brote: 1}, kept = new Map(), porId = new Map(), DPR = Math.min(2, devicePixelRatio || 1);
  let manda = null, state = 0, sig = 0, otra = 0, quieto = false; // state: 0 sin cargar · 1 cargando · 2 listo · -1 no se puede
  const ok3d = () => state !== -1 && !RM.matches, hilo = () => typeof Worker !== 'undefined' && 'OffscreenCanvas' in window && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;
  const listo = f => { manda = f; state = 2; if (quieto) manda({a: 'quieto', v: true}); document.querySelectorAll('nova-bot').forEach(b => b.enVista && b.muestra()); };
  const oye = m => { if (m.a === 'vivo') { const b = porId.get(m.id); if (b && b.dueno) { b.vivo = true; b.dueno.classList.add('vivo'); } } else if (m.a === 'off') apagado(); };
  /* la tarjeta de video se reinició (pasa al despertar el equipo): vuelven los retratos y se intenta otra vez, dos veces como mucho */
  function apagado() { manda = null; state = -1; for (const v of kept.values()) v.cv = v.id = null; porId.clear(); document.querySelectorAll('nova-bot').forEach(b => b.apaga()); if (otra++ < 2) setTimeout(() => { state = 0; boot(); }, 2500); }
  function boot() {
    if (state) return; state = 1; const url = BASE + 'js/criaturas-3d.js' + (VER ? '?' + VER : ''), op = {base: BASE, dpr: DPR, fijo: !!window.NOVA_SIN_TOPE /* solo para pruebas */};
    const enPagina = () => {
      try { const c = document.createElement('canvas'); if (!c.getContext('webgl2')) { state = -1; return; } } catch (e) { state = -1; return; }
      const s = document.createElement('script'); s.src = url; s.async = true; s.onerror = () => { state = -1; };
      s.onload = () => { try { listo(window.NovaBots3D.taller({...op, envia: oye})); } catch (e) { console.warn('Sin 3D: se usan los retratos', e); state = -1; } }; document.head.appendChild(s);
    };
    if (!hilo()) return enPagina();
    let w; try { w = new Worker(url); } catch (e) { return enPagina(); }
    let va = false; const no = () => { if (va) return; va = true; w.terminate(); enPagina(); };
    w.onerror = no; w.onmessage = e => { const m = e.data; if (m.a === 'listo') { va = true; listo((x, t) => w.postMessage(x, t || [])); } else if (m.a === 'off') { if (!va) no(); else { w.terminate(); apagado(); } } else oye(m); };
    w.postMessage({a: 'arranca', ...op});
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) { const b = e.target; b.enVista = e.isIntersecting; if (b.enVista) { if (!state && b.puede3d()) (window.requestIdleCallback || setTimeout)(boot, {timeout: 600}); b.muestra(); } else b.dile({a: 'cambia', on: false}); } }, {rootMargin: '60px'}) : null;
  const ro = 'ResizeObserver' in window ? new ResizeObserver(es => { for (const e of es) { const b = e.target, w = e.contentRect.width; if (w > 8 && Math.abs(w - b.tam) > .5) { b.tam = w; b.talla(); b.dile({a: 'cambia', s: b.px(), flota: b.flota()}); } } }) : null;

  /* al abrir una pantalla llegan muchas criaturas juntas: primero se miden todas y luego se pintan (medir y pintar una por una recalcula la página cada vez) */
  let llegan = [];
  const recibe = () => { const l = llegan.filter(b => b.isConnected); llegan = []; const t = l.map(b => parseFloat(getComputedStyle(b).width) || 48); let n = 0; l.forEach((b, i) => { if (b.monta(t[i]) && b.tam >= 60) { b.style.setProperty('--fn', Math.min(n++ * 45, 900) + 'ms'); b.classList.add('nace'); } }); };

  class NovaBot extends HTMLElement {
    static get observedAttributes() { return ['tipo', 'mood']; }
    connectedCallback() { if (!llegan.length) queueMicrotask(recibe); if (!llegan.includes(this)) llegan.push(this); }
    /* devuelve true la primera vez que se ve: entonces entra con su animación; al repintar la pantalla ya no */
    monta(tam) {
      this.setAttribute('aria-hidden', 'true'); this.tam = tam; const kk = this.clave(); let v = kk && kept.get(kk); const nueva = !!kk && !v;
      if (!this.querySelector('img')) { const i = new Image(); i.alt = ''; i.draggable = false; i.decoding = 'async'; i.src = img(this.tipo); this.prepend(i); }
      if (!v || v.dueno && v.dueno !== this && v.dueno.isConnected) { const ya = !!v; v = {fd: 5.2 + Math.random() * 2.6, fr: performance.now() / 1000 + Math.random() * 7}; if (kk && !ya) { kept.set(kk, v); if (kept.size > 160) { const [k, x] = kept.entries().next().value; kept.delete(k); if (!(x.dueno && x.dueno.isConnected)) olvida(x); } } }
      v.dueno = this; this.v = v; if (v.cv && ok3d()) { if (v.cv.parentNode !== this) this.appendChild(v.cv); this.classList.toggle('vivo', !!v.vivo); }
      /* la pantalla se repinta seguido: conserva su dibujo y retoma el vaivén donde iba, sin brincos */
      this.style.setProperty('--fd', v.fd.toFixed(2) + 's'); this.style.setProperty('--fr', (-((performance.now() / 1000 + v.fr) % v.fd)).toFixed(2) + 's'); this.talla(); if (io) io.observe(this); if (ro) ro.observe(this); return nueva;
    }
    talla() { this.classList.toggle('mini', this.tam < 60); this.classList.toggle('flota', this.tam >= 60); this.classList.toggle('piso', !!PISO[this.tipo]); }
    flota() { return this.tam >= 60; }
    px() { return Math.max(144, Math.min(512, Math.round(this.tam * DPR * (this.tam < 60 ? 1.22 : 1)))); } // desde 144: más chico, el navegador lo pinta sin la tarjeta de video y se atora copiando
    dile(m, t) { if (manda && this.v && this.v.id && this.v.dueno === this) { m.id = this.v.id; manda(m, t); } }
    /* a la vista: si aún no tiene lienzo se le da uno; si ya lo tenía, sigue donde iba */
    muestra() {
      const v = this.v; if (!v || !manda || !this.puede3d() || v.dueno !== this) return; if (v.id) return this.dile({a: 'cambia', on: true, s: this.px(), mood: this.mood, flota: this.flota()});
      const c = document.createElement('canvas'), s = this.px(); c.width = c.height = s; let l = c; if (hilo() && !window.NovaBots3D) l = c.transferControlToOffscreen(); v.cv = c; v.id = ++sig; v.vivo = false; porId.set(v.id, v); this.appendChild(c);
      this.dile({a: 'pon', tipo: this.tipo, lienzo: l, s, mood: this.mood, flota: this.flota(), on: true}, l === c ? null : [l]);
    }
    disconnectedCallback() { if (io) io.unobserve(this); if (ro) ro.unobserve(this); this.enVista = false; const v = this.v; this.dile({a: 'cambia', on: false}); if (v && !this.clave()) setTimeout(() => { if (!this.isConnected) olvida(v); }, 0); }
    attributeChangedCallback(n, a, b) {
      if (a === b) return; if (n === 'mood') return this.dile({a: 'cambia', mood: this.mood});
      const i = this.querySelector('img'); if (!i) return; i.src = img(this.tipo); if (this.v) { olvida(this.v); this.apaga(); this.talla(); if (this.enVista) this.muestra(); }
    }
    get tipo() { return id(this.getAttribute('tipo')); }
    get mood() { return this.getAttribute('mood') || 'idle'; }
    set mood(m) { if (m !== this.mood) this.setAttribute('mood', m); }
    clave() { const k = this.getAttribute('k'); return k ? `${k}|${this.tipo}|${Math.round(this.tam)}` : ''; }
    puede3d() { return this.isConnected && this.tam >= MIN && ok3d() && !this.hasAttribute('still'); }
    apaga() { this.classList.remove('vivo'); const c = this.querySelector('canvas'); if (c) c.remove(); }
    saluda() { this.dile({a: 'gesto', g: 'hola'}); }
    ve(x, ms) { this.dile({a: 'gesto', g: 'mira', x, ms}); }
    /* el brinco lo mueve la página (parejo a los cuadros del monitor) y el motor pone la cara y el giro */
    salta() { if (RM.matches) return; this.dile({a: 'gesto', g: 'salto'}); const m = this.querySelector('canvas') || this.querySelector('img'); if (m && m.animate) m.animate([{translate: '0 0', easing: 'ease-in'}, {translate: '0 2%', offset: .14, easing: 'cubic-bezier(.2,.7,.4,1)'}, {translate: '0 -16%', offset: .47, easing: 'cubic-bezier(.6,0,.8,.3)'}, {translate: '0 0', offset: .8}, {translate: '0 1.5%', offset: .9}, {translate: '0 0'}], 900); }
  }
  function olvida(v) { if (v.id) { porId.delete(v.id); if (manda) manda({a: 'quita', id: v.id}); } v.id = v.cv = null; v.vivo = false; }
  customElements.define('nova-bot', NovaBot);
  /* en PC, el clic en un agente (o su tarjeta) lo hace saltar */
  if (!matchMedia('(pointer: coarse)').matches) document.addEventListener('pointerdown', e => { const z = e.target.closest && e.target.closest('nova-bot, .pod, .bx-ag, .crew-c'); const b = z && (z.matches('nova-bot') ? z : z.querySelector('nova-bot')); if (b && b.salta) b.salta(); }, {passive: true});
  window.NovaBots = {IDS, NAMES, id, img, html, quieto(v) { quieto = v; if (manda) manda({a: 'quieto', v}); }, get estado() { return state; }};
})();

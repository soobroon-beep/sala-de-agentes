/* NOVA AGENTS · criaturas espaciales en 3D: los 20 dibujos de Víctor tal cual, puestos sobre su volumen y animados.
   Uso: <nova-bot tipo="orbita" k="id-del-agente" mood="idle" style="--s:96px"></nova-bot>
   · mood: idle (respira, mira y parpadea) · think (trabaja) · talk (habla) · happy (celebra) · sad (algo salió mal)
   · En PC te siguen con la mirada, saludan si pasas el cursor y saltan al hacer clic. En el celular no reaccionan al dedo: flotan y saludan solos, por turnos (js/fluidez.js).
   · Ligero: un solo motor 3D para todos (js/criaturas-3d.js y el dibujo de cada uno en criaturas/, se cargan hasta que se necesitan) y solo se dibujan los que están en pantalla.
   · Sin 3D (equipo viejo, «reducir movimiento» o tamaños muy chicos) se ve su retrato fijo sin fondo: icons/nova/. */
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
  css.textContent = 'nova-bot{position:relative;display:inline-block;flex:none;width:var(--s,48px);height:var(--s,48px);vertical-align:middle;line-height:0;-webkit-tap-highlight-color:transparent}nova-bot>img,nova-bot>canvas{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain;pointer-events:none;max-width:none;margin:0!important;padding:0!important;background:none!important;border-radius:0!important}nova-bot.vivo>img{visibility:hidden}nova-bot.mini>img,nova-bot.mini>canvas{transform:scale(1.22)}';
  document.head.appendChild(css);

  const RM = matchMedia('(prefers-reduced-motion: reduce)'), MIN = 44, live = new Set(), kept = new Map();
  let engine = null, state = 0; // 0 sin cargar · 1 cargando · 2 listo · -1 no se puede
  const ok3d = () => state !== -1 && !RM.matches;
  function boot() {
    if (state) return; state = 1;
    try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2'))) { state = -1; return; } } catch (e) { state = -1; return; }
    const s = document.createElement('script'); s.src = BASE + 'js/criaturas-3d.js' + (VER ? '?' + VER : ''); s.async = true;
    s.onload = () => { try { engine = window.NovaBots3D.start({live, base: BASE, off: () => { state = -1; engine = null; live.forEach(b => b.apaga()); live.clear(); }}); state = 2; } catch (e) { console.warn('Sin 3D: se usan los retratos', e); state = -1; } };
    s.onerror = () => { state = -1; }; document.head.appendChild(s);
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) { const b = e.target; b.enVista = e.isIntersecting; if (e.isIntersecting && b.puede3d()) { live.add(b); if (!state) (window.requestIdleCallback || setTimeout)(boot, {timeout: 600}); } else live.delete(b); } }, {rootMargin: '60px'}) : null;

  /* al abrir una pantalla llegan muchas criaturas juntas: primero se miden todas y luego se pintan (medir y pintar una por una recalcula la página cada vez) */
  let llegan = [];
  const recibe = () => { const l = llegan.filter(b => b.isConnected); llegan = []; const t = l.map(b => parseFloat(getComputedStyle(b).width) || 48); l.forEach((b, i) => b.monta(t[i])); };

  class NovaBot extends HTMLElement {
    static get observedAttributes() { return ['tipo', 'mood']; }
    connectedCallback() { if (!llegan.length) queueMicrotask(recibe); if (!llegan.includes(this)) llegan.push(this); }
    monta(tam) {
      this.setAttribute('aria-hidden', 'true'); this.tam = tam; this.classList.toggle('mini', this.tam < 60);
      if (!this.querySelector('img')) { const i = new Image(); i.alt = ''; i.draggable = false; i.decoding = 'async'; i.src = img(this.tipo); this.prepend(i); }
      const kk = this.clave(), v = kk && kept.get(kk); // la pantalla se repinta seguido: se conserva el mismo cuadro para que no parpadee
      if (v && v.st && !(v.dueno && v.dueno !== this && v.dueno.isConnected)) { this.st = v.st; v.dueno = this; if (v.cv && ok3d()) { this.cv = v.cv; this.appendChild(v.cv); this.classList.add('vivo'); } }
      if (!this.st) { this.st = {}; if (kk) { kept.set(kk, {st: this.st, dueno: this}); if (kept.size > 160) kept.delete(kept.keys().next().value); } }
      if (io) io.observe(this);
    }
    disconnectedCallback() { if (io) io.unobserve(this); live.delete(this); }
    attributeChangedCallback(n, a, b) { if (n === 'tipo' && a !== b) { const i = this.querySelector('img'); if (i) i.src = img(this.tipo); this.classList.remove('vivo'); if (this.cv) { this.cv.remove(); this.cv = null; } } }
    get tipo() { return id(this.getAttribute('tipo')); }
    get mood() { return this.getAttribute('mood') || 'idle'; }
    set mood(m) { if (m !== this.mood) this.setAttribute('mood', m); }
    clave() { const k = this.getAttribute('k'); return k ? `${k}|${this.tipo}|${Math.round(this.tam)}` : ''; }
    puede3d() { return this.isConnected && this.tam >= MIN && ok3d() && !this.hasAttribute('still'); }
    lienzo(px) { if (!this.cv) { this.cv = document.createElement('canvas'); this.appendChild(this.cv); const v = kept.get(this.clave()); if (v) v.cv = this.cv; } if (this.cv.width !== px) this.cv.width = this.cv.height = px; return this.cv; }
    apaga() { this.classList.remove('vivo'); if (this.cv) { this.cv.remove(); this.cv = null; } }
    saluda() { if (this.st) this.st.hola = performance.now(); }
    ve(x) { if (this.st) this.st.ve = [x, performance.now() + 1700]; }
    salta() { if (this.st) this.st.salto = performance.now(); }
  }
  customElements.define('nova-bot', NovaBot);
  /* en PC, el clic en un agente (o su tarjeta) lo hace saltar */
  if (!matchMedia('(pointer: coarse)').matches) document.addEventListener('pointerdown', e => { const z = e.target.closest && e.target.closest('nova-bot, .pod, .bx-ag, .crew-c'); const b = z && (z.matches('nova-bot') ? z : z.querySelector('nova-bot')); if (b && b.salta) b.salta(); }, {passive: true});
  window.NovaBots = {IDS, NAMES, id, img, html, get estado() { return state; }};
})();

/* SALA DE AGENTES · Configuración (el engrane de arriba).
   Icono de la app: por defecto la 4 (los agentes con fondo morado); la 5 es la de fondo negro. 3, 2 y 1 son los anteriores.
   La elección se guarda en este dispositivo, en tu cuenta (sala_prefs) y en la caché «sala-settings»
   para que el Service Worker sirva el manifest con el icono elegido (igual que en INKBOT). */
(function () {
  'use strict';
  const ICONS = [
    {id: '4', name: 'Morado', note: 'Predeterminado'},
    {id: '5', name: 'Negro', note: 'Blanco y negro'},
    {id: '3', name: 'Robots', note: 'Anterior'},
    {id: '2', name: 'Neón', note: 'Con aro'},
    {id: '1', name: 'Clásico', note: 'Blanco puro'},
  ];
  const KEY = 'sala-icon-v2', MSG = 'Icono aplicado. En el celular el icono de inicio cambia al reabrir la app (si no cambia, reinstálala).';
  const C = window.SalaCloud, $ = s => document.querySelector(s);
  const valid = v => ICONS.some(i => i.id === v);
  let cur = (() => { try { const v = localStorage.getItem(KEY); return valid(v) ? v : '4'; } catch { return '4'; } })();

  function apply(v) {
    const pc = !!window.__salaPC; // PC: los agentes sin fondo y grandes
    document.querySelectorAll('link[rel="icon"]').forEach(l => { l.href = pc ? `icons/pc/app${v}-${l.sizes && String(l.sizes) === '32x32' ? 32 : 192}.png?v=3` : `icons/app${v}-launch-192.png?v=3`; });
    document.querySelectorAll('link[rel="apple-touch-icon"]').forEach(l => { l.href = `icons/app${v}-${v > '3' ? 'apple-180' : 'maskable-192'}.png?v=3`; });
    const b = $('#brandIcon'); if (b) b.src = `icons/app${v}-192.png?v=3`;
  }
  function saveForSW(v) {
    if (!('caches' in window)) return Promise.resolve();
    return caches.open('sala-settings').then(c => c.put('./__app-icon-v2', new Response(v))).catch(() => {});
  }
  function refreshManifest() {
    const old = $('link[rel="manifest"]'); if (old) { const n = old.cloneNode(); n.href = (window.__salaPC ? 'manifest-pc.webmanifest' : 'manifest.webmanifest') + '?v=3&i=' + cur; old.replaceWith(n); }
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  }
  async function savePrefs(o) { try { await C.set('sala_prefs', Object.assign({}, await C.get('sala_prefs'), o, {updatedAt: Date.now()})); } catch {} } // sin pisar los demás ajustes
  function choose(v, fromCloud) {
    if (!valid(v)) return;
    const changed = v !== cur; cur = v;
    try { localStorage.setItem(KEY, v); } catch {}
    apply(v); saveForSW(v).then(() => { if (changed) refreshManifest(); });
    if (!fromCloud && C && C.user()) savePrefs({icon2: v});
    paint();
  }

  // ── Ventana de Configuración ──
  let open = false;
  function paint() {
    const box = $('#cfgSheet'); if (!box) return;
    box.querySelectorAll('.ic-opt').forEach(b => { const on = b.dataset.v === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const u = C && C.user(), a = box.querySelector('.cfg-acct');
    if (a) a.innerHTML = u
      ? `<div class="cfg-u">${u.photoURL ? `<img src="${u.photoURL}" alt="" referrerpolicy="no-referrer">` : ''}<span><b>${(u.displayName || 'Tu cuenta').replace(/</g, '&lt;')}</b><small>${(u.email || '').replace(/</g, '&lt;')}</small></span></div><button type="button" class="cfg-btn" data-c="out">Cerrar sesión</button>`
      : `<div class="cfg-u"><span><b>Sin sesión</b><small>Tus salas se guardan solo en este dispositivo.</small></span></div><button type="button" class="cfg-btn pri" data-c="in">Iniciar sesión con Google</button>`;
  }
  function show() {
    if (open) return; open = true;
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'cfgBg';
    const sh = document.createElement('div'); sh.className = 'sheet glass cfg'; sh.id = 'cfgSheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Configuración');
    sh.innerHTML = `<div class="sheet-h"><span style="flex:1"><b>Configuración</b><small>Nova Agents</small></span><button type="button" class="cfg-x" data-c="close" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="cfg-body">
        <section><h3>Icono de la app</h3>
          <div class="ic-grid">${ICONS.map(i => `<button type="button" class="ic-opt" data-v="${i.id}"><img src="icons/app${i.id}-192.png?v=3" alt="" width="72" height="72"><b>${i.name}</b><small>${i.note}</small></button>`).join('')}</div>
          <p class="cfg-msg" aria-live="polite"></p></section>
        <section><h3>IA de tus agentes</h3>
          <select class="cfg-sel" id="cfgAI" aria-label="IA de tus agentes"><option value="">Automática (recomendada)</option>${window.SalaAI.MODELS.map(m => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select>
          <p class="cfg-note">Todas son gratis. Si una falla, sigue otra sola.</p></section>
        <section><h3>Cuenta</h3><div class="cfg-acct"></div></section>
      </div>`;
    document.body.append(bg, sh); paint();
    const sel = sh.querySelector('#cfgAI'); sel.value = window.SalaAI.pick();
    sel.onchange = () => { window.SalaAI.setPick(sel.value); if (C && C.user()) savePrefs({aiModel: window.SalaAI.pick()}); };
    bg.onclick = hide;
    sh.onclick = async e => {
      const o = e.target.closest('.ic-opt'); if (o) { choose(o.dataset.v); sh.querySelector('.cfg-msg').textContent = MSG; return; }
      const c = e.target.closest('[data-c]'); if (!c) return;
      if (c.dataset.c === 'close') hide();
      else if (c.dataset.c === 'in') { try { await C.signIn(); } catch (er) { alert('No se pudo iniciar sesión: ' + (er.code || er.message)); } }
      else if (c.dataset.c === 'out') { if (confirm('¿Cerrar sesión?')) { await C.signOut(); paint(); } }
    };
    addEventListener('keydown', esc);
  }
  function esc(e) { if (e.key === 'Escape') hide(); }
  function hide() { open = false; const a = $('#cfgBg'), b = $('#cfgSheet'); if (a) a.remove(); if (b) b.remove(); removeEventListener('keydown', esc); }

  apply(cur); saveForSW(cur);
  const g = $('#cfg'); if (g) g.onclick = show;
  if (C) C.init().then(ok => { if (!ok) return; C.on(async u => { paint(); if (!u) return; try { const p = await C.get('sala_prefs'); if (p && valid(p.icon2) && p.icon2 !== cur) choose(p.icon2, true); if (p && p.aiModel != null) { window.SalaAI.setPick(p.aiModel); const s = $('#cfgAI'); if (s) s.value = window.SalaAI.pick(); } } catch {} }); });
  window.SalaAjustes = {open: show, icon: () => cur};
})();

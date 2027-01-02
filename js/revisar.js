/* NOVA AGENTS · resolver lo que espera algo de ti sin entrar a la sala: en el inicio y en «Por revisar» (#/pendientes).
   Cada sala dice qué tiene (lista), qué se ve al abrirlo (ver) y cómo se resuelve (resuelve → {msg, undo, queda, ir, vuelve}); aquí solo está la pantalla.
   lista(): [{k, t, s, img | icon, c, ac: [[acción, texto, icono], …]}]; la acción «abre» despliega la fila. Lo que no trae ac es un enlace (h).
   Nada se da por hecho hasta que el servidor contesta: si falla, la fila regresa y se dice. Todo se puede deshacer. Animación: solo transform, opacity y un recorte al abrir. */
(function () {
  'use strict';
  const NB = window.NovaBots, $$ = (s, e) => [...(e || document).querySelectorAll(s)], esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const P = {ok: 'M5 12.5l4.500 4.500L19 7.500', x: 'M6.500 6.500l11 11M17.500 6.500l-11 11', clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', share: 'M12 15V4M8 8l4-4 4 4M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13', chat: 'M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-5 4v-4H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5z', ver: 'M8 5.500v13l11-6.500z', ir: 'M5 12h14M13 6l6 6-6 6', baja: 'M6 9.500l6 6 6-6'};
  const ic = (k, n) => `<svg viewBox="0 0 24 24" width="${n || 17}" height="${n || 17}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
  const RM = matchMedia('(prefers-reduced-motion: reduce)'), movil = () => innerWidth <= 640, zz = ms => new Promise(r => setTimeout(r, ms)), EASE = 'cubic-bezier(.22,1,.3,1)';
  let X = null, abierto = '', fuera = new Set(), hechos = [], topes = {}, ocupado = new Set(), frA = 0;

  /* ───────── qué se ve ───────── */
  const grupos = () => X.grupos().map(g => ({g, L: g.L.filter(x => !fuera.has(g.k + '|' + (x.k || x.t)))})).filter(q => q.L.length), total = () => grupos().reduce((n, q) => n + q.L.length, 0);
  function plan(modo) { // las filas que tocan en este momento
    const G = grupos(); if (modo === 'todo') return G.map(q => ({g: q.g, n: q.L.length, F: q.L.slice(0, topes[q.g.k] || 12), mas: Math.max(0, q.L.length - (topes[q.g.k] || 12))}));
    if (movil()) { const ab = G.find(q => q.L.some(x => q.g.k + '|' + x.k === abierto)) || G[0]; return ab ? [{g: ab.g, n: ab.L.length, F: [ab.L.find(x => ab.g.k + '|' + x.k === abierto) || ab.L[0]], mas: 0}] : []; }
    return G.slice(0, 4).map(q => ({g: q.g, n: q.L.length, F: q.L.slice(0, G.length > 1 ? 3 : 4), mas: 0}));
  }
  function fila(g, x) {
    const key = g.k + '|' + (x.k || x.t), on = key === abierto, cara = x.img ? `<img class="pe-i" src="${esc(x.img)}" alt="" loading="lazy">` : x.icon ? `<img class="pe-i c" src="${NB.img(x.icon)}" alt="" loading="lazy">` : '';
    if (!x.ac) return `<li class="pe-f" data-k="${esc(key)}" data-flip><a class="pe-t" href="${esc(x.h)}">${cara}<span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${ic('ir', 17)}</a></li>`;
    return `<li class="pe-f ${on ? 'on' : ''}" data-k="${esc(key)}" data-flip style="--c:${x.c || 'var(--ac)'}"><button type="button" class="pe-t" data-pe="abre" aria-expanded="${on}">${cara}<span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></button><div class="pe-a">${x.ac.map(([a, t, i], n) => `<button type="button" class="pe-x ${n ? '' : 'si'}" data-pe="${a}">${ic(i, 16)}<span>${esc(t)}</span></button>`).join('')}</div>${on ? `<div class="pe-d">${g.m.ver(x.k)}</div>` : ''}</li>`;
  }
  const cab = (q, modo) => `<header class="pe-h" data-h="${q.g.k}" data-flip>${X.cara(q.g.r)}<b>${esc(q.g.r.name)}</b><i>${q.n}</i></header>`, mas = q => q.mas ? `<button type="button" class="pe-mas" data-pe="mas" data-g="${q.g.k}" data-flip>${ic('baja', 16)}Ver ${q.mas === 1 ? 'una más' : q.mas + ' más'}</button>` : '';
  const listos = () => hechos.length ? `<details class="pe-l" data-flip><summary>Lo que acabas de resolver (${hechos.length})</summary><ul>${hechos.map((h, i) => `<li><span><b>${esc(h.t)}</b><small>${esc(h.msg)}</small></span>${h.undo ? `<button type="button" class="btn sm" data-pe="regresa" data-i="${i}">Regresar</button>` : ''}</li>`).join('')}</ul></details>` : '';
  const vacio = `<div class="pe-0" data-flip>${NB.html('prisma', 110, {k: 'pe0', mood: 'happy'})}<h2>Estás al corriente</h2><p>Cuando una sala necesite algo de ti, aparece aquí.</p></div>`;
  function html(modo) {
    const L = plan(modo), n = total(); if (!L.length) return modo === 'todo' ? vacio + listos() : '';
    return `${modo === 'inicio' ? `<div class="sec-h pe-sec" data-flip><h2>Por revisar</h2><a href="#/pendientes">Ver ${n > 1 ? `las <span id="peN">${n}</span>` : 'todo'}</a></div>` : ''}<div class="pe-g1">${L.map(q => `<section class="pe-s" data-s="${q.g.k}">${cab(q, modo)}<ul>${q.F.map(x => fila(q.g, x)).join('')}</ul>${mas(q)}</section>`).join('')}</div>${modo === 'todo' ? listos() : ''}`;
  }

  /* ───────── que nada brinque: lo que se queda se desliza a su lugar nuevo ───────── */
  const aLaVista = r => r.bottom > -200 && r.top < innerHeight + 200;
  function desliza(hace) {
    const E = $$('.pe [data-flip], .home>.sec-s, .home>.crews'), A = new Map(E.map(e => [e, e.getBoundingClientRect()])); hace(); if (RM.matches) return;
    for (const e of $$('.pe [data-flip], .home>.sec-s, .home>.crews')) { const b = e.getBoundingClientRect(), a = A.get(e); if (!aLaVista(b) && !(a && aLaVista(a))) continue;
      if (!a) { e.animate([{opacity: 0, transform: 'translateY(16px) scale(.985)'}, {opacity: 1, transform: 'none'}], {duration: 380, easing: EASE, fill: 'backwards', delay: 60}); continue; }
      const dy = a.top - b.top, dx = a.left - b.left, dh = b.height - a.height; if (Math.abs(dy) > .5 || Math.abs(dx) > .5) e.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: 'none'}], {duration: 420, easing: EASE}); if (dh > 1 && e.classList.contains('pe-f')) e.animate([{clipPath: `inset(0 0 ${dh}px 0 round 20px)`}, {clipPath: 'inset(0 0 0 0 round 20px)'}], {duration: 420, easing: EASE}); }
  }
  const nodo = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  /* pone la pantalla al día tocando solo lo que cambió (no se reinicia un video ni se pierde lo que estás escribiendo) */
  function empata(zona) {
    const modo = zona.dataset.modo, L = plan(modo), g1 = zona.querySelector('.pe-g1'); if (!L.length || !g1 || modo === 'inicio' && movil() !== (zona.dataset.cel === '1')) { const h = html(modo); if (zona._h !== h) { zona.innerHTML = h; zona._h = h; } zona.dataset.cel = movil() ? '1' : ''; return; } zona._h = '';
    const n = zona.querySelector('#peN'); if (n) n.textContent = total(); const viejas = new Map($$('.pe-s', g1).map(s => [s.dataset.s, s]));
    for (const q of L) {
      let s = viejas.get(q.g.k); viejas.delete(q.g.k); if (!s) { g1.appendChild(nodo(`<section class="pe-s" data-s="${q.g.k}">${cab(q, modo)}<ul></ul></section>`)); s = g1.lastElementChild; } else if (g1.children[L.indexOf(q)] !== s) g1.insertBefore(s, g1.children[L.indexOf(q)] || null);
      s.querySelector('.pe-h i').textContent = q.n; const ul = s.querySelector('ul'), F = new Map([...ul.children].map(e => [e.dataset.k, e])); let p = null;
      for (const x of q.F) { const k = q.g.k + '|' + (x.k || x.t), h = fila(q.g, x); let e = F.get(k); F.delete(k); const ab = k === abierto; if (!e) e = nodo(h); else if (e._h !== h && nodo(h).outerHTML !== e.outerHTML && !ocupado.has(k) && !(ab && e.classList.contains('on') && (e.contains(document.activeElement) && /TEXTAREA/.test(document.activeElement.tagName) || [...e.querySelectorAll('video')].some(v => !v.paused)))) { const v = nodo(h), vd = v.querySelector('.pe-d'), ed = e.querySelector('.pe-d'); if (vd && ed && vd.innerHTML === ed._h) { ed._q = 1; for (const c of ['.pe-t', '.pe-a']) { const o = e.querySelector(c), w = v.querySelector(c); if (o.innerHTML !== w.innerHTML) o.innerHTML = w.innerHTML; } } else { e.className = v.className; e.replaceChildren(...v.childNodes); } } e._h = h; const d = e.querySelector('.pe-d'); if (d && !d._q) d._h = d.innerHTML; if (d) d._q = 0; if ((p ? p.nextSibling : ul.firstChild) !== e) ul.insertBefore(e, p ? p.nextSibling : ul.firstChild); p = e; }
      for (const e of F.values()) if (!ocupado.has(e.dataset.k)) e.remove(); const m = s.querySelector('.pe-mas'), hm = mas(q); if (m && m.outerHTML !== hm) m.remove(); if (hm && !s.querySelector('.pe-mas')) s.appendChild(nodo(hm));
    }
    for (const s of viejas.values()) s.remove(); const l = zona.querySelector('.pe-l'), hl = modo === 'todo' ? listos() : ''; if (l && l._h !== hl) { const ab = l.open; l.remove(); if (hl) { const w = nodo(hl); w.open = ab; w._h = hl; zona.appendChild(w); } } else if (!l && hl) { const w = nodo(hl); w._h = hl; zona.appendChild(w); }
  }
  const pinta = suave => { const Z = $$('.pe'), f = () => Z.forEach(empata); if (Z.length) suave === false ? f() : desliza(f); X.cambio(); };

  /* ───────── avisos con Deshacer ───────── */
  function avisa(t, undo) { const el = document.getElementById('toast'); el.textContent = t; if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Deshacer'; b.onclick = () => { el.classList.remove('on'); undo(); }; el.append(' ', b); } el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), undo ? 6500 : 3800); }
  async function deshaz(h) { if (!h.undo) return; const u = h.undo; h.undo = null; try { await u(); hechos = hechos.filter(q => q !== h); fuera.delete(h.key); pinta(); avisa('Regresó a tus pendientes'); } catch (e) { h.undo = u; avisa(e.message); } }

  /* ───────── resolver ───────── */
  const busca = key => { for (const g of X.grupos()) { const x = g.L.find(q => g.k + '|' + (q.k || q.t) === key); if (x) return [g, x]; } return []; };
  async function resuelve(li, b, a) {
    const key = li.dataset.k, [g, x] = busca(key); if (!g || ocupado.has(key)) return; const tx = li.querySelector('[data-pe-t]'), v = b.dataset.x != null ? b.dataset.x : a === 'resp' ? (tx ? tx.value.trim() : '') : undefined; if (a === 'resp' && !v) { tx.focus(); return avisa('Escribe la respuesta'); }
    if (b.dataset.seguro && !b.classList.contains('seguro')) { b.classList.add('seguro'); const t = b.textContent; b.textContent = 'Toca otra vez para confirmar'; setTimeout(() => { if (b.isConnected && b.classList.contains('seguro')) { b.classList.remove('seguro'); b.textContent = t; } }, 3500); return; }
    const final = !/^(prep|comp|copia|ya|cambia|hazlo)$/.test(a), malo = /^(no|suelta|omite)$/.test(a); ocupado.add(key); b.classList.add('va'); b.disabled = true;
    let p; try { p = Promise.resolve(g.m.resuelve(x.k, a, v)); } catch (e) { p = Promise.reject(e); } p.catch(() => {});
    const fin = () => { ocupado.delete(key); if (b.isConnected) { b.classList.remove('va'); b.disabled = false; } };
    if (final) { await sale(li, key, malo ? 'no' : a === 'snooze' ? 'luego' : 'ok', (x.ac.find(q => q[0] === a) || [])[1] || b.textContent.trim()); }
    let r; try { r = await p || {}; } catch (e) { fin(); fuera.delete(key); pinta(); return avisa(e.message || 'No se pudo. Intenta otra vez.'); } fin();
    if (r.ir) { fuera.delete(key); abierto = ''; if (r.msg) avisa(r.msg); return; } if (r.queda) { fuera.delete(key); pinta(); if (r.msg) avisa(r.msg, r.undo ? () => r.undo().then(() => pinta()).catch(e => avisa(e.message)) : null); return; }
    if (!final) await sale(li, key, 'ok', r.msg || 'Listo'); const h = {key, t: x.t, msg: r.msg || 'Listo', undo: r.undo}; hechos.unshift(h); hechos = hechos.slice(0, 20); if (r.vuelve) { fuera.delete(key); hechos.shift(); } else setTimeout(() => fuera.delete(key), 20000); pinta(); avisa(h.msg, r.undo ? () => deshaz(h) : null);
  }
  /* la fila se sella, se va de lado y las demás suben */
  async function sale(li, key, k, dice) {
    const foco = li.contains(document.activeElement); if (li.isConnected && !RM.matches) { li.insertAdjacentHTML('beforeend', `<div class="pe-z ${k}"><i></i><span>${ic(k === 'no' ? 'x' : k === 'luego' ? 'clock' : 'ok', 22)}${esc(dice)}</span></div>`); if (navigator.vibrate && k === 'ok') try { navigator.vibrate(12); } catch {} await zz(460); if (li.isConnected) await li.animate([{transform: 'none', opacity: 1}, {transform: `translateX(${k === 'no' ? -56 : 56}px) scale(.97)`, opacity: 0}], {duration: 220, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards'}).finished.catch(() => {}); }
    const sig = li.nextElementSibling || li.previousElementSibling; fuera.add(key); if (abierto === key) abierto = ''; desliza(() => { li.remove(); $$('.pe').forEach(empata); }); X.cambio(); if (foco && sig && sig.isConnected) { const s = sig.querySelector('.pe-t'); if (s) s.focus({preventScroll: true}); }
  }
  function abre(li) { const k = li.dataset.k; if (ocupado.has(k)) return; for (const v of $$('.pe video')) v.pause(); abierto = abierto === k ? '' : k; pinta(); const e = $$('.pe-f').find(q => q.dataset.k === abierto); if (e) { const r = e.getBoundingClientRect(), s = innerHeight - (movil() ? 100 : 24); if (r.bottom > s) scrollBy({top: Math.min(r.bottom - s, r.top - 80), behavior: RM.matches ? 'auto' : 'smooth'}); } }

  document.addEventListener('click', e => {
    const b = e.target.closest('.pe [data-pe]'); if (!b) return; const a = b.dataset.pe, li = b.closest('.pe-f'); e.preventDefault();
    if (a === 'mas') { topes[b.dataset.g] = (topes[b.dataset.g] || 12) + 20; return pinta(); } if (a === 'regresa') return deshaz(hechos[+b.dataset.i]); if (!li) return; if (a === 'abre') return abre(li); resuelve(li, b, a);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto && $$('.pe').length && !/TEXTAREA/.test((e.target || {}).tagName || '')) { abierto = ''; pinta(); } });
  addEventListener('hashchange', () => { abierto = ''; });
  /* lo más nuevo de cada sala, sin repintar si no cambió nada */
  async function fresca() { if (Date.now() - frA < 20000) return; frA = Date.now(); await Promise.all(['SalaDia', 'SalaNahual', 'SalaVortex', 'SalaExito'].map(async m => { try { if (window[m] && window[m].fresca) { await window[m].fresca(); if (!ocupado.size && $$('.pe').length) pinta(); else if (X) X.cambio(); } } catch (e) { console.warn('[revisar]', m, e.message); } })); }
  setInterval(() => { if (!document.hidden && $$('.pe').length && !ocupado.size) fresca(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden && $$('.pe').length) fresca(); }); let w = 0; addEventListener('resize', () => { clearTimeout(w); w = setTimeout(() => { if (X && $$('.pe[data-modo=inicio]').some(z => (z.dataset.cel === '1') !== movil())) pinta(false); }, 200); });

  window.SalaRevisar = {init: x => { X = x; }, html, total, fresca, pinta};
})();

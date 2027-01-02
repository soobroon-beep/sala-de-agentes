/* NOVA AGENTS · el panel de TODAS las salas: el mismo en cada una, para no aprender nada nuevo al entrar.
   Arriba el refugio (js/refugio.js) con su equipo; abajo el chat con el equipo y, a un lado, cuatro pestañas que nunca cambian:
   Entregas (lo que te dan y lo que esperan de ti) · Flujo (quién le pasó qué a quién) · Equipo · Ajustes (conexiones, horarios, memoria).
   Cada sala solo dice QUÉ va en cada pestaña (DEF aquí y en app.js); su contenido lo sigue pintando su propio archivo dentro de #pzP.
   Una sala nueva se registra con SalaPanel.define(clave, def) y ya tiene todo esto. */
(function () {
  'use strict';
  const NB = window.NovaBots, $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const P = {atras: 'M15 5l-7 7 7 7', chat: 'M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-5 4v-4H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5z', entregas: 'M4 13l2.500-8h11L20 13v5.500a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13h4.500l1.500 2.500h4l1.500-2.500H20', flujo: 'M6 4.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 15.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 6.500h6.500a3.500 3.500 0 0 1 0 7h-5a3.500 3.500 0 0 0 0 7H16', equipo: 'M9 5.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3.500 19c.6-3 2.800-4.500 5.500-4.500s4.900 1.500 5.500 4.500M16 6a3 3 0 0 1 0 5.800M17.500 14.800c1.700.6 2.700 2 3 4.200', ajustes: 'M5 7h9M18 7h1M5 12h2M11 12h8M5 17h8M17 17h2M14 5v4M7 10v4M13 15v4', enviar: 'M4 12l16-8-6 16-2.500-6.500z', grande: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', chico: 'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5', mas: 'M12 5v14M5 12h14', ver: 'M8 5.500v13l11-6.500z', flecha: 'M5 12h14M13 6l6 6-6 6', listo: 'M5 12.500l4.500 4.500L19 7.500', x: 'M6 6l12 12M18 6L6 18', lapiz: 'M4 20h4L19 9l-4-4L4 16z', reloj: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', borra: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13', tarea: 'M9 4h6v3H9zM7 5.500H5.500V20h13V5.500H17M9 13l2.200 2.200L15 11'};
  const ic = (k, s) => `<svg viewBox="0 0 24 24" width="${s || 19}" height="${s || 19}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
  const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : (d => d === 1 ? 'ayer' : `hace ${d} días`)(Math.round(m / 1440)); }, hora = t => new Date(t).toLocaleTimeString('es-MX', {hour: 'numeric', minute: '2-digit'});
  const TABS = [['chat', 'Chat'], ['entregas', 'Entregas'], ['flujo', 'Flujo'], ['equipo', 'Equipo'], ['ajustes', 'Ajustes']], movil = () => innerWidth <= 900;
  const DEF = {}; let X = null, K = '', D = null, tab = 'entregas', sub = '', S = null, firma = '', reloj = 0, a_ = '', modo = '', pidiendo = false;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  const av = (a, n, st) => `<span class="pz-av" style="--c:${a.color || '#8fa4ff'}">${NB.html(a.icon, n, {k: 'pz-' + K + '-' + a.id, still: st})}</span>`, yo = () => `<span class="pz-av yo">Tú</span>`;
  const rueda = () => $('#pz') ? (movil() ? $('#pz') : $('#pzP')) : document.scrollingElement;
  const real = () => { try { return (D && D.real && D.real()) || {}; } catch (e) { console.warn(e); return {}; } }, agente = id => D.agentes.find(a => a.id === id);

  /* ───────── abrir una sala ───────── */
  const define = (k, d) => { DEF[k] = d; };
  const grupoDe = s => { for (const t of ['entregas', 'ajustes']) if ((D.subs(t) || []).some(x => x[0] === s)) return t; return ''; };
  function abre(k, partes) {
    const d = typeof DEF[k] === 'function' ? DEF[k]() : DEF[k]; if (!d) return false; partes = partes || []; const s = (partes[0] || '').split('?')[0], otra = K !== k || !$('#pz');
    if (otra) { cierra(); K = k; D = d; modo = ''; a_ = ''; monta(); } else D = d;
    if (/^~/.test(s)) { tab = s.slice(1); sub = partes[1] || ''; if (!TABS.some(t => t[0] === tab)) tab = 'entregas'; } else { sub = s; tab = grupoDe(s) || 'entregas'; if (!s && movil()) { const u = LS('nova_tab_' + k); tab = otra ? ((D.avisos && D.avisos()) ? 'entregas' : u === 'entregas' || u === 'chat' ? u : 'chat') : tab; } }
    if (movil() && (tab === 'chat' || tab === 'entregas')) LS('nova_tab_' + k, tab);
    pinta(partes); return true;
  }
  function cierra() { clearInterval(reloj); if (S) S.destroy(); S = null; K = ''; D = null; firma = ''; document.body.classList.remove('en-sala'); }
  function monta() {
    document.body.classList.add('en-sala'); const g = LS('nova_sala_grande') === '1' && !movil(); // en el celular siempre se entra con las pestañas a la mano
    X.view.innerHTML = `<section id="pz" class="pz${g ? ' grande' : ''}" style="--c:${D.color}"><header class="pz-h"><a class="pz-b pz-at" href="#/" aria-label="Todas las salas">${ic('atras')}</a>${X.cara && X.cara(K) === 'zelda' ? '<img class="pz-zel" src="zelda/zelda-full.webp" alt="" width="50" height="50">' : av({icon: (X.cara && X.cara(K)) || D.icon, color: D.color, id: 'sala'}, 44)}<div class="pz-t"><h1>${esc(D.nombre)}</h1><small id="pzSub"></small></div><div class="pz-ac" id="pzAc"></div><button type="button" class="pz-b" data-pz="grande" aria-pressed="${g}" title="Sala grande" aria-label="Ver la sala en grande">${ic(g ? 'chico' : 'grande')}</button></header>
      <div class="pz-e" id="pzE"></div>
      <nav class="pz-tabs" id="pzT" aria-label="Partes de la sala"></nav>
      <div class="pz-c" id="pzC"><div class="pz-f" id="pzF" role="log" aria-live="polite"></div><div class="pz-in" id="pzIn"></div></div>
      <div class="pz-d"><nav class="pz-subs" id="pzS"></nav><div class="pz-p" id="pzP"></div></div></section>`;
    const e = document.createElement('div'); $('#pzE').appendChild(e); S = window.SalaRefugio.Scene(e, {id: K, agents: D.agentes, flow: D.agentes.map(a => a.id)}, {nombre: D.nombre, flechas: D.flechas, what: a => a.what, datos: a => { const r = (real().ag || {})[a.id]; return r && r.txt ? `En la última vuelta: ${r.txt.charAt(0).toLowerCase() + r.txt.slice(1)}. ${a.what || ''}` : ''; }, mensaje: habla, tarea: a => D.ficha ? D.ficha(a) : verAgente(a), sub: ''});
    composer(); charla(); if (D.alMontar) D.alMontar(S); reloj = setInterval(() => { if (!document.hidden) vivo(); }, 4000);
    const p = $('#pzP'), ro = new ResizeObserver(() => { p.classList.toggle('angosto', p.clientWidth < 760); p.classList.toggle('chico', p.clientWidth < 520); }); ro.observe(p);
  }
  /* pestañas, título, avisos: lo que cambia sin repintar el contenido */
  function marco() {
    if (!D || !$('#pz')) return; const n = (D.avisos && D.avisos()) || 0, T = $('#pzT'), base = D.base; $('#pz').dataset.tab = tab;
    const h = TABS.map(([k, t]) => `<a href="${base}/~${k}" data-pz="tab" data-k="${k}" class="t-${k}" ${tab === k ? 'aria-current="page"' : ''}>${ic(k, 20)}<span>${t}</span>${k === 'entregas' && n ? `<i>${n}</i>` : ''}</a>`).join(''); if (T._h !== h) { T.innerHTML = h; T._h = h; }
    const L = (D.subs(tab) || []), s = L.length > 1 ? L.map(([k, t, b]) => `<a href="${base}${k ? '/' + k : ''}" ${k === sub ? 'aria-current="page"' : ''}>${esc(t)}${b ? `<i>${b}</i>` : ''}</a>`).join('') : '', N = $('#pzS'); if (N._h !== s) { N.innerHTML = s; N._h = s; N.hidden = !s; const c = N.querySelector('[aria-current]'); if (c && N.scrollWidth > N.clientWidth) N.scrollLeft = c.offsetLeft - 50; }
    const q = D.linea ? D.linea() : '', u = $('#pzSub'); if (u.textContent !== q) u.textContent = q; const A = D.acciones ? D.acciones() : '', c = $('#pzAc'); if (c._h !== A) { c.innerHTML = A; c._h = A; } const at = $('.pz-at'); if (D.regresa && at) at.href = D.regresa();
  }
  function pinta(partes) { marco(); const p = $('#pzP'); if (!p) return; p.dataset.k = tab + '/' + sub; const arriba = a_ !== tab + '/' + sub; a_ = tab + '/' + sub; if (arriba) { p.scrollTop = 0; if (movil()) { const z = $('#pz'), t = $('#pzE').offsetHeight; if (z.scrollTop > t) z.scrollTop = t; } } if (tab === 'flujo') p.innerHTML = flujo(); else if (tab === 'equipo') p.innerHTML = equipo(); else if (tab === 'chat') { if (!movil()) { tab = 'entregas'; return pinta(partes); } } else if (tab === 'ajustes' && D.ajustes && !grupoDe(sub)) p.innerHTML = D.ajustes(); if (tab === 'entregas' || (tab === 'ajustes' && (grupoDe(sub) === 'ajustes' || !D.ajustes))) { const s = grupoDe(sub) === tab ? sub : ((D.subs(tab) || [])[0] || [''])[0]; if (s !== sub) { sub = s; marco(); } try { D.pinta([s].concat((partes || []).slice(1)), p); } catch (e) { console.error(e); p.innerHTML = '<div class="ent-0"><h2>Esta parte no se pudo abrir</h2><p>Lo demás de la sala sigue funcionando. Vuelve a entrar en un momento.</p></div>'; } } vivo(); if (tab === 'chat') { const f = $('#pzF'); f.scrollTop = guardados().m.length || D.feed ? 9e9 : 0; } }
  /* dónde pinta cada sala: su cuadro, false si se está viendo otra pestaña, null si no hay panel */
  const cuerpo = k => { if (K !== k || !$('#pz')) return null; return (tab === 'entregas' || tab === 'ajustes') && !(tab === 'ajustes' && D.ajustes && !grupoDe(sub)) ? $('#pzP') : false; };
  const refresca = k => { if (K !== k || !D) return; marco(); vivo(); };
  /* lo real de la sala → refugio, chat y flujo */
  function vivo() {
    if (!D || !S || !D.real) return; const d = real(), f = JSON.stringify(d); if (!S.enRonda && !(D.ocupado && D.ocupado())) S.estado(d.at ? 'ok' : '', D.nombre, d.at ? 'Última vuelta ' + ago(d.at) : d.nota || ''); if (f === firma) return; firma = f; const ag = d.ag || {};
    for (const a of D.agentes) S.real(a.id, ag[a.id] && ag[a.id].txt); const R = pasos(d); S.ultima(R.length > 1 ? {pasos: R} : null, R.length > 1 && d.at > +(LS('nova_visto_' + K) || 0)); if (d.at) LS('nova_visto_' + K, d.at); charla(); if (tab === 'flujo') $('#pzP').innerHTML = flujo(); if (tab === 'equipo') $('#pzP').innerHTML = equipo();
  }
  function pasos(d) { if (d.pasos) return d.pasos; const ag = d.ag || {}; return (D.flechas || []).filter(([de]) => ag[de] && ag[de].txt).map(([de, a]) => ({de, a: ag[de].mal ? '' : a, txt: ag[de].txt, mal: ag[de].mal})); }

  /* ───────── Flujo ───────── */
  function flujo() {
    const d = real(), R = pasos(d), viejo = !R.length, L = viejo ? (D.flechas || []).map(([de, a]) => ({de, a, txt: (agente(de) || {}).what})) : R;
    return `<div class="fj"><div class="fj-h"><div><h2>${viejo ? 'Así se pasan el trabajo' : d.vivo ? 'Lo que está pasando' : 'Lo que pasó en la última vuelta'}</h2><p>${viejo ? 'Aquí verás cada paso en cuanto trabajen.' : d.at ? ago(d.at).replace(/^h/, 'H') : ''}</p></div>${viejo || d.vivo ? '' : `<button type="button" class="btn" data-pz="recorrido">${ic('ver', 17)}Verlo en la sala</button>`}</div>
      <ol>${L.map((p, i) => { const a = agente(p.de), b = agente(p.a); if (!a) return ''; return `<li class="${p.mal ? 'mal' : viejo ? 'gris' : p.va ? 'va' : ''}" style="--c:${a.color}"><span class="fj-n">${av(a, 54)}</span><div class="fj-b"><b>${esc(a.name)}<small>${esc(a.role || '')}</small></b><p>${esc(p.txt || '')}</p>${p.mas ? `<details><summary>Leer completo</summary><div class="txt">${p.mas}</div></details>` : ''}<span class="fj-a">${p.va ? '<i class="pz-pts"><u></u><u></u><u></u></i>Trabajando' : p.mal ? 'Se detuvo aquí' : ic('flecha', 15) + (b ? `${viejo ? 'Se lo pasa' : 'Se lo pasó'} a ${esc(b.name)}` : viejo ? 'Te lo entrega a ti' : 'Te lo entregó a ti')}</span></div></li>`; }).join('')}</ol></div>`;
  }
  /* ───────── Equipo ───────── */
  function equipo() {
    const ag = real().ag || {};
    return `<div class="eq"><div class="eq-g">${D.agentes.map(a => { const r = ag[a.id]; return `<article id="eq-${esc(a.id)}" style="--c:${a.color}">${av(a, 92)}<div><h3>${esc(a.name)}</h3><small>${esc(a.role || '')}</small><p>${esc(a.what || '')}</p>${r && r.txt ? `<em class="${r.mal ? 'mal' : ''}">${esc(r.txt)}</em>` : ''}</div><footer><button type="button" class="btn sm" data-pz="hablar" data-id="${esc(a.id)}">${ic('chat', 16)}Mensaje</button>${D.ficha ? `<button type="button" class="btn sm" data-pz="ficha" data-id="${esc(a.id)}">${ic('tarea', 16)}Ver tarea</button>` : ''}${D.edita ? `<a class="btn sm" href="${D.edita(a)}">${ic('lapiz', 16)}Editar</a>` : ''}</footer></article>`; }).join('')}${D.agrega ? `<a class="eq-mas" href="${D.agrega()}">${ic('mas', 26)}<b>Agregar agente</b></a>` : ''}</div>${D.equipoMas ? D.equipoMas() : ''}</div>`;
  }
  function verAgente(a) { normal(); location.hash = D.base + '/~equipo'; setTimeout(() => { const e = document.getElementById('eq-' + a.id); if (!e) return; e.scrollIntoView({block: 'center', behavior: 'smooth'}); e.classList.remove('brilla'); void e.offsetWidth; e.classList.add('brilla'); }, 120); }

  /* ───────── Chat ───────── */
  const guardados = () => { const c = X.datos().chats = X.datos().chats || {}; return (c[K] = c[K] || {m: [], updatedAt: 0}); };
  function anota(m) { const c = guardados(); c.m.push(Object.assign({at: Date.now()}, m)); c.m = c.m.slice(-50); c.updatedAt = Date.now(); X.guarda(); }
  function burbuja(m) { if (m.de === 'tu') return `<div class="ch tu"><div class="ch-b">${m.a && agente(m.a) ? `<small>Para ${esc(agente(m.a).name)}</small>` : ''}<p>${esc(m.t).replace(/\n/g, '<br>')}</p></div></div>`; const a = agente(m.de) || {name: D.nombre, icon: D.icon, color: D.color, id: 'sala'}; return `<div class="ch" style="--c:${a.color}">${av(a, 38, 1)}<div class="ch-b"><small><b>${esc(a.name)}</b>${hora(m.at)}</small><div class="ch-t">${X.md(m.t)}</div>${m.ir ? `<a class="btn sm" href="${esc(m.ir[0])}">${esc(m.ir[1])}</a>` : ''}</div></div>`; }
  function charla() {
    const F = $('#pzF'); if (!F || !D) return; const d = real(), ag = d.ag || {}, abajo = F.scrollHeight - F.scrollTop - F.clientHeight < 90, M = guardados().m, hechos = D.agentes.filter(a => ag[a.id] && ag[a.id].txt), n = (D.avisos && D.avisos()) || 0;
    const parte = !D.feed && hechos.length ? `<section class="ch-v"><header><b>Última vuelta</b><small>${ago(d.at)}</small></header><ul>${hechos.map(a => `<li style="--c:${a.color}">${av(a, 30, 1)}<span><b>${esc(a.name)}</b>${esc(ag[a.id].txt)}</span></li>`).join('')}</ul>${n ? `<a class="btn pri sm" href="${D.base}/~entregas">Ver ${n === 1 ? 'lo que te espera' : `las ${n} cosas que te esperan`}</a>` : ''}</section>` : '';
    const sesion = D.feed ? D.feed() : null, B = M.map(m => [m.at, burbuja(m)]); if (sesion && sesion.html) B.push([sesion.at, `<section class="ch-s">${sesion.html}</section>`]); B.sort((x, y) => x[0] - y[0]);
    const h = `${!B.length && !parte ? `<div class="ch-0">${D.agentes.slice(0, 3).map(a => av(a, 72)).join('')}<h2>${esc(D.saludo || 'Habla con tu equipo')}</h2><p>${esc(d.nota && !D.feed ? d.nota : D.invita || 'Pregúntales algo o pídeles un trabajo.')}</p></div>` : ''}${parte}${B.map(b => b[1]).join('')}${pidiendo ? `<div class="ch" style="--c:${(agente(pidiendo) || {}).color}">${av(agente(pidiendo) || D, 38, 1)}<div class="ch-b"><i class="pz-pts"><u></u><u></u><u></u></i></div></div>` : ''}`; if (F._h === h) return; F._h = h; F.innerHTML = h; F.scrollTop = !B.length && !pidiendo ? 0 : abajo || pidiendo ? 9e9 : F.scrollTop;
  }
  /* la caja de escribir: platicar con alguien o encargar un trabajo (lo que cada sala sabe hacer) */
  const encargos = () => (D.encargos && D.encargos()) || [], cual = () => encargos().find(e => e.k === modo);
  function composer(txt) {
    const I = $('#pzIn'); if (!I) return; const t = txt != null ? txt : ($('#pzTx') || {}).value || '', E = encargos(), e = cual(), a = agente(I._a || '');
    I.innerHTML = `${E.length ? `<div class="in-m" role="group" aria-label="Qué quieres hacer"><button type="button" data-pz="modo" data-k="" aria-pressed="${!e}">Platicar</button>${E.map(x => `<button type="button" data-pz="modo" data-k="${x.k}" aria-pressed="${e === x}">${esc(x.t)}</button>`).join('')}</div>` : ''}<form id="pzFo">${!e && a ? `<button type="button" class="in-a" data-pz="quien" data-id="" style="--c:${a.color}" aria-label="Quitar a ${esc(a.name)}">${av(a, 26, 1)}${esc(a.name)}${ic('x', 13)}</button>` : !e ? `<button type="button" class="in-at" data-pz="lista" aria-label="Elegir con quién hablar" title="Elegir con quién hablar">@</button>` : ''}<textarea id="pzTx" rows="1" maxlength="2000" enterkeyhint="send" placeholder="${esc(e ? e.ph : a ? `Escríbele a ${a.name}…` : 'Escribe al equipo…')}" aria-label="${esc(e ? e.t : 'Mensaje para el equipo')}">${esc(t)}</textarea><button class="in-e" type="submit" aria-label="Enviar">${ic('enviar', 20)}</button></form><div class="in-l" id="pzL" hidden>${D.agentes.map(x => `<button type="button" data-pz="quien" data-id="${esc(x.id)}" style="--c:${x.color}">${av(x, 34, 1)}<span><b>${esc(x.name)}</b><small>${esc(x.role || '')}</small></span></button>`).join('')}</div>`; alto();
  }
  const alto = () => { const t = $('#pzTx'); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(132, t.scrollHeight) + 'px'; };
  const normal = () => { const z = $('#pz'); if (z && z.classList.contains('grande')) $('[data-pz=grande]').click(); };
  function habla(a) { normal(); if (movil() && tab !== 'chat') location.hash = D.base + '/~chat'; const P_ = $('#pz'); modo = ''; $('#pzIn')._a = a ? a.id : ''; setTimeout(() => { composer(); const t = $('#pzTx'); if (t) t.focus({preventScroll: movil()}); }, movil() && P_.dataset.tab !== 'chat' ? 80 : 0); }
  function elegido(t) {
    const q = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), lim = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), nom = D.agentes.find(a => new RegExp('(^|[^a-z])@?' + lim(a.name).replace(/[^a-z0-9 ]/g, '') + '([^a-z]|$)').test(q)); if (nom) return nom;
    const w = q.split(/[^a-z0-9]+/).filter(x => x.length > 3), P_ = D.agentes.map(a => { const s = lim(a.role + ' ' + a.what); return [w.reduce((n, x) => n + (s.includes(x.slice(0, Math.max(4, x.length - 2))) ? 1 : 0), 0), a]; }).sort((x, y) => y[0] - x[0])[0]; if (P_[0]) return P_[1]; const u = guardados().m.filter(m => m.de !== 'tu').pop(); return (u && agente(u.de)) || D.agentes[D.agentes.length - 1];
  }
  async function manda(t) {
    const e = cual(), k = K, d = D; if (e) { anota({de: 'tu', t}); charla(); composer(''); try { const r = await e.fn(t); if (k === K && r) { anota(Object.assign({de: e.a || d.agentes[0].id}, typeof r === 'string' ? {t: r} : r)); charla(); } } catch (x) { if (k === K) { anota({de: e.a || d.agentes[0].id, t: 'No se pudo: ' + x.message}); charla(); } } return; }
    if (pidiendo) return; const a = agente($('#pzIn')._a) || elegido(t), ag = real().ag || {}; anota({de: 'tu', t, a: $('#pzIn')._a || ''}); pidiendo = a.id; charla(); composer(''); S.habla(a.id, null); const hist = guardados().m.slice(-9).map(m => ({role: m.de === 'tu' ? 'user' : 'assistant', content: m.de === 'tu' ? m.t : `${(agente(m.de) || {}).name || 'Equipo'}: ${m.t}`}));
    const hechos = d.agentes.filter(x => ag[x.id] && ag[x.id].txt).map(x => `${x.name} (${x.role}): ${ag[x.id].txt}`).join('. '), mas = d.contexto ? d.contexto() : '', sis = `Eres ${a.name}, ${a.role || 'agente'} de la sala «${d.nombre}» de Nova Agents, la app personal de Víctor. Tu trabajo: ${a.what || a.role}. Equipo: ${d.agentes.map(x => `${x.name}, ${x.role}`).join('; ')}. ${hechos ? `Lo que pasó en la última vuelta (${ago(real().at)}): ${hechos}. ` : ''}${mas ? mas + ' ' : ''}Contesta en español, natural, claro y breve (máximo 5 frases), sin repetir tu nombre al inicio. En este chat solo platicas: no puedes ejecutar, publicar, mandar ni cambiar nada desde aquí. Si te piden una acción, dilo y explica en qué pestaña se hace (Entregas para revisar y aprobar, Ajustes para conexiones y horarios${encargos().length ? `, o arriba de esta caja en «${encargos().map(x => x.t).join('» o «')}»` : ''}). Nunca inventes datos, cifras ni resultados: si no lo sabes, dilo.`;
    let r = ''; try { r = String((await window.SalaAI.chat([{role: 'system', content: sis}].concat(hist), {agent: a})).text || '').replace(new RegExp('^\\s*' + a.name + '\\s*:\\s*', 'i'), '').trim(); } catch {} pidiendo = false; if (k !== K) return; anota({de: a.id, t: r || 'Ahorita no pude contestarte: la IA gratis está ocupada. Intenta otra vez en un minuto.'}); charla(); S.habla(a.id, r);
  }

  /* ───────── toques ───────── */
  document.addEventListener('click', e => {
    const L = $('#pzL'); if (L && !L.hidden && !e.target.closest('#pzL, [data-pz="lista"]')) L.hidden = true; const b = e.target.closest('[data-pz]'); if (!b || !D) return; const k = b.dataset.pz;
    if (k === 'tab') { e.preventDefault(); const t = b.dataset.k, h = D.base + (t === 'entregas' || (t === 'ajustes' && !D.ajustes) ? '' : '/~' + t), s = (D.subs(t) || [])[0]; const x = t === 'entregas' || t === 'ajustes' ? D.base + (s && s[0] ? '/' + s[0] : t === 'ajustes' ? '/~ajustes' : movil() ? '/~entregas' : '') : h; if (location.hash === x) pinta(); else location.hash = x; }
    else if (k === 'grande') { const z = $('#pz'), g = z.classList.toggle('grande'); if (!movil()) LS('nova_sala_grande', g ? '1' : '0'); b.innerHTML = ic(g ? 'chico' : 'grande'); b.setAttribute('aria-pressed', g); setTimeout(() => S && S.encuadra(), 60); }
    else if (k === 'recorrido') { if (movil()) $('#pz').scrollTop = 0; const R = pasos(real()); S.ultima({pasos: R}, true); }
    else if (k === 'hablar') habla(agente(b.dataset.id)); else if (k === 'ficha') D.ficha(agente(b.dataset.id));
    else if (k === 'modo') { modo = b.dataset.k; composer(); $('#pzTx').focus(); } else if (k === 'lista') { const l = $('#pzL'); l.hidden = !l.hidden; } else if (k === 'quien') { $('#pzIn')._a = b.dataset.id; composer(); $('#pzTx').focus(); }
    else if (k === 'limpia') { if (!confirm('¿Borrar lo que has platicado en esta sala?')) return; const c = guardados(); c.m = []; c.updatedAt = Date.now(); X.guarda(); charla(); }
  });
  document.addEventListener('submit', e => { if (e.target.id !== 'pzFo') return; e.preventDefault(); const t = $('#pzTx').value.trim(); if (t && D) manda(t); });
  document.addEventListener('input', e => { if (e.target.id === 'pzTx') { alto(); if (/(^|\s)@$/.test(e.target.value)) { $('#pzL').hidden = false; e.target.value = e.target.value.slice(0, -1); } } });
  document.addEventListener('keydown', e => { if (e.target.id === 'pzTx' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
  document.addEventListener('focusin', e => { if (movil() && $('#pz')) $('#pz').classList.toggle('escribe', e.target.id === 'pzTx'); }); document.addEventListener('focusout', e => { if (e.target.id === 'pzTx' && $('#pz')) setTimeout(() => { if (document.activeElement !== $('#pzTx') && $('#pz')) $('#pz').classList.remove('escribe'); }, 120); });

  window.SalaPanel = {rueda, init: x => { X = x; }, define, tiene: k => !!DEF[k], def: k => typeof DEF[k] === 'function' ? DEF[k]() : DEF[k], abre, cierra, cuerpo, refresca, charla: k => { if (!k || k === K) charla(); }, tab: t => { const b = $(`#pzT [data-k="${t}"]`); if (b) b.click(); }, pinta: () => D && pinta([sub]), composer, get clave() { return K; }, get escena() { return S; }, get en() { return tab; }, ic, ago};
})();

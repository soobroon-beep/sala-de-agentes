/* SALA DE AGENTES · «Agentes del Éxito» — tu equipo de redes (Instagram y TikTok).
   Tú solo subes material cada 2-3 días y das Sí / No. Lo demás lo hacen solos, 24/7, en el servidor:
   Kai (Estratega) · Rex (Editor, con el motor de Reels de INKBOT) · Luna (Revisión) · Max (Publicador) · Vera (Analista)
   · Tito (Tendencias) · Sofi (Recepcionista de Instagram: junta idea, zona, tamaño y referencias; nunca da precios, fechas ni ubicación).
   Documentos: users/<tú>/data/exito (lo escribe esta pantalla) · exito_srv y exito_dm (solo el servidor).
   Tus fotos y videos van a TU Google Drive (carpeta «Agentes del Éxito», compartida solo con el servidor de la Sala). */
(function () {
  'use strict';
  /* Funciona en la Sala y también DENTRO DE INKBOT («Taller de Éxito»): InkBot define window.SalaExitoEnv con su propia
     conexión a tu cuenta (cloud), cómo sacar el token (auth), la dirección de los íconos (base) y su propio estilo. */
  const ENV = window.SalaExitoEnv || {};
  const C = ENV.cloud || window.SalaCloud, W = 'https://sala-exito.soobroon.workers.dev', TZ = 'America/Mexico_City', BASE = ENV.base || '';
  const fbAuth = () => (ENV.auth ? ENV.auth() : window.firebase.auth());
  const fbNS = () => ENV.firebase || window.firebase;
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const toast = m => { const t = document.createElement('div'); t.className = 'ex-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); };
  const when = t => t ? new Date(t).toLocaleString('es-MX', {timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : '—';
  const ago = t => { if (!t) return '—'; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
  const hk = s => esc(String(s || '').replace(/\*/g, ''));

  const TEAM = [ // g: v = equipo de videos (en orden de trabajo), c = equipo de clientes, a = aprendizaje
    {id: 'kai', g: 'v', name: 'Kai', role: 'Guionista', icon: 'cohete', color: '#E8B64A', what: 'Escribe el gancho, los textos, la voz y el caption con fórmula viral'},
    {id: 'lia', g: 'v', name: 'Lía', role: 'Correctora', icon: 'luna', color: '#a78bfa', what: 'Revisa ortografía, acentos y signos de todo el texto'},
    {id: 'vira', g: 'v', name: 'Vira', role: 'Jueza viral', icon: 'vortice', color: '#ff4d8d', what: 'Califica los primeros 3-5 segundos; si no engancha, se lo regresa a Kai'},
    {id: 'ciro', g: 'v', name: 'Ciro', role: 'Cinematógrafo', icon: 'astronauta', color: '#38bdf8', what: 'Elige el formato y el ritmo según tu material y lo que te ha funcionado'},
    {id: 'nico', g: 'v', name: 'Nico', role: 'Variedad', icon: 'pulpo', color: '#e879f9', what: 'Rota el tipo de gancho y las frases para que no todos se sientan iguales'},
    {id: 'rex', g: 'v', name: 'Rex', role: 'Editor', icon: 'robot', color: '#CC0000', what: 'Edita con el motor de INKBOT usando todos tus clips'},
    {id: 'melo', g: 'v', name: 'Melo', role: 'Audio', icon: 'ovni', color: '#22d3ee', what: 'Voz narrada + música al ritmo, al volumen que pide Instagram'},
    {id: 'remi', g: 'v', name: 'Remi', role: 'Ritmo', icon: 'cometa', color: '#facc15', what: 'Revisa duración, ritmo de cortes y retención del video terminado'},
    {id: 'pia', g: 'v', name: 'Pía', role: 'Portadista', icon: 'estrella', color: '#f59e0b', what: 'Busca la mejor toma del video para la portada; si ninguna sirve, diseña una portada llamativa estilo INKBOT con el gancho enorme'},
    {id: 'tago', g: 'v', name: 'Tago', role: 'Hashtags', icon: 'pulpo', color: '#84cc16', what: 'Hashtags de Orizaba/Veracruz, de tu estilo y los que ya te dieron alcance'},
    {id: 'olmo', g: 'v', name: 'Olmo', role: 'Supervisor', icon: 'astronauta', color: '#94a3b8', what: 'Revisa el trabajo de todos (portada, caption, video, audio) antes de que te llegue y antes de publicar; sin portada no sale'},
    {id: 'dani', g: 'v', name: 'Dani', role: 'Horarios', icon: 'luna', color: '#c084fc', what: 'Elige la mejor hora de cada día: cuándo se conectan tus seguidores y a qué hora te ha ido mejor'},
    {id: 'max', g: 'v', name: 'Max', role: 'Publicador', icon: 'satelite', color: '#548fff', what: 'Publica a su hora con su portada y deja listo TikTok'},
    {id: 'vera', g: 'a', name: 'Vera', role: 'Analista', icon: 'planeta', color: '#fb923c', what: 'Mide cada publicación y le enseña al equipo qué funcionó y qué no'},
    {id: 'tito', g: 'a', name: 'Tito', role: 'Tendencias', icon: 'cometa', color: '#20bf9f', what: 'Tendencias del tatuaje en general, de todos los estilos'},
    {id: 'vigia', g: 'a', name: 'Vigía', role: 'Guardia 24/7', icon: 'satelite', color: '#ef4444', what: 'Cada 10 min revisa que el equipo siga despierto; si se duerme, te avisa y publica él lo que ya tocaba'},
    {id: 'sofi', g: 'c', name: 'Sofi', role: 'Recepcionista', icon: 'alien', color: '#00A86B', what: 'Contesta Instagram y junta la info para cotizar'}
  ];
  const AG = Object.fromEntries(TEAM.map(a => [a.name, a]));
  const av = (a, n) => `<span class="av" style="--c:${a.color};width:${n}px;height:${n}px"><img src="${BASE}icons/bots/${a.icon}.png" alt=""></span>`;
  const STAGE = {nuevo: ['Nuevo', ''], recopilando: ['Sofi le pregunta', 'run'], por_cotizar: ['🖋️ Te toca cotizar', 'tu'], cotizado: ['Cotizado', ''], espera_deposito: ['Esperando depósito', 'run'],
    por_confirmar: ['💸 Dice que depositó', 'tu'], agendando: ['Agendando fecha', 'tu'], agendado: ['📅 Agendado', 'ok'], manual: ['Lo llevas tú', ''], no_cliente: ['Otro tema (Sofi no contesta)', 'mute']};
  const ST = {nuevo: ['En fila', ''], editando: ['Editando…', 'run'], revisar: ['Para revisar', 'tu'], aprobado: ['Programado', 'ok'], publicando: ['Publicando…', 'run'], publicado: ['Publicado', 'ok'], descartado: ['Descartado', 'mute'], error: ['Con error', 'bad']};

  let hello = 0, sub2 = '', D = {items: [], cfg: {}, projects: [], dec: {}}, SRV = {items: {}}, DM = {}, INFO = null, loaded = 0, timer = null, view = null, sub = '', upl = null, drive = {tok: '', exp: 0};
  const srvOf = id => (SRV.items || {})[id] || {status: 'nuevo'};
  const projs = () => D.projects.filter(p => !p.deleted);
  const projById = id => D.projects.find(p => p.id === id);
  const legacy = id => D.items.find(i => i.id === id);
  const dec = id => Object.assign({}, legacy(id) ? {ok: legacy(id).ok} : {}, D.dec[id] || {});
  const setDec = (id, o) => { D.dec[id] = Object.assign(D.dec[id] || {}, o); };
  /* todas las piezas (lo que el equipo sacó de tus proyectos), sin las que quitaste */
  const pieces = () => Object.keys(SRV.items || {}).filter(id => !dec(id).deleted && (!srvOf(id).projectId || (projById(srvOf(id).projectId) && !projById(srvOf(id).projectId).deleted))).map(id => ({id, s: srvOf(id), d: dec(id), p: projById(srvOf(id).projectId)}));
  const isProg = x => x.s.status === 'aprobado' || x.s.status === 'publicando' || (x.s.status === 'revisar' && x.d.ok === true && !x.d.deleted);
  const EMOJIS = ['🐉', '🐟', '🌸', '👹', '🐯', '🌊', '🦊', '⛩️', '🗡️', '🐍', '🦅', '💀', '🌙', '🔥', '🎴', '📸'];

  async function load(force) {
    if (!C || !C.user()) return;
    if (!force && Date.now() - loaded < 20e3) return; loaded = Date.now(); const at0 = D.at;
    const [a, s, d] = await Promise.all([C.get('exito'), C.get('exito_srv'), C.get('exito_dm')]).catch(() => [null, null, null]);
    try { if (a && a.s && D.at === at0) D = Object.assign({items: [], cfg: {}, projects: [], dec: {}}, JSON.parse(a.s)); } catch {} /* si guardaste algo mientras cargaba, lo tuyo es lo más nuevo */ D.projects = D.projects || []; D.dec = D.dec || {};
    try { if (s && s.s) SRV = Object.assign({items: {}}, JSON.parse(s.s)); } catch {}
    DM = d || {};
    if (!hello) { hello = 1; fbAuth().currentUser.getIdToken().then(t => fetch(W + '/hello', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t})})).catch(() => {}); }
    if (!INFO) fetch(W + '/info').then(r => r.json()).then(j => { INFO = j; if (view && sub === 'ajustes') paint(); }).catch(() => { INFO = {ok: false}; });
  }
  async function save() { D.at = Date.now(); await C.set('exito', {s: JSON.stringify(D), at: Date.now()}); }
  const convs = () => Object.keys(DM).filter(k => /^c_/.test(k) && DM[k] && DM[k].id).map(k => DM[k]).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  /* ───────── Google Drive (tu cuenta, permiso solo para lo que crea la Sala) ───────── */
  /* El permiso de Drive dura ~1 hora: se guarda en este celular para no pedir la ventana de Google cada vez
     (ni cuando la app se recarga sola). Si la ventana no regresa en 90 s, avisa en vez de quedarse «Subiendo…». */
  const DKEY = () => 'exito-drive-' + ((C.user() || {}).uid || '');
  const hasDrive = () => { if (!(drive.tok && drive.exp > Date.now() + 6e4)) { try { const s = JSON.parse(localStorage.getItem(DKEY()) || 'null'); if (s && s.tok && s.exp > Date.now() + 6e4) drive = s; } catch {} } return !!(drive.tok && drive.exp > Date.now() + 6e4); };
  async function driveToken() {
    if (hasDrive()) return drive.tok;
    const fb = fbNS(), p = new fb.auth.GoogleAuthProvider(); p.addScope('https://www.googleapis.com/auth/drive.file'); p.setCustomParameters({login_hint: (C.user() || {}).email || ''});
    let r;
    try { r = await Promise.race([fbAuth().currentUser.reauthenticateWithPopup(p), new Promise((_, ko) => setTimeout(() => ko({code: 'timeout'}), 90e3))]); }
    catch (e) {
      const c = String(e && e.code || '');
      throw new Error(/blocked/.test(c) ? 'El celular bloqueó la ventana de Google. Toca «🔑 Dar permiso de Drive» y vuelve a intentar.'
        : /closed|cancel/.test(c) ? 'Cerraste la ventana de Google antes de dar permiso. Toca «🔑 Dar permiso de Drive».'
        : /mismatch/.test(c) ? 'Elegiste otra cuenta de Google. Usa la misma con la que entraste (' + ((C.user() || {}).email || '') + ').'
        : c === 'timeout' ? 'La ventana de Google no respondió. Toca «🔑 Dar permiso de Drive» y elige tu cuenta.'
        : (e && e.message) || 'Google no dio permiso para Drive');
    }
    const t = r && r.credential && r.credential.accessToken; if (!t) throw new Error('Google no dio permiso para Drive');
    drive = {tok: t, exp: Date.now() + 55 * 6e4}; try { localStorage.setItem(DKEY(), JSON.stringify(drive)); } catch {} return t;
  }
  const dropDrive = () => { drive = {tok: '', exp: 0}; try { localStorage.removeItem(DKEY()); } catch {} };
  async function gd(url, opt) { const t = await driveToken(); const r = await fetch(url, Object.assign({}, opt, {headers: Object.assign({authorization: 'Bearer ' + t}, (opt || {}).headers || {})})); const j = await r.json().catch(() => ({})); if (r.status === 401) dropDrive(); if (!r.ok) throw new Error('Drive: ' + ((j.error && j.error.message) || r.status)); return j; }
  async function folder() {
    if (D.cfg.folderId) { try { const f = await gd(`https://www.googleapis.com/drive/v3/files/${D.cfg.folderId}?fields=id,trashed`); if (!f.trashed) return f.id; } catch {} }
    const f = await gd('https://www.googleapis.com/drive/v3/files?fields=id', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({name: 'Agentes del Éxito (Sala)', mimeType: 'application/vnd.google-apps.folder', description: 'Material que subes en la Sala de agentes para tus redes. El servidor de la Sala lo lee para editar y publicar.'})});
    D.cfg.folderId = f.id; await save(); return f.id;
  }
  async function shareFolder(id) {
    if (D.cfg.sharedWith && D.cfg.sharedWith === (INFO && INFO.sa)) return;
    if (!INFO || !INFO.sa) INFO = await (await fetch(W + '/info')).json();
    await gd(`https://www.googleapis.com/drive/v3/files/${id}/permissions?sendNotificationEmail=false&fields=id`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({role: 'reader', type: 'user', emailAddress: INFO.sa})});
    D.cfg.sharedWith = INFO.sa; await save();
  }
  /* Subida por pedazos de 8 MB que se reanuda sola: si bloqueas el celular, se va la señal o sales de la app,
     al volver sigue desde el último pedazo (no empieza de cero). La sesión de subida de Drive dura una semana. */
  const CHUNK = 8 * 1048576;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const awake = () => new Promise(r => { if (!document.hidden && navigator.onLine !== false) return r(); const f = () => { if (!document.hidden && navigator.onLine !== false) { document.removeEventListener('visibilitychange', f); removeEventListener('online', f); r(); } }; document.addEventListener('visibilitychange', f); addEventListener('online', f); });
  function xput(loc, headers, body, onp) {
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest(); x.open('PUT', loc); Object.keys(headers).forEach(k => x.setRequestHeader(k, headers[k]));
      if (onp) x.upload.onprogress = e => e.lengthComputable && onp(e.loaded);
      x.onload = () => ok(x); x.onerror = x.ontimeout = x.onabort = () => ko(new Error('Se cortó la subida')); x.timeout = 5 * 6e4; x.send(body);
    });
  }
  const doneOf = x => { try { const j = JSON.parse(x.responseText); if (j.id) return j.id; } catch {} throw new Error('Drive sin id'); };
  const nextOf = (x, dflt) => { const h = x.getResponseHeader('range'), m = /bytes=0-(\d+)/.exec(h || ''); return m ? +m[1] + 1 : h == null ? dflt : 0; }; // sin el encabezado: lo último confirmado
  async function putFile(f, parent, onp) {
    const file = f.file, size = file.size;
    if (!f.loc) {
      const t = await driveToken();
      const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {method: 'POST', headers: {authorization: 'Bearer ' + t, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': file.type || 'application/octet-stream', 'x-upload-content-length': String(size)}, body: JSON.stringify({name: file.name, parents: [parent]})});
      if (r.status === 401) { dropDrive(); throw new Error('Se venció el permiso de Drive. Toca «🔑 Dar permiso de Drive».'); }
      if (!r.ok) throw new Error('Drive ' + r.status);
      f.loc = r.headers.get('location'); f.off = 0; if (!f.loc) throw new Error('Drive no abrió la subida');
    }
    let fails = 0;
    while (true) {
      try {
        await awake();
        if (f.chk) { // ¿hasta dónde llegó? (después de un corte)
          const x = await xput(f.loc, {'content-range': 'bytes */' + size}, null);
          if (x.status === 200 || x.status === 201) return doneOf(x);
          if (x.status === 404 || x.status === 410) { f.loc = ''; throw new Error('La subida caducó, la reinicio'); }
          f.off = nextOf(x, f.off || 0); f.chk = false;
        }
        const start = f.off || 0, end = Math.min(size, start + CHUNK);
        const x = await xput(f.loc, size ? {'content-range': `bytes ${start}-${end - 1}/${size}`} : {}, file.slice(start, end), n => onp((start + n) / Math.max(1, size)));
        if (x.status === 200 || x.status === 201) { onp(1); return doneOf(x); }
        if (x.status === 308) { f.off = nextOf(x, end); fails = 0; onp(f.off / Math.max(1, size)); continue; }
        if (x.status === 404 || x.status === 410) { f.loc = ''; return putFile(f, parent, onp); }
        throw new Error('Drive ' + x.status);
      } catch (e) {
        if (!f.loc) return putFile(f, parent, onp);
        if (++fails > 40) throw e;
        f.chk = true; const msg = document.hidden ? '⏸️ En pausa: sigue sola cuando vuelvas a abrir la app' : '📶 Se cortó la señal… reintentando'; if (upl) upl.note = msg; if (f.onNote) f.onNote(msg); paintUp();
        await sleep(Math.min(30e3, 1500 * fails));
      }
    }
  }

  /* ───────── pantallas ───────── */
  const GROUPS = [
    {k: 'equipo', n: 'Equipo', i: '👥', tabs: [['', 'Cómo funciona']]},
    {k: 'videos', n: 'Videos', i: '🎬', tabs: [['proyectos', 'Proyectos'], ['revisar', 'Revisar'], ['semana', 'Programado'], ['analista', 'Resultados']]},
    {k: 'clientes', n: 'Clientes', i: '💬', tabs: [['clientes', 'Pláticas'], ['ajustes', 'Ajustes']]}
  ];
  const NAV_CSS = `<style>
    .ex .ex-seg{display:flex;gap:4px;padding:4px;margin:6px 0 12px;border-radius:16px;background:rgba(127,127,127,.14);border:1px solid rgba(127,127,127,.22)}
    .ex .ex-seg a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 4px 8px;border-radius:12px;text-decoration:none;color:inherit;opacity:.72;font:600 13.5px/1.1 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:.2px;position:relative;transition:background .2s,opacity .2s}
    .ex .ex-seg a span{font-size:20px;line-height:1}
    .ex .ex-seg a.on{opacity:1;color:#fff;background:linear-gradient(135deg,#E8B64A,#CC0000);box-shadow:0 4px 14px rgba(204,0,0,.28)}
    .inkx .ex .ex-seg a.on,.inkx .ex-seg a.on{background:#7C3AED;box-shadow:3px 3px 0 #000;border:2px solid #000}
    .ex .ex-seg a i{position:absolute;top:4px;right:10px;font-style:normal;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#ff3b30;color:#fff;font-size:11px;line-height:18px;text-align:center}
    .ex .ex-sub{display:flex;gap:14px;justify-content:space-between;overflow-x:auto;margin:0 2px 14px;border-bottom:1px solid rgba(127,127,127,.25);scrollbar-width:none}.ex .ex-sub::-webkit-scrollbar{display:none}
    .ex .ex-sub a{flex:none;padding:8px 2px 10px;text-decoration:none;color:inherit;opacity:.65;font:600 13.5px/1 system-ui,-apple-system,'Segoe UI',sans-serif;border-bottom:3px solid transparent;margin-bottom:-1px}
    .ex .ex-sub a.on{opacity:1;border-bottom-color:#E8B64A}.inkx .ex-sub a.on{border-bottom-color:#7C3AED}
    .ex .ex-sub a i{font-style:normal;margin-left:5px;padding:1px 6px;border-radius:9px;background:#ff3b30;color:#fff;font-size:11px}
  </style>`;
  function shell(body) {
    const nRev = pieces().filter(x => x.s.status === 'revisar' && x.d.ok == null).length, nCli = convs().filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu').length, nProg = pieces().filter(isProg).length;
    const g = GROUPS.find(x => x.tabs.some(t => t[0] === (sub === 'subir' ? 'proyectos' : sub))) || GROUPS[0];
    const badge = k => k === 'revisar' && nRev ? ` <i>${nRev}</i>` : k === 'semana' && nProg ? ` <i>${nProg}</i>` : k === 'clientes' && nCli ? ` <i>${nCli}</i>` : '';
    const gBadge = x => x.k === 'videos' && nRev ? ` <i>${nRev}</i>` : x.k === 'clientes' && nCli ? ` <i>${nCli}</i>` : '';
    return `<section class="ex"><div class="room-bar"><a class="ib" href="${ENV.home || '#/'}" aria-label="Volver">‹</a><div><h1>${ENV.title || 'Agentes del Éxito'}</h1><small>Tu equipo de Instagram y TikTok · ${D.cfg.on === false ? 'en pausa' : 'trabajando 24/7'}</small></div></div>
      ${NAV_CSS}<nav class="ex-seg">${GROUPS.map(x => `<a href="#/exito${x.tabs[0][0] ? '/' + x.tabs[0][0] : ''}" class="${x === g ? 'on' : ''}"><span>${x.i}</span>${x.n}${gBadge(x)}</a>`).join('')}</nav>
      ${g.tabs.length > 1 ? `<nav class="ex-sub">${g.tabs.map(([k, n]) => `<a href="#/exito${k ? '/' + k : ''}" class="${sub === k || (k === 'proyectos' && sub === 'subir') ? 'on' : ''}">${n}${badge(k)}</a>`).join('')}</nav>` : ''}${body}</section>`;
  }
  function needLogin() { return `<p class="empty glass">Inicia sesión con tu cuenta de Google para usar a tus Agentes del Éxito. <a href="#" data-a="exLogin">Iniciar sesión</a></p>`; }

  function checklist() {
    const c = D.cfg, ig = (INFO && INFO.ig && INFO.ig.connected) || (SRV.ig && SRV.ig.connected), push = ENV.noPush ? INFO && INFO.push > 0 : pushOk();
    const rows = [[ig, 'Instagram conectado', 'ajustes'], [!!c.deposit, 'Datos de depósito para Sofi', 'ajustes'], [push, ENV.noPush ? 'Avisos activados (en la Sala de agentes)' : 'Avisos en este celular', 'ajustes'], [projs().length > 0, 'Tu primer proyecto con material', 'proyectos']];
    if (rows.every(r => r[0])) return '';
    return `<div class="ex-card glass ex-check"><b>Para que todo quede listo</b>${rows.map(([ok, t, k]) => `<a href="#/exito/${k}" class="${ok ? 'ok' : ''}">${ok ? '✅' : '⬜'} ${t}</a>`).join('')}</div>`;
  }
  function vEquipo() {
    const ps = pieces(), pub = ps.filter(x => x.s.status === 'publicado'), next = ps.filter(isProg).sort((a, b) => a.s.when - b.s.when)[0];
    const wk = weekCount(), cs = convs(), tu = cs.filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu');
    const agc = a => `<div class="ex-ag glass" style="--c:${a.color}">${av(a, 40)}<div><b>${a.name} · ${a.role}</b><small>${a.what}</small></div></div>`;
    const chip = a => `<div class="ex-chipag">${av(a, 46)}<b>${a.name}</b><small>${a.role}</small></div>`;
    const flowCss = `<style>.ex .ex-flow2{display:flex;flex-wrap:wrap;gap:6px 4px;align-items:flex-start;margin:4px 0 6px}.ex .ex-chipag{width:64px;display:flex;flex-direction:column;align-items:center;text-align:center}.ex .ex-chipag b{font-size:12.5px;margin-top:3px}.ex .ex-chipag small{font-size:10.5px;opacity:.65;line-height:1.15}.ex .ex-arr{opacity:.35;margin-top:14px;font-size:13px}.ex .ex-sec{padding:12px 12px 10px;margin:10px 0}.ex .ex-sec h3{margin:0 0 8px;font-size:15px}</style>`;
    const flow = list => list.map((a, i) => chip(a) + (i < list.length - 1 ? '<span class="ex-arr">›</span>' : '')).join('');
    return `${flowCss}${checklist()}
      <div class="ex-grid">
        <a class="ex-kpi glass" href="#/exito/semana"><small>Esta semana</small><b>${wk.reel}/3 Reels · ${wk.post}/2 posts</b><span>${next ? 'Siguiente: ' + when(next.s.when) : 'Nada programado'}</span></a>
        <a class="ex-kpi glass ${tu.length ? 'hot' : ''}" href="#/exito/clientes"><small>Clientes</small><b>${tu.length ? tu.length + ' te esperan' : cs.length + ' pláticas'}</b><span>${tu.length ? 'Cotizar o confirmar depósito' : 'Sofi contesta por ti'}</span></a>
        <a class="ex-kpi glass" href="#/exito/analista"><small>Publicado</small><b>${pub.length}</b><span>${SRV.report ? 'Informe de Vera ' + ago(SRV.report.at) : 'Vera audita cada semana'}</span></a>
      </div>
      <a class="btn pri wide" href="#/exito/proyectos">📁 Mis proyectos · subir material</a>
      <div class="ex-sec glass"><h3>🎬 Así se hace cada video</h3><div class="ex-flow2">${flow(TEAM.filter(a => a.g === 'v'))}</div></div>
      <div class="ex-sec glass"><h3>📊 Aprenden cada semana</h3><div class="ex-flow2">${TEAM.filter(a => a.g === 'a').map(chip).join('')}</div><h3 style="margin-top:10px">💬 Atiende a tus clientes</h3><div class="ex-flow2">${TEAM.filter(a => a.g === 'c').map(chip).join('')}</div></div>
      <details class="ex-cap"><summary>¿Qué hace cada agente?</summary><div class="ex-team">${TEAM.map(agc).join('')}</div></details>
      <p class="foot">Última vuelta del equipo: ${ago(SRV.at)} · trabaja solo, aunque cierres la app.</p>`;
  }
  function weekCount() {
    const now = Date.now(), d = new Date(new Date().toLocaleString('en-US', {timeZone: TZ})), mon = now - ((d.getDay() + 6) % 7) * 864e5 - (d.getHours() * 3600 + d.getMinutes() * 60) * 1e3, end = mon + 7 * 864e5, c = {reel: 0, post: 0};
    pieces().forEach(x => { const s = x.s; if ((isProg(x) || s.status === 'publicado') && s.when >= mon && s.when < end && s.plan) c[s.plan.kind === 'reel' ? 'reel' : 'post']++; });
    return c;
  }

  /* ───────── Proyectos ───────── */
  function vProyectos() {
    const ps = projs().sort((a, b) => (b.at || 0) - (a.at || 0));
    return `<div class="ex-card glass"><h3>➕ Nuevo proyecto</h3><p class="muted small">Un proyecto por tatuaje, cliente o tema (ej. «Pescoin», «Manga japonesa»). El material de cada uno nunca se revuelve con otro.</p>
      <input class="in" data-a="exPName" placeholder="Nombre del proyecto"><textarea class="in" rows="2" data-a="exPAbout" placeholder="¿De qué trata? (opcional) Ej. Koi en antebrazo, 2 sesiones, el cliente es de Córdoba"></textarea>
      <button class="btn pri wide" data-a="exPNew">Crear proyecto</button></div>
      ${ps.length ? `<div class="ex-projs">${ps.map(p => { const pc = pieces().filter(x => x.s.projectId === p.id), rev = pc.filter(x => x.s.status === 'revisar' && x.d.ok == null).length, pub = pc.filter(x => x.s.status === 'publicado').length, wk = pc.filter(x => ['nuevo', 'editando'].includes(x.s.status)).length;
        return `<a class="ex-proj glass" href="#/exito/proyectos/${p.id}"><span class="ex-pe">${p.emoji || '📁'}</span><div><b>${esc(p.name)}</b><small>${(p.files || []).filter(f => !f.deleted).length} archivo(s) · ${pc.length} pieza(s)${rev ? ` · <em>${rev} por revisar</em>` : ''}${wk ? ' · editando…' : ''}${pub ? ` · ${pub} publicada(s)` : ''}</small></div><span>›</span></a>`; }).join('')}</div>` : '<p class="empty glass">Todavía no tienes proyectos. Crea el primero arriba.</p>'}`;
  }
  function upStatus(u) {
    const n = u.files.length, d = u.files.filter(f => f.done).length;
    if (u.err && !u.busy) return `⚠ ${esc(u.err)}`;
    if (!u.busy) return d === n ? `✅ Listo: ${n} archivo(s) en tu Drive. Si quieres, escribe qué es cada uno (tienes 10 min antes de que el equipo empiece).` : `${n - d} archivo(s) por subir.`;
    const bytes = u.files.reduce((a, f) => a + f.file.size, 0) || 1, up = u.files.reduce((a, f) => a + f.file.size * (f.done ? 1 : f.p || 0), 0);
    return `⬆️ Subiendo ${Math.min(n, d + 1)} de ${n} · <b>${Math.floor(up / bytes * 100)}%</b><br><small class="muted">${u.note ? esc(u.note) : 'Puedes salir de la app o bloquear el celular: si Android la pausa, sigue sola desde donde se quedó al volver a abrirla.'}</small>`;
  }
  function paintUp() { if (!upl) return; const el = $('.ex-upst'); if (el) el.innerHTML = upStatus(upl); upl.files.forEach((f, i) => { const b = $(`.ex-bar i[data-bi="${i}"]`); if (b) b.style.width = Math.round((f.done ? 1 : f.p || 0) * 100) + '%'; }); }
  function vProyecto(id) {
    const p = projById(id); if (!p || p.deleted) return '<p class="empty glass">Ese proyecto ya no existe. <a href="#/exito/proyectos">Ver proyectos</a></p>';
    const u = upl && upl.pid === id ? upl : {files: [], pid: id}, files = (p.files || []).filter(f => !f.deleted), pc = pieces().filter(x => x.s.projectId === id);
    return `<div class="ex-card glass"><div class="ex-ph"><button class="ex-pe big" data-a="exPEmoji" data-id="${id}" title="Cambiar ícono">${p.emoji || '📁'}</button><div><h3>${esc(p.name)}</h3><small class="muted">${files.length} archivo(s) en tu Drive · ${pc.length} pieza(s)</small></div></div>
      <textarea class="in" rows="2" data-pa="${id}" placeholder="¿De qué trata este proyecto? (ayuda mucho al equipo)">${esc(p.about || '')}</textarea></div>
      <div class="ex-card glass"><h3>⬆️ Subir material a «${esc(p.name)}»</h3><p class="muted small">Videos del proceso y fotos del resultado, en orden: el primero abre el video y el último es el resultado. Puedes subir más cuando quieras.</p><p class="muted small">🔥 Truco: si viste un Reel viral que te gustó, guárdalo (o haz grabación de pantalla) y súbelo aquí marcándolo como «viral de otra cuenta»: Rex copia su ritmo de cortes con tus clips.</p>
      <button class="btn wide ex-pick" data-a="exPick" data-pid="${id}">📁 Elegir fotos y videos</button>
      ${u.files.length ? `<div class="ex-upst ex-alert glass" style="margin-top:10px">${upStatus(u)}</div>
        ${!u.busy && u.files.some(f => !f.done) ? `<button class="btn pri wide" data-a="exSend" data-pid="${id}">${hasDrive() ? '🚀 Subir ' : '🔑 Dar permiso de Drive y subir '}${u.files.filter(f => !f.done).length} archivo(s)</button>` : ''}` : ''}
      <div class="ex-files">${u.files.map((f, i) => `<div class="ex-file glass"><div class="ex-th">${/^video/.test(f.file.type) ? `<video src="${f.url}#t=0.5" muted playsinline preload="metadata"></video>` : `<img src="${f.url}" alt="">`}<span>${f.done ? '✅' : i + 1}</span></div>
        <div class="ex-fi"><small>${esc(f.file.name)} · ${(f.file.size / 1048576).toFixed(1)} MB${f.done ? ' · subido' : ''}</small><input class="in" data-a="exNote" data-i="${i}" placeholder="¿Qué es? (opcional) ej. plantilla, sombras, resultado…" value="${esc(f.note || '')}">${/^video/.test(f.file.type) ? `<label class="ex-refck"><input type="checkbox" data-a="exRefCk" data-i="${i}" ${f.ref ? 'checked' : ''}> 🔥 Es un Reel viral de otra cuenta: no se publica, solo copiamos su ritmo de cortes</label>` : ''}<div class="ex-bar"><i data-bi="${i}" style="width:${Math.round((f.done ? 1 : f.p || 0) * 100)}%"></i></div></div>
        <button class="ib" data-a="exRm" data-i="${i}" aria-label="Quitar">✕</button></div>`).join('')}</div>
      ${u.files.length && !u.busy && u.files.every(f => f.done) ? `<button class="btn wide" data-a="exClr">✓ Listo</button>` : ''}</div>
      ${u.busy ? '' : makingCard(p)}
      <div class="ex-acts"><button class="btn" data-a="exMore" data-id="${id}" ${!files.length ? 'disabled' : ''}>✨ Crear más contenido de este proyecto</button></div>
      <h3 class="ex-h">Contenido de este proyecto</h3>${pc.length ? pc.sort((a, b) => (b.s.created || 0) - (a.s.created || 0)).map(x => pieceCard(x.id, true)).join('') : '<p class="empty glass">Aún no hay piezas. Sube material y en unos 20–40 minutos el equipo arma Reels y publicaciones.</p>'}
      ${files.length ? `<details class="ex-cap"><summary>Material subido (${files.length})</summary><ul class="ex-mat">${files.map(f => `<li>${f.ref ? '🔥 <b>Viral de referencia</b> ·' : /^video/.test(f.type) ? '🎬' : '🖼️'} ${esc(f.name)}${f.note ? ' — ' + esc(f.note) : ''}</li>`).join('')}</ul></details>` : ''}
      <button class="btn sm ghost" data-a="exPDel" data-id="${id}">🗑️ Borrar proyecto</button>`;
  }

  function mediaHTML(s) {
    const m = s.media || []; if (!m.length) return '';
    if (m[0].type === 'video' && m.length === 1) return `<video class="ex-vid" src="${esc(m[0].url)}" poster="${esc(m[0].cover || m[0].thumb || '')}" controls playsinline preload="none"></video>`;
    return `<div class="ex-car">${m.map(x => x.type === 'video' ? `<video src="${esc(x.url)}" controls playsinline preload="none"></video>` : `<img src="${esc(x.url)}" alt="" loading="lazy">`).join('')}</div>`;
  }
  function pieceCard(id, full) {
    const s = srvOf(id), d = dec(id), st = s.status === 'revisar' && d.ok === true ? ST.aprobado : ST[s.status] || [s.status, ''], p = s.plan, pr = projById(s.projectId), kindTxt = p ? (p.kind === 'reel' ? '🎬 Reel' : (s.media || []).length > 1 ? '🖼️ Carrusel' : '🖼️ Publicación') : s.kind === 'reel' ? '🎬 Reel' : '🖼️ Publicación';
    return `<article class="ex-piece glass" data-id="${id}"><header><span class="pill ${st[1]}">${st[0]}</span><small>${kindTxt}${pr && sub !== 'proyectos' ? ' · ' + (pr.emoji || '📁') + ' ' + esc(pr.name) : ''} · ${s.when && ['revisar', 'aprobado'].includes(s.status) ? '📅 ' + when(s.when) : s.ig ? 'Publicado ' + when(s.ig.at) : ago(s.created)}</small></header>
      ${p ? `<h3>${hk(p.hook)}</h3>` : `<h3 class="muted">${esc(s.idea || s.about || 'Pieza nueva')}</h3>`}
      ${(d.redoAt && d.redoAt !== s.redoDone) || (s.redoDone && ['nuevo', 'editando'].includes(s.status)) ? `<div class="ex-redoing"><span class="ex-spin"></span><div><b>${s.status === 'editando' ? '🎬 Rex está rehaciendo tu video…' : '✏️ Rehaciendo con tus cambios…'}</b><small>Kai reescribe el guion, la voz y los textos; Rex vuelve a editar con todos tus clips. Regresa en 10–15 min: te llega una notificación cuando esté listo.</small></div></div>` : s.status === 'editando' ? '<p class="muted">Rex está editando…</p>' : s.status === 'nuevo' ? '<p class="muted">En fila: el equipo la toma en su siguiente vuelta (cada hora).</p>' : ''}
      ${s.err && s.status === 'error' ? `<p class="bad">⚠ ${esc(s.err)}</p><button class="btn sm" data-a="exRetry" data-id="${id}">🔁 Reintentar ahora</button>` : ''}
      ${full ? mediaHTML(s) : ''}
      ${full && p && p.kind === 'reel' && ['revisar', 'aprobado', 'publicando'].includes(s.status) ? coverBox(id, s, d) : ''}
      ${p && full && p.trail && p.trail.length ? `<details class="ex-cap"><summary>🤝 Cómo lo hizo el equipo</summary><ul class="ex-trail">${p.trail.map(t => `<li>${AG[t.a] ? av(AG[t.a], 22) : ''}<b>${esc(t.a)}</b> ${esc(t.t)}</li>`).join('')}</ul></details>` : ''}
      ${p && full && ['revisar', 'aprobado'].includes(s.status) ? `<details class="ex-cap"><summary>✏️ Editar título o descripción</summary>
        <label class="small muted">Título del video (el texto grande del inicio). Si lo cambias, Rex rehace el video (~15 min) y se queda programado.</label><input class="in" data-e="hook" data-id="${id}" value="${esc(String(d.hookTxt || p.hook || '').replace(/\*/g, ''))}">
        <label class="small muted">Descripción (caption)</label><textarea class="in" rows="5" data-e="cap" data-id="${id}">${esc(d.caption || p.caption)}</textarea>
        <label class="small muted">Hashtags</label><textarea class="in" rows="2" data-e="tags" data-id="${id}">${esc(d.tags || (p.hashtags || []).join(' '))}</textarea>
        <button class="btn pri wide" data-a="exEditSave" data-id="${id}">💾 Guardar cambios</button></details>` : ''}
      ${p && full ? `<details class="ex-cap"><summary>Caption y hashtags</summary><pre>${esc(p.caption)}\n\n${esc(p.hashtags.join(' '))}</pre><button class="btn sm" data-a="exCopy" data-id="${id}">Copiar</button></details>
        <p class="muted small">${p.why ? '💡 ' + esc(p.why) + ' · ' : ''}${p.audio ? '🎵 ' + esc(p.audio) : ''}${s.engine ? ' · ✂️ ' + esc(s.engine) : ''}</p>` : ''}
      ${full && s.status === 'revisar' && d.ok == null && !(d.redoAt && d.redoAt !== s.redoDone) ? `<div class="ex-acts"><button class="btn pri" data-a="exOk" data-id="${id}">✅ Sí, programar</button><button class="btn" data-a="exNo" data-id="${id}">❌ No</button></div>
        <div class="ex-edit"><textarea class="in" rows="2" placeholder="Pídele cambios a Rex y Kai: «gancho más corto», «empieza con el resultado», «más dinámico», «otro caption»…" data-r="${id}"></textarea>
        <div class="ex-chips">${['Gancho más fuerte', 'Empieza con el resultado', 'Más dinámico', 'Más corto', 'Otro caption', 'Habla de Orizaba'].map(c => `<button class="chip" data-a="exChip" data-id="${id}" data-t="${c}">${c}</button>`).join('')}</div>
        <button class="btn wide" data-a="exRedo" data-id="${id}">✏️ Rehacer con estos cambios</button></div>` : ''}
      ${full && (s.status === 'aprobado' || (s.status === 'revisar' && d.ok === true)) ? `<div class="ex-acts"><button class="btn sm" data-a="exNow" data-id="${id}">🚀 Publicar en la próxima vuelta</button><label class="btn sm">📅 Cambiar día<input type="datetime-local" data-a="exWhen" data-id="${id}" hidden></label><button class="btn sm ghost" data-a="exNo" data-id="${id}">Cancelar</button></div>` : ''}
      ${full && s.media && s.media[0] && s.media[0].type === 'video' && (s.media || []).length === 1 && ['revisar', 'aprobado', 'publicado'].includes(s.status) ? `<button class="btn wide ex-tt" data-a="exTikTok" data-id="${id}">🎵 Abrir en TikTok (queda en borrador, solo le das publicar)</button><button class="btn sm ghost" data-a="exTTdone" data-id="${id}">${d.tt ? '✅ Ya está en TikTok' : 'Marcar: ya lo subí a TikTok'}</button>` : ''}
      ${s.ig && s.ig.permalink ? `<a class="btn sm ghost" href="${esc(s.ig.permalink)}" target="_blank" rel="noopener">Ver en Instagram ↗</a>` : ''}
      ${full && s.metrics ? `<div class="ex-met">${metRow(s.metrics)}</div>` : ''}
      ${full && ['nuevo', 'error', 'descartado', 'publicado'].includes(s.status) ? `<button class="btn sm ghost" data-a="exDel" data-id="${id}">Quitar de la lista</button>` : ''}</article>`;
  }
  /* Portada (Pía): verla, aceptarla o pedir cambio ANTES de publicar */
  function coverBox(id, s, d) {
    const m = (s.media || [])[0] || {}, pend = d.covAt && d.covAt !== s.covDone, okd = d.covOk && d.covOk === m.cover;
    return `<div class="ex-cover glass" style="display:flex;gap:12px;align-items:flex-start;margin:10px 0;padding:10px;border-radius:14px">
      ${m.cover ? `<a href="${esc(m.cover)}" target="_blank" rel="noopener" style="flex:0 0 38%"><img src="${esc(m.cover)}" alt="Portada" loading="lazy" style="width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:10px;display:block"></a>` : `<div style="flex:0 0 38%;aspect-ratio:9/16;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.06)">🖼️</div>`}
      <div style="flex:1;min-width:0"><b>🖼️ Portada de Pía</b>
        ${pend ? `<div class="ex-redoing"><span class="ex-spin"></span><div><b>Pía está rehaciendo la portada…</b><small>Sale en la próxima vuelta (~10 min). El video no se toca.</small></div></div>`
        : `<p class="muted small">${m.cover ? (okd ? '✅ Aceptada. Así sale en Instagram.' : 'Así se va a ver en tu perfil y en el feed.') : 'Todavía no tiene portada: Pía la hace en la próxima vuelta (sin portada no se publica).'}</p>
        ${m.cover && !okd ? `<button class="btn sm pri" data-a="exCovOk" data-id="${id}">✅ Me gusta la portada</button>` : ''}
        <div class="ex-chips" style="margin-top:6px"><button class="chip" data-a="exCov" data-id="${id}" data-m="otra">📸 Otra toma</button><button class="chip" data-a="exCov" data-id="${id}" data-m="foto">🖼️ Con foto del tatuaje</button><button class="chip" data-a="exCov" data-id="${id}" data-m="disenada">🔥 Diseñada llamativa</button></div>
        <input class="in" data-cv="${id}" placeholder="Texto de la portada (opcional), ej. «Salchicha *punk*»" value="${esc(d.covTxt || '')}" style="margin-top:6px">
        <textarea class="in" rows="2" data-cn="${id}" placeholder="¿Qué le cambio? ej. «que se vea más el tatuaje», «letras más chicas», «sin el texto MÍRALO»" style="margin-top:6px">${esc(d.covNote || '')}</textarea>
        <button class="btn sm wide" data-a="exCov" data-id="${id}" data-m="">✏️ Rehacer portada con esto</button>`}</div></div>`;
  }
  const metRow = m => [['views', '▶️'], ['reach', '👥'], ['likes', '❤️'], ['comments', '💬'], ['shares', '↗️'], ['saved', '🔖']].filter(([k]) => m[k] != null).map(([k, e]) => `<span>${e} ${Number(m[k]).toLocaleString('es-MX')}</span>`).join('');
  function vRevisar() {
    const ps = pieces(), rev = ps.filter(x => x.s.status === 'revisar' && x.d.ok == null), work = ps.filter(x => ['nuevo', 'editando', 'error'].includes(x.s.status));
    return `${rev.length ? rev.map(x => pieceCard(x.id, true)).join('') : '<p class="empty glass">Nada para revisar ahorita. Cuando Rex termine algo, te llega aviso.</p>'}
      ${work.length ? `<h3 class="ex-h">En proceso</h3>${work.map(x => pieceCard(x.id, true)).join('')}` : ''}`;
  }
  function vSemana() {
    const ps = pieces(), prog = ps.filter(isProg).sort((a, b) => (a.s.when || 0) - (b.s.when || 0)), pub = ps.filter(x => x.s.status === 'publicado').sort((a, b) => b.s.ig.at - a.s.ig.at), wk = weekCount();
    const big = t => t ? new Date(t).toLocaleString('es-MX', {timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long'}) : 'Fecha por asignar', hr = t => t ? new Date(t).toLocaleTimeString('es-MX', {timeZone: TZ, hour: 'numeric', minute: '2-digit'}) : '';
    const kind = x => x.s.plan && x.s.plan.kind === 'reel' ? '🎬 Reel' : (x.s.media || []).length > 1 ? '🖼️ Carrusel' : '🖼️ Publicación';
    const row = x => { const th = (x.s.media || [])[0], img = th ? (th.thumb || (th.type === 'image' ? th.url : '')) : '';
      return `<div class="ex-row glass" role="button" data-a="exGo" data-id="${x.id}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="ex-ph">🎬</span>'}<div><b>${big(x.s.when)}${x.s.when ? ' · ' + hr(x.s.when) : ''}</b><span>${kind(x)} · «${hk(x.s.plan && x.s.plan.hook)}»</span><small>${x.s.status === 'aprobado' ? '✅ Programado en Instagram: se publica solo a esa hora' : '✅ Aprobado: Max lo agenda en su siguiente vuelta (unos minutos)'}${x.d.tt ? ' · 🎵 ya en TikTok' : ''}</small></div></div>`; };
    const prow = x => `<a class="ex-row glass" href="${esc(x.s.ig.permalink || '#')}" target="_blank" rel="noopener">${(x.s.media || [])[0] && x.s.media[0].thumb ? `<img src="${esc(x.s.media[0].thumb)}" alt="" loading="lazy">` : '<span class="ex-ph">✅</span>'}<div><b>Publicado ${big(x.s.ig.at)} · ${hr(x.s.ig.at)}</b><span>${kind(x)} · «${hk(x.s.plan && x.s.plan.hook)}»</span>${x.s.metrics ? `<small class="ex-met">${metRow(x.s.metrics)}</small>` : '<small>Ver en Instagram ↗</small>'}</div></a>${(x.s.media || [])[0] && x.s.media[0].cover ? `<a class="btn sm ghost" href="${esc(x.s.media[0].cover)}" target="_blank" rel="noopener" download>🖼️ Portada de Pía (descárgala y en Instagram: Editar › Editar portada)</a>` : ''}`;
    return `<div class="ex-card glass"><b>Esta semana: 🎬 ${wk.reel}/3 Reels · 🖼️ ${wk.post}/2 publicaciones</b><p class="muted small">Reels lunes, miércoles y sábado · publicaciones martes y viernes · ${D.cfg.horaFija === true ? 'siempre a las ' + esc(D.cfg.hour || '19:00') + ' h' : SRV.dani && SRV.dani.hours ? 'hora de Dani: ' + ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'].map((d, i) => d + ' ' + (SRV.dani.hours[i] - 1) + ':30').join(' · ') + ' (' + esc(SRV.dani.src) + ')' : 'Dani elige la mejor hora de cada día'}. Si el equipo se duerme, el Vigía publica a tiempo. Cuando se publique te llega aviso.</p></div>
      <h3 class="ex-h">📅 Próximas publicaciones</h3>${prog.length ? prog.map(row).join('') : '<p class="empty glass">Nada programado. Aprueba algo en Revisar con «✅ Sí, programar» y aparece aquí con su día y hora.</p>'}
      <h3 class="ex-h">✅ Ya publicado</h3>${pub.slice(0, 20).map(prow).join('') || '<p class="empty glass">Todavía nada.</p>'}
      ${prog.length ? `<h3 class="ex-h">Detalles (cambiar día, publicar ya, TikTok)</h3>${prog.map(x => `<div id="exp-${x.id}">${pieceCard(x.id, true)}</div>`).join('')}` : ''}`;
  }
  function vClientes() {
    const cs = convs(), tu = cs.filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu'), rest = cs.filter(c => !tu.includes(c));
    const row = c => { const st = STAGE[c.stage] || [c.stage, ''], d = c.data || {}, last = (c.msgs || []).slice(-1)[0], paused = (D.cfg.paused || {})[c.id];
      return `<article class="ex-cli glass ${st[1]}"><header><b>${c.user ? '@' + esc(c.user) : esc(c.name || 'Cliente')}</b><span class="pill ${st[1]}">${st[0]}</span></header>
        ${d.idea || d.zona || d.tamano ? `<p>🖋️ ${esc(d.idea || '—')} · 📍 ${esc(d.zona || '—')} · 📏 ${esc(d.tamano || '—')}${d.refs ? ' · 📷 con referencias' : ''}</p>` : ''}
        ${c.price ? `<p>💰 Cotizado $${c.price}${c.deposit ? ` · depositó $${c.deposit} · resta $${c.price - c.deposit}` : ''}${c.date ? ' · 📅 ' + esc(c.date.date + (c.date.time ? ' ' + c.date.time : '')) : ''}</p>` : ''}
        ${last ? `<p class="muted small">${last.f === 'c' ? 'Cliente' : last.f === 'b' ? 'Sofi' : 'Tú'}: ${esc(String(last.t).slice(0, 140))} · ${ago(last.at)}</p>` : ''}
        ${c.err ? `<p class="bad small">⚠ ${esc(c.err)}</p>` : ''}
        <div class="ex-acts">${c.user ? `<a class="btn sm pri" href="https://ig.me/m/${encodeURIComponent(c.user)}" target="_blank" rel="noopener">Abrir chat</a>` : ''}<button class="btn sm" data-a="exPause" data-id="${esc(c.id)}">${paused ? '▶️ Que Sofi conteste' : '⏸️ Que Sofi no conteste'}</button></div></article>`; };
    return `${D.cfg.dmOn === false ? '<p class="ex-alert glass">Sofi está apagada (Ajustes).</p>' : ''}
      ${tu.length ? `<h3 class="ex-h">Te toca a ti</h3>${tu.map(row).join('')}` : ''}
      <h3 class="ex-h">Todas las pláticas</h3>${rest.length ? rest.slice(0, 60).map(row).join('') : '<p class="empty glass">Aquí salen tus clientes de Instagram cuando Sofi empiece a contestar.</p>'}
      <p class="foot">Sofi solo junta idea, zona, tamaño y referencias y dice «en un momento te cotizo». Nunca da precios, fechas, horarios ni ubicación. Cuando tú das la fecha y el cliente acepta, la cita se guarda sola en tu calendario.</p>`;
  }
  function vAnalista() {
    const r = SRV.report, t = SRV.trends, pub = pieces().filter(x => x.s.metrics).sort((a, b) => (b.s.metrics.views || b.s.metrics.reach || 0) - (a.s.metrics.views || a.s.metrics.reach || 0));
    return `<div class="ex-card glass"><div class="ex-who">${av(AG.Vera, 36)}<b>Informe de Vera</b><small>${r ? ago(r.at) : 'cada semana'}</small></div>
      ${r ? `<p>${esc(r.resumen)}</p>${r.funciono && r.funciono.length ? `<h4>✅ Funcionó</h4><ul>${r.funciono.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${r.no_funciono && r.no_funciono.length ? `<h4>❌ No funcionó</h4><ul>${r.no_funciono.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${r.siguiente && r.siguiente.length ? `<h4>💡 Para la próxima semana</h4><ul>${r.siguiente.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}` : '<p class="muted">Vera necesita al menos 2 publicaciones con resultados para su primer informe.</p>'}
      ${SRV.learn ? `<p class="muted small">🧠 Lo que el equipo ya aprendió: ${esc(SRV.learn)}</p>` : ''}</div>
      <div class="ex-card glass"><div class="ex-who">${av(AG.Tito, 36)}<b>Tendencias de Tito</b><small>${t ? ago(t.at) : ''}</small></div>${t ? `<ul>${t.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted">Busca novedades cada 3 días.</p>'}</div>
      <h3 class="ex-h">Ranking de tus publicaciones</h3>${pub.length ? pub.map(({i, s}) => `<div class="ex-rank glass"><b>${hk(s.plan.hook)}</b><small>${s.plan.kind === 'reel' ? 'Reel' : 'Post'} · ${when(s.ig.at)}</small><div class="ex-met">${metRow(s.metrics)}</div></div>`).join('') : '<p class="empty glass">Aún no hay números.</p>'}`;
  }
  function vAjustes() {
    const c = D.cfg, ig = SRV.ig || {}, inf = INFO || {}, q = new URLSearchParams((location.hash.split('?')[1] || '')), back = q.get('ig');
    return `${back ? `<p class="ex-alert glass">${back === 'ok' ? '✅ Instagram conectado' : '⚠️ No se conectó Instagram: ' + esc(back)}</p>` : ''}
      ${ENV.noPush ? '' : `      <div class="ex-card glass"><h3>🔔 Avisos en este celular</h3><p class="muted small">Te avisa cuando hay clientes por cotizar, alguien dice que depositó, algo está listo para revisar o ya se publicó. Son avisos propios de la Sala.</p>
        <button class="btn" data-a="exPush">${pushOk() ? 'Volver a activar y mandar prueba' : 'Activar avisos'}</button></div>`}
      <div class="ex-card glass"><h3>📸 Instagram</h3><p>${(inf.ig && inf.ig.connected) || ig.connected ? `Conectado como <b>@${esc((inf.ig && inf.ig.username) || ig.username || 'v.sobrontt')}</b>.` : 'Sin conectar.'} ${inf.secret === false ? '<br><span class="bad small">El servidor aún no tiene la clave secreta de la app de Instagram.</span>' : ''}</p>
        <button class="btn pri" data-a="exIG">${(inf.ig && inf.ig.connected) ? 'Volver a conectar' : 'Conectar Instagram'}</button>
        <label class="ex-row"><input type="checkbox" data-c="reelsInFeed" ${c.reelsInFeed ? 'checked' : ''}> Que los Reels también salgan en mi cuadrícula</label></div>
      <div class="ex-card glass"><h3>💬 Sofi · Recepcionista</h3>
        <label class="ex-row"><input type="checkbox" data-c="dmOn" ${c.dmOn !== false ? 'checked' : ''}> Que conteste los mensajes de Instagram</label>
        <label class="lbl">Datos para el depósito (los manda SOLO cuando el cliente ya tiene tu cotización y los pide)</label>
        <textarea class="in" rows="4" data-c="deposit" placeholder="Ej.&#10;Banco: …&#10;Titular: …&#10;Número de cuenta o tarjeta: …&#10;Concepto: tu nombre">${esc(c.deposit || '')}</textarea>
        <label class="lbl">Ejemplos de cómo te gusta que conteste (pega mensajes que te gustaron; Sofi copia ese tono)</label><textarea class="in" rows="4" data-c="ejemplos" placeholder="Ej.&#10;Hola, ¿qué tal?&#10;Primero cuéntame qué te gustaría tatuarte, la zona del cuerpo y el tamaño aproximado en centímetros.">${esc(c.ejemplos || '')}</textarea>
        <p class="muted small">Además, Sofi aprende sola de cómo les escribes tú a tus clientes.</p>
        <label class="lbl">Indicaciones extra para Sofi (opcional)</label><textarea class="in" rows="2" data-c="extra" placeholder="Ej. si preguntan por cover-ups, di que sí hago">${esc(c.extra || '')}</textarea></div>
      <div class="ex-card glass"><h3>📅 Calendario «🔥Tatuajes🔥»</h3><p class="muted small">Para guardar las citas solas, comparte ese calendario con el servidor de la Sala (permiso «Hacer cambios en eventos»):</p>
        <div class="ex-copy"><code>${esc(inf.sa || 'cargando…')}</code>${inf.sa ? `<button class="btn sm" data-a="exCopyTxt" data-t="${esc(inf.sa)}">Copiar</button>` : ''}</div>
        <label class="lbl">ID del calendario (Configuración del calendario › Integrar calendario)</label><input class="in" data-c="calendarId" value="${esc(c.calendarId || '')}" placeholder="…@group.calendar.google.com"></div>
      <div class="ex-card glass"><h3>🗓️ Publicaciones</h3><label class="ex-row"><input type="checkbox" data-c="horaFija" ${c.horaFija === true ? 'checked' : ''}> Usar siempre MI hora (si no, Dani elige la mejor hora de cada día)</label><label class="lbl">Mi hora fija</label><input class="in" type="time" data-c="hour" value="${esc(c.hour || '19:00')}">
        <label class="lbl">Duración ideal de los Reels (segundos; lo viral suele ser 15–25)</label><input class="in" type="number" min="10" max="90" data-c="reelSecs" value="${esc(c.reelSecs || 24)}">
        <label class="ex-row"><input type="checkbox" data-c="on" ${c.on !== false ? 'checked' : ''}> Equipo trabajando (apágalo para pausar todo)</label></div>
      <div class="ex-card glass"><h3>🎵 TikTok</h3><p class="muted small">Cada Reel aprobado trae el botón «Abrir en TikTok»: se abre TikTok con el video y el caption copiado; queda como borrador para que solo le des publicar.</p></div>
      <div class="ex-card glass"><h3>📁 Tu carpeta de Drive</h3><p class="muted small">${c.folderId ? `<a href="https://drive.google.com/drive/folders/${esc(c.folderId)}" target="_blank" rel="noopener">Agentes del Éxito (Sala) ↗</a> · compartida con el servidor` : 'Se crea sola la primera vez que subas material.'}</p></div>`;
  }

  function paint() {
    if (!view) return;
    if (!C || !C.user()) { view.innerHTML = shell(needLogin()); return; }
    const body = sub === 'proyectos' && sub2 ? () => vProyecto(sub2) : {'': vEquipo, subir: vProyectos, proyectos: vProyectos, revisar: vRevisar, semana: vSemana, clientes: vClientes, analista: vAnalista, ajustes: vAjustes}[sub] || vEquipo;
    const keep = false;
    view.innerHTML = shell(body()); const on = $('.ex-sub a.on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'}); 
  }
  async function render(el, parts) {
    view = el; sub = ((parts || [])[0] || '').split('?')[0]; sub2 = ((parts || [])[1] || '').split('?')[0]; paint();
    clearInterval(timer); timer = setInterval(() => { if (!location.hash.startsWith('#/exito')) return clearInterval(timer); if (upl && (upl.busy || upl.files.some(f => !f.done))) return; if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.closest('.ex')) return; load(true).then(paint); }, 60e3);
    if (C) { await C.init(); await load(); paint(); if (C.user()) pushKeep(); }
  }

  /* ───────── acciones ───────── */
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-a^="ex"]'); if (!b || !b.closest('.ex')) return; const a = b.dataset.a, id = b.dataset.id;
    try {
      if (a === 'exRm') {
        const i = +b.dataset.i, f = upl && upl.files[i]; if (!f) return;
        if (upl.busy && !f.done && upl.files.find(x => !x.done) === f) return toast('Ese archivo se está subiendo; espera a que termine');
        if (f.done && f.saved) { const r = savedRec(f); if (r) { r.deleted = Date.now(); await save(); } }
        URL.revokeObjectURL(f.url); upl.files.splice(i, 1); if (!upl.files.length && !upl.busy) upl = null; paint();
      }
      else if (a === 'exClr') { if (upl && !upl.busy) { upl.files.forEach(f => URL.revokeObjectURL(f.url)); upl = null; } paint(); }
      else if (a === 'exPick') pick(b.dataset.pid);
      else if (a === 'exSend') await send(b.dataset.pid);
      else if (a === 'exPNew') {
        const n = ($('[data-a="exPName"]').value || '').trim(); if (!n) return toast('Ponle nombre al proyecto');
        const pid = 'p' + uid(); D.projects.push({id: pid, name: n.slice(0, 60), about: ($('[data-a="exPAbout"]').value || '').trim().slice(0, 800), emoji: EMOJIS[D.projects.length % EMOJIS.length], files: [], at: Date.now()});
        await save(); location.hash = '#/exito/proyectos/' + pid;
      }
      else if (a === 'exPEmoji') { const p = projById(id), k = EMOJIS.indexOf(p.emoji); p.emoji = EMOJIS[(k + 1) % EMOJIS.length]; await save(); paint(); }
      else if (a === 'exMore') { projById(id).more = Date.now(); await save(); toast('✨ Listo: en la siguiente vuelta (máx. 1 hora) el equipo saca más contenido con ángulos nuevos.'); }
      else if (a === 'exPDel') { if (!confirm('¿Borrar este proyecto y su contenido de la Sala? (Tus archivos se quedan en tu Drive.)')) return; projById(id).deleted = Date.now(); await save(); location.hash = '#/exito/proyectos'; }
      else if (a === 'exOk') { setDec(id, {ok: true}); await save(); const w = srvOf(id).when; toast('✅ Programado' + (w ? ' para el ' + when(w) : '') + '. Lo ves en la pestaña 📅 Programado.'); paint(); }
      else if (a === 'exEditSave') {
        const v = k => { const el = $(`[data-e="${k}"][data-id="${id}"]`); return el ? el.value.trim() : ''; }, s0 = srvOf(id), p0 = s0.plan || {}, ch = {};
        const hook = v('hook'), cap = v('cap'), tags = v('tags');
        if (cap && cap !== (dec(id).caption || p0.caption)) { ch.caption = cap; ch.capAt = Date.now(); }
        if (tags && tags !== (dec(id).tags || (p0.hashtags || []).join(' '))) { ch.tags = tags; ch.capAt = Date.now(); }
        const redo = hook && hook !== String(dec(id).hookTxt || p0.hook || '').replace(/\*/g, '');
        if (redo) Object.assign(ch, {hookTxt: hook, redo: 'Usa EXACTAMENTE este título en pantalla: «' + hook + '». Lo demás igual.', redoAt: Date.now()});
        if (!Object.keys(ch).length) return toast('No cambiaste nada');
        setDec(id, ch); await save(); toast(redo ? '✏️ Guardado. Rex rehace el video con tu título (~15 min) y se queda programado.' : '💾 Guardado. Se publica con tu descripción.'); paint();
      }
      else if (a === 'exGo') { const g = document.getElementById('exp-' + id); if (g) g.scrollIntoView({behavior: 'smooth', block: 'start'}); }
      else if (a === 'exTTdone') { setDec(id, {tt: dec(id).tt ? 0 : Date.now()}); await save(); paint(); }
      else if (a === 'exNo') { if (!confirm('¿Descartar esta pieza?')) return; setDec(id, {ok: false}); await save(); paint(); }
      else if (a === 'exChip') { const t = $(`textarea[data-r="${id}"]`); t.value = (t.value ? t.value + '. ' : '') + b.dataset.t; }
      else if (a === 'exCovOk') { setDec(id, {covOk: (srvOf(id).media || [{}])[0].cover || ''}); await save(); toast('✅ Portada aceptada'); paint(); }
      else if (a === 'exCov') { const txt = ($(`input[data-cv="${id}"]`) || {}).value || '', note = ($(`textarea[data-cn="${id}"]`) || {}).value || ''; setDec(id, {covAt: Date.now(), covMode: b.dataset.m || '', covTxt: txt.trim(), covNote: note.trim(), covOk: ''}); await save(); toast('🖼️ Pía rehace la portada en la próxima vuelta (~10 min). Te aviso.'); paint(); }
      else if (a === 'exRedo') { const t = $(`textarea[data-r="${id}"]`).value.trim(); if (!t) return toast('Escribe qué le cambio'); setDec(id, {redo: t, redoAt: Date.now(), ok: null}); await save(); toast('✏️ Rehaciendo… regresa en 10–15 min, te aviso cuando esté listo.'); paint(); }
      else if (a === 'exRetry') { setDec(id, {retry: Date.now()}); await save(); toast('🔁 Listo: lo reintentan en la siguiente vuelta.'); }
      else if (a === 'exNow') { setDec(id, {now: Date.now()}); await save(); toast('🚀 Se publica en la próxima vuelta (máx. 1 hora).'); }
      else if (a === 'exDel') { setDec(id, {deleted: Date.now()}); await save(); paint(); }
      else if (a === 'exCopy') { const p = srvOf(id).plan; await navigator.clipboard.writeText(p.caption + '\n.\n' + p.hashtags.join(' ')); toast('Caption copiado'); }
      else if (a === 'exCopyTxt') { await navigator.clipboard.writeText(b.dataset.t); toast('Copiado'); }
      else if (a === 'exTikTok') await tiktok(id);
      else if (a === 'exPause') { D.cfg.paused = D.cfg.paused || {}; if (D.cfg.paused[id]) delete D.cfg.paused[id]; else D.cfg.paused[id] = Date.now(); await save(); paint(); }
      else if (a === 'exLogin') { e.preventDefault(); await C.signIn(); await load(true); paint(); }
      else if (a === 'exPush') { await pushOn(); paint(); }
      else if (a === 'exIG') { const t = await fbAuth().currentUser.getIdToken(); location.href = W + '/ig/start?t=' + encodeURIComponent(t); }
    } catch (err) { toast('⚠ ' + (err.message || err)); }
  });
  document.addEventListener('change', async e => {
    const t = e.target; if (!t.closest || !t.closest('.ex')) return;
    if ((t.dataset.a === 'exRefCk' || t.dataset.a === 'exNote') && upl) { // también se puede cambiar después de subirlo
      const f = upl.files[+t.dataset.i]; if (!f) return; if (t.dataset.a === 'exRefCk') f.ref = t.checked; else f.note = t.value;
      const r = f.done && savedRec(f); if (r) { r.note = f.note || ''; r.ref = !!f.ref; await save().then(() => toast('Guardado')).catch(err => toast('⚠ ' + err.message)); }
      return;
    }
    if (t.dataset.a === 'exWhen' && t.value) { setDec(t.dataset.id, {when: Date.parse(t.value + ':00-06:00')}); await save(); toast('📅 Fecha cambiada'); }
    else if (t.dataset.pa) { projById(t.dataset.pa).about = t.value.trim().slice(0, 800); await save(); toast('Guardado'); }
    else if (t.dataset.c) { const k = t.dataset.c; D.cfg[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value.trim(); await save().then(() => toast('Guardado')).catch(err => toast('⚠ ' + err.message)); }
  });
  document.addEventListener('input', e => { const t = e.target; if (!t.closest || !t.closest('.ex') || !upl) return; if (t.dataset.a === 'exNote') upl.files[+t.dataset.i].note = t.value; });

  /* El selector de archivos vive FUERA de la pantalla que se redibuja: si paint() lo reemplaza mientras eliges
     (proyecto recién creado, recarga de cada minuto), el navegador entrega los archivos a un input que ya no existe y se pierden. */
  let picker = null, pickPid = '';
  function pick(pid) {
    pickPid = pid;
    if (!picker) {
      picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'video/*,image/*'; picker.multiple = true; picker.hidden = true; picker.id = 'ex-picker';
      picker.addEventListener('change', () => { const fs = [...picker.files]; picker.value = ''; picked(pickPid, fs); });
      document.body.appendChild(picker);
    }
    picker.click();
  }
  function picked(pid, list) {
    if (!list.length) return;
    if (upl && upl.busy && upl.pid !== pid) return toast('Espera a que termine la subida del otro proyecto');
    if (!upl || upl.pid !== pid) upl = {files: [], pid};
    list.forEach(f => upl.files.push({file: f, note: '', url: URL.createObjectURL(f)})); upl.err = '';
    paint();
    // arranca sola: si ya hay permiso de Drive sube de una vez; si no, el botón de permiso queda a la vista
    if (upl.busy) return; if (hasDrive()) send(pid); else { const b = $('[data-a="exSend"]'); if (b) b.scrollIntoView({behavior: 'smooth', block: 'center'}); }
  }

  /* carpeta del proyecto dentro de «Agentes del Éxito (Sala)» (hereda el permiso del servidor) */
  async function projFolder(p) {
    if (p.folderId) { try { const f = await gd(`https://www.googleapis.com/drive/v3/files/${p.folderId}?fields=id,trashed`); if (!f.trashed) return f.id; } catch {} }
    const root = await folder(); await shareFolder(root);
    const f = await gd('https://www.googleapis.com/drive/v3/files?fields=id', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({name: (p.emoji || '') + ' ' + p.name, mimeType: 'application/vnd.google-apps.folder', parents: [root]})});
    p.folderId = f.id; await save(); return f.id;
  }
  const savedRec = f => { const p = upl && projById(upl.pid); return f.saved && p && (p.files || []).find(x => x.driveId === f.saved.driveId); };
  async function send(pid) {
    if (!upl || upl.pid !== pid || upl.busy || !upl.files.some(f => !f.done) || !projById(pid)) return;
    upl.busy = true; upl.err = ''; upl.note = ''; paint();
    const u = upl; let n = 0;
    try {
      const fid = await projFolder(projById(pid));
      for (let f; upl === u && (f = u.files.find(x => !x.done));) {
        f.p = f.p || 0; u.note = ''; paintUp();
        const driveId = await putFile(f, fid, x => { f.p = x; paintUp(); });
        const rec = {driveId, name: f.file.name, type: f.file.type || (/\.(mp4|mov|m4v|webm)$/i.test(f.file.name) ? 'video/mp4' : 'image/jpeg'), size: f.file.size, note: f.note || '', ref: !!f.ref, at: Date.now()};
        const p = projById(pid); if (p) { p.files = p.files || []; if (!p.files.some(x => x.driveId === driveId)) p.files.push(rec); }
        f.done = true; f.saved = rec; f.p = 1; n++;
        await save(); // se guarda uno por uno: si se corta la señal no pierdes lo ya subido
        paintUp();
      }
      u.busy = false; paint();
      const p = projById(pid), msg = 'Subido a «' + (p ? p.name : '') + '». Vamos a crear tu contenido: regresa en unos 20–40 minutos.'; doneSheet(p, n);
      if (document.hidden && n && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('✅ Material subido', {body: msg, tag: 'exito-up'})).catch(() => {});
    } catch (err) { u.busy = false; u.err = (err && err.message) || String(err); paint(); toast('⚠ ' + u.err); }
  }
  addEventListener('beforeunload', e => { if (upl && upl.busy) { e.preventDefault(); e.returnValue = ''; } });
  /* ───────── ☁️ Reels en la nube (botón «En la nube» del Creador de Reels de INKBOT) ─────────
     Los clips y los ajustes del reel van a tu Drive (carpeta «☁️ Reels en la nube», dentro de la del equipo); el servidor
     lo arma con el mismo editor de INKBOT y deja el video en exito_srv.cloud[id]. Documento: users/<tú>/data/exito → cloud[]. */
  let cloudBusy = false;
  function cloudAuth() { // se llama directo desde el toque del botón: la ventana de Google sale sin que el celular la bloquee
    const u = C.user(); if (u && hasDrive()) return Promise.resolve();
    if (u) return driveToken().then(() => {});
    const fb = fbNS(), p = new fb.auth.GoogleAuthProvider(); p.addScope('https://www.googleapis.com/auth/drive.file');
    return fbAuth().signInWithPopup(p).then(async r => {
      const t = r && r.credential && r.credential.accessToken;
      if (t && r.user) { drive = {tok: t, exp: Date.now() + 55 * 6e4}; try { localStorage.setItem('exito-drive-' + r.user.uid, JSON.stringify(drive)); } catch {} }
      for (let i = 0; i < 20 && !C.user(); i++) await new Promise(ok => setTimeout(ok, 150));
      await load(true);
    }).catch(e => { throw new Error(/popup/.test(String(e && e.code)) ? 'El celular bloqueó la ventana de Google: toca ☁️ otra vez' : (e && e.message) || 'No se pudo entrar con Google'); });
  }
  async function cloudFolder() {
    if (D.cfg.cloudFolder) { try { const f = await gd(`https://www.googleapis.com/drive/v3/files/${D.cfg.cloudFolder}?fields=id,trashed`); if (!f.trashed) return f.id; } catch {} }
    const root = await folder(); await shareFolder(root);
    const f = await gd('https://www.googleapis.com/drive/v3/files?fields=id', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({name: '☁️ Reels en la nube (INKBOT)', mimeType: 'application/vnd.google-apps.folder', parents: [root]})});
    D.cfg.cloudFolder = f.id; await save(); return f.id;
  }
  /* Subida con la app cerrada (Chrome): los clips se parten en pedazos, se abre la subida de cada uno en Drive y el teléfono los
     manda solo, aunque salgas de la app o bloquees la pantalla. Si el navegador no puede, regresa null y se sube como siempre. */
  const PART = 32 * 1048576;
  async function bgUpload(items, fid, title, onp) {
    const reg = navigator.serviceWorker && await Promise.race([navigator.serviceWorker.ready, sleep(3000)]); if (!reg || !reg.backgroundFetch) return null;
    const parts = items.flatMap((it, k) => { const n = Math.max(1, Math.ceil(it.file.size / PART)); return Array.from({length: n}, (_, i) => ({k, blob: it.file.slice(i * PART, Math.min(it.file.size, (i + 1) * PART)), name: it.name + (n > 1 ? `.p${i}` : ''), type: n > 1 ? 'application/octet-stream' : it.file.type || 'application/octet-stream'})); });
    if (parts.length > 200 || parts.some(p => !p.blob.size)) return null;
    const {ids} = await gd(`https://www.googleapis.com/drive/v3/files/generateIds?count=${parts.length}&space=drive&fields=ids`), t = await driveToken();
    let ready = 0; const open = async (p, i) => {
      const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {method: 'POST', headers: {authorization: 'Bearer ' + t, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': p.type, 'x-upload-content-length': String(p.blob.size)}, body: JSON.stringify({id: ids[i], name: p.name, parents: [fid]})});
      const loc = r.headers.get('location'); if (!r.ok || !loc) throw new Error('Drive ' + r.status); onp(.9 * ++ready / parts.length, 'Preparando la subida…'); return {loc, size: p.blob.size};
    };
    const locs = []; for (let i = 0; i < parts.length; i += 6) locs.push(...await Promise.all(parts.slice(i, i + 6).map((p, q) => open(p, i + q))));
    const o = await (await fetch(W + '/up/open', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t: await fbAuth().currentUser.getIdToken(), files: locs})})).json(); if (!o.ok) throw new Error('El servidor no abrió la subida');
    const id = 'n' + uid(), bg = await reg.backgroundFetch.fetch('reel-' + id, parts.map((p, i) => new Request(W + o.urls[i], {method: 'POST', headers: {'content-type': 'text/plain'}, body: p.blob})), {title: '☁️ Subiendo tu reel', icons: [{src: 'icon-192.png', sizes: '192x192', type: 'image/png'}], uploadTotal: parts.reduce((a, p) => a + p.blob.size, 0)});
    return {id, abort: () => bg.abort().catch(() => {}), files: items.map((it, k) => { const my = parts.map((p, i) => [p, ids[i]]).filter(x => x[0].k === k).map(x => x[1]); return {driveId: my[0], parts: my, name: it.name, type: it.file.type || '', size: it.file.size, role: it.role}; })};
  }
  async function cloudAdd(job) { await load(true); D.cloud = (D.cloud || []).filter(j => j && Date.now() - (j.at || 0) < 14 * 864e5 && !(j.deleted && Date.now() - j.deleted > 864e5)); D.cloud.push(job); await save(); }
  async function cloudReel({files, audio, snap, title, onp}) {
    if (cloudBusy) throw new Error('Ya hay un reel subiéndose a la nube'); cloudBusy = true;
    onp = onp || (() => {});
    try {
      await load(true); onp(0, 'Preparando tu carpeta en Drive…');
      const fid = await cloudFolder(), items = files.map((f, k) => ({file: f, role: 'clip', name: f.name || `clip${k + 1}`}));
      if (audio) items.push({file: audio, role: 'audio', name: audio.name || 'audio'});
      items.push({file: new File([JSON.stringify(snap)], 'ajustes.json', {type: 'application/json'}), role: 'snap', name: 'ajustes.json'});
      let bg = null; try { bg = await bgUpload(items, fid, title, onp); } catch (e) { console.warn('[Nube] sin segundo plano:', e && e.message); }
      if (bg) {
        const job = {id: bg.id, at: Date.now(), title: String(title || 'Reel').slice(0, 60), bg: true, folder: fid, files: bg.files};
        try { await cloudAdd(job); } catch (e) { bg.abort(); throw e; }
        onp(1, 'Ya puedes cerrar la app: se sube sola'); return job;
      }
      const total = items.reduce((a, x) => a + x.file.size, 0) || 1, out = []; let done = 0, note = '';
      for (const [k, it] of items.entries()) {
        const lbl = () => note || (it.role === 'clip' ? `Subiendo ${k + 1} de ${files.length}…` : 'Guardando tus ajustes…');
        const f = {file: it.file, onNote: m => { note = m; onp(done / total, m); }};
        const driveId = await putFile(f, fid, x => { note = ''; onp(Math.min(.99, (done + x * it.file.size) / total), lbl()); });
        done += it.file.size; out.push({driveId, name: it.name, type: it.file.type || '', size: it.file.size, role: it.role});
      }
      const job = {id: 'n' + uid(), at: Date.now(), title: String(title || 'Reel').slice(0, 60), files: out};
      await cloudAdd(job); onp(1, '¡Subido! El servidor ya lo tiene en fila');
      fbAuth().currentUser.getIdToken().then(t => fetch(W + '/hello', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t})})).catch(() => {});
      return job;
    } finally { cloudBusy = false; }
  }
  const cloudJob = id => (D.cloud || []).find(j => j.id === id);
  async function cloudList() { await load(true); return (D.cloud || []).filter(j => j && !j.deleted).map(j => Object.assign({}, j, {srv: ((SRV.cloud || {})[j.id]) || {status: 'nuevo'}})).sort((a, b) => b.at - a.at); }
  async function cloudDel(id) { await load(true); const j = cloudJob(id); if (j) { j.deleted = Date.now(); await save(); } }
  async function cloudRetry(id) { await load(true); const j = cloudJob(id); if (j) { j.retry = Date.now(); await save(); } }

  /* Avisos en este celular (en la Sala y en INKBOT). Las dos apps comparten sitio: si una ya está registrada se usa esa, para no
     avisarte doble. Si el servidor ya no tiene ningún celular (Google da de baja los registros viejos), se crea uno nuevo. */
  const PKEY = 'exito-push-at', pushCan = () => !ENV.noPush && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushAt = () => { try { return +localStorage.getItem(PKEY) || 0; } catch { return 0; } };
  const pushOk = () => pushCan() && Notification.permission === 'granted' && pushAt() > 0;
  async function pushReg(test) {
    const reg = await navigator.serviceWorker.ready, all = (await navigator.serviceWorker.getRegistrations()).filter(r => r !== reg && /\/(InkBot|sala-de-agentes)\/$/i.test(r.scope));
    const info = await (await fetch(W + '/info')).json(), {key} = await (await fetch(W + '/push/key')).json();
    let sub = null;
    for (const r of [reg, ...all]) { const x = await r.pushManager.getSubscription(); if (!x) continue; if (info.push === 0) await x.unsubscribe(); else if (!sub) sub = x; }
    if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4)), c => c.charCodeAt(0))});
    const t = await fbAuth().currentUser.getIdToken();
    const r = await (await fetch(W + '/push/sub', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t, sub: sub.toJSON(), test})})).json();
    if (!r.ok) throw new Error('El servidor no aceptó este celular');
    try { localStorage.setItem(PKEY, Date.now()); } catch {}
  }
  async function pushOn() {
    if (!pushCan()) throw new Error('Este navegador no permite avisos. Instala la app en tu pantalla de inicio.');
    if (await Notification.requestPermission() !== 'granted') throw new Error('No diste permiso de avisos. Actívalo en los ajustes de notificaciones del celular.');
    await pushReg(true); toast('🔔 Avisos activados: te mandé uno de prueba');
  }
  /* una vez al día renueva el registro sin molestar (solo si ya los habías activado) */
  let pushChecked = 0;
  function pushKeep() { if (pushChecked || !pushOk() || Date.now() - pushAt() < 864e5) return; pushChecked = 1; pushReg(false).catch(e => console.warn('avisos', e.message)); }

  /* ───────── «Ya se subió: regresa en un rato» ─────────
     Tiempos medidos en vueltas reales: 10 min de espera por si subes más + hasta 7 min a la siguiente vuelta + 3 a 13 min de edición. */
  const ETA = 40 * 6e4, clock = t => new Date(t).toLocaleTimeString('es-MX', {timeZone: TZ, hour: 'numeric', minute: '2-digit'});
  function making(p) {
    const used = ((SRV.proj || {})[p.id] || {}).used || [], pend = (p.files || []).filter(f => !f.deleted && !f.ref && !used.includes(f.driveId));
    const work = pieces().filter(x => x.s.projectId === p.id && !x.s.redoDone && ['nuevo', 'editando'].includes(x.s.status));
    if (!pend.length && !work.length) return null;
    const from = pend.length ? Math.max(...pend.map(f => f.at || 0)) : Math.min(...work.map(x => (x.s.created || 0) - 10 * 6e4));
    return {edit: !pend.length, at: from + ETA, late: Date.now() > from + ETA};
  }
  const bellTxt = () => pushOk() ? '🔔 Te llega una notificación cuando esté listo.' : pushCan() ? '🔕 Activa los avisos para que te llegue la notificación.' : 'Lo encuentras en la pestaña Revisar.';
  const etaTxt = m => m.late ? 'Está tardando más de lo normal, pero el equipo sigue en eso.' : m.edit ? `Debe quedar listo hacia las ${clock(m.at)} Si son varias piezas puede tardar más.` : `Regresa en unos 20–40 minutos (como a las ${clock(m.at)}). Si salen varias piezas puede tardar más.`;
  function makingCard(p) {
    const m = making(p); if (!m) return '';
    if (D.cfg.on === false) return '<p class="ex-alert glass">⏸️ Tu equipo está en pausa: actívalo en Clientes › Ajustes para que arme tu contenido.</p>';
    return `<div class="ex-redoing"><span class="ex-spin"></span><div><b>${m.edit ? '🎬 Estamos editando tu contenido…' : '🎬 Vamos a crear tu contenido'}</b><small>${etaTxt(m)}<br>${bellTxt()}</small></div></div>${!pushOk() && pushCan() ? '<button class="btn wide" data-a="exPush" style="margin-bottom:10px">🔔 Avisarme cuando esté listo</button>' : ''}`;
  }
  function doneSheet(p, n) {
    const m = p && making(p); if (!m || D.cfg.on === false) return toast('✅ Material subido');
    const old = $('#ex-done'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'ex-done'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:99995;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.7)';
    const btn = 'width:100%;padding:13px;border-radius:12px;font:600 15px system-ui,sans-serif;cursor:pointer;margin-top:10px;', ask = !pushOk() && pushCan(), main = ENV.cloud ? '#FF6A13' : 'var(--lime,#c6f135)';
    el.innerHTML = `<div style="width:100%;max-width:380px;background:#161514;color:#f4ebdd;border:1px solid rgba(255,255,255,.16);border-radius:18px;padding:22px 18px;text-align:center;font:15px/1.5 system-ui,sans-serif">
      <div style="font-size:40px;line-height:1">✅</div><h3 style="margin:10px 0 6px;font-size:20px;line-height:1.25">${n === 1 ? 'Ya se subió tu archivo' : `Ya se subieron tus ${n} archivos`}</h3>
      <p style="margin:0 0 8px">Vamos a crear tu contenido de «${esc(p.name)}». ${etaTxt(m)}</p><p style="margin:0;opacity:.8;font-size:14px" data-bell>${bellTxt()} Ya puedes cerrar la app.</p>
      ${ask ? `<button data-x="on" style="${btn}background:${main};color:#111;border:0">🔔 Avisarme cuando esté listo</button>` : ''}
      <button data-x="ok" style="${btn}${ask ? 'background:transparent;color:inherit;border:1px solid rgba(255,255,255,.25)' : `background:${main};color:#111;border:0`}">Entendido</button></div>`;
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) { if (e.target === el) el.remove(); return; }
      if (b.dataset.x === 'ok') return el.remove();
      b.disabled = true; b.textContent = 'Activando…';
      try { await pushOn(); el.remove(); paint(); } catch (err) { b.disabled = false; b.textContent = '🔔 Intentar otra vez'; $('[data-bell]', el).textContent = '⚠ ' + err.message; }
    });
    document.body.appendChild(el); $('[data-x]', el).focus();
  }
  async function tiktok(id) {
    const s = srvOf(id), p = s.plan, m = s.media[0]; toast('Preparando el video…');
    try { await navigator.clipboard.writeText(p.caption + '\n' + p.hashtags.slice(0, 6).join(' ')); } catch {}
    const blob = await (await fetch(m.url)).blob(), f = new File([blob], 'reel-v.sobrontt.mp4', {type: 'video/mp4'});
    if (navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f]}); toast('Elige TikTok › «Borradores». El caption ya está copiado.'); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); toast('Video descargado. Caption copiado.'); }
  }

  /* Tarjeta para la pantalla de inicio */
  function card() {
    const n = TEAM.slice(0, 7);
    return `<a class="card glass" href="#/exito" style="--c:#E8B64A"><div class="card-top"><div class="stack">${n.map(a => av(a, 34)).join('')}</div></div>
      <h2>Agentes del Éxito</h2><p>Tu equipo de Instagram y TikTok: edita y publica tus tatuajes, contesta a tus clientes hasta cotizar y audita qué funciona.</p>
      <div class="chips"><span class="on247">Funciona solo · 24/7</span><span>${TEAM.length} agentes</span><span>Instagram · TikTok</span></div><span class="btn pri">Entrar</span></a>`;
  }
  window.SalaExito = {team: TEAM, render, card, load, busy: () => !!(upl && upl.busy) || cloudBusy, signedIn: () => !!(C && C.user()), cloudAuth, cloudReel, cloudList, cloudDel, cloudRetry};
})();

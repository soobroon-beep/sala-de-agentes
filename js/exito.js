/* SALA DE AGENTES · «Agentes del Éxito» — tu equipo de redes (Instagram y TikTok).
   Tú solo subes material cada 2-3 días y das Sí / No. Lo demás lo hacen solos, 24/7, en el servidor:
   Kai (Estratega) · Rex (Editor, con el motor de Reels de INKBOT) · Luna (Revisión) · Max (Publicador) · Vera (Analista)
   · Tito (Tendencias) · Sofi (Recepcionista de Instagram: junta idea, zona, tamaño y referencias; nunca da precios, fechas ni ubicación).
   Documentos: users/<tú>/data/exito (lo escribe esta pantalla) · exito_srv y exito_dm (solo el servidor).
   Tus fotos y videos van a TU Google Drive (carpeta «Agentes del Éxito», compartida solo con el servidor de la Sala). */
(function () {
  'use strict';
  /* Funciona en la Sala y también DENTRO DE INKBOT («Edita y Publica», antes Taller de Éxito): InkBot define window.SalaExitoEnv con su propia
     conexión a tu cuenta (cloud), cómo sacar el token (auth), la dirección de los íconos (base) y su propio estilo. */
  const ENV = window.SalaExitoEnv || {};
  const C = ENV.cloud || window.SalaCloud, W = 'https://sala-exito.soobroon.workers.dev', TZ = 'America/Mexico_City', BASE = ENV.base || '';
  const fbAuth = () => (ENV.auth ? ENV.auth() : window.firebase.auth());
  const fbNS = () => ENV.firebase || window.firebase;
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  /* Dentro de INKBOT los emojis de la interfaz se dibujan como iconos (INKUI, ui.js de InkBot); en la Sala todo se ve como siempre.
     esc() marca los emojis que escribiste tú, tus clientes o el equipo para que esos sí se respeten. */
  const INK = !!ENV.cloud && window.INKUI, MARCA = '\uE000';
  const DIBUJO = {'👥': 'equipo', '🎬': 'video', '💬': 'chat', '📅': 'cal', '📤': 'subir', '📊': 'grafica', '➕': 'mas', '⚠': 'alerta', '✅': 'ok', '✓': 'ok', '⬆': 'subir', '📷': 'foto', '🚀': 'subir', '🔑': 'llave', '✕': 'x', '✨': 'chispa', '🗂': 'carpetas', '🔥': 'fuego', '🖼': 'foto', '↑': 'sube', '↓': 'baja', '🗑': 'borrar', '✏': 'editar', '📝': 'nota', '🎵': 'musica', '📥': 'bajar', '🤝': 'gente', '💡': 'chispa', '✂': 'cine', '🔁': 'repetir', '❌': 'x', '🕐': 'reloj', '🔔': 'campana', '🔕': 'campanano', '📸': 'ig', '📁': 'carpeta', '▶': 'play', '⏸': 'pausa', '🧠': 'cerebro', '🖋': 'editar', '💸': 'dinero', '⬜': 'circulo', '‹': 'atras', '📶': 'alerta', 'ℹ': 'info'};
  const dib = h => !INK ? h : h.replace(/<span>›<\/span>/g, `<span>${INK.ic('sig', 's')}</span>`).replace(/\uE000?(?:(\d)\uFE0F?\u20E3|(\p{Extended_Pictographic}|[‹✓✕↑↓])\uFE0F?)/gu, (m, n, e) => m[0] === MARCA ? m.slice(1) : n ? INK.sello(n) : e === '↗' ? '' : DIBUJO[e] ? INK.ic(DIBUJO[e]) : m).replaceAll(MARCA, '');
  const limpio = t => INK ? String(t).replace(/^(?:\p{Extended_Pictographic}|✓)\uFE0F?\s*/u, '').replace(/ 📅 /g, ' ') : t;
  const esc0 = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const esc = s => INK ? esc0(s).replace(/(?:\d\uFE0F?\u20E3|\p{Extended_Pictographic}|[‹✓✕↑↓])/gu, m => MARCA + m) : esc0(s);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const toast = m => { const t = document.createElement('div'); t.className = 'ex-toast'; t.textContent = limpio(m); document.body.appendChild(t); setTimeout(() => t.remove(), 3200); };
  const when = t => t ? new Date(t).toLocaleString('es-MX', {timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : '—';
  const ago = t => { if (!t) return '—'; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
  const hk = s => esc(String(s || '').replace(/\*/g, ''));

  const TEAM = [ // g: v = equipo de videos (en orden de trabajo), c = equipo de clientes, a = aprendizaje
    {id: 'kai', g: 'v', name: 'Kai', role: 'Guionista', icon: 'cometa', color: '#E8B64A', what: 'Escribe el gancho, los textos, la voz y el caption con fórmula viral'},
    {id: 'lia', g: 'v', name: 'Lía', role: 'Correctora', icon: 'prisma', color: '#a78bfa', what: 'Revisa ortografía, acentos y signos de todo el texto'},
    {id: 'vira', g: 'v', name: 'Vira', role: 'Jueza viral', icon: 'estrella', color: '#ff4d8d', what: 'Califica los primeros 3-5 segundos; si no engancha, se lo regresa a Kai'},
    {id: 'ciro', g: 'v', name: 'Ciro', role: 'Cinematógrafo', icon: 'rover', color: '#38bdf8', what: 'Elige el formato y el ritmo según tu material y lo que te ha funcionado'},
    {id: 'nico', g: 'v', name: 'Nico', role: 'Variedad', icon: 'nebulosa', color: '#e879f9', what: 'Rota el tipo de gancho y las frases para que no todos se sientan iguales'},
    {id: 'rex', g: 'v', name: 'Rex', role: 'Editor', icon: 'capsula', color: '#CC0000', what: 'Edita con el motor de INKBOT usando todos tus clips'},
    {id: 'melo', g: 'v', name: 'Melo', role: 'Audio', icon: 'mercurio', color: '#22d3ee', what: 'Voz narrada + música al ritmo, al volumen que pide Instagram'},
    {id: 'remi', g: 'v', name: 'Remi', role: 'Ritmo', icon: 'circuito', color: '#facc15', what: 'Revisa duración, ritmo de cortes y retención del video terminado'},
    {id: 'pia', g: 'v', name: 'Pía', role: 'Portadista', icon: 'cristal', color: '#f59e0b', what: 'Busca la mejor toma del video para la portada; si ninguna sirve, diseña una portada llamativa estilo INKBOT con el gancho enorme'},
    {id: 'tago', g: 'v', name: 'Tago', role: 'Hashtags', icon: 'brote', color: '#84cc16', what: 'Hashtags de Orizaba/Veracruz, de tu estilo y los que ya te dieron alcance'},
    {id: 'olmo', g: 'v', name: 'Olmo', role: 'Supervisor', icon: 'astronauta', color: '#94a3b8', what: 'Revisa el trabajo de todos (portada, caption, video, audio) antes de que te llegue y antes de publicar; sin portada no sale'},
    {id: 'dani', g: 'v', name: 'Dani', role: 'Horarios', icon: 'saturno', color: '#c084fc', what: 'Elige la mejor hora de cada día: cuándo se conectan tus seguidores y a qué hora te ha ido mejor'},
    {id: 'max', g: 'v', name: 'Max', role: 'Publicador', icon: 'nave', color: '#548fff', what: 'Publica a su hora con su portada y deja listo TikTok'},
    {id: 'vera', g: 'a', name: 'Vera', role: 'Analista', icon: 'vortice', color: '#fb923c', what: 'Mide cada publicación y le enseña al equipo qué funcionó y qué no'},
    {id: 'tito', g: 'a', name: 'Tito', role: 'Tendencias', icon: 'sol', color: '#20bf9f', what: 'Tendencias del tatuaje en general, de todos los estilos'},
    {id: 'vigia', g: 'a', name: 'Vigía', role: 'Guardia 24/7', icon: 'asteroide', color: '#ef4444', what: 'Cada 10 min revisa que el equipo siga despierto; si se duerme, te avisa y publica él lo que ya tocaba'},
    {id: 'sofi', g: 'c', name: 'Sofi', role: 'Recepcionista', icon: 'orbita', color: '#00A86B', what: 'Contesta Instagram y junta la info para cotizar'}
  ];
  const AG = Object.fromEntries(TEAM.map(a => [a.name, a]));
  const av = (a, n) => `<span class="av" style="--c:${a.color};width:${n}px;height:${n}px">${window.NovaBots ? window.NovaBots.html(a.icon, n, {k: a.id}) : `<img src="${BASE}icons/nova/${a.icon}.webp?v=2" alt="">`}</span>`;
  const STAGE = {nuevo: ['Nuevo', ''], recopilando: ['Sofi le pregunta', 'run'], por_cotizar: ['🖋️ Te toca cotizar', 'tu'], cotizado: ['Cotizado', ''], espera_deposito: ['Esperando depósito', 'run'],
    por_confirmar: ['💸 Dice que depositó', 'tu'], agendando: ['Agendando fecha', 'tu'], agendado: ['📅 Agendado', 'ok'], manual: ['Lo llevas tú', ''], no_cliente: ['Otro tema (Sofi no contesta)', 'mute']};
  const ST = {nuevo: ['En fila', ''], editando: ['Editando…', 'run'], revisar: ['Para revisar', 'tu'], aprobado: ['Programado', 'ok'], publicando: ['Publicando…', 'run'], publicado: ['Publicado', 'ok'], descartado: ['Descartado', 'mute'], error: ['Con error', 'bad']};

  let hello = 0, sub2 = '', D = {items: [], cfg: {}, projects: [], dec: {}}, SRV = {items: {}}, DM = {}, INFO = null, loaded = 0, timer = null, view = null, sub = '', upl = null, drive = {tok: '', exp: 0};
  const crudo = id => (SRV.items || {})[id] || {status: 'nuevo'};
  /* Tu Sí vale solo para el video que viste (okDe). Si después cambió, te lo vuelve a preguntar; la excepción es cuando tú mismo
     le cambiaste el título ya programado. Misma regla en server/exito.js y worker/exito.mjs. */
  const vale = (s, d) => d.ok === true && !(d.okDe && s.media && s.media[0] && d.okDe !== s.media[0].url && !((d.redoAt || 0) > (d.okAt || 0)));
  /* lo que decidiste se ve al momento, sin esperar la siguiente vuelta del servidor */
  const srvOf = id => {
    const s = crudo(id); if (!['revisar', 'aprobado'].includes(s.status)) return s;
    const d = dec(id), o = {}, e = d.ok === false ? 'descartado' : s.status === 'aprobado' && d.ok == null && (d.noAt || d.okDe) ? 'revisar' : s.status;
    if (e !== s.status) o.status = e; if (d.when && d.when !== s.whenSet) o.when = d.when; return Object.keys(o).length ? Object.assign({}, s, o) : s;
  };
  const projs = () => D.projects.filter(p => !p.deleted);
  const projById = id => D.projects.find(p => p.id === id);
  const legacy = id => D.items.find(i => i.id === id);
  const dec = id => { const d = Object.assign({}, legacy(id) ? {ok: legacy(id).ok} : {}, D.dec[id] || {}); if (d.ok === true && !vale(crudo(id), d)) d.ok = null; return d; };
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
    calienta(); if (!hello) { hello = 1; fbAuth().currentUser.getIdToken().then(t => fetch(W + '/hello', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t})})).catch(() => {}); }
    if (!INFO) fetch(W + '/info').then(r => r.json()).then(j => { INFO = j; if (view && sub === 'ajustes') suave(paint); }).catch(() => { INFO = {ok: false}; });
  }
  /* guarda una decisión; si no se pudo, la pantalla no dice que sí */
  async function decide(cambios) { const antes = JSON.stringify(D.dec); cambios(); try { await save(); } catch (e) { D.dec = JSON.parse(antes); throw e; } }
  async function save() { D.at = Date.now(); await C.set('exito', {s: JSON.stringify(D), at: Date.now()}); }
  const convs = () => Object.keys(DM).filter(k => /^c_/.test(k) && DM[k] && DM[k].id).map(k => DM[k]).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  /* ───────── Borrador: lo que escribes nunca se pierde ─────────
     Cada letra se guarda al momento en este celular y, segundo y medio después de la última, en tu cuenta. Si la app se recarga
     o Android la cierra, al volver a abrir el proyecto regresan la lista de archivos, las descripciones y la historia. */
  const BKEY = () => 'exito-borrador-' + ((C && C.user() || {}).uid || '');
  const borr = k => { try { return (JSON.parse(localStorage.getItem(BKEY()) || '{}') || {})[k]; } catch { return null; } };
  const borrSet = (k, v) => { try { const b = JSON.parse(localStorage.getItem(BKEY()) || '{}') || {}; if (v) b[k] = v; else delete b[k]; localStorage.setItem(BKEY(), JSON.stringify(b)); } catch {} };
  const falta = f => !f.done && !f.ghost; // ghost: lo describiste pero la app se cerró antes de subirlo; hay que volver a elegirlo
  const guardaLista = () => { if (upl) borrSet(upl.pid, upl.files.length ? {at: Date.now(), files: upl.files.map(f => ({n: f.file.name, s: f.file.size, t: f.file.type, note: f.note || '', ref: !!f.ref, id: f.saved ? f.saved.driveId : '', loc: f.done ? '' : f.loc || ''}))} : null); };
  /* Copia de cada archivo en este celular hasta que termina de subir. Si la app se cierra, Android ya no deja leer lo que elegiste
     de la galería; con la copia la subida sigue sola (o con «Forzar subida») sin volver a elegir nada. */
  const COP = {
    p: null, cola: Promise.resolve(),
    db() { return this.p = this.p || new Promise((ok, ko) => { const r = indexedDB.open('exito-archivos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => { this.p = null; ko(r.error); }; }); },
    async tx(modo, fn) { const d = await this.db(); return new Promise((ok, ko) => { const t = d.transaction('f', modo), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); }); },
    k: (pid, f) => [(C.user() || {}).uid || '', pid, f.file.name, f.file.size].join('|'),
    guarda(pid, f) { const k = this.k(pid, f), file = f.file; return this.cola = this.cola.then(async () => {
      if (f.done || f.fuera) return; const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; if (e && e.quota - e.usage < file.size * 1.3) return;
      // por pedazos y con los datos ya leídos: si se guarda el archivo tal cual, el navegador solo apunta al original y luego no abre
      for (let i = 0; i * CHUNK < file.size; i++) { const b = new Blob([await file.slice(i * CHUNK, (i + 1) * CHUNK).arrayBuffer()]); if (f.done || f.fuera) break; await this.tx('readwrite', o => o.put(b, k + '#' + String(i).padStart(4, '0'))); }
      if (f.done || f.fuera) await this.tx('readwrite', o => o.delete(this.r(k)));
    }).catch(e => console.warn('[Taller] sin copia', e && e.name)); },
    r: k => IDBKeyRange.bound(k + '#', k + '#~'),
    async lee(pid, f) { try { const bs = await this.tx('readonly', o => o.getAll(this.r(this.k(pid, f)))); if (!bs.length || bs.reduce((a, b) => a + b.size, 0) !== f.file.size) return null; await bs[bs.length - 1].slice(-1).arrayBuffer(); return new File(bs, f.file.name, {type: f.file.type}); } catch { return null; } },
    borra(pid, f) { f.fuera = true; const k = this.k(pid, f); this.cola = this.cola.then(() => this.tx('readwrite', o => o.delete(this.r(k)))).catch(() => {}); }
  };
  const esVid = o => /^video/.test(o.type || '') || /\.(mp4|mov|m4v|webm|3gp)$/i.test(o.name || ''), tipo = o => esVid(o) ? 'video' : 'image';
  /* Miniaturas (solo dentro de INKBOT): un cuadro chico por archivo, guardado aparte. Antes cada renglón era un video abierto: con varios
     clips pesados el celular los dejaba en negro o cerraba la app, justo al volver de elegir fotos. */
  const MIN = {
    m: {}, en: new Set(), cola: Promise.resolve(), p: null, k: o => o.name + '|' + o.size,
    db() { return this.p = this.p || new Promise((ok, ko) => { const r = indexedDB.open('exito-minis', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); },
    async tx(modo, fn) { const d = await this.db(); return new Promise((ok, ko) => { const t = d.transaction('m', modo), q = fn(t.objectStore('m')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); }); },
    html(o) { const k = this.k(o), x = this.m[k]; return `<i class="mi" data-mi="${esc(k)}">${x ? `<img src="${x}" alt="">` : esVid(o) ? '🎬' : '📷'}</i>`; },
    dibuja(src, w, h) { const c = document.createElement('canvas'), e = Math.max(112 / w, 148 / h); c.width = 112; c.height = 148; c.getContext('2d').drawImage(src, (112 - w * e) / 2, (148 - h * e) / 2, w * e, h * e); return c.toDataURL('image/jpeg', .6); },
    saca(file) { return new Promise(ok => {
      const url = URL.createObjectURL(file), v = document.createElement(esVid(file) ? 'video' : 'img'); let t = 0;
      const fin = x => { clearTimeout(t); v.onloadeddata = v.onseeked = v.onload = v.onerror = null; v.removeAttribute('src'); if (v.load) v.load(); URL.revokeObjectURL(url); ok(x); };
      const toma = () => { let x = ''; try { x = this.dibuja(v, v.videoWidth || v.naturalWidth, v.videoHeight || v.naturalHeight); } catch {} fin(x); };
      t = setTimeout(() => fin(''), 9e3); v.onerror = () => fin('');
      if (esVid(file)) { v.muted = v.playsInline = true; v.preload = 'auto'; v.onseeked = toma; v.onloadeddata = () => { v.currentTime = Math.min(.5, (v.duration || 1) / 2); }; } else v.onload = toma;
      v.src = url;
    }); },
    llena() { [...new Set($$('.mi', view).filter(e => !$('img', e)).map(e => e.dataset.mi))].filter(k => !this.en.has(k)).forEach(k => { this.en.add(k); this.cola = this.cola.then(async () => {
      const f = upl && upl.files.find(x => !x.ghost && this.k(x.file) === k); let x = await this.tx('readonly', o => o.get(k)).catch(() => '');
      if (!x && f) { x = await this.saca(f.file); if (x) this.tx('readwrite', o => o.put(x, k)).catch(() => {}); }
      if (!x) { this.en.delete(k); return; } this.m[k] = x; $$(`.mi[data-mi="${CSS_(k)}"]`, view).forEach(e => { e.innerHTML = `<img src="${x}" alt="">`; });
    }).catch(() => {}); }); }
  };
  async function recupera(u) { // vuelve a la app: toma las copias de lo que faltó y sigue subiendo
    let hay = 0; for (const f of u.files.filter(x => x.ghost)) { const c = await COP.lee(u.pid, f); if (c && f.ghost && u.files.includes(f)) { Object.assign(f, {file: c, url: URL.createObjectURL(c), ghost: false, chk: true}); hay++; } }
    if (!hay || upl !== u) return; guardaLista(); suave(paint); if (!u.busy && (hasDrive() || (fijo() && await deServidor()))) send(u.pid);
  }
  function reanuda() { // al abrir el Taller, aunque no entres al proyecto
    if (GU && loaded) { const q = projs().find(p => p.foto && p.foto.tipo && Date.now() - (p.at || 0) < 30 * 864e5 && (p.foto.n || 0) < fotosDe(p).length); if (q) FOT.anda(q.id); }
    if (upl || !loaded) return; const p = projs().find(p => { const b = borr(p.id); return b && b.files && b.files.some(x => !x.id); }); if (p) rescata(p.id);
  }
  let notas = new Set(), notaT = 0, histT = 0, histPid = '';
  async function guardaNotas() {
    clearTimeout(notaT); const fs = [...notas]; notas.clear(); let ch = false;
    fs.forEach(f => { const r = savedRec(f); if (r && ((r.note || '') !== (f.note || '') || !!r.ref !== !!f.ref)) { r.note = f.note || ''; r.ref = !!f.ref; r.noteAt = Date.now(); ch = true; } });
    if (ch) await save(); return ch;
  }
  function anota(f) { guardaLista(); if (!f.done) return; notas.add(f); clearTimeout(notaT); notaT = setTimeout(() => guardaNotas().catch(() => {}), 1500); }
  const HK = pid => 'h:' + pid, HN = pid => 'v:' + pid; // borradores: la historia y lo que quiere que narre la voz
  async function guardaHistoria() {
    clearTimeout(histT); const pid = histPid, L = pid ? [[HK(pid), 'about'], [HN(pid), 'narra']].map(([k, c]) => ({k, c, b: borr(k)})).filter(x => x.b) : [], p = L.length && projById(pid); histPid = ''; if (!p) return false; let ch = false;
    L.forEach(x => { const t = x.b.t.trim().slice(0, 2000); if (t !== (p[x.c] || '')) { p[x.c] = t; ch = true; } }); if (ch) { p.aboutAt = Date.now(); await save(); }
    L.forEach(x => { const n = borr(x.k); if (n && n.t === x.b.t) borrSet(x.k, null); }); return ch;
  }
  /* descripción de un archivo ya subido, desde «Material subido» */
  let matT = 0;
  async function guardaMat() {
    clearTimeout(matT); let all = {}, ch = false; try { all = JSON.parse(localStorage.getItem(BKEY()) || '{}') || {}; } catch {}
    const ks = Object.keys(all).filter(k => /^n:/.test(k)); if (!ks.length) return false;
    ks.forEach(k => { const id = k.slice(2), b = all[k]; projs().forEach(p => (p.files || []).filter(f => f.driveId === id && (f.noteAt || 0) <= b.at && (f.note || '') !== b.t).forEach(f => { f.note = b.t; f.noteAt = Date.now(); ch = true; })); });
    if (ch) await save();
    ks.forEach(k => { const n = borr(k); if (n && n.t === all[k].t) borrSet(k, null); }); return ch;
  }
  function rescata(id) {
    const p = projById(id); if (!p || !loaded) return; if (!escribe()) guardaMat().catch(() => {});
    if (!histPid) { [HK(id), HN(id)].forEach(k => { const h = borr(k); if (h && (p.aboutAt || 0) > h.at) borrSet(k, null); }); if (borr(HK(id)) || borr(HN(id))) { histPid = id; guardaHistoria().catch(() => {}); } }
    if (upl && (upl.pid === id || upl.busy || upl.files.some(falta))) return;
    const b = borr(id); if (!b || !b.files) return; const old = Date.now() - b.at > 864e5; let anotado = false;
    const files = b.files.map(x => {
      let r = (p.files || []).find(y => !y.deleted && (x.id ? y.driveId === x.id : y.name === x.n && y.size === x.s));
      if (x.id && !r) { // subió a Drive pero la app se cerró antes de anotarlo en tu cuenta
        if ((p.files || []).some(y => y.driveId === x.id)) return null;
        r = {driveId: x.id, name: x.n, type: x.t || 'video/mp4', size: x.s, note: x.note || '', ref: !!x.ref, at: Date.now()}; (p.files = p.files || []).push(r); anotado = true;
      }
      const nube = r && (r.noteAt || 0) > b.at; // lo cambiaste después desde otro aparato
      return {file: {name: x.n, size: x.s, type: x.t || ''}, url: '', note: nube ? r.note || '' : x.note, ref: nube ? !!r.ref : !!x.ref, done: !!r, ghost: !r, saved: r || null, p: r ? 1 : 0, loc: r ? '' : x.loc || '', chk: true};
    }).filter(f => f && (!old || f.ghost)); // pasado un día ya solo se recuerda lo que faltó subir
    if (anotado) save().catch(() => {});
    if (!files.length) return;
    upl = {files, pid: id}; files.filter(f => f.done).forEach(f => notas.add(f)); guardaNotas().catch(() => {}); if (GU && files.every(f => f.done)) setTimeout(() => suelta(upl), 0); if (files.some(f => f.ghost)) recupera(upl);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { guardaNotas().catch(() => {}); guardaHistoria().catch(() => {}); guardaMat().catch(() => {}); } });
  /* Mientras escribes no se redibuja la pantalla (se cerraba el teclado): espera a que salgas del cuadro */
  const escribe = () => { const a = document.activeElement; return !!(a && view && view.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/checkbox|radio|file|button/.test(a.type)))); };
  let luego = [];
  function suave(fn) { if (!escribe()) return fn(); if (!luego.includes(fn)) luego.push(fn); }
  document.addEventListener('focusout', () => setTimeout(() => { if (!luego.length || escribe()) return; const l = luego; luego = []; l.forEach(f => f()); }, 400));

  /* ───────── Google Drive (tu cuenta, permiso solo para lo que crea la Sala) ───────── */
  /* El permiso de Drive dura ~1 hora: se guarda en este celular para no pedir la ventana de Google cada vez
     (ni cuando la app se recarga sola). Con Drive conectado en Cripto Nahual › Conexiones, el servidor renueva la llave y Google no vuelve a preguntar. Si la ventana no regresa en 90 s, avisa en vez de quedarse «Subiendo…». */
  const DKEY = () => 'exito-drive-' + ((C.user() || {}).uid || '');
  const hasDrive = () => { if (!(drive.tok && drive.exp > Date.now() + 6e4)) { try { const s = JSON.parse(localStorage.getItem(DKEY()) || 'null'); if (s && s.tok && s.exp > Date.now() + 6e4) drive = s; } catch {} } return !!(drive.tok && drive.exp > Date.now() + 6e4); };
  const GSRV = 'exito-gsrv', fijo = () => { try { return localStorage.getItem(GSRV) === '1'; } catch { return false; } }; let gsrvAt = 0;
  /* Ninguna espera de la subida es para siempre: la corta «Forzar subida», el vigilante o su propio tiempo límite */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cortes = new Set(); let golpe = 0, movio = 0; // golpe: cuántas veces se ha forzado · movio: último avance real
  const conCorte = (pr, ms) => new Promise((ok, ko) => {
    let t = 0; const fin = () => { clearTimeout(t); cortes.delete(c); }, c = () => { fin(); ko(new Error('Se trabó la subida')); };
    cortes.add(c); if (ms) t = setTimeout(c, ms); pr.then(v => { fin(); ok(v); }, e => { fin(); ko(e); });
  });
  const forzar = () => { golpe++; movio = Date.now(); [...cortes].forEach(c => c()); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) movio = Date.now(); });
  const guardaYa = () => Promise.race([save(), conCorte(sleep(12e3)).catch(() => {})]); // sin señal, la base de datos no contesta nunca: se queda en fila y la subida sigue
  async function deServidor() { // llave nueva sin ventana (solo si ya conectaste Drive una vez)
    try {
      const u = C.user(); if (!u || !u.getIdToken) return ''; const r = await conCorte(fetch(W + '/nahual/gtoken', {method: 'POST', headers: {authorization: 'Bearer ' + await conCorte(u.getIdToken(), 15e3), 'content-type': 'application/json'}, body: '{}'}), 20e3), j = await r.json();
      if (j.no) { try { localStorage.removeItem(GSRV); } catch {} return ''; } if (!j.tok) return ''; drive = {tok: j.tok, exp: j.exp, srv: true}; try { localStorage.setItem(DKEY(), JSON.stringify(drive)); localStorage.setItem(GSRV, '1'); } catch {} return j.tok;
    } catch { return ''; }
  }
  /* se pide por adelantado: si hubiera que esperar al tocar «Subir», el celular bloquearía la ventana de respaldo */
  function calienta(ya) { if (hasDrive() || !(C && C.user()) || (!ya && Date.now() - gsrvAt < 10 * 6e4)) return; gsrvAt = Date.now(); return deServidor(); }
  /* cada carpeta se recuerda según con qué permiso se creó (la de antes no se pierde ni se cambia) */
  async function carpeta(o, k, crea) {
    await driveToken(); for (const q of drive.srv ? [k, k + 'G'] : [k]) if (o[q]) try { const f = await gd(`https://www.googleapis.com/drive/v3/files/${o[q]}?fields=id,trashed`); if (!f.trashed) return f.id; } catch (e) { if (!/^Drive: /.test(e.message)) throw e; }
    const f = await gd('https://www.googleapis.com/drive/v3/files?fields=id', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(Object.assign({mimeType: 'application/vnd.google-apps.folder'}, await crea()))});
    o[drive.srv ? k + 'G' : k] = f.id; await guardaYa(); return f.id;
  }
  async function driveToken() {
    if (hasDrive()) return drive.tok; if (fijo()) { const t = await deServidor(); if (t) return t; }
    const fb = fbNS(), p = new fb.auth.GoogleAuthProvider(); p.addScope('https://www.googleapis.com/auth/drive.file'); p.setCustomParameters({login_hint: (C.user() || {}).email || ''});
    let r;
    try { r = await Promise.race([fbAuth().currentUser.reauthenticateWithPopup(p), new Promise((_, ko) => setTimeout(() => ko({code: 'timeout'}), 90e3))]); }
    catch (e) {
      const c = String(e && e.code || '');
      throw new Error(/blocked/.test(c) ? 'El celular bloqueó la ventana de Google. Toca «Dar permiso de Drive» y vuelve a intentar.'
        : /closed|cancel/.test(c) ? 'Cerraste la ventana de Google antes de dar permiso. Toca «Dar permiso de Drive».'
        : /mismatch/.test(c) ? 'Elegiste otra cuenta de Google. Usa la misma con la que entraste (' + ((C.user() || {}).email || '') + ').'
        : c === 'timeout' ? 'La ventana de Google no respondió. Toca «Dar permiso de Drive» y elige tu cuenta.'
        : (e && e.message) || 'Google no dio permiso para Drive');
    }
    const t = r && r.credential && r.credential.accessToken; if (!t) throw new Error('Google no dio permiso para Drive');
    drive = {tok: t, exp: Date.now() + 55 * 6e4}; try { localStorage.setItem(DKEY(), JSON.stringify(drive)); } catch {} return t;
  }
  const dropDrive = () => { drive = {tok: '', exp: 0}; try { localStorage.removeItem(DKEY()); } catch {} };
  async function gd(url, opt) { const t = await driveToken(); const r = await conCorte(fetch(url, Object.assign({}, opt, {headers: Object.assign({authorization: 'Bearer ' + t}, (opt || {}).headers || {})})), 30e3); const j = await r.json().catch(() => ({})); if (r.status === 401) dropDrive(); if (!r.ok) throw new Error('Drive: ' + ((j.error && j.error.message) || r.status)); return j; }
  const folder = () => carpeta(D.cfg, 'folderId', () => ({name: 'Agentes del Éxito (Sala)', description: 'Material que subes en la Sala de agentes para tus redes. El servidor de la Sala lo lee para editar y publicar.'}));
  async function shareFolder(id) {
    const k = id === D.cfg.folderIdG ? 'sharedWithG' : 'sharedWith'; if (D.cfg[k] && D.cfg[k] === (INFO && INFO.sa)) return;
    if (!INFO || !INFO.sa) INFO = await (await fetch(W + '/info')).json();
    await gd(`https://www.googleapis.com/drive/v3/files/${id}/permissions?sendNotificationEmail=false&fields=id`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({role: 'reader', type: 'user', emailAddress: INFO.sa})});
    D.cfg[k] = INFO.sa; await guardaYa();
  }
  /* Subida por pedazos de 8 MB que se reanuda sola: si bloqueas el celular, se va la señal o sales de la app,
     al volver sigue desde el último pedazo (no empieza de cero). La sesión de subida de Drive dura una semana. */
  const CHUNK = 8 * 1048576;
  const awake = () => new Promise(r => { if (!document.hidden && navigator.onLine !== false) return r(); const f = () => { if (!document.hidden && navigator.onLine !== false) { document.removeEventListener('visibilitychange', f); removeEventListener('online', f); r(); } }; document.addEventListener('visibilitychange', f); addEventListener('online', f); });
  function xput(loc, headers, body, onp) {
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest(); x.open('PUT', loc); Object.keys(headers).forEach(k => x.setRequestHeader(k, headers[k]));
      // vigilante: 45 s sin mandar nada (6 s si acabas de volver a la app) = conexión muerta; se corta y sigue desde ahí
      let mov = Date.now(); const corta = () => x.abort(), ve = () => { if (!document.hidden) mov = Date.now() - 39e3; }, vig = setInterval(() => { if (!document.hidden && Date.now() - mov > 45e3) corta(); }, 2e3);
      cortes.add(corta); document.addEventListener('visibilitychange', ve);
      x.onloadend = () => { clearInterval(vig); cortes.delete(corta); document.removeEventListener('visibilitychange', ve); };
      x.upload.onprogress = e => { mov = Date.now(); if (onp && e.lengthComputable) onp(e.loaded); };
      x.onload = () => ok(x); x.onerror = x.ontimeout = x.onabort = () => ko(new Error('Se cortó la subida')); x.timeout = 5 * 6e4; x.send(body);
    });
  }
  const doneOf = x => { try { const j = JSON.parse(x.responseText); if (j.id) return j.id; } catch {} throw new Error('Drive sin id'); };
  const nextOf = (x, dflt) => { const h = x.getResponseHeader('range'), m = /bytes=0-(\d+)/.exec(h || ''); return m ? +m[1] + 1 : h == null ? dflt : 0; }; // sin el encabezado: lo último confirmado
  const alto = m => Object.assign(m instanceof Error ? m : new Error(m), {alto: true}); // no se arregla reintentando: necesita que hagas algo
  async function abre(f, parent) { // abre la subida en Drive
    const file = f.file;
    if (!hasDrive() && fijo() && !(await deServidor()) && fijo()) throw new Error('Sin respuesta del servidor');
    let t; try { t = await driveToken(); } catch (e) { throw alto(e); }
    const r = await conCorte(fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {method: 'POST', headers: {authorization: 'Bearer ' + t, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': file.type || 'application/octet-stream', 'x-upload-content-length': String(file.size)}, body: JSON.stringify({name: file.name, parents: [parent]})}), 30e3);
    if (r.status === 401) { dropDrive(); const e = new Error('Se venció el permiso de Drive. Toca «Dar permiso de Drive».'); throw fijo() ? e : alto(e); }
    if (!r.ok) { const x = await r.text().catch(() => ''); if (/storageQuota/i.test(x)) throw alto(LLENO); throw r.status < 500 && r.status !== 429 && !/rateLimit/i.test(x) ? alto('Drive ' + r.status) : new Error('Drive ' + r.status); }
    f.loc = r.headers.get('location') || ''; f.off = 0; f.chk = false; if (!f.loc) throw new Error('Drive no abrió la subida');
    if (upl && upl.files.includes(f)) guardaLista(); // si la app se cierra, al volver a elegir el archivo sigue desde donde iba
  }
  const LLENO = 'Tu Google Drive está lleno. Libera espacio y toca «Forzar subida».';
  /* Android a veces le quita a la app el permiso de leer un archivo que ya habías elegido: reintentar no sirve, hay que elegirlo otra vez */
  const seLee = async f => { try { await conCorte(f.file.slice(f.off || 0, (f.off || 0) + 1).arrayBuffer(), 8e3); return true; } catch (e) { return !/NotReadable|NotFound|Security/.test((e && e.name) || ''); } };
  async function putFile(f, parent, onp, tope = 40) {
    const file = f.file, size = file.size; let fails = 0, g = golpe, otra = 0;
    while (true) {
      try {
        await conCorte(awake()).catch(() => {}); // al forzar, lo intenta aunque el celular diga que no hay internet
        if (!f.loc) await abre(f, parent);
        if (f.chk) { // ¿hasta dónde llegó? (después de un corte)
          const x = await xput(f.loc, {'content-range': 'bytes */' + size}, null);
          if (x.status === 200 || x.status === 201) return doneOf(x);
          if (x.status >= 400 && x.status < 500 && x.status !== 429 && x.status !== 408) { f.loc = ''; if (++otra > 3) throw alto('Drive ' + x.status); continue; }
          if (x.status !== 308) throw new Error('Drive ' + x.status);
          f.off = nextOf(x, f.off || 0); f.chk = false; onp(f.off / Math.max(1, size));
        }
        const start = f.off || 0, end = Math.min(size, start + CHUNK);
        const x = await xput(f.loc, size ? {'content-range': `bytes ${start}-${end - 1}/${size}`} : {}, file.slice(start, end), n => onp((start + n) / Math.max(1, size)));
        if (x.status === 200 || x.status === 201) { onp(1); return doneOf(x); }
        if (x.status === 308) { f.off = nextOf(x, end); fails = 0; onp(f.off / Math.max(1, size)); continue; }
        if (/storageQuota/i.test(x.responseText || '')) throw alto(LLENO);
        if (x.status >= 400 && x.status < 500 && x.status !== 429 && x.status !== 408) { f.loc = ''; if (++otra > 3) throw alto('Drive ' + x.status); continue; }
        throw new Error('Drive ' + x.status);
      } catch (e) {
        if (e.alto) throw e;
        if (!(await seLee(f))) throw Object.assign(new Error(`El celular ya no deja leer «${file.name}». Vuelve a elegirlo.`), {alto: true, perdido: true});
        f.chk = !!f.loc;
        if (golpe !== g) { g = golpe; fails = 0; continue; } // «Forzar subida»: sin esperar
        if (++fails >= tope) throw e;
        const msg = document.hidden ? '⏸️ En pausa: sigue sola cuando vuelvas a abrir la app' : '📶 Se cortó la señal… reintentando'; if (upl) upl.note = msg; if (f.onNote) f.onNote(msg); paintUp();
        await conCorte(sleep(Math.min(30e3, 1500 * fails))).catch(() => {});
      }
    }
  }

  /* ───────── pantallas ───────── */
  const GROUPS = [
    {k: 'equipo', n: 'Equipo', i: '👥', tabs: [['', 'Cómo funciona']]},
    {k: 'videos', n: INK ? 'Tatuajes' : 'Videos', i: INK ? '🖼️' : '🎬', tabs: [['proyectos', INK ? 'Todos' : 'Proyectos'], ['revisar', 'Revisar'], ['semana', 'Programado'], ['analista', 'Resultados']]},
    {k: 'clientes', n: 'Clientes', i: '💬', tabs: [['clientes', 'Pláticas'], ['ajustes', 'Ajustes']]}
  ];
  /* ───────── Aspecto ─────────
     Un solo estilo para la Sala y para INKBOT (antes cada app tenía el suyo y se desacomodaban). Reglas: los botones miden mínimo
     46 px, su texto baja de renglón en vez de salirse, y nada es más ancho que su caja. Cada app solo cambia colores y letra. */
  const CSS = `
  .ex{--a:#c6f432;--on:#0a0d05;--card:#0e1217;--in:#090c10;--up:#171d26;--ln:#262e3a;--tx:#e8edf2;--mu:#98a2b0;--tit:var(--fh,system-ui);--tw:600;--ts:0;--rd:14px;--ok:#5fe0a5;--hot:#f6c65b;--no:#ff8f86;
    max-width:760px;margin:0 auto;padding:0 0 90px;color:var(--tx);font-size:15px;line-height:1.45;overflow-wrap:anywhere}
  .inkx .ex{--a:#FF6A13;--on:#160800;--card:#151311;--in:#0d0c0b;--up:#201c18;--ln:#38322b;--tx:#F4EBDD;--mu:#b3a999;--tit:'Bebas Neue',sans-serif;--tw:400;--ts:1.2px;padding:18px 0 90px}
  .ex *,.ex *::before{box-sizing:border-box;min-width:0}
  .ex h2,.ex h3,.ex h4,.ex p,.ex ul{margin:0}
  .ex .room-bar{margin:0 0 14px}.ex .room-bar small{font-family:inherit;letter-spacing:0;font-size:13px;color:var(--mu)}
  .ex .ib{width:44px;height:44px;color:var(--tx);font-size:20px}
  .ex a:focus-visible,.ex button:focus-visible,.ex summary:focus-visible{outline:2px solid var(--a);outline-offset:2px}
  /* menú */
  .ex .ex-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;margin:0 0 16px;border-radius:16px;background:var(--card);border:1px solid var(--ln)}
  .ex .ex-seg a{position:relative;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:6px 4px;border-radius:12px;text-decoration:none;color:var(--mu);font-weight:600;font-size:14.5px}
  .ex .ex-seg a.on{background:var(--a);color:var(--on)}
  .ex .ex-seg:has(+.ex-sub){margin-bottom:6px}
  .ex .ex-sub{display:flex;margin:0 0 16px;border-bottom:1px solid var(--ln)}
  .ex .ex-sub a{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:6px 3px;text-decoration:none;color:var(--mu);font-weight:600;font-size:14px;white-space:nowrap;border-bottom:3px solid transparent;margin-bottom:-1px}
  .ex .ex-sub a.on{color:var(--tx);border-bottom-color:var(--a)}
  .ex nav i{font-style:normal;flex:none;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:#e5342a;color:#fff;font-size:11.5px;font-weight:700;line-height:19px;text-align:center}
  .ex .ex-seg i{position:absolute;top:-5px;right:2px;box-shadow:0 0 0 2px var(--card)}
  /* cajas y textos */
  .ex .x-card{background:var(--card);border:1px solid var(--ln);border-radius:var(--rd);padding:16px;margin:0 0 12px}
  .ex .x-card>*+*{margin-top:12px}
  .ex .x-h{font-family:var(--tit);font-weight:var(--tw);letter-spacing:var(--ts);font-size:20px;line-height:1.2;color:var(--tx);margin:24px 2px 10px}
  .ex .x-t{font-family:var(--tit);font-weight:var(--tw);letter-spacing:var(--ts);font-size:19px;line-height:1.2}
  .inkx .ex .x-h{font-size:23px}.inkx .ex .x-t{font-size:22px}
  .ex .x-m{color:var(--mu);font-size:13.5px;line-height:1.45}.ex .x-bad{color:var(--no);font-size:14px}
  .ex .x-card>.x-t+.x-m{margin-top:4px}
  .ex .x-empty{padding:22px 16px;text-align:center;color:var(--mu)}
  .ex .x-card a:not(.btn){color:var(--a)}
  .ex ul.x-li{padding-left:18px;font-size:14.5px}.ex ul.x-li li+li{margin-top:5px}
  .ex h4{font-size:14.5px;font-weight:700}.ex h4+ul{margin-top:4px}
  /* botones */
  .ex .btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;padding:10px 14px;border-radius:12px;border:1px solid var(--ln);background:var(--up);color:var(--tx);box-shadow:none;font-family:inherit;font-weight:600;font-size:15px;line-height:1.25;letter-spacing:0;text-align:center;text-decoration:none;white-space:normal;cursor:pointer}
  .ex .btn:hover{filter:brightness(1.12)}.ex .btn:active{transform:translateY(1px)}.ex .btn:disabled{opacity:.4;cursor:default}
  .ex .btn.pri{background:var(--a)!important;color:var(--on)!important;border:1px solid var(--a)!important;box-shadow:none;font-family:inherit;font-weight:700;font-size:15.5px;line-height:1.25;letter-spacing:0}
  .ex .btn.quiet{background:transparent;border-color:transparent;color:var(--mu);font-weight:500;font-size:14px}
  .ex .x-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .ex .x-two.wide1{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)}
  .ex .x-stack{display:grid;gap:8px}
  .ex .x-chips{display:flex;flex-wrap:wrap;gap:8px}
  .ex .x-chips button{flex:1 1 auto;min-height:40px;padding:8px 12px;border-radius:20px;border:1px solid var(--ln);background:transparent;color:var(--tx);font-family:inherit;font-weight:500;font-size:13.5px;line-height:1.2;cursor:pointer}
  .ex .x-chips button:hover{border-color:var(--a)}
  .ex .x-chips button.on{background:var(--a);border-color:var(--a);color:#000;font-weight:700}
  .ex .x-date{position:relative;overflow:hidden}.ex .x-date input{position:absolute!important;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0;border:0!important}
  /* campos */
  .ex .in{display:block;width:100%;margin:0;padding:11px 12px;border-radius:12px;border:1px solid var(--ln)!important;background:var(--in)!important;color:var(--tx);font-family:inherit;font-weight:400;font-size:16px;line-height:1.4;resize:vertical}
  .ex .in::placeholder{color:var(--mu);opacity:.75;font-size:14.5px}.ex .in:focus{outline:none;border-color:var(--a)!important}
  .ex input[type=time].in,.ex input[type=number].in{min-height:46px;color-scheme:dark}
  .ex .x-f{display:grid;gap:6px;text-transform:none;letter-spacing:0;font-size:14.5px;color:var(--tx);font-family:inherit}.ex .x-f>span{font-weight:600}.ex .x-f>small{color:var(--mu);font-size:13px;margin-top:-4px}
  .ex .x-sw{display:grid;grid-template-columns:minmax(0,1fr) 50px;gap:12px;align-items:center;min-height:46px;cursor:pointer;text-transform:none;letter-spacing:0;font-size:15px;color:var(--tx);font-family:inherit}
  .ex .x-sw small{display:block;color:var(--mu);font-size:13px}
  .ex .x-sw input{appearance:none;-webkit-appearance:none;width:50px;height:30px;margin:0;border-radius:15px!important;background:var(--up)!important;border:1px solid var(--ln)!important;position:relative;cursor:pointer;transition:background .15s}
  .ex .x-sw input::before{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:var(--mu);transition:transform .15s}
  .ex .x-sw input:checked{background:var(--a)!important;border-color:var(--a)!important}.ex .x-sw input:checked::before{transform:translateX(20px);background:var(--on)}
  /* estados */
  .ex span.pill{display:inline-block;max-width:100%;padding:3px 10px;border-radius:12px;border:0!important;background:var(--up);color:var(--mu);font-family:inherit!important;font-weight:600;font-size:12.5px;line-height:1.4;white-space:normal}
  .ex span.pill.tu{background:rgba(246,198,91,.16)!important;color:var(--hot)!important}.ex span.pill.run{background:rgba(110,160,255,.16)!important;color:#a9c4ff!important}.ex span.pill.ok{background:rgba(62,200,140,.16)!important;color:var(--ok)!important}.ex span.pill.bad{background:rgba(255,90,80,.16)!important;color:var(--no)!important}
  .ex .ex-redoing{display:grid;grid-template-columns:26px minmax(0,1fr);gap:12px;align-items:center;padding:14px;border-radius:12px;border:1px solid var(--ln);border-left:4px solid var(--a);background:var(--up);color:var(--tx);animation:none;box-shadow:none}
  .ex .ex-redoing b{display:block}.ex .ex-redoing small{display:block;color:var(--mu);font-size:13.5px;margin-top:3px}
  .ex .ex-spin{width:26px;height:26px;border-radius:50%;border:3px solid var(--ln);border-top-color:var(--a);animation:exRot .9s linear infinite}
  @keyframes exRot{to{transform:rotate(360deg)}}
  .ex .ex-alert{padding:12px 14px;border-radius:12px;background:var(--up);border:1px solid var(--ln);font-size:14.5px}
  /* secciones que se abren */
  .ex .x-folds{border:1px solid var(--ln);border-radius:12px;overflow:hidden}
  .ex .x-folds>details+details{border-top:1px solid var(--ln)}
  .ex summary{list-style:none;cursor:pointer}.ex summary::-webkit-details-marker{display:none}
  .ex .x-fold>summary{display:grid;grid-template-columns:24px minmax(0,1fr) auto 14px;gap:10px;align-items:center;min-height:50px;padding:10px 14px;font-weight:600;font-size:15px}
  .ex .x-fold>summary>small{color:var(--mu);font-weight:500;font-size:13px;text-align:right}
  .ex .x-fold>summary::after,.ex .x-item>summary::after{content:'';width:8px;height:8px;border-right:2px solid var(--mu);border-bottom:2px solid var(--mu);transform:rotate(45deg) translate(-2px,-2px);transition:transform .15s}
  .ex details[open]>summary::after{transform:rotate(-135deg) translate(-2px,-2px)}
  .ex .x-fold>div{display:grid;gap:12px;padding:4px 14px 16px}
  .ex .x-solo{border:1px solid var(--ln);border-radius:var(--rd);background:var(--card);margin:0 0 12px}
  /* pieza (reel o publicación) */
  .ex .x-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 10px}
  .ex .x-top small{color:var(--mu);font-size:13.5px}
  .ex .x-card>.x-top+.x-t{margin-top:10px}.ex .x-card>.x-t+.x-meta{margin-top:4px}
  .ex .ex-vid{display:block;width:100%;max-width:340px;aspect-ratio:9/16;max-height:72vh;margin-left:auto;margin-right:auto;border-radius:12px;background:#000;object-fit:contain}
  .ex .ex-car{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:12px}
  .ex .ex-car img,.ex .ex-car video{flex:none;height:340px;max-width:86%;border-radius:12px;object-fit:cover;scroll-snap-align:start;background:#000}
  .ex .x-item{background:var(--card);border:1px solid var(--ln);border-radius:var(--rd);margin:0 0 10px}
  .ex .x-item>summary{display:grid;grid-template-columns:52px minmax(0,1fr) 14px;gap:12px;align-items:center;padding:12px 14px 12px 12px}
  .ex .x-item>summary b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:15px;line-height:1.3;margin:4px 0 2px}
  .ex .x-item>summary small{display:block;color:var(--mu);font-size:13px}
  .ex .x-item>.x-body{display:grid;gap:12px;padding:2px 14px 16px}
  .ex .x-th{width:52px;height:70px;border-radius:9px;background:var(--up);display:grid;place-items:center;overflow:hidden;font-size:22px}.ex .x-th img{width:100%;height:100%;object-fit:cover;display:block}
  .ex .x-cov{display:grid;grid-template-columns:112px minmax(0,1fr);gap:14px;align-items:center}
  .ex .x-cov img,.ex .x-cov .x-nc{width:100%;aspect-ratio:9/16;border-radius:10px;object-fit:cover;display:grid;place-items:center;background:var(--up);font-size:26px}
  .ex .x-pre{white-space:pre-wrap;padding:12px;border-radius:12px;background:var(--in);font-size:14.5px;line-height:1.5}
  .ex .x-trail{list-style:none;padding:0;display:grid;gap:12px}.ex .x-trail li{display:grid;grid-template-columns:32px minmax(0,1fr);gap:10px;font-size:14px;line-height:1.4}.ex .x-trail b{display:block}
  .ex .x-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .ex .x-nums>*{padding:10px 6px;border-radius:12px;background:var(--up);text-align:center;text-decoration:none!important;color:var(--tx)!important}
  .ex .x-nums b{display:block;font-size:19px;line-height:1.2}.ex .x-nums small{display:block;color:var(--mu);font-size:12.5px;line-height:1.25;margin-top:2px}
  .ex .x-nums .hot b{color:var(--hot)}
  .ex .x-goal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.ex .x-goal b{font-size:19px}.ex .x-goal i{display:block;height:6px;border-radius:3px;background:var(--up);margin-top:6px;overflow:hidden}.ex .x-goal i::before{content:'';display:block;height:100%;width:var(--p);background:var(--a)}
  .ex .x-days{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:8px}.ex .x-days div{padding:8px 4px;border-radius:10px;background:var(--up);text-align:center;font-size:13.5px;line-height:1.35}.ex .x-days small{display:block;color:var(--mu);font-size:12px}
  /* proyectos y subida */
  .ex .ex-proj{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 14px;margin:0 0 10px;border-radius:var(--rd);background:var(--card);border:1px solid var(--ln);color:var(--tx);text-decoration:none}
  .ex .ex-proj b{display:block;font-size:16px;line-height:1.3}.ex .ex-proj small{display:block;color:var(--mu);font-size:13.5px}.ex .ex-proj em{color:var(--hot);font-style:normal;font-weight:600}
  .ex .ex-pe{width:48px;height:48px;display:grid;place-items:center;border-radius:12px;background:var(--up);border:1px solid var(--ln);font-size:24px;padding:0;cursor:pointer}
  .ex .x-ph{display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;align-items:center}
  .ex .ex-files{display:grid;gap:10px}.ex .ex-files:empty{display:none}
  .ex .ex-file{display:grid;grid-template-columns:52px minmax(0,1fr) 44px;gap:10px;align-items:center;padding:10px;border-radius:12px;background:var(--up)}
  .ex .ex-file>.x-wide{grid-column:1/-1;display:grid;gap:8px}
  .ex .ex-file small{display:block;color:var(--mu);font-size:13px}.ex .ex-file b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ex .ex-file .x-th{position:relative;background:#000}.ex .ex-file .x-th video{width:100%;height:100%;object-fit:cover}.ex .ex-file .x-th span{position:absolute;left:3px;top:3px;padding:0 5px;border-radius:6px;background:rgba(0,0,0,.7);color:#fff;font-size:12px}
  .ex .ex-bar{height:5px;border-radius:3px;background:var(--in);overflow:hidden}.ex .ex-bar i{display:block;height:100%;background:var(--a);transition:width .3s}
  .ex .x-mat{list-style:none;padding:0;display:grid;gap:8px;font-size:14px}.ex .x-mat li{display:grid;grid-template-columns:22px minmax(0,1fr) 40px 40px;gap:8px;align-items:center}.ex .x-mat .ib{width:40px;height:40px;font-size:17px}.ex .x-mat .ib:disabled{opacity:.25}.ex .x-mat small{display:block;color:var(--mu)}
  /* clientes, equipo, ajustes */
  .ex .x-cli.tu{border-color:var(--hot)}
  .ex .x-facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 12px;margin-bottom:0;font-size:14.5px}.ex .x-facts dt{color:var(--mu)}.ex .x-facts dd{margin:0}
  .ex .x-msg{padding:10px 12px;border-radius:12px;background:var(--up);font-size:14px}.ex .x-msg small{display:block;color:var(--mu);font-size:12.5px;margin-top:4px}
  .ex .x-card.x-todo>a{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:46px;margin-top:0;color:var(--tx)!important;text-decoration:none;border-top:1px solid var(--ln);font-size:14.5px}
  .ex .x-who{display:grid;grid-template-columns:40px minmax(0,1fr);gap:12px;align-items:center}.ex .x-who small{display:block;color:var(--mu);font-size:13px}
  .ex .x-code{display:block;padding:12px;border-radius:12px;background:var(--in);font:13px/1.5 ui-monospace,Menlo,monospace;word-break:break-all}
  .ex .foot{color:var(--mu);font:inherit;font-size:13px;margin:18px 4px 0;text-align:center}
  .ex-toast{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:min(88%,420px);background:#232323;color:#f2f2f2;padding:12px 16px;border-radius:12px;font:500 14.5px/1.4 system-ui,sans-serif;z-index:99999;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.5)}
  /* programado: sello, renglón con filo de color y cancelar */
  .ex .x-sella{position:relative;overflow:hidden;transition:height .6s cubic-bezier(.22,1,.36,1)}.ex .x-sella>*{opacity:0!important;transition:opacity .22s}
  .ex .x-sella>.x-sellado{opacity:1!important;position:absolute;inset:0;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center}
  .ex .x-sellado b{font-size:20px}.ex .x-sellado small{color:var(--mu);font-size:14.5px}.ex .x-sellado>span{font-size:40px;line-height:1.2}
  .ex .x-item.x-prog{box-shadow:inset 4px 0 0 var(--ac,var(--a))!important;overflow:hidden}.ex .x-item.x-recien{animation:exLlega .6s cubic-bezier(.22,1,.36,1)}
  @keyframes exLlega{0%{opacity:0;transform:scale(1.04)}100%{opacity:1;transform:none}}
  /* cuenta regresiva: lo que falta, el día con su hora y la barra que se llena hasta publicar */
  .ex .x-item.x-prog>summary{row-gap:14px}.ex .x-cta{grid-row:2;grid-column:1/-1;display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px 14px;align-items:center}
  .ex .x-cta .x-dig{display:flex;gap:6px}.ex .x-cta .x-dig>span{display:grid;justify-items:center;min-width:42px;padding:7px 4px 6px;border-radius:10px;background:var(--surf2,var(--up));overflow:hidden}
  .ex .x-cta .x-dig strong{display:block;margin:0;font-size:21px;line-height:1.1;font-weight:700;font-variant-numeric:tabular-nums}.ex .x-cta .x-dig i{font-style:normal;font-size:12px;line-height:1.3;color:var(--mu)}
  .ex .x-cta .x-dig strong.cae{animation:exCae .28s cubic-bezier(.22,1,.36,1)}@keyframes exCae{0%{transform:translateY(-55%);opacity:0}100%{transform:none;opacity:1}}
  .ex .x-cta .x-dia{text-align:right;line-height:1.25}.ex .x-cta .x-dia span{display:block;font-size:13.5px;color:var(--mu)}.ex .x-cta .x-dia strong{display:block;margin:0;font-size:17px;font-weight:700;white-space:nowrap}
  .ex .x-cta .x-ya{grid-column:1/-1;font-size:14.5px;line-height:1.4;font-weight:600;color:var(--ac,var(--a))}.ex .x-cta.mal .x-ya{color:var(--mal,#ff7384)}
  .ex .x-lle{grid-column:1/-1;position:relative;height:8px;border-radius:4px;background:var(--surf2,var(--up));overflow:hidden}.ex .x-lle i{position:absolute;inset:0;border-radius:4px;background:var(--ac,var(--a));transform-origin:0 50%;transform:translateX(calc(var(--p) - 100%));transition:transform 1s linear}
  .ex .x-cta.entra .x-lle i{animation:exLlena 1.1s cubic-bezier(.22,1,.36,1)}@keyframes exLlena{0%{transform:translateX(-100%)}}
  .ex .x-cta.sale .x-lle i{width:38%;transition:none;animation:exSale 1.5s ease-in-out infinite}@keyframes exSale{0%{transform:translateX(-100%)}100%{transform:translateX(265%)}}
  .ex .btn.x-cancela{background:color-mix(in srgb,var(--ac,var(--a)) 17%,transparent)!important;color:var(--ac,var(--a))!important;border-color:transparent}
  .ex .x-ver{padding:12px 14px;border-radius:12px;background:var(--up);font-size:14.5px;line-height:1.45}.ex .x-otras .x-item{background:var(--up)}.ex .x-otras .x-item:last-child{margin-bottom:0}
  .ex-preg{--p:#c6f432;position:fixed;inset:0;z-index:99996;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.72)}
  .ex-preg>div{box-sizing:border-box;width:100%;max-width:380px;padding:24px 18px 18px;border-radius:18px;background:#161514;color:#f4ebdd;font:15.5px/1.5 system-ui,sans-serif;text-align:center}
  .ex-preg h3{margin:0 0 8px;font-size:20px;line-height:1.25}.ex-preg p{margin:0 0 16px;opacity:.85}
  .ex-preg button{display:block;width:100%;min-height:50px;margin-top:10px;padding:12px;border:0;border-radius:12px;background:rgba(255,255,255,.1);color:inherit;font:600 15.5px system-ui,sans-serif;cursor:pointer}.ex-preg button.pri{background:var(--p);color:#111}
  .ex-preg.ink{--p:var(--naranja)}.ex-preg.ink>div{background:var(--surf);color:var(--txt);border-radius:var(--r4);font-family:var(--f)}.ex-preg.ink button{font-family:var(--f);border-radius:var(--r2)}
  @media(min-width:640px){.ex .x-btns>.btn{width:auto;min-width:220px;justify-self:start}.ex .x-nums.six{grid-template-columns:repeat(6,minmax(0,1fr))}}
  @media(max-width:400px){.ex .ex-sub a{font-size:13px;gap:3px;padding:6px 1px}.ex .ex-sub i{min-width:16px;height:16px;line-height:16px;padding:0 4px;font-size:10.5px}}
  @media(max-width:350px){.ex .ex-sub a{font-size:11.8px;gap:2px;letter-spacing:-.2px}.ex .ex-seg a{font-size:13.5px;gap:4px}.ex .x-ph{grid-template-columns:44px minmax(0,1fr)}}
  @media(max-width:350px){.ex .x-cta{gap:12px 8px}.ex .x-cta .x-dig{gap:4px}.ex .x-cta .x-dig>span{min-width:36px}.ex .x-cta .x-dig strong{font-size:18px}.ex .x-cta .x-dia strong{font-size:15px}}
  @media(prefers-reduced-motion:reduce){.ex .x-cta strong.cae,.ex .x-cta.entra .x-lle i{animation:none}.ex .x-lle i{transition:none}.ex .x-cta.sale .x-lle i{width:100%;transform:none;animation:none}.ex .ex-spin{animation-duration:3s}.ex .x-item.x-recien{animation:none}}`;
  { const old = document.getElementById('exito-css'); if (old) old.remove(); const el = document.createElement('style'); el.id = 'exito-css'; el.textContent = CSS; document.head.appendChild(el); }
  /* ───────── El guía (solo dentro de INKBOT, guia.js): el gato dice qué toca y cada pantalla enseña una cosa a la vez ───────── */
  const GU = INK && INK.guiaHTML && INK.elige && INK.mas ? INK : null, ir = h => `data-a="exIr" data-h="#/exito/${h}"`, plu = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  function dice() {
    if (!C || !C.user()) return {t: 'Entra con tu cuenta', s: 'Es una sola vez'};
    if (!loaded) return {t: 'Buscando a tu equipo', modo: 'piensa'};
    const ps = pieces(), rev = ps.filter(needsYou), tu = convs().filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu').length, prog = ps.filter(isProg).sort((a, b) => a.s.when - b.s.when);
    if (sub === 'proyectos' && sub2) {
      const p = projById(sub2); if (!p || p.deleted) return {t: 'Ese proyecto ya no existe'};
      const u = upl && upl.pid === sub2 ? upl : null, pc = ps.filter(x => x.s.projectId === sub2), r = pc.filter(needsYou).length, d = datoFot(p), t = p.foto || {};
      if (pregTipo(p, pc)) return {t: d.n === 1 ? '¿Tu foto es a color o en tinta negra?' : '¿Tus fotos son a color o en tinta negra?', s: d.n === 1 ? 'Así la edito' : `Así edito las ${d.n}, todas iguales`, p: .5};
      if (sub3 === 'fotos' && d.n) return d.va ? {t: 'Estoy editando tus fotos', s: d.ok ? `Van ${d.ok} de ${d.n}, todas con la misma edición` : 'Veo la luz de todas para que salgan iguales', modo: 'piensa', p: (d.ok + .3) / d.n} : d.fin ? (t.baja || 0) >= (t.lista || 1) ? {t: 'Ya las tienes en tu celular', s: 'Si quieres, también las publico', p: 1} : {t: d.ok === 1 ? 'Tu foto está lista' : 'Tus fotos están listas', s: 'Tócalas para verlas en grande y elige si llevan la luz de fondo', p: 1, modo: 'listo'} : {t: 'No pude abrir tus fotos', s: 'Intenta otra vez', p: .5};
      if (sub3 === 'video' && mats(p).some(esVid)) { const n = enVideo(p).length; return {t: VQ[sub4][0], s: sub4 === 0 && n > MAXV ? `Van ${n}, caben ${MAXV}` : `Paso ${sub4 + 1} de ${VQ.length} · ${VQ[sub4][1]}`, p: (sub4 + 1) / VQ.length}; }
      if (sub3 === 'contenido' || r) return r ? {t: r === 1 ? 'Tienes algo listo' : 'Tienes ' + r + ' listos', s: 'Míralo y dime sí o no', p: 1, modo: 'listo'} : {t: 'Esto es lo que se ha hecho', s: p.name, p: 1};
      if (u && u.busy) return {t: 'Estoy subiendo tus archivos', s: 'Tú sigue, yo me encargo', modo: 'piensa', p: pct(u.files.filter(f => !f.ghost))};
      if (u && u.files.some(f => !f.done)) return u.files.some(falta) ? {t: 'Ya casi. Súbelos', s: 'Son ' + plu(u.files.filter(falta).length, 'archivo', 'archivos'), p: .5} : {t: 'Me falta un poco', s: 'El celular soltó algunos archivos, elígelos otra vez', p: .5};
      if (!mats(p).length) return {t: 'Sube sus fotos y videos', s: 'Todo lo de este tatuaje, junto'};
      return making(p) ? {t: 'El equipo está trabajando', s: 'Te aviso en cuanto quede', p: 1} : fotosListas().includes(p) ? {t: t.n === 1 ? 'Tu foto está lista' : 'Tus fotos están listas', s: 'Entra, míralas y guárdalas', p: 1, modo: 'listo'} : {t: '¿Qué hacemos con este tatuaje?', s: 'Elige una'};
    }
    if (sub === 'nuevo') return {t: 'Elige tus fotos y videos', s: 'Todo lo del mismo tatuaje, junto'};
    const fl = fotosListas()[0];
    return {
      '': fl ? {t: fl.foto.n === 1 ? 'Tu foto está lista' : 'Tus fotos están listas', s: fl.name + ', lista' + (fl.foto.n === 1 ? '' : 's') + ' para guardar'} : rev.length ? {t: rev.length === 1 ? 'Tienes un video por revisar' : 'Tienes ' + rev.length + ' videos por revisar', s: 'Solo dime sí o no'} : tu ? {t: tu === 1 ? 'Un cliente te espera' : tu + ' clientes te esperan', s: 'Sofi ya les preguntó todo'} : prog[0] ? {t: 'Todo va bien', s: 'Lo siguiente sale ' + when(prog[0].s.when), p: 1} : {t: '¿Qué hacemos hoy?', s: 'Sube un tatuaje y yo lo edito'},
      proyectos: {t: projs().length ? '¿Qué tatuaje trabajamos?' : 'Sube tu primer tatuaje', s: projs().length ? 'Abre uno o sube otro' : 'Edito tus fotos y armo tus videos'},
      revisar: rev.length ? {t: '¿Te gusta este?', s: rev.length === 1 ? 'Si dices sí, se publica a la mejor hora' : `Tienes ${rev.length} por revisar, van uno por uno`} : {t: 'Nada por revisar', s: prog.length ? plu(prog.length, 'video programado', 'videos programados') : 'Te aviso cuando haya algo listo', p: 1},
      semana: prog[0] ? {t: 'Esto es lo que sigue', s: plu(prog.length, 'publicación programada', 'publicaciones programadas')} : {t: 'No hay nada programado', s: 'Dile que sí a un video y aparece aquí'},
      analista: {t: 'Esto fue lo que más gustó', s: 'El equipo aprende de aquí'},
      clientes: tu ? {t: tu === 1 ? 'Un cliente te espera' : tu + ' clientes te esperan', s: 'Abre el chat y contéstale'} : {t: 'Nadie te espera', s: 'Sofi está atendiendo'},
      ajustes: {t: '¿Qué quieres cambiar?', s: 'Todo se guarda solo'}
    }[sub] || {t: '¿Qué hacemos hoy?'};
  }
  const foco0 = () => sub === 'proyectos' && sub2 ? `<a class="btn sm x-regresa" href="#/exito/proyectos">‹ Todos los proyectos</a>` : '';
  function shell(body) {
    const nRev = pieces().filter(needsYou).length, nCli = convs().filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu').length, nProg = pieces().filter(isProg).length;
    const g = GROUPS.find(x => x.tabs.some(t => t[0] === (sub === 'subir' ? 'proyectos' : sub))) || GROUPS[0];
    const badge = k => k === 'revisar' && nRev ? ` <i>${nRev}</i>` : k === 'semana' && nProg ? ` <i>${nProg}</i>` : k === 'clientes' && nCli ? ` <i>${nCli}</i>` : '';
    const gBadge = x => x.k === 'videos' && nRev ? ` <i>${nRev}</i>` : x.k === 'clientes' && nCli ? ` <i>${nCli}</i>` : '';
    if (view && view.id === 'pzP') return `<section class="ex pz-in-">${foco0()}${body}</section>`; // en Nova Agents el encabezado y las pestañas los pone el panel
    const foco = GU && (sub === 'nuevo' || (sub === 'proyectos' && sub2)), pj = foco && sub2 && projById(sub2), atr = !foco ? ENV.home || '#/' : sub === 'nuevo' ? '#/exito' : sub3 === 'video' && sub4 ? ruta(sub2, 'video/' + (sub4 - 1)) : sub3 ? ruta(sub2) : '#/exito/proyectos';
    return `<section class="ex${GU && paint.igual ? ' igual' : ''}"><div class="room-bar"><a class="ib" href="${atr}" ${foco ? 'data-a="exAtras"' : ''} aria-label="Volver">‹</a><div><h1>${pj ? esc(pj.name) : sub === 'nuevo' ? 'Tatuaje nuevo' : ENV.title || 'Agentes del Éxito'}</h1><small>Tu equipo de Instagram y TikTok · ${D.cfg.on === false ? 'en pausa' : 'activo'}</small></div>${pj ? `<button class="ib nm-b" data-a="exNom" data-id="${pj.id}" aria-label="Cambiar el nombre">${INK.ic('editar')}</button>` : ''}</div>${GU ? `<div class="${foco ? 'g-paso' : ''}">${GU.guiaHTML('exito', dice())}</div>` : ''}
      ${foco ? `<div class="ex-pan">${body}</div>` : GU && !sub ? body : `<nav class="ex-seg">${GROUPS.map(x => `<a href="#/exito${x.tabs[0][0] ? '/' + x.tabs[0][0] : ''}" class="${x === g ? 'on' : ''}"><span>${x.i}</span>${x.n}${gBadge(x)}</a>`).join('')}</nav>
      ${g.tabs.length > 1 ? `<nav class="ex-sub">${g.tabs.map(([k, n]) => `<a href="#/exito${k ? '/' + k : ''}" class="${sub === k || (k === 'proyectos' && sub === 'subir') ? 'on' : ''}">${n}${badge(k)}</a>`).join('')}</nav>` : ''}${body}`}</section>`;
  }
  function needLogin() { return `<div class="x-card x-empty"><p>Inicia sesión con tu cuenta de Google para usar a tus Agentes del Éxito.</p><button class="btn pri" data-a="exLogin">Iniciar sesión con Google</button></div>`; }
  /* sección que se abre (k = nombre para recordar si estaba abierta al redibujar) */
  const fold = (k, icon, title, right, body, cls) => `<details class="x-fold ${cls || ''}" data-k="${k}"><summary><span>${icon}</span><span>${title}</span><small>${right || ''}</small></summary><div>${body}</div></details>`;
  const firma = p => INK ? `<span class="hanko" style="--h:var(--${['carmesi', 'oro', 'jade', 'indigo', 'naranja', 'violeta'][Math.max(0, EMOJIS.indexOf(p.emoji)) % 6]})">${esc((p.name || '?').trim().charAt(0).toUpperCase())}</span>` : p.emoji || '📁';
  const empty = t => `<p class="x-card x-empty">${t}</p>`;

  function checklist() {
    const c = D.cfg, ig = (INFO && INFO.ig && INFO.ig.connected) || (SRV.ig && SRV.ig.connected), push = ENV.noPush ? INFO && INFO.push > 0 : pushOk();
    const rows = [[ig, 'Instagram conectado', 'ajustes'], [!!c.deposit, 'Datos de depósito para Sofi', 'ajustes'], [push, ENV.noPush ? 'Avisos activados (en la Sala de agentes)' : 'Avisos en este celular', 'ajustes'], [projs().length > 0, 'Tu primer proyecto con material', 'proyectos']];
    const left = rows.filter(r => !r[0]); if (!left.length) return '';
    if (GU) { const DI = {'Instagram conectado': ['Conecta tu Instagram', 'Para publicar y atender clientes'], 'Datos de depósito para Sofi': ['Pon tus datos de depósito', 'Sofi los manda cuando te los piden'], 'Avisos en este celular': ['Activa los avisos', 'Te digo cuando haya algo listo'], 'Tu primer proyecto con material': ['Sube tu primer tatuaje', 'Fotos, videos o los dos']}, x = DI[left[0][1]] || [left[0][1], ''];
      return `<div class="es-toca"><span class="el-i">${GU.ic('ajustes')}</span><div class="t"><b>${x[0]}</b><small>${x[1]}${left.length > 1 ? ` · te faltan ${left.length}` : ''}</small></div><button class="btn pri" ${ir(left[0][2])}>Hacerlo ahora</button></div>`; }
    return `<div class="x-card x-todo"><h3 class="x-t">Te falta${left.length > 1 ? 'n' : ''} ${left.length} paso${left.length > 1 ? 's' : ''}</h3>${left.map(([, t, k]) => `<a href="#/exito/${k}"><span>⬜</span><span>${t}</span><span>›</span></a>`).join('')}</div>`;
  }
  function vEquipo() {
    const ps = pieces(), pub = ps.filter(x => x.s.status === 'publicado'), next = ps.filter(isProg).sort((a, b) => a.s.when - b.s.when)[0];
    const nRev = ps.filter(needsYou).length, tu = convs().filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu').length;
    if (GU) {
      const eq = g => `<ul class="x-trail">${TEAM.filter(a => a.g === g).map(a => `<li>${av(a, 64)}<div><b>${a.name} · ${a.role}</b><span class="x-m">${a.what}</span></div></li>`).join('')}</ul>`, op = [];
      fotosListas().slice(0, 2).forEach(f => op.push({ic: 'foto', t: f.foto.n === 1 ? 'Guardar tu foto' : 'Guardar tus fotos', s: f.name, n: f.foto.n, at: ir('proyectos/' + f.id + '/fotos')}));
      if (nRev) op.push({ic: 'ok', t: 'Revisar', s: 'Dime sí o no', n: nRev, at: ir('revisar')});
      op.push({ic: 'subir', t: 'Subir un tatuaje', s: 'Fotos y videos, todo junto', at: ir('nuevo')}); if (projs().length) op.push({ic: 'carpetas', t: 'Mis tatuajes', s: plu(projs().length, 'tatuaje', 'tatuajes'), at: ir('proyectos')}); if (!nRev) op.push({ic: 'cal', t: 'Ver lo programado', s: next ? when(next.s.when) : 'Todavía nada', at: ir('semana')});
      op.push({ic: 'chat', t: 'Mis clientes', s: tu ? 'Te toca contestar' : 'Sofi los atiende', n: tu, at: ir('clientes')}); if (nRev) op.push({ic: 'cal', t: 'Ver lo programado', s: next ? when(next.s.when) : 'Todavía nada', at: ir('semana')});
      op.push({ic: 'grafica', t: 'Cómo nos fue', s: plu(pub.length, 'publicado', 'publicados'), at: ir('analista')});
      return `${nRev || tu ? '' : checklist()}${GU.elige(op, 'uno')}${nRev || tu ? checklist() : ''}${GU.mas('ex-eq', 'Conoce a tu equipo', TEAM.length + ' agentes', `<h4 class="x-sec">Hacen tus videos</h4>${eq('v')}<h4 class="x-sec">Aprenden y vigilan</h4>${eq('a')}<h4 class="x-sec">Atiende a tus clientes</h4>${eq('c')}<p class="x-m">Última revisión: ${ago(SRV.at)}</p>`)}`;
    }
    const list = g => `<ul class="x-trail">${TEAM.filter(a => a.g === g).map(a => `<li>${av(a, 64)}<div><b>${a.name} · ${a.role}</b><span class="x-m">${a.what}</span></div></li>`).join('')}</ul>`, n = g => TEAM.filter(a => a.g === g).length + ' agentes';
    return `<div class="x-card"><div class="x-nums">
        <a href="#/exito/revisar" class="${nRev ? 'hot' : ''}"><b>${nRev}</b><small>por revisar</small></a>
        <a href="#/exito/clientes" class="${tu ? 'hot' : ''}"><b>${tu}</b><small>clientes te esperan</small></a>
        <a href="#/exito/semana"><b>${pub.length}</b><small>publicados</small></a></div>
      <p class="x-m">${next ? '📅 Siguiente publicación: ' + when(next.s.when) : '📅 No hay nada programado.'}</p>
      <a class="btn pri" href="#/exito/proyectos">📤 Subir material</a></div>
      ${checklist()}
      <h3 class="x-h">Cómo funciona</h3>
      <div class="x-card"><ul class="x-trail"><li><span>1️⃣</span><div><b>Subes tus clips y fotos</b><span class="x-m">Un proyecto por tatuaje.</span></div></li><li><span>2️⃣</span><div><b>El equipo arma el contenido</b><span class="x-m">Te avisa cuando está listo.</span></div></li><li><span>3️⃣</span><div><b>Tú dices sí o no</b><span class="x-m">Se publica solo a la mejor hora.</span></div></li></ul></div>
      <h3 class="x-h">Tu equipo</h3>
      <div class="x-solo x-folds">${fold('eq-v', '🎬', 'Hacen tus videos', n('v'), list('v'))}${fold('eq-a', '📊', 'Aprenden y vigilan', n('a'), list('a'))}${fold('eq-c', '💬', 'Atiende a tus clientes', '1 agente', list('c'))}</div>
      <p class="foot">Última revisión del equipo: ${ago(SRV.at)}</p>`;
  }
  function weekCount() {
    const now = Date.now(), d = new Date(new Date().toLocaleString('en-US', {timeZone: TZ})), mon = now - ((d.getDay() + 6) % 7) * 864e5 - (d.getHours() * 3600 + d.getMinutes() * 60) * 1e3, end = mon + 7 * 864e5, c = {reel: 0, post: 0};
    pieces().forEach(x => { const s = x.s; if ((isProg(x) || s.status === 'publicado') && s.when >= mon && s.when < end && s.plan) c[s.plan.kind === 'reel' ? 'reel' : 'post']++; });
    return c;
  }

  /* ───────── Proyectos ───────── */
  const EJ_H = 'Ej. Lo tatué en una expo. Es el perrito de mi cliente y quería llevarlo siempre con él.', EJ_N = 'Ej. Cuenta cómo me fue en la expo, en qué categoría concursé y qué sentí. Al final enseña al perrito terminado.';
  const DURA = [[0, 'Automática'], [30, '30 s'], [45, '45 s'], [60, '1 min'], [90, '1:30'], [120, '2 min']];
  /* lo que va a decir la voz y cuánto dura: manda sobre lo que se le ocurra al equipo */
  const cNarra = (p, v) => `<label class="x-f"><span>¿Qué quieres que narre la voz?</span><small>De qué va el video y qué datos debe decir. Esto manda sobre todo lo demás.</small><textarea class="in" rows="4" data-pn="${p.id}" placeholder="${EJ_N}">${esc(v ? v.t : p.narra || '')}</textarea></label>
      <div class="x-f"><span>Duración del video</span><small>Automática: corto si subes poco, más largo si subes mucho.</small></div><div class="x-chips" style="margin-bottom:14px">${DURA.map(([n, t]) => `<button data-a="exSecs" data-id="${p.id}" data-n="${n}" class="${(+p.secs || 0) === n ? 'on' : ''}" aria-pressed="${(+p.secs || 0) === n}">${t}</button>`).join('')}</div>`;
  function vProyectos() {
    const ps = projs().sort((a, b) => (b.at || 0) - (a.at || 0));
    const line = p => { const pc = pieces().filter(x => x.s.projectId === p.id), rev = pc.filter(needsYou).length, pub = pc.filter(x => x.s.status === 'publicado').length, wk = pc.filter(x => ['nuevo', 'editando'].includes(x.s.status)).length, nf = (p.files || []).filter(f => !f.deleted).length;
      return `<a class="ex-proj" href="#/exito/proyectos/${p.id}"><span class="ex-pe">${firma(p)}${GU && nf ? MIN.html((p.files || []).filter(f => !f.deleted).sort((a, b) => esVid(a) - esVid(b))[0]) : ''}</span><div><b>${esc(p.name)}</b><small>${[nf ? nf + (nf === 1 ? ' archivo' : ' archivos') : 'Sin material', wk ? 'editando…' : '', pub ? pub + (pub === 1 ? ' publicado' : ' publicados') : ''].filter(Boolean).join(' · ')}</small>${rev ? `<small><em>${rev} por revisar</em></small>` : ''}${fotosListas().includes(p) ? `<small><em>${p.foto.n === 1 ? '1 foto lista' : p.foto.n + ' fotos listas'}</em></small>` : ''}</div><span>›</span></a>`; };
    const nv = borr('nuevo') || {}, form = `<label class="x-f"><span>Nombre</span><input class="in" data-a="exPName" placeholder="Ej. Koi en antebrazo" value="${esc(nv.n || '')}"></label>
      <label class="x-f"><span>¿Cuál es la historia?</span><small>Dónde fue, quién es el cliente y por qué eligió ese tatuaje.</small><textarea class="in" rows="4" data-a="exPAbout" placeholder="${EJ_H}">${esc(nv.t || '')}</textarea></label>
      <label class="x-f"><span>¿Qué quieres que narre la voz?</span><small>De qué va el video y qué datos debe decir.</small><textarea class="in" rows="4" data-a="exPNarra" placeholder="${EJ_N}">${esc(nv.v || '')}</textarea></label>
      <button class="btn pri" data-a="exPNew">Crear proyecto</button>`;
    if (GU) {
      return GU.elige([{ic: 'subir', t: ps.length ? 'Subir otro tatuaje' : 'Subir un tatuaje', s: 'Fotos y videos, todo junto', at: ir('nuevo')}], 'uno') + `<div class="ex-projs">${ps.map(line).join('')}</div>`;
    }
    return ps.length ? `<div class="x-solo">${fold('nuevo', '➕', 'Nuevo proyecto', '', form)}</div><h3 class="x-h">Mis proyectos</h3>${ps.map(line).join('')}`
      : `<div class="x-card"><h3 class="x-t">Crea tu primer proyecto</h3><p class="x-m">Uno por tatuaje, cliente o tema. El material de cada uno no se revuelve con otro.</p>${form}</div>`;
  }
  const trabada = () => !!(upl && upl.busy && movio && Date.now() - movio > 12e3);
  function upStatus(u) {
    const g = u.files.filter(f => f.ghost).length, n = u.files.length - g, d = u.files.filter(f => f.done).length;
    if (u.err && !u.busy) return `⚠ ${esc(u.err)}`;
    if (!u.busy && g && d === n) return `${g === 1 ? 'Falta 1 archivo' : `Faltan ${g} archivos`} por subir. La app se cerró y el celular ya no deja ${g === 1 ? 'leerlo: elígelo' : 'leerlos: elígelos'} una vez más y sube. Tus descripciones siguen guardadas.`;
    if (!u.busy) return d === n ? `✅ Listo: ${n} archivo(s) en tu Drive. Escribe con calma qué es cada uno, se guarda solo: el equipo empieza 10 min después de lo último que escribas.` : `${n - d} archivo(s) por subir.`;
    const fs = u.files.filter(f => !f.ghost), bytes = fs.reduce((a, f) => a + f.file.size, 0) || 1, up = fs.reduce((a, f) => a + f.file.size * (f.done ? 1 : f.p || 0), 0);
    return `⬆️ Subiendo ${Math.min(n, d + 1)} de ${n} · <b>${Math.floor(up / bytes * 100)}%</b><br><small class="x-m">${navigator.onLine === false ? 'Sin internet: sigue sola en cuanto vuelva la señal.' : trabada() ? 'No avanza. Toca «Forzar subida» y sigue desde donde se quedó.' : u.note ? esc(u.note) : 'Puedes salir de la app o bloquear el celular: si Android la pausa, sigue sola desde donde se quedó al volver a abrirla.'}</small>`;
  }
  function paintUp() { if (!upl) return; if (GU) pintaUp(); const el = $('.ex-upst'); if (el) el.innerHTML = dib(upStatus(upl)); const fz = $('[data-a="exForce"]'); if (fz) { fz.classList.toggle('pri', trabada()); if (GU) fz.hidden = !trabada(); } upl.files.forEach((f, i) => { const b = $(`.ex-bar i[data-bi="${i}"]`); if (b) b.style.width = Math.round((f.done ? 1 : f.p || 0) * 100) + '%'; const n = f.done && $(`[data-bn="${i}"]`); if (n && !n.dataset.ok) { n.dataset.ok = 1; n.innerHTML = dib('✅'); const m = $(`[data-bs="${i}"]`); if (m) m.textContent = (f.file.size / 1048576).toFixed(1) + ' MB · subido'; } }); }
  function vProyecto(id) {
    if (GU) return vTatuaje(id);
    const p = projById(id); if (!p || p.deleted) return '<p class="x-card">Ese proyecto ya no existe. <a href="#/exito/proyectos">Ver proyectos</a></p>';
    rescata(id); const hb = borr(HK(id));
    const u = upl && upl.pid === id ? upl : {files: [], pid: id}, files = (p.files || []).filter(f => !f.deleted), pc = pieces().filter(x => x.s.projectId === id);
    const left = u.files.filter(falta).length, ghosts = u.files.some(f => f.ghost), vid = f => esVid(f.file);
    return `<div class="x-card"><div class="x-ph"><button class="ex-pe" data-a="exPEmoji" data-id="${id}" aria-label="Cambiar ícono">${firma(p)}</button><div><h3 class="x-t">${esc(p.name)}</h3><p class="x-m">${files.length} ${files.length === 1 ? 'archivo' : 'archivos'} · ${pc.length} ${pc.length === 1 ? 'pieza' : 'piezas'}</p></div></div>
      <label class="x-f"><span>¿Cuál es la historia?</span><small>Dónde fue, quién es el cliente y por qué eligió ese tatuaje.</small><textarea class="in" rows="4" data-pa="${id}" placeholder="${EJ_H}">${esc(hb ? hb.t : p.about || '')}</textarea></label>${cNarra(p, borr(HN(id)))}</div>
      <div class="x-card"><h3 class="x-t">Subir material</h3><p class="x-m">Súbelos en el orden en que pasó. Todo se usa en un solo Reel que cuenta la historia.</p>
      <div class="x-two"><button class="btn ${u.files.length ? '' : 'pri'} ex-pick" data-a="exPick" data-t="video" data-pid="${id}">🎬 Videos</button><button class="btn ${u.files.length ? '' : 'pri'} ex-pick-f" data-a="exPick" data-t="image" data-pid="${id}">📷 Fotos</button></div>
      ${u.files.length ? `<div class="ex-upst ex-alert">${upStatus(u)}</div>
        ${u.busy ? `<button class="btn ${trabada() ? 'pri' : ''}" data-a="exForce">Forzar subida</button>` : ''}
        ${!u.busy && ghosts ? `<button class="btn ${left ? '' : 'pri'}" data-a="exFalta" data-t="${u.files.some(f => f.ghost && vid(f)) ? 'video' : 'image'}" data-pid="${id}">Forzar subida · elegir ${u.files.filter(f => f.ghost).length === 1 ? 'el que falta' : 'los que faltan'}</button>` : ''}
        ${!u.busy && left ? `<button class="btn pri" data-a="exSend" data-pid="${id}">${hasDrive() ? (u.err ? 'Forzar subida · ' : '🚀 Subir ') : '🔑 Dar permiso de Drive y subir '}${left} ${left === 1 ? 'archivo' : 'archivos'}</button>` : ''}` : ''}
      <div class="ex-files">${u.files.map((f, i) => `<div class="ex-file"><div class="x-th">${!f.url ? (vid(f) ? '🎬' : '📷') : vid(f) ? `<video src="${f.url}#t=0.5" muted playsinline preload="metadata"></video>` : `<img src="${f.url}" alt="">`}<span data-bn="${i}"${f.done ? ' data-ok="1"' : ''}>${f.done ? '✅' : i + 1}</span></div>
        <div><b>${esc(f.file.name)}</b><small data-bs="${i}">${(f.file.size / 1048576).toFixed(1)} MB${f.done ? ' · subido' : f.ghost ? ' · falta subirlo' : ''}</small></div><button class="ib" data-a="exRm" data-i="${i}" aria-label="Quitar">✕</button>
        <div class="x-wide">${f.ghost ? `<button class="btn pri" data-a="exFalta" data-i="${i}" data-t="${vid(f) ? 'video' : 'image'}" data-pid="${id}">Subir ${vid(f) ? 'este video' : 'esta foto'}</button>` : ''}<div class="ex-bar"><i data-bi="${i}" style="width:${Math.round((f.done ? 1 : f.p || 0) * 100)}%"></i></div><input class="in" data-a="exNote" data-i="${i}" placeholder="¿Qué es? Ej. plantilla, sombras…" value="${esc(f.note || '')}">
        ${vid(f) ? `<label class="x-sw"><span>Es un Reel viral de otra cuenta<small>No se publica: solo copiamos su ritmo</small></span><input type="checkbox" data-a="exRefCk" data-i="${i}" ${f.ref ? 'checked' : ''}></label>` : ''}</div></div>`).join('')}</div>
      ${u.files.length && !u.busy && !left && !ghosts ? `<button class="btn" data-a="exClr">✓ Listo, limpiar lista</button>` : ''}</div>
      ${u.busy ? '' : makingCard(p)}
      <h3 class="x-h">Contenido</h3>${pc.length ? sortP(pc).map(x => piece(x.id)).join('') : empty('Aún no hay nada. Sube material y en unos 30–60 minutos el equipo arma tus Reels y publicaciones.')}
      ${files.length ? `<button class="btn" data-a="exMore" data-id="${id}">✨ Crear más contenido con este material</button>
      <div class="x-solo" style="margin-top:12px">${fold('mat', '🗂️', 'Material subido', files.length, `<p class="x-m">Este es el orden de la historia: muévelo con las flechas. Escribe qué es cada uno; se guarda solo.</p><ul class="x-mat">${files.map((f, i) => `<li><span>${f.ref ? '🔥' : /^video/.test(f.type) ? '🎬' : '🖼️'}</span><div>${esc(f.name)}${f.ref ? '<small>Viral de referencia</small>' : ''}<input class="in" style="margin-top:6px" data-mn="${esc(f.driveId)}" placeholder="¿Qué es? Ej. plantilla, sombras…" value="${esc((borr('n:' + f.driveId) || {t: f.note || ''}).t)}"></div><button class="ib" data-a="exMove" data-d="-1" data-pid="${id}" data-id="${esc(f.driveId)}" aria-label="Subir" ${i ? '' : 'disabled'}>↑</button><button class="ib" data-a="exMove" data-d="1" data-pid="${id}" data-id="${esc(f.driveId)}" aria-label="Bajar" ${i < files.length - 1 ? '' : 'disabled'}>↓</button></li>`).join('')}</ul>`)}</div>` : ''}
      <button class="btn quiet" data-a="exPDel" data-id="${id}">🗑️ Borrar proyecto</button>`;
  }

/* ───────── Dentro de INKBOT: un proyecto = un tatuaje ─────────
     Se sube todo junto (fotos y videos). Las fotos se editan solas; el video solo se hace si él lo pide, y solo entonces se pregunta qué sale,
     qué se ve, la historia, la voz y la duración. Cada pantalla tiene su dirección, así el «atrás» del celular baja un nivel a la vez:
     #/exito/nuevo · #/exito/proyectos/<id> (qué hacer) · …/fotos · …/video/0…4 · …/contenido
     Lo que pide queda en p.pides = [{id, at, kind: 'reel'|'carrusel', ks: ['nombre|tamaño']}] y p.flujo = 2: el servidor ya no arma nada que no pidió. */
  let sub3 = '', sub4 = 0, despues = '', fuera = {}; // despues: «lo elijo después» en color o negro · fuera: lo que quitó del video
  const ruta = (id, x) => '#/exito/proyectos/' + id + (x ? '/' + x : ''), a_ = h => `data-a="exIr" data-h="${h}"`;
  const VQ = [['¿Qué sale en el video?', 'toca para quitar o poner'], ['¿Qué se ve en cada uno?', 'con pocas palabras basta'], ['¿Cuál es la historia?', 'dónde fue y por qué lo eligió'], ['¿Qué debe decir la voz?', 'vacío, el equipo lo escribe'], ['¿Cuánto dura?', 'o que se ajuste sola']];
  /* todo el material en su orden: lo que ya subió y lo que va subiendo */
  function mats(p) {
    const v = new Set(), o = [], u = upl && upl.pid === p.id ? upl.files : []; (p.files || []).filter(f => !f.deleted).forEach(f => { const k = MIN.k(f); if (v.has(k)) return; v.add(k); const q = u.find(x => MIN.k(x.file) === k); o.push({k, name: f.name, size: f.size, type: f.type, id: f.driveId, ref: !!f.ref, note: q ? q.note || '' : notaDe(f)}); });
    u.forEach(x => { const k = MIN.k(x.file); if (!v.has(k)) { v.add(k); o.push({k, name: x.file.name, size: x.file.size, type: x.file.type, id: '', ref: !!x.ref, note: x.note || '', falta: true}); } }); return o;
  }
  const enVideo = p => mats(p).filter(x => !x.ref && !(fuera[p.id] || new Set()).has(x.k)), MAXV = 16;
  const notaDe = f => (borr('n:' + f.driveId) || {t: f.note || ''}).t;
  const pct = fs => { const b = fs.reduce((a, f) => a + f.file.size, 0); return b ? fs.reduce((a, f) => a + f.file.size * (f.done ? 1 : f.p || 0), 0) / b : 0; };
  /* La subida en grande: tus archivos vuelan a la nube; al terminar se sella y se recoge */
  const notaUp = u => navigator.onLine === false ? 'Sin internet. Sigue sola en cuanto vuelva la señal.' : trabada() ? 'No avanza. Toca «Forzar subida» y sigue desde donde se quedó.' : u.note ? esc(u.note) : 'Puedes salir de la app: si Android la pausa, sigue sola al volver.';
  function datoUp(u) { const fs = u.files.filter(f => !f.ghost), d = fs.filter(f => f.done).length, p = pct(fs); return {t: d === fs.length ? 'Ya subieron todos' : `Subiendo ${Math.min(fs.length, d + 1)} de ${fs.length}`, p: Math.floor(p * 100) + '%', w: p}; }
  function subeHTML(u) {
    const fin = !u.busy && Date.now() - (u.finAt || 0) < 1500; if (!u.busy && !fin) return ''; const d = datoUp(u), v = u.files.filter(f => !f.ghost), q = v.filter(falta), c = (q.length ? q : v).slice(0, 3);
    return `<div class="x-sub${fin ? ' fin' : ''}"><div class="x-sub-in"><div class="x-vuelo n${c.length}" aria-hidden="true">${c.map((f, i) => `<span style="--i:${i}">${MIN.html(f.file)}</span>`).join('')}<svg class="x-nube" viewBox="0 0 120 70"><path d="M28 62a18 18 0 0 1-3-35.700 24 24 0 0 1 45-9.300 19 19 0 0 1 27 17A14.500 14.500 0 0 1 94 62z"/><path class="r" d="M34 50a9 9 0 1 1 9-9 5 5 0 0 1-9 2M62 47a11 11 0 1 1 11-11 6 6 0 0 1-11 2M82 52a7 7 0 1 1 7-7"/><path class="v" d="M44 40l12 12 24-26"/></svg></div>
      <div class="x-sub-t"><b data-su="t">${d.t}</b><strong data-su="p">${d.p}</strong></div><div class="x-sub-b"><i data-su="b" style="transform:scaleX(${d.w.toFixed(3)})"></i></div><small data-su="n">${dib(notaUp(u))}</small></div></div>`;
  }
  /* chica: un renglón, para las pantallas donde está haciendo otra cosa */
  const subeMini = u => u.busy ? `<p class="ft-nota" role="status">${INK.ic('cargando', 'gira')}<span data-su="m">${datoUp(u).t}, ${datoUp(u).p}</span></p>` : '';
  function pintaUp() {
    if (sub2 !== upl.pid) return; const d = datoUp(upl), pon = (k, v) => { const e = $(`[data-su="${k}"]`, view); if (e && e.innerHTML !== v) e.innerHTML = v; }, b = $('[data-su="b"]', view);
    pon('t', d.t); pon('p', d.p); pon('n', dib(notaUp(upl))); pon('m', d.t + ', ' + d.p); if (b) b.style.transform = `scaleX(${d.w.toFixed(3)})`;
  }
  /* terminó de subir: la lista ya no hace falta, todo vive en el proyecto */
  async function suelta(u) { if (!u || upl !== u || u.busy || u.files.some(f => !f.done)) return; await guardaNotas().catch(() => {}); if (upl !== u || u.busy || u.files.some(f => !f.done)) return; borrSet(u.pid, null); u.files.forEach(f => f.url && URL.revokeObjectURL(f.url)); upl = null; suave(paint); }
  const problema = (u, id) => { // lo que necesita que él haga algo
    if (u.busy) return `<button class="btn pri" data-a="exForce" ${trabada() ? '' : 'hidden'}>Forzar subida</button>`; // solo si se trabó
    const g = u.files.filter(f => f.ghost), l = u.files.filter(falta).length; if (!u.err && !g.length && !l) return '';
    return `<div class="ex-upst ex-alert" role="status">${upStatus(u)}</div>${g.length ? `<button class="btn ${l ? '' : 'pri'}" data-a="exFalta" data-t="${g.some(f => esVid(f.file)) ? g.some(f => !esVid(f.file)) ? 'todo' : 'video' : 'image'}" data-pid="${id}">Elegir ${g.length === 1 ? 'el que falta' : 'los que faltan'}</button>` : ''}${l ? `<button class="btn pri" data-a="exSend" data-pid="${id}">${hasDrive() || fijo() ? (u.err ? 'Forzar subida: ' : '🚀 Subir ') : '🔑 Dar permiso de Drive y subir '}${l} ${l === 1 ? 'archivo' : 'archivos'}</button>` : ''}`;
  };
  function vNuevo() {
    return `<div class="nv"><button type="button" class="nv-b" data-a="exPick" data-t="todo" data-pid=""><span class="nv-i" aria-hidden="true"><i>${INK.ic('foto')}</i><i>${INK.ic('video')}</i></span><b>Elegir fotos y videos</b></button><div class="nv-s"><button type="button" class="btn quiet" data-a="exPick" data-t="image" data-pid="">Solo fotos</button><button type="button" class="btn quiet" data-a="exPick" data-t="video" data-pid="">Solo videos</button></div></div>`;
  }
  const renglon = (p, x, i, n, orden) => `<div class="vd"><span class="x-th">${MIN.html(x)}</span><div><input class="in" data-nk="${esc(x.k)}" data-pid="${p.id}" aria-label="Qué se ve en el ${i + 1}" placeholder="${esVid(x) ? 'Ej. aquí estoy sombreando' : 'Ej. el resultado'}" value="${esc(x.note)}">${orden ? `<div class="vd-o">${x.ref ? '<small>Ritmo de referencia</small>' : `<small>${x.falta ? 'Subiendo' : esVid(x) ? 'Video' : 'Foto'}</small>`}<button class="ib" data-a="exMove" data-d="-1" data-pid="${p.id}" data-id="${esc(x.id)}" aria-label="Subir" ${i && x.id ? '' : 'disabled'}>↑</button><button class="ib" data-a="exMove" data-d="1" data-pid="${p.id}" data-id="${esc(x.id)}" aria-label="Bajar" ${i < n - 1 && x.id ? '' : 'disabled'}>↓</button><button class="ib" data-a="exQuita" data-pid="${p.id}" data-k="${esc(x.k)}" aria-label="Quitar">✕</button></div>` : ''}</div></div>`;
  function vVideo(p) {
    const q = sub4, M = mats(p), E = enVideo(p), hb = borr(HK(p.id)), nb = borr(HN(p.id)); let h = '';
    if (q === 0) h = `<div class="vs">${M.filter(x => !x.ref).map(x => { const n = E.findIndex(y => y.k === x.k), on = n >= 0; return `<button type="button" class="vs-b${on ? ' on' : ''}" data-a="exSel" data-id="${p.id}" data-k="${esc(x.k)}" aria-pressed="${on}" aria-label="${esVid(x) ? 'Video' : 'Foto'} ${esc(x.note || x.name)}">${MIN.html(x)}${esVid(x) ? `<span class="vs-v" aria-hidden="true">${INK.ic('play')}</span>` : ''}<i>${on ? n + 1 : ''}</i></button>`; }).join('')}</div>`;
    else if (q === 1) h = `<div class="vds">${E.map((x, i) => renglon(p, x, i, E.length)).join('')}</div>${M.filter(esVid).length > 1 ? GU.mas('ex-ref', 'Copiar el ritmo de un Reel viral', M.filter(x => x.ref).length || '', `<p class="x-m">Si subiste un Reel de otra cuenta, márcalo. No sale en tu video, solo se copia su ritmo.</p>${M.filter(esVid).map(x => `<label class="x-sw"><span>${esc(x.note || x.name)}</span><input type="checkbox" data-a="exRefK" data-pid="${p.id}" data-k="${esc(x.k)}" ${x.ref ? 'checked' : ''}></label>`).join('')}`) : ''}`;
    else if (q === 2) h = `<textarea class="in" rows="6" data-pa="${p.id}" aria-label="La historia" placeholder="${EJ_H}">${esc(hb ? hb.t : p.about || '')}</textarea>`;
    else if (q === 3) h = `<textarea class="in" rows="6" data-pn="${p.id}" aria-label="Lo que dice la voz" placeholder="${EJ_N}">${esc(nb ? nb.t : p.narra || '')}</textarea>`;
    else h = `<div class="x-chips x-dura">${DURA.map(([n, t]) => `<button data-a="exSecs" data-id="${p.id}" data-n="${n}" class="${(+p.secs || 0) === n ? 'on' : ''}" aria-pressed="${(+p.secs || 0) === n}">${t}</button>`).join('')}</div>`;
    return `<div class="x-card">${h}<div class="x-pie">${q ? `<button class="btn" data-a="exVa" data-id="${p.id}" data-n="${q - 1}" aria-label="Atrás">${GU.ic('atras')}</button>` : ''}<button class="btn pri" ${q < VQ.length - 1 ? `data-a="exVa" data-id="${p.id}" data-n="${q + 1}">Continuar` : `data-a="exCrea" data-id="${p.id}">Crear mi video`}</button></div></div>`;
  }
  /* «¿Qué hacemos con este tatuaje?»: solo sale lo que se puede hacer, y lo más urgente va primero */
  function vQue(p, pc) {
    const df = datoFot(p), t = p.foto || {}, M = mats(p), nv = M.filter(x => esVid(x) && !x.ref).length, rev = pc.filter(needsYou).length, mk = makingCard(p), lista = fotosListas().includes(p), u = upl && upl.pid === p.id ? upl : null, op = [];
    if (rev) op.push({o: 0, ic: 'ok', t: rev === 1 ? 'Revisar lo que está listo' : `Revisar ${rev} que están listos`, s: 'Dime sí o no', n: rev, at: a_(ruta(p.id, 'contenido'))});
    if (df.n) op.push({o: lista ? 1 : t.tipo && df.va ? 2 : t.baja ? 4 : 2, ic: 'foto', t: df.n === 1 ? 'Tu foto' : `Tus ${df.n} fotos`, s: !t.tipo ? 'Editarlas todas iguales' : df.va ? `Editando, van ${df.ok} de ${df.n}` : lista ? 'Ya editadas, listas para guardar' : df.ok ? 'Ya las guardaste' : 'Editarlas', at: a_(ruta(p.id, 'fotos'))});
    if (nv) op.push({o: 3, ic: 'video', t: pc.some(x => esReel(x.s)) || (p.pides || []).some(x => x.kind === 'reel') ? 'Hacer otro video' : 'Hacer un video', s: `Con ${nv === 1 ? 'tu video' : `tus ${nv} videos`}${df.n ? ' y tus fotos' : ''}, tú eliges`, at: a_(ruta(p.id, 'video'))});
    if (pc.length && !rev) op.push({o: 5, ic: 'carpetas', t: 'Lo que ya se hizo', s: plu(pc.length, 'publicación', 'publicaciones'), at: a_(ruta(p.id, 'contenido'))});
    op.sort((a, b) => a.o - b.o); op.push({ic: 'mas', t: M.length ? 'Agregar fotos o videos' : 'Subir fotos y videos', s: 'Del mismo tatuaje', at: `data-a="exPick" data-t="todo" data-pid="${p.id}"`});
    return `${u ? subeHTML(u) + problema(u, p.id) : ''}${mk}${GU.elige(op, op[0].o <= (mk ? 1 : 3) || !M.length ? 'uno' : '')}${M.length ? GU.mas('mat', 'Material subido', M.length, `<p class="x-m">El orden es el de la historia.</p><div class="vds">${M.map((x, i) => renglon(p, x, i, M.length, true)).join('')}</div>`) : ''}<button class="btn quiet" data-a="exPDel" data-id="${p.id}">🗑️ Borrar este tatuaje</button>`;
  }
  const faltaTipo = p => { const d = datoFot(p); return d.n > 0 && !(p.foto && p.foto.tipo); };
  const pregTipo = (p, pc) => sub3 === 'fotos' ? faltaTipo(p) : !sub3 && faltaTipo(p) && !pc.length && despues !== p.id; // solo si hay fotos; en un proyecto viejo, al entrar a ellas
  function vTatuaje(id) {
    const p = projById(id); if (!p || p.deleted) return '<p class="x-card">Ese tatuaje ya no existe.</p>'; rescata(id); if (vTatuaje.id !== id) { vTatuaje.id = id; FOT.anda(id); }
    const pc = pieces().filter(x => x.s.projectId === id), u = upl && upl.pid === id ? upl : null; let h;
    if (pregTipo(p, pc)) h = `<div class="x-card">${eligeTipo(p)}</div>${sub3 ? '' : `<button class="btn quiet" data-a="exDespues" data-id="${id}">Lo elijo después</button>`}${u ? subeMini(u) + (u.busy ? '' : problema(u, id)) : ''}`;
    else if (sub3 === 'fotos' && datoFot(p).n) h = `<div class="x-card">${vFotos(p)}</div>${u ? subeMini(u) + (u.busy ? '' : problema(u, id)) : ''}`;
    else if (sub3 === 'video' && mats(p).some(esVid)) h = vVideo(p) + (u ? subeMini(u) : '');
    else if (sub3 === 'contenido') h = `${makingCard(p)}${pc.length ? sortP(pc).map(x => piece(x.id)).join('') : empty('Todavía no hay nada hecho.')}`;
    else h = vQue(p, pc);
    return h;
  }
  /* hacia adelante entra por la derecha; hacia atrás, por la izquierda */
  const nivel = () => sub === 'nuevo' ? 1 : sub === 'proyectos' && sub2 ? sub3 ? 3 + (sub3 === 'video' ? sub4 : 0) : 2 : 0;
  async function pideNombre(p) {
    const el = document.createElement('div'); el.className = 'ex-preg ink'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Nombre del tatuaje');
    el.innerHTML = `<form><h3>¿Cómo se llama este tatuaje?</h3><input class="nm" maxlength="60" autocomplete="off" value="${esc0(p.name)}" aria-label="Nombre"><button type="submit" class="pri">Guardar</button><button type="button" data-v="">Volver</button></form>`; document.body.appendChild(el); const i = $('.nm', el); i.focus(); i.select();
    return new Promise(ok => { const fin = v => { document.removeEventListener('keydown', k); el.remove(); ok(v); }, k = e => { if (e.key === 'Escape') fin(''); }; document.addEventListener('keydown', k); el.addEventListener('submit', e => { e.preventDefault(); fin(i.value.trim()); }); el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-v]')) fin(''); }); });
  }

  /* ───────── Fotos del tatuaje (solo dentro de INKBOT) ─────────
     Él dice si es a color o en tinta negra y TODAS las fotos del proyecto se editan con la misma receta (js/fotos-motor.js: ajustes
     fotográficos reales, sin IA generativa). Trabaja en este celular, en segundo plano, mientras los archivos suben; el resultado a resolución
     original se guarda aquí mismo. Cada foto sale con y sin el destello rojo del fondo y él elige en cada una.
     En el proyecto solo queda p.foto = {tipo, F, med, luz (todas), luces {foto: 1|0}, lista, baja, n}: con eso cualquier aparato (y el
     servidor, para el carrusel) saca exactamente la misma edición. */
  const FV = 1, FUERZA = [[.7, 'Suave'], [1, 'Normal'], [1.3, 'Fuerte']]; // FV = VER de fotos-motor.js
  const esFoto = f => !f.deleted && !f.ref && tipo(f) === 'image', conLuz = (t, k) => t.luces && t.luces[k] != null ? !!t.luces[k] : t.luz == null ? t.tipo === 'negro' : !!t.luz; // sin elegir: en tinta negra sí, a color no
  function fotosDe(p) { // las del proyecto en su orden y, al final, las que todavía suben
    const v = new Set(), o = [], mete = (f, id) => { const k = MIN.k(f); if (!v.has(k)) { v.add(k); o.push({k, name: f.name, size: f.size, type: f.type, id}); } };
    (p.files || []).filter(esFoto).forEach(f => mete(f, f.driveId)); if (upl && upl.pid === p.id) upl.files.filter(f => tipo(f.file) === 'image').forEach(f => mete(f.file, '')); return o;
  }
  const FOT = {
    r: {}, on: '', otra: false, ws: [], esp: new Map(), n: 0, src: null, p: null, recien: new Set(), fs: new Map(), // fs: lo que acaba de elegir, hasta que queda editado
    db() { return this.p = this.p || new Promise((ok, ko) => { const r = indexedDB.open('exito-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => { this.p = null; ko(r.error); }; }); },
    async tx(modo, fn) { const d = await this.db(); return new Promise((ok, ko) => { const t = d.transaction('f', modo), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); }); },
    id: (pid, k) => pid + '|' + k,
    ver: t => [FV, t.tipo, t.F || 1, t.med ? t.med.id : 0].join('/'),
    st(p, x) { const r = this.r[this.id(p.id, x.k)], v = p.foto ? this.ver(p.foto) : ''; return r && r.v === v ? r : r && r.ga ? {st: 'fila', ga: r.ga} : {st: 'fila'}; },
    async guia(p) { const L = fotosDe(p); return {L, ok: L.filter(x => this.st(p, x).st === 'listo'), mal: L.filter(x => this.st(p, x).st === 'mal')}; },
    /* Workers: dos o tres a la vez, según el celular; se apagan al terminar */
    async arranca() {
      if (this.ws.length) return; if (!this.src) { const r = await fetch(BASE + 'js/fotos-motor.js?v=' + FV); if (!r.ok) throw new Error('motor'); this.src = URL.createObjectURL(new Blob([await r.text()], {type: 'text/javascript'})); }
      const n = (navigator.deviceMemory || 4) >= 8 && (navigator.hardwareConcurrency || 4) >= 8 ? 3 : (navigator.deviceMemory || 4) >= 4 ? 2 : 1;
      for (let i = 0; i < n; i++) { const w = new Worker(this.src); w.onmessage = e => { const j = this.esp.get(e.data.id); if (!j) return; if (e.data.p != null) return j.av && j.av(e.data.p); this.esp.delete(e.data.id); w.libre = true; e.data.error ? j.ko(new Error(e.data.error)) : j.ok(e.data); }; w.onerror = () => { [...this.esp].filter(([, j]) => j.w === w).forEach(([id, j]) => { this.esp.delete(id); j.ko(new Error('motor')); }); w.libre = true; }; w.libre = true; this.ws.push(w); }
    },
    apaga() { this.ws.forEach(w => w.terminate()); this.ws = []; },
    pide(m, av) { const w = this.ws.find(x => x.libre), id = ++this.n; w.libre = false; return new Promise((ok, ko) => { this.esp.set(id, {ok, ko, av, w}); w.postMessage(Object.assign({id}, m)); }); },
    async todos(L, fn) { let i = 0; await Promise.all(this.ws.map(async () => { while (i < L.length) { const n = i++; await fn(L[n], n); } })); },
    /* el original: el que acaba de elegir, la copia que se guarda mientras sube, el que ya se editó antes o el de su Drive (por el servidor) */
    async original(p, x) {
      const f = this.fs.get(this.id(p.id, x.k)); if (f) try { await f.slice(0, 1).arrayBuffer(); return f; } catch {}
      const g = await this.tx('readonly', o => o.get(this.id(p.id, x.k))).catch(() => null); if (g && g.orig) return g.orig;
      const c = await COP.lee(p.id, {file: x}); if (c) return c; const q = ((projById(p.id) || {}).files || []).find(y => !y.deleted && MIN.k(y) === x.k), id = q && q.driveId; if (!id) throw new Error('SUBE'); // pudo terminar de subir mientras tanto
      const r = await fetch(W + '/foto/' + id, {headers: {authorization: 'Bearer ' + await fbAuth().currentUser.getIdToken()}}); if (!r.ok) throw new Error('RED'); return r.blob();
    },
    pon(p, x, o) { const k = this.id(p.id, x.k), a = this.r[k]; if (a && o.st === 'listo') ['g', 'gL', 'ver', 'verL', 'antes'].forEach(q => a[q] && URL.revokeObjectURL(a[q])); const r = this.r[k] = Object.assign({}, a && a.ga ? {ga: a.ga} : {}, o); ['g', 'gL', 'ga', 'ver', 'verL', 'antes'].forEach(q => { if (r[q] && typeof r[q] !== 'string') r[q] = URL.createObjectURL(r[q]); }); return r; },
    avance(p, x, n) { const el = $(`.ft[data-k="${CSS_(x.k)}"]`, view); if (el && sub2 === p.id) el.style.setProperty('--p', n.toFixed(3)); },
    /* Edita lo que falte de un proyecto. Se puede llamar cuantas veces sea: si ya está trabajando, al terminar vuelve a revisar */
    async anda(pid) {
      const p0 = projById(pid); if (!GU || !p0 || p0.deleted || !p0.foto || !p0.foto.tipo || !window.OffscreenCanvas || !window.indexedDB) return;
      if (this.on) { this.otra = this.otra && this.otra !== pid ? this.otra : pid; return; } this.on = pid; let hechas = 0;
      try {
        for (let vuelta = 0; vuelta < 6; vuelta++) {
          const p = projById(pid); if (!p || p.deleted) break; let v = this.ver(p.foto); const L = fotosDe(p);
          for (const x of L) if (this.st(p, x).st !== 'listo') { const g = await this.tx('readonly', o => o.get(this.id(pid, x.k))).catch(() => null); if (g && g.v === v) this.pon(p, x, {st: 'listo', v, g: g.g, gL: g.gL, ga: g.ga, ver: g.ver, verL: g.verL, antes: g.antes, W: g.W, H: g.H}); }
          const pend = L.filter(x => this.st(p, x).st === 'fila'); if (!pend.length) break; suave(paint); await this.arranca();
          if (!p.foto.med) { // la receta sale de todas juntas
            const ds = []; await this.todos(pend, async x => { try { const r = await this.pide({op: 'mide', blob: await this.original(p, x)}); ds.push(r.datos); this.pon(p, x, {st: 'fila', ga: r.ga}); } catch (e) { this.pon(p, x, {st: 'mal', v, err: e.message}); } });
            if (!ds.length) break; const m = (await this.pide({op: 'resume', ds})).med, q = projById(pid); if (!q || q.deleted) break; if (!q.foto.med) { m.id = uid(); q.foto.med = m; save().catch(() => {}); } p.foto = q.foto; v = this.ver(q.foto); L.forEach(x => { const r = this.r[this.id(pid, x.k)]; if (r && r.st === 'mal') r.v = v; }); suave(paint);
          }
          const med = p.foto.med, o = {tipo: p.foto.tipo, fuerza: p.foto.F || 1}, q = pend.filter(x => this.st(p, x).st === 'fila');
          await this.todos(q, async x => {
            if (this.ver(projById(pid).foto) !== v) return; // cambió los ajustes: se empieza otra vez con los nuevos
            try {
              this.pon(p, x, {st: 'edita', v}); const b = await this.original(p, x), r = await this.pide({op: 'edita', blob: b, med, o, sem: L.indexOf(x)}, n => this.avance(p, x, n)); if (this.ver(projById(pid).foto) !== v) return;
              const orig = new Blob([await b.arrayBuffer()], {type: b.type || x.type}), rec = {v, g: r.g, gL: r.gL, ga: r.ga, ver: r.ver, verL: r.verL, antes: r.antes, W: r.W, H: r.H, full: r.full, fullL: r.fullL, orig, at: Date.now()};
              let guardo = true; await this.tx('readwrite', s => s.put(rec, this.id(pid, x.k))).catch(() => { guardo = false; }); hechas++; this.recien.add(x.k); this.fs.delete(this.id(pid, x.k));
              this.pon(p, x, {st: 'listo', v, g: r.g, gL: r.gL, ga: r.ga, ver: r.ver, verL: r.verL, antes: r.antes, W: r.W, H: r.H, full: guardo ? null : r.full, fullL: guardo ? null : r.fullL});
            } catch (e) { this.pon(p, x, {st: 'mal', v, err: e.message}); console.warn('[Fotos]', e.message); }
            suave(paint);
          });
        }
      } catch (e) { console.warn('[Fotos]', e && e.message); const p = projById(pid); if (p) fotosDe(p).filter(x => this.st(p, x).st !== 'listo').forEach(x => this.pon(p, x, {st: 'mal', v: this.ver(p.foto), err: 'RED'})); }
      this.apaga(); this.on = ''; const p = projById(pid);
      if (p && hechas) { const L = fotosDe(p), n = L.filter(x => this.st(p, x).st === 'listo').length; if (n) { Object.assign(p.foto, {lista: Date.now(), n}); save().catch(() => {}); if (n === L.length) this.avisa(p, n); this.limpia(); } }
      suave(paint); setTimeout(() => this.recien.clear(), 1200); const o = this.otra; this.otra = false; if (o) this.anda(o);
    },
    avisa(p, n) {
      const t = n === 1 ? 'Tu foto está lista' : `Tus ${n} fotos están listas`, aqui = location.hash.startsWith('#/exito') && sub2 === p.id && sub3 === 'fotos';
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification(t, {body: `«${p.name}», todas con la misma edición. Toca para guardarlas.`, tag: 'exito-fotos', icon: 'icon-192.png', data: {url: `./#/exito/proyectos/${p.id}/fotos`}})).catch(() => {}); else if (!aqui) toast('✅ ' + t);
    },
    /* en el celular se quedan las fotos de los 4 tatuajes más recientes; las demás se vuelven a sacar solas si abre ese proyecto */
    async limpia() { try { const ks = await this.tx('readonly', o => o.getAllKeys()), vivos = projs().filter(p => p.foto).sort((a, b) => (b.foto.lista || 0) - (a.foto.lista || 0)).slice(0, 4).map(p => p.id), fuera = ks.filter(k => !vivos.includes(String(k).split('|')[0])); if (fuera.length) await this.tx('readwrite', o => { fuera.forEach(k => o.delete(k)); }); } catch {} },
    async full(p, x) { const r = this.st(p, x), q = conLuz(p.foto, x.k) ? 'fullL' : 'full'; if (r[q]) return r[q]; const g = await this.tx('readonly', o => o.get(this.id(p.id, x.k))); if (!g || !g[q]) throw new Error('Esa foto ya no está en este celular. Vuelve a entrar al proyecto y se edita otra vez.'); return g[q]; },
    nombre(p, x) { const s = p.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'tatuaje'; return `${s}-${String(fotosDe(p).findIndex(y => y.k === x.k) + 1).padStart(2, '0')}-v.sobrontt.jpg`; },
    async guarda(p, L) { for (const [i, x] of L.entries()) { const u = URL.createObjectURL(await this.full(p, x)), l = document.createElement('a'); l.href = u; l.download = this.nombre(p, x); document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); if (i < L.length - 1) await sleep(450); } },
    /* con o sin destello: una foto (k) o todas. Se ve al instante porque las dos versiones ya están hechas */
    luz(p, k, si) { p.foto = Object.assign({}, p.foto, k ? {luces: Object.assign({}, p.foto.luces, {[k]: si ? 1 : 0})} : {luz: si, luces: {}}); if ((p.foto.baja || 0) >= (p.foto.lista || 1)) p.foto.lista = Date.now(); save().catch(() => {});
      $$('.ft.listo', view).forEach(e => { const on = conLuz(p.foto, e.dataset.k), b = $('.ft-foco', e); e.classList.toggle('luz', on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const L = fotosDe(p).map(x => conLuz(p.foto, x.k)); $$('[data-a="exFtLuces"]', view).forEach(b => { const on = L.every(y => y === (b.dataset.v === '1')); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); },
    cambia(p, o) { p.foto = Object.assign({}, p.foto, o); save().catch(() => {}); this.anda(p.id); }
  };
  const fotosListas = () => GU ? projs().filter(p => p.foto && p.foto.n && (p.foto.lista || 0) > (p.foto.baja || 0)) : [];
  function datoFot(p) { const L = fotosDe(p), s = L.map(x => FOT.st(p, x).st), ok = s.filter(x => x === 'listo').length, mal = s.filter(x => x === 'mal').length; return {L, n: L.length, ok, mal, va: !!(p.foto && p.foto.tipo) && ok + mal < L.length, fin: !!L.length && ok > 0 && ok + mal === L.length}; }
  const eligeTipo = (p, n) => `<div class="ft-tipos">${[['color', 'A color', 'Pigmentos vivos y piel sin rojo'], ['negro', 'Tinta negra', 'Negros profundos y líneas nítidas']].map(([k, t, s]) => `<button type="button" class="ft-tipo ${k}${p.foto && p.foto.tipo === k ? ' on' : ''}" data-a="exFtTipo" data-id="${p.id}" data-t="${k}" aria-pressed="${!!(p.foto && p.foto.tipo === k)}"><span class="ft-tin" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
  function vFotos(p) {
    const d = datoFot(p), t = p.foto || {}; if (!t.tipo) return eligeTipo(p);
    const tile = (x, i) => { const r = FOT.st(p, x), ya = r.st === 'listo', on = ya && conLuz(t, x.k), o = r.ga ? `<img class="ft-o" src="${r.ga}" alt="">` : `<span class="ft-o">${MIN.html(x)}</span>`;
      return `<div class="ft ${r.st}${on ? ' luz' : ''}${FOT.recien.has(x.k) ? ' recien' : ''}" data-k="${esc(x.k)}"><button type="button" class="ft-b" data-a="exFtVer" data-id="${p.id}" data-k="${esc(x.k)}" ${ya ? '' : 'disabled'} aria-label="Foto ${i + 1}${ya ? ', verla en grande' : r.st === 'mal' ? ', no se pudo abrir' : ', editando'}">${o}${ya ? `<img class="ft-e" src="${r.g}" alt=""><img class="ft-e ft-l" src="${r.gL}" alt="">` : r.ga && r.st === 'edita' ? `<img class="ft-r" src="${r.ga}" alt="">` : ''}<i class="ft-luz"></i></button>${ya ? `<button type="button" class="ft-foco${on ? ' on' : ''}" data-a="exFtFoco" data-id="${p.id}" data-k="${esc(x.k)}" aria-pressed="${on}" aria-label="Luz de fondo en la foto ${i + 1}">${INK.ic('sol')}</button>` : r.st === 'mal' ? `<span class="ft-mal">${INK.ic('alerta')}</span>` : ''}</div>`; };
    const mal = d.L.filter(x => FOT.st(p, x).st === 'mal'), fmt = mal.filter(x => FOT.st(p, x).err === 'FORMATO').length, baja = d.fin && (t.baja || 0) >= (t.lista || 1), pub = (p.pides || []).some(x => x.kind === 'carrusel'), ch = (c, v, n, on) => `<button data-a="exFtAj" data-id="${p.id}" data-c="${c}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>`;
    return `<div class="ft-red n${d.n < 5 ? 2 : 3}">${d.L.map(tile).join('')}</div>
      ${d.fin ? `<div class="ft-luces"><span>Luz de fondo</span><div>${[[1, 'Con luz'], [0, 'Sin luz']].map(([v, n]) => { const on = d.L.every(x => conLuz(t, x.k) === !!v); return `<button type="button" data-a="exFtLuces" data-id="${p.id}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>`; }).join('')}</div></div>` : ''}
      ${mal.length && !d.va ? `<div class="ex-alert" role="status">${INK.ic('alerta')}${fmt ? `${fmt === 1 ? 'Una foto viene' : fmt + ' fotos vienen'} en un formato que el celular no abre. Súbela${fmt === 1 ? '' : 's'} en JPG.` : `${mal.length === 1 ? 'Una foto no se pudo' : mal.length + ' fotos no se pudieron'} traer. Revisa tu internet.`}</div><button class="btn" data-a="exFtOtra" data-id="${p.id}">Intentar otra vez</button>` : ''}
      ${d.va && mats(p).some(esVid) ? `<button class="btn quiet" ${a_(ruta(p.id))}>Seguir mientras se editan</button>` : ''}
      ${d.fin ? `${baja ? `${pub ? `<button class="btn pri" ${a_(ruta(p.id))}>Listo</button>` : `<button class="btn pri" data-a="exPublica" data-id="${p.id}">Publicarlas en Instagram</button>`}<button class="btn quiet" data-a="exFtTodas" data-id="${p.id}">📥 Guardarlas otra vez</button>` : `<button class="btn pri" data-a="exFtTodas" data-id="${p.id}">📥 ${d.ok === 1 ? 'Guardar la foto' : `Guardar las ${d.ok} fotos`}</button>${pub ? '' : `<button class="btn quiet" data-a="exPublica" data-id="${p.id}">Publicarlas en Instagram</button>`}`}` : ''}
      ${d.ok || mal.length ? GU.mas('ex-ft', 'Ajustar la edición', t.tipo === 'negro' ? 'Tinta negra' : 'A color', `<h4 class="x-sec">El tatuaje es</h4><div class="x-chips">${ch('tipo', 'color', 'A color', t.tipo === 'color')}${ch('tipo', 'negro', 'Tinta negra', t.tipo === 'negro')}</div><h4 class="x-sec">Qué tan fuerte</h4><div class="x-chips">${FUERZA.map(([v, n]) => ch('F', v, n, (t.F || 1) === v)).join('')}</div>
        <p class="x-m">Se aplica igual a todas las fotos.</p>`) : ''}`;
  }
  /* Foto en grande: a la izquierda la editada y a la derecha la original. La línea se queda donde la deja, también al pasar a otra foto */
  let corte = .5;
  function visor(p, k) {
    const L = () => fotosDe(p).filter(x => FOT.st(p, x).st === 'listo'); let i = Math.max(0, L().findIndex(x => x.k === k)), vivo = true;
    const el = document.createElement('div'); el.className = 'ft-vis s-exito'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Antes y después');
    const puede = (() => { try { return !!navigator.canShare && navigator.canShare({files: [new File(['a'], 'a.jpg', {type: 'image/jpeg'})]}); } catch { return false; } })();
    el.innerHTML = `<div class="ft-sup"><button type="button" class="ib" data-v="x" aria-label="Cerrar">${INK.ic('x')}</button><b></b><span></span></div><div class="ft-caja"><div class="ft-marco"><img class="a" alt="Foto original"><img class="e" alt="Foto editada"><img class="e l" alt=""><i class="ft-lin"><em>${INK.ic('desliza')}</em></i><small class="l">Editada</small><small class="r">Original</small></div></div>
      <div class="ft-pie"><div class="ft-luces"><span>Luz de fondo</span><div><button type="button" data-v="l1">Con luz</button><button type="button" data-v="l0">Sin luz</button></div></div><div class="ft-inf"><button type="button" class="btn" data-v="-1" aria-label="Anterior">${INK.ic('atras')}</button><button type="button" class="btn pri" data-v="g">${INK.ic('bajar')}Guardar</button>${puede ? `<button type="button" class="btn" data-v="c" aria-label="Compartir">${INK.ic('compartir')}</button>` : ''}<button type="button" class="btn" data-v="1" aria-label="Siguiente">${INK.ic('sig')}</button></div></div>`;
    const m = $('.ft-marco', el), pon = c => { corte = Math.max(0, Math.min(1, c)); m.style.setProperty('--c', (corte * 100).toFixed(2) + '%'); m.classList.toggle('sin-l', corte < .2); m.classList.toggle('sin-r', corte > .8); };
    const mide = () => { const r = FOT.st(p, L()[i]), c = $('.ft-caja', el), e = Math.min(c.clientWidth / r.W, c.clientHeight / r.H); m.style.width = Math.floor(r.W * e) + 'px'; m.style.height = Math.floor(r.H * e) + 'px'; };
    const foco = () => { const on = conLuz(projById(p.id).foto, L()[i].k); m.classList.toggle('luz', on); $$('[data-v="l1"],[data-v="l0"]', el).forEach(b => { const x = (b.dataset.v === 'l1') === on; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); }); };
    const pinta = () => { const l = L(), r = FOT.st(p, l[i]); foco(); $('.a', m).src = r.antes; $('.e', m).src = r.ver; $('.e.l', m).src = r.verL; $('.ft-sup b', el).textContent = `${i + 1} de ${l.length}`; $$('[data-v="-1"],[data-v="1"]', el).forEach(b => { b.disabled = l.length < 2; }); mide(); };
    const quita = () => { if (!vivo) return; vivo = false; removeEventListener('popstate', quita); removeEventListener('resize', mide); document.removeEventListener('keydown', tecla); el.remove(); }, cierra = () => { if (vivo) history.back(); };
    const ve = n => { const t = L().length; i = (i + n + t) % t; pinta(); m.classList.remove('va', 'viene'); void m.offsetWidth; m.classList.add(n > 0 ? 'va' : 'viene'); }, tecla = e => { if (e.key === 'Escape') cierra(); else if (e.key === 'ArrowRight') ve(1); else if (e.key === 'ArrowLeft') ve(-1); };
    let toca = false; const arr = e => { const r = m.getBoundingClientRect(); pon((e.clientX - r.left) / r.width); };
    m.addEventListener('pointerdown', e => { toca = true; try { m.setPointerCapture(e.pointerId); } catch {} arr(e); }); m.addEventListener('pointermove', e => { if (toca) arr(e); }); ['pointerup', 'pointercancel'].forEach(t => m.addEventListener(t, () => { toca = false; }));
    el.addEventListener('click', async e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v, x = L()[i]; if (v === 'x') return cierra(); if (v === '1' || v === '-1') return ve(+v); if (v === 'l1' || v === 'l0') { INK.toque(); FOT.luz(projById(p.id), x.k, v === 'l1'); return foco(); }
      try { if (v === 'g') { await FOT.guarda(projById(p.id), [x]); toast('✅ Guardada en tu celular'); } else { const f = new File([await FOT.full(projById(p.id), x)], FOT.nombre(p, x), {type: 'image/jpeg'}); await navigator.share({files: [f]}); } } catch (err) { if (err.name !== 'AbortError') toast('⚠ ' + err.message); } });
    (document.getElementById('exito-app') || document.body).appendChild(el); history.pushState({ft: 1}, ''); addEventListener('popstate', quita); addEventListener('resize', mide); document.addEventListener('keydown', tecla); pon(corte); pinta(); $('[data-v="x"]', el).focus();
  }
  /* El video con la música que él eligió (dec.mus). Solo vale para la versión del video a la que se la puso: si se rehace, vuelve sin música. */
  const conMus = (m, d) => d && d.mus && d.mus.url && m && d.mus.de === m.url ? Object.assign({}, m, {url: d.mus.url}) : m;
  function mediaHTML(s, d) {
    const m = (s.media || []).slice(); if (!m.length) return ''; m[0] = conMus(m[0], d);
    if (m[0].type === 'video' && m.length === 1) return `<video class="ex-vid" src="${esc(m[0].url)}" poster="${esc(m[0].cover || m[0].thumb || '')}" controls playsinline preload="none"></video>`;
    return `<div class="ex-car">${m.map(x => x.type === 'video' ? `<video src="${esc(x.url)}" controls playsinline preload="none"></video>` : `<img src="${esc(x.url)}" alt="" loading="lazy">`).join('')}</div>`;
  }
  function musHTML(id, m, d) {
    const puesta = conMus(m, d) !== m;
    return `<div class="x-two"><button class="btn" data-a="exMus" data-id="${id}">🎵 ${puesta ? 'Cambiar música' : 'Ponerle música'}</button><button class="btn" data-a="exBaja" data-id="${id}">📥 Descargar</button></div>
      ${puesta ? `<p class="x-m">Lleva «${esc(d.mus.nombre)}». Así se publica. <button class="btn quiet" data-a="exMusNo" data-id="${id}">Quitar la música</button></p>` : ''}`;
  }
  /* Versiones: dos Reels del mismo proyecto hechos con (casi) el mismo material. En Revisar solo sale completa la más nueva;
     las demás quedan guardadas en «Otras versiones» para que no se confundan ni se programe una por otra. */
  const porVer = x => x.s.status === 'revisar' && x.d.ok == null && !(x.d.redoAt && x.d.redoAt !== x.s.redoDone);
  const hecha = s => s.readyAt || s.created || 0, esReel = s => (s.plan ? s.plan.kind : s.kind) === 'reel';
  const mismo = (a, b) => {
    if (a.id === b.id || !a.s.projectId || a.s.projectId !== b.s.projectId || !esReel(a.s) || !esReel(b.s)) return false;
    const f = x => new Set((x.s.files || []).map(y => y && y.driveId).filter(Boolean)), A = f(a), B = f(b); return [...A].filter(k => B.has(k)).length * 2 > Math.max(A.size, B.size);
  };
  const needsYou = x => porVer(x) && !x.d.rep && !pieces().some(y => porVer(y) && !y.d.rep && mismo(x, y) && hecha(y.s) > hecha(x.s));
  const version = s => { const n = Math.round(((s.media || [])[0] || {}).secs || 0); return 'del ' + new Date(hecha(s)).toLocaleString('es-MX', {timeZone: TZ, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) + (n ? ` · dura ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : ''); };
  const RANK = {revisar: 0, error: 1, editando: 2, nuevo: 3, publicando: 4, aprobado: 5, publicado: 6, descartado: 7};
  const sortP = l => l.sort((a, b) => (needsYou(b) - needsYou(a)) || (RANK[a.s.status] - RANK[b.s.status]) || (b.s.created || 0) - (a.s.created || 0));
  const kindOf = s => (s.plan ? s.plan.kind : s.kind) === 'reel' ? '🎬 Reel' : (s.media || []).length > 1 || s.carrusel ? '🖼️ Carrusel' : '🖼️ Publicación';
  const isRedo = (s, d) => (d.redoAt && d.redoAt !== s.redoDone) || (s.redoDone && ['nuevo', 'editando'].includes(s.status));
  function info(id) {
    const s = srvOf(id), d = dec(id), pr = projById(s.projectId), redo = isRedo(s, d), st = redo ? ['Rehaciendo…', 'run'] : s.status === 'revisar' && d.ok === true ? ST.aprobado : porVer({s, d}) && !needsYou({id, s, d}) ? ['Otra versión', ''] : ST[s.status] || [s.status, ''], vs = pieces().filter(y => mismo({id, s}, y));
    return {s, d, p: s.plan, pr, redo, st, title: s.plan ? hk(s.plan.hook) : esc(s.idea || s.about || 'Pieza nueva'), meta: kindOf(s) + (pr && sub !== 'proyectos' ? ' · ' + (INK ? '' : (pr.emoji || '📁') + ' ') + esc(pr.name) : '') + (vs.length && s.media ? `<br>Versión ${version(s)}` : ''), vs,
      date: porVer({s, d}) && !needsYou({id, s, d}) ? 'Sin programar' : s.ig ? 'Publicado ' + when(s.ig.at) : s.when && ['revisar', 'aprobado', 'publicando'].includes(s.status) ? '📅 ' + when(s.when) : ago(s.created)};
  }
  /* Cuenta regresiva de lo programado. La barra va de cuando dijiste que sí hasta la hora de publicar. Nunca dice «publicado»: eso lo confirma el servidor */
  const diaDe = t => { const f = x => new Date(x).toLocaleDateString('en-CA', {timeZone: TZ}), n = Math.round((Date.parse(f(t)) - Date.parse(f(Date.now()))) / 864e5); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : new Date(t).toLocaleDateString('es-MX', {timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short'}).replace(' de ', ' ').replace(/^./, c => c.toUpperCase()); };
  function faltan(ms) { const s = Math.max(0, Math.ceil(ms / 1e3)), d = Math.floor(s / 86400); return [...(d ? [[d, d === 1 ? 'día' : 'días']] : []), [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']].map(([n, u]) => [String(n).padStart(2, '0'), u]); }
  const avance = (de, a, t) => a > de ? Math.max(0, Math.min(100, (t - de) / (a - de) * 100)) : 100;
  function cuenta(x) {
    if (!isProg(x)) return ''; const {s, d} = x, t = +s.when || 0, ya = Date.now();
    const caja = (cls, txt) => `<span class="x-cta ${cls}" data-cta><span class="x-ya">${txt}</span>${cls === 'sale' ? '<span class="x-lle" aria-hidden="true"><i></i></span>' : ''}</span>`;
    if (s.status === 'publicando') return caja('sale', 'Publicando en Instagram…');
    if (d.now && d.now !== s.nowDone) return caja('sale', 'Se publica en la próxima vuelta (máx. 1 hora)');
    if (s.pubErr) return caja('mal', (s.pubTries || 0) >= 6 ? 'No se publicó. Ábrela y toca «Publicar ya».' : 'Instagram no la aceptó. Se vuelve a intentar sola.');
    if (!t) return ''; if (t <= ya) return caja('sale', 'Ya es hora. Sale en unos minutos.');
    const h = d.okAt || hecha(s), de = h && h < t ? h : t - 864e5;
    return `<span class="x-cta" data-cta data-t="${t}" data-de="${de}"><span class="x-dig" role="timer" aria-label="Se publica ${esc(when(t))}">${faltan(t - ya).map(([n, u]) => `<span aria-hidden="true"><strong>${n}</strong><i>${u}</i></span>`).join('')}</span><span class="x-dia"><span>${diaDe(t)}</span><strong>${new Date(t).toLocaleTimeString('es-MX', {timeZone: TZ, hour: 'numeric', minute: '2-digit'})}</strong></span><span class="x-lle" aria-hidden="true"><i style="--p:${avance(de, t, ya).toFixed(3)}%"></i></span></span>`;
  }
  const otraCuenta = id => $$(`details[data-id="${CSS_(id)}"] [data-cta]`, view).forEach(el => { const s = srvOf(id); el.outerHTML = cuenta({id, s, d: dec(id)}); });
  let reloj = 0;
  function late() {
    clearTimeout(reloj); const l = view && location.hash.startsWith('#/exito') ? $$('[data-cta][data-t]', view) : []; if (!l.length) return;
    if (!document.hidden) l.forEach(el => {
      const t = +el.dataset.t, ya = Date.now(), n = faltan(t - ya), b = $$('.x-dig strong', el);
      if (t <= ya || b.length !== n.length) return otraCuenta(el.closest('[data-id]').dataset.id);
      n.forEach(([v], i) => { if (b[i].textContent !== v) { b[i].textContent = v; b[i].classList.remove('cae'); void b[i].offsetWidth; b[i].classList.add('cae'); } });
      $('.x-lle i', el).style.setProperty('--p', avance(+el.dataset.de, t, ya).toFixed(3) + '%');
    });
    reloj = setTimeout(late, 1010 - Date.now() % 1e3);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) late(); });
  /* lo que espera tu sí o no sale completo; lo demás, en un renglón que se abre */
  function piece(id) {
    const x = info(id), m = (x.s.media || [])[0] || {}, img = m.cover || m.thumb || (m.type === 'image' ? m.url : '');
    if (needsYou({id, s: x.s, d: x.d})) return `<article class="x-card" data-id="${id}"><div class="x-top"><span class="pill ${x.st[1]}">${x.st[0]}</span><small>${x.date}</small></div><h3 class="x-t">${x.title}</h3><p class="x-m x-meta">${x.meta}</p>${pieceBody(id, x)}</article>`;
    const cta = cuenta(x);
    return `<details class="x-item ${isProg(x) ? 'x-prog' : ''} ${id === recien ? 'x-recien' : ''}" data-k="it-${id}" data-id="${id}"><summary><span class="x-th">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : x.s.kind === 'reel' ? '🎬' : '🖼️'}</span><span><span class="pill ${x.st[1]}">${x.st[0]}</span><b>${x.title}</b>${cta.includes('data-t=') ? '' : `<small>${x.date}</small>`}<small>${x.meta}</small></span>${cta}</summary><div class="x-body">${pieceBody(id, x)}</div></details>`;
  }
  function pieceBody(id, {s, d, p, redo, vs}) {
    const you = porVer({s, d}), otra = you && vs.find(isProg), prog = !redo && (s.status === 'aprobado' || (s.status === 'revisar' && d.ok === true)), live = ['revisar', 'aprobado', 'publicando'].includes(s.status), m = (s.media || [])[0] || {}, oneVid = m.type === 'video' && s.media.length === 1;
    const folds = [], sino = you ? `<div class="x-two wide1"><button class="btn pri" data-a="exOk" data-id="${id}">✅ Sí, programar</button><button class="btn" data-a="exNo" data-id="${id}">❌ No</button></div>` : '';
    if (you) folds.push(fold('ch-' + id, '✏️', 'Pedir cambios', '', `<textarea class="in" rows="3" placeholder="Escribe qué le cambio. Ej. gancho más corto" data-r="${id}"></textarea>
      <div class="x-chips">${['Gancho más fuerte', 'Empieza con el resultado', 'Más dinámico', 'Más corto', 'Otro caption', 'Habla de Orizaba'].map(c => `<button data-a="exChip" data-id="${id}" data-t="${c}">${c}</button>`).join('')}</div>
      <button class="btn pri" data-a="exRedo" data-id="${id}">Rehacer con estos cambios</button>`));
    if (p && p.kind === 'reel' && live) folds.push(coverFold(id, s, d));
    if (p && ['revisar', 'aprobado'].includes(s.status)) folds.push(fold('ed-' + id, '📝', 'Título y descripción', '', `<label class="x-f"><span>Título del video</span><small>Si lo cambias, se rehace el video (~15 min).</small><textarea class="in" rows="2" data-e="hook" data-id="${id}">${esc(String(d.hookTxt || p.hook || '').replace(/\*/g, ''))}</textarea></label>
      <label class="x-f"><span>Descripción</span><textarea class="in" rows="6" data-e="cap" data-id="${id}">${esc(d.caption || p.caption)}</textarea></label>
      <label class="x-f"><span>Hashtags</span><textarea class="in" rows="3" data-e="tags" data-id="${id}">${esc(d.tags || (p.hashtags || []).join(' '))}</textarea></label>
      <button class="btn pri" data-a="exEditSave" data-id="${id}">Guardar cambios</button><button class="btn" data-a="exCopy" data-id="${id}">Copiar descripción y hashtags</button>`));
    else if (p) folds.push(fold('ed-' + id, '📝', 'Descripción y hashtags', '', `<div class="x-pre">${esc(p.caption)}\n\n${esc((p.hashtags || []).join(' '))}</div><button class="btn" data-a="exCopy" data-id="${id}">Copiar</button>`));
    if (oneVid && ['revisar', 'aprobado', 'publicado'].includes(s.status)) folds.push(fold('tt-' + id, '🎵', 'TikTok', d.tt ? '✅ Subido' : 'Pendiente', `<p class="x-m">Se abre TikTok con el video y la descripción copiada. Queda en borrador: solo le das publicar.</p>
      <button class="btn" data-a="exTikTok" data-id="${id}">Abrir en TikTok</button><button class="btn quiet" data-a="exTTdone" data-id="${id}">${d.tt ? 'Marcar como pendiente' : '✓ Ya lo subí a TikTok'}</button>`));
    if (p && p.trail && p.trail.length) folds.push(fold('eq-' + id, '🤝', 'Cómo lo hizo el equipo', '', `${p.why ? `<p class="x-m">💡 ${esc(p.why)}</p>` : ''}${p.audio ? `<p class="x-m">🎵 ${esc(p.audio)}</p>` : ''}${s.engine ? `<p class="x-m">✂️ ${esc(s.engine)}</p>` : ''}
      <ul class="x-trail">${p.trail.map(t => `<li>${AG[t.a] ? av(AG[t.a], 32) : '<span></span>'}<div><b>${esc(t.a)}</b><span class="x-m">${esc(t.t)}</span></div></li>`).join('')}</ul>`));
    return `${redo ? '<div class="ex-redoing"><span class="ex-spin"></span><div><b>Rehaciendo con tus cambios</b><small>Regresa en 10–15 min. Te avisamos cuando esté listo.</small></div></div>'
        : s.status === 'editando' ? '<div class="ex-redoing"><span class="ex-spin"></span><div><b>Se está editando</b><small>Te avisamos cuando esté listo.</small></div></div>'
        : s.status === 'nuevo' ? '<p class="x-m">En fila: el equipo lo toma en unos minutos.</p>' : ''}
      ${s.err && s.status === 'error' ? `<p class="x-bad">⚠ ${esc(s.err)}</p><button class="btn pri" data-a="exRetry" data-id="${id}">🔁 Reintentar</button>` : ''}
      ${mediaHTML(s, d)}
      ${GU ? sino : ''}
      ${oneVid && !redo && ['revisar', 'aprobado', 'publicado'].includes(s.status) ? musHTML(id, m, d) : ''}
      ${s.metrics ? metRow(s.metrics) : ''}
      ${otra ? `<p class="x-ver">Ya tienes programada otra versión, la ${version(otra.s)}. Si dices que sí a esta, puedes cambiarla.</p>` : ''}
      ${prog && s.pubErr ? `<p class="x-bad">⚠ Instagram no la aceptó: ${esc(s.pubErr)}. ${(s.pubTries || 0) >= 6 ? 'Toca «Publicar ya» para intentarlo otra vez.' : 'Se vuelve a intentar sola.'}</p>` : ''}
      ${GU ? '' : sino}
      ${prog ? `<div class="x-two"><label class="btn x-date">📅 Cambiar fecha<input type="datetime-local" data-a="exWhen" data-id="${id}" value="${s.when ? new Date(s.when - 6 * 36e5).toISOString().slice(0, 16) : ''}" aria-label="Cambiar fecha"></label><button class="btn" data-a="exNow" data-id="${id}">🚀 Publicar ya</button></div><button class="btn x-cancela" data-a="exCancel" data-id="${id}">✕ Cancelar publicación</button>` : ''}
      ${s.ig && s.ig.permalink ? `<a class="btn" href="${esc(s.ig.permalink)}" target="_blank" rel="noopener">Ver en Instagram ↗</a>` : ''}
      ${s.status === 'publicado' && m.cover ? `<a class="btn" href="${esc(m.cover)}" target="_blank" rel="noopener" download>🖼️ Descargar portada</a>` : ''}
      ${folds.length ? `<div class="x-folds">${folds.join('')}</div>` : ''}
      ${['nuevo', 'error', 'descartado', 'publicado'].includes(s.status) ? `<button class="btn quiet" data-a="exDel" data-id="${id}">Quitar de la lista</button>` : ''}`;
  }
  /* Portada (Pía): verla, aceptarla o pedir cambio ANTES de publicar */
  function coverFold(id, s, d) {
    const m = (s.media || [])[0] || {}, pend = d.covAt && d.covAt !== s.covDone, okd = d.covOk && d.covOk === m.cover;
    return fold('cv-' + id, '🖼️', 'Portada', pend ? 'Rehaciendo…' : !m.cover ? 'Pendiente' : okd ? '✅ Aceptada' : 'Ver', `<div class="x-cov">${m.cover ? `<a href="${esc(m.cover)}" target="_blank" rel="noopener"><img src="${esc(m.cover)}" alt="Portada" loading="lazy"></a>` : '<span class="x-nc">🖼️</span>'}
      <div class="x-stack"><p class="x-m">${pend ? 'Se está rehaciendo (~10 min). El video no se toca.' : m.cover ? 'Así se ve en tu perfil.' : 'Se hace en la próxima vuelta. Sin portada no se publica.'}</p>${m.cover && !okd && !pend ? `<button class="btn pri" data-a="exCovOk" data-id="${id}">✅ Me gusta</button>` : ''}</div></div>
      ${pend ? '' : `<p><b>Cambiarla por:</b></p><div class="x-chips"><button data-a="exCov" data-id="${id}" data-m="otra">Otra toma</button><button data-a="exCov" data-id="${id}" data-m="foto">Foto del tatuaje</button><button data-a="exCov" data-id="${id}" data-m="disenada">Diseño llamativo</button></div>
      <label class="x-f"><span>Texto de la portada</span><input class="in" data-cv="${id}" placeholder="Opcional" value="${esc(d.covTxt || '')}"></label>
      <label class="x-f"><span>¿Qué más le cambio?</span><textarea class="in" rows="2" data-cn="${id}" placeholder="Ej. letras más chicas">${esc(d.covNote || '')}</textarea></label>
      <button class="btn" data-a="exCov" data-id="${id}" data-m="">Rehacer portada</button>`}`);
  }
  const short = n => new Intl.NumberFormat('es-MX', {notation: n >= 1e4 ? 'compact' : 'standard', maximumFractionDigits: 1}).format(+n || 0);
  const metRow = m => `<div class="x-nums six">${[['views', 'vistas'], ['reach', 'alcance'], ['likes', 'me gusta'], ['comments', 'comentarios'], ['shares', 'compartidos'], ['saved', 'guardados']].filter(([k]) => m[k] != null).map(([k, e]) => `<div><b>${short(m[k])}</b><small>${e}</small></div>`).join('')}</div>`;
  function vRevisar() {
    const ps = pieces(), rev = ps.filter(needsYou), prog = ps.filter(isProg).sort((a, b) => (a.s.when || 0) - (b.s.when || 0)), otras = ps.filter(x => porVer(x) && !needsYou(x)).sort((a, b) => hecha(b.s) - hecha(a.s)), work = ps.filter(x => !porVer(x) && (['nuevo', 'editando', 'error'].includes(x.s.status) || (x.s.status === 'revisar' && x.d.ok == null)));
    if (GU) return `${rev[0] ? piece(rev[0].id) : ''}
      ${rev.length > 1 ? GU.mas('ex-sig', 'Después sigue', rev.length - 1, `<div class="x-cola">${rev.slice(1).map(x => { const y = info(x.id), m = (y.s.media || [])[0] || {}, im = m.cover || m.thumb || ''; return `<div><span class="x-th">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : GU.ic('video')}</span><b>${y.title}</b></div>`; }).join('')}</div>`) : ''}
      ${prog.length ? GU.mas('ex-prog', 'Ya programados', prog.length, prog.map(x => piece(x.id)).join(''), 1) : ''}${otras.length ? GU.mas('ex-otras', 'Otras versiones', otras.length, otras.map(x => piece(x.id)).join('')) : ''}${work.length ? GU.mas('ex-work', 'En proceso', work.length, sortP(work).map(x => piece(x.id)).join('')) : ''}
      ${rev.length ? '' : GU.elige([{ic: 'subir', t: 'Subir otro tatuaje', s: 'Fotos y videos, todo junto', at: ir('nuevo')}])}`;
    return `${rev.length ? rev.map(x => piece(x.id)).join('') : empty('✅ No tienes nada por revisar. Te avisamos cuando haya algo listo.')}
      ${prog.length ? `<h3 class="x-h">Ya programados</h3>${prog.map(x => piece(x.id)).join('')}` : ''}
      ${otras.length ? `<div class="x-solo x-otras">${fold('otras', '🗂️', 'Otras versiones', otras.length, otras.map(x => piece(x.id)).join(''))}</div>` : ''}
      ${work.length ? `<h3 class="x-h">En proceso</h3>${sortP(work).map(x => piece(x.id)).join('')}` : ''}`;
  }
  function vSemana() {
    const ps = pieces(), prog = ps.filter(isProg).sort((a, b) => (a.s.when || 0) - (b.s.when || 0)), pub = ps.filter(x => x.s.status === 'publicado').sort((a, b) => ((b.s.ig || {}).at || 0) - ((a.s.ig || {}).at || 0)), wk = weekCount();
    const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], WHAT = ['Reel', 'Publicación', 'Reel', '—', 'Publicación', 'Reel', '—'], fixed = D.cfg.horaFija === true, dn = SRV.dani && SRV.dani.hours;
    const hr = i => fixed ? D.cfg.hour || '19:00' : dn ? (dn[(i + 1) % 7] - 1) + ':30' : 'mejor hora';
    const goal = (n, t, l) => `<div><b>${n} de ${t}</b> <span class="x-m">${l}</span><i style="--p:${Math.min(100, n / t * 100)}%"></i></div>`;
    return `<div class="x-card"><h3 class="x-t">Esta semana</h3><div class="x-goal">${goal(wk.reel, 3, 'Reels')}${goal(wk.post, 2, 'fotos')}</div></div>
      <div class="x-solo">${fold('dias', '🕐', 'Días y horas', '', `<div class="x-days">${DAYS.map((d, i) => WHAT[i] === '—' ? '' : `<div><b>${d}</b><br>${hr(i)}<small>${WHAT[i]}</small></div>`).join('')}</div><p class="x-m">${fixed ? 'Usas tu hora fija.' : dn ? esc(SRV.dani.src.charAt(0).toUpperCase() + SRV.dani.src.slice(1)) + '.' : 'El equipo elige la mejor hora de cada día.'} Se cambia en Clientes › Ajustes.</p>`)}</div>
      <h3 class="x-h">Próximas</h3>${prog.length ? prog.map(x => piece(x.id)).join('') : empty('Nada programado. Dile que sí a algo en Revisar y aparece aquí.')}
      <h3 class="x-h">Ya publicado</h3>${pub.slice(0, 20).map(x => piece(x.id)).join('') || empty('Todavía nada.')}`;
  }
  function vClientes() {
    const cs = convs(), tu = cs.filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu'), rest = cs.filter(c => !tu.includes(c));
    const row = c => { const st = STAGE[c.stage] || [c.stage, ''], d = c.data || {}, last = (c.msgs || []).slice(-1)[0], paused = (D.cfg.paused || {})[c.id];
      const facts = [['Idea', d.idea], ['Zona', d.zona], ['Tamaño', d.tamano], ['Fotos', d.refs ? 'Mandó referencias' : ''], ['Precio', c.price ? '$' + c.price : ''], ['Depósito', c.price && c.deposit ? `$${c.deposit} (resta $${c.price - c.deposit})` : ''], ['Fecha', c.price && c.date ? c.date.date + (c.date.time ? ' · ' + c.date.time : '') : '']].filter(f => f[1]);
      return `<article class="x-card x-cli ${st[1]}"><div class="x-top"><b>${c.user ? '@' + esc(c.user) : esc(c.name || 'Cliente')}</b><span class="pill ${st[1]}">${st[0]}</span></div>
        ${facts.length ? `<dl class="x-facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        ${last ? `<div class="x-msg">${esc(String(last.t).slice(0, 140))}<small>${last.f === 'c' ? 'Cliente' : last.f === 'b' ? 'Sofi' : 'Tú'} · ${ago(last.at)}</small></div>` : ''}
        ${c.err ? `<p class="x-bad">⚠ ${esc(c.err)}</p>` : ''}
        <div class="${c.user ? 'x-two' : ''}">${c.user ? `<a class="btn pri" href="https://ig.me/m/${encodeURIComponent(c.user)}" target="_blank" rel="noopener">Abrir chat</a>` : ''}<button class="btn" data-a="exPause" data-id="${esc(c.id)}">${paused ? '▶️ Activar a Sofi' : '⏸️ Pausar a Sofi'}</button></div></article>`; };
    return `${D.cfg.dmOn === false ? '<p class="x-card">⏸️ Sofi está apagada. Se enciende en Ajustes.</p>' : ''}
      ${tu.length ? `<h3 class="x-h" style="margin-top:4px">Te toca a ti</h3>${tu.map(row).join('')}` : ''}
      <h3 class="x-h">${tu.length ? 'Las demás' : 'Pláticas'}</h3>${rest.length ? rest.slice(0, 60).map(row).join('') : empty('Aquí salen tus clientes de Instagram.')}
      <div class="x-solo">${fold('sofi', 'ℹ️', '¿Qué hace Sofi?', '', '<p class="x-m">Junta idea, zona, tamaño y referencias, y dice «en un momento te cotizo». Nunca da precios, fechas, horarios ni ubicación. Cuando tú das la fecha y el cliente acepta, la cita se guarda sola en tu calendario.</p>')}</div>`;
  }
  function vAnalista() {
    const r = SRV.report, t = SRV.trends, pub = pieces().filter(x => x.s.metrics).sort((a, b) => (b.s.metrics.views || b.s.metrics.reach || 0) - (a.s.metrics.views || a.s.metrics.reach || 0));
    const sec = (t, l) => l && l.length ? `<div><h4>${t}</h4><ul class="x-li">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    return `<h3 class="x-h" style="margin-top:4px">Tus mejores publicaciones</h3>${pub.length ? pub.slice(0, 20).map(({s}, n) => `<div class="x-card"><div class="x-top"><span class="pill">#${n + 1} · ${s.plan.kind === 'reel' ? 'Reel' : 'Publicación'}</span><small>${when((s.ig || {}).at)}</small></div><h3 class="x-t">${hk(s.plan.hook)}</h3>${metRow(s.metrics)}</div>`).join('') : empty('Aún no hay números.')}
      <h3 class="x-h">Qué aprendimos</h3>
      <div class="x-card"><div class="x-who">${av(AG.Vera, 64)}<div><b>Informe de Vera</b><small>${r ? ago(r.at) : 'Cada semana'}</small></div></div>
      ${r ? `<p>${esc(r.resumen)}</p>${sec('✅ Funcionó', r.funciono)}${sec('❌ No funcionó', r.no_funciono)}${sec('💡 Próxima semana', r.siguiente)}` : '<p class="x-m">Necesita al menos 2 publicaciones con resultados.</p>'}
      ${SRV.learn ? `<p class="x-m">🧠 ${esc(SRV.learn)}</p>` : ''}</div>
      <div class="x-card"><div class="x-who">${av(AG.Tito, 64)}<div><b>Tendencias de Tito</b><small>${t ? ago(t.at) : 'Cada 3 días'}</small></div></div>${t ? `<ul class="x-li">${t.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="x-m">Todavía no hay novedades.</p>'}</div>`;
  }
  /* Ajustes en InkBot: cada tarjeta es un renglón que se abre */
  function pliega() {
    $$('.x-card', view).forEach((c, i) => { const h = $('.x-t', c); if (!h) return; const pl = $('.pill', c), t = h.textContent.trim(), top = h.closest('.x-top') || h; const caja = document.createElement('div');
      caja.innerHTML = GU.mas('aj-' + i, t, pl ? esc0(pl.textContent) : '', '<span></span>'); top.remove(); const d = caja.firstChild, r = $('.g-mas-c', d); r.innerHTML = ''; while (c.firstChild) r.appendChild(c.firstChild); r.classList.add('x-aj'); c.replaceWith(d); });
  }
  function vAjustes() {
    const c = D.cfg, ig = SRV.ig || {}, inf = INFO || {}, q = new URLSearchParams((location.hash.split('?')[1] || '')), back = q.get('ig');
    const sw = (k, on, t, h) => `<label class="x-sw"><span>${t}${h ? `<small>${h}</small>` : ''}</span><input type="checkbox" data-c="${k}" ${on ? 'checked' : ''}></label>`;
    const area = (k, rows, t, h, ph) => `<label class="x-f"><span>${t}</span>${h ? `<small>${h}</small>` : ''}<textarea class="in" rows="${rows}" data-c="${k}" placeholder="${ph}">${esc(c[k] || '')}</textarea></label>`;
    const igOn = (inf.ig && inf.ig.connected) || ig.connected;
    return `${back ? `<p class="x-card">${back === 'ok' ? '✅ Instagram conectado' : '⚠️ No se conectó Instagram: ' + esc(back)}</p>` : ''}
      <div class="x-card">${sw('on', c.on !== false, '<b>Equipo trabajando</b>', 'Apágalo para pausar todo')}</div>
      ${ENV.noPush ? '' : `<div class="x-card"><div class="x-top"><h3 class="x-t">🔔 Avisos</h3><span class="pill ${pushOk() ? 'ok' : 'tu'}">${pushOk() ? 'Activados' : 'Apagados'}</span></div><p class="x-m">${ENV.cloud ? 'Clientes por cotizar, depósitos, contenido listo y publicaciones.' : 'Tus pendientes, tu agenda, Cripto Nahual y el mercado. Lo de tus tatuajes y clientes te llega en InkBot.'}</p>
        <button class="btn ${pushOk() ? '' : 'pri'}" data-a="exPush">${pushOk() ? 'Mandar una prueba' : 'Activar avisos en este celular'}</button></div>`}
      <div class="x-card"><div class="x-top"><h3 class="x-t">📸 Instagram</h3><span class="pill ${igOn ? 'ok' : 'bad'}">${igOn ? 'Conectado' : 'Sin conectar'}</span></div>${igOn ? `<p class="x-m">@${esc((inf.ig && inf.ig.username) || ig.username || 'v.sobrontt')}</p>` : ''}
        ${inf.secret === false ? '<p class="x-bad">El servidor aún no tiene la clave secreta de la app de Instagram.</p>' : ''}
        ${sw('reelsInFeed', c.reelsInFeed, 'Mostrar Reels en mi cuadrícula')}
        <button class="btn ${igOn ? '' : 'pri'}" data-a="exIG">${igOn ? 'Volver a conectar' : 'Conectar Instagram'}</button></div>
      <div class="x-card"><h3 class="x-t">💬 Sofi, recepcionista</h3>
        ${sw('dmOn', c.dmOn !== false, 'Contestar mensajes de Instagram')}
        ${area('deposit', 4, 'Datos para el depósito', 'Solo los manda cuando el cliente ya tiene tu cotización y los pide.', 'Banco: …&#10;Titular: …&#10;Cuenta: …&#10;Concepto: tu nombre')}
        ${area('ejemplos', 4, 'Cómo te gusta que conteste', 'Pega mensajes tuyos: Sofi copia ese tono.', 'Hola, ¿qué tal?&#10;Primero cuéntame qué te gustaría tatuarte…')}
        ${area('extra', 2, 'Indicaciones extra (opcional)', '', 'Ej. si preguntan por cover-ups, di que sí hago')}</div>
      <div class="x-card"><h3 class="x-t">🕐 Publicaciones</h3>
        ${sw('horaFija', c.horaFija === true, 'Usar siempre mi hora', 'Si no, el equipo elige la mejor de cada día')}
        <div class="x-two"><label class="x-f"><span>Mi hora</span><input class="in" type="time" data-c="hour" value="${esc(c.hour || '19:00')}"></label>
        <label class="x-f"><span>Segundos por Reel</span><input class="in" type="number" inputmode="numeric" min="20" max="90" data-c="reelSecs" value="${esc(+c.reelSecs && +c.reelSecs !== 24 ? c.reelSecs : 50)}"></label></div>
        ${sw('editorPro', c.editorPro !== false, 'Editor profesional', 'Si lo apagas, tus Reels salen con el editor anterior')}</div>
      <div class="x-solo x-folds">${fold('cal', '📅', 'Calendario de citas', c.calendarId ? '✅' : 'Pendiente', `<p class="x-m">1. En Google Calendar comparte «${esc('🔥Tatuajes🔥')}» con este correo y dale permiso de «Hacer cambios en eventos»:</p><code class="x-code">${esc(inf.sa || 'cargando…')}</code>${inf.sa ? `<button class="btn" data-a="exCopyTxt" data-t="${esc(inf.sa)}">Copiar correo</button>` : ''}
        <label class="x-f"><span>2. Pega aquí el ID del calendario</span><small>Está en Configuración del calendario › Integrar calendario.</small><input class="in" data-c="calendarId" value="${esc(c.calendarId || '')}" placeholder="…@group.calendar.google.com"></label>`)}
      ${fold('drv', '📁', 'Carpeta de Drive', c.folderId ? '✅' : '', c.folderId ? `<a class="btn" href="https://drive.google.com/drive/folders/${esc(c.folderId)}" target="_blank" rel="noopener">Abrir mi carpeta ↗</a>` : '<p class="x-m">Se crea sola la primera vez que subas material.</p>')}</div>`;
  }

  /* Al redibujar se conserva lo que tenías abierto y lo que ibas escribiendo */
  function keepState() {
    const open = $$('details[data-k][open]', view).map(d => d.dataset.k), typed = $$('.in', view).filter(i => i.value !== i.defaultValue && !i.dataset.a && !i.dataset.c && !i.dataset.pa).map(i => [Object.keys(i.dataset).map(k => `[data-${k}="${CSS_(i.dataset[k])}"]`).join(''), i.value]);
    return () => { open.forEach(k => { const d = $(`details[data-k="${CSS_(k)}"]`, view); if (d) d.open = true; }); typed.forEach(([q, v]) => { const i = q && $('.in' + q, view); if (i) i.value = v; }); };
  }
  const CSS_ = v => String(v).replace(/["\\]/g, '\\$&');
  function paint() {
    if (view && view.id === 'pzP') { const c = window.SalaPanel && window.SalaPanel.cuerpo('exito'); if (c !== view) { if (window.SalaPanel) window.SalaPanel.refresca('exito'); return; } setTimeout(() => window.SalaPanel.refresca('exito'), 0); }
    if (!view) return;
    if (!C || !C.user()) { view.innerHTML = dib(shell(needLogin())); return; }
    const body = sub === 'proyectos' && sub2 ? () => vProyecto(sub2) : GU && sub === 'nuevo' ? vNuevo : {'': vEquipo, subir: vProyectos, proyectos: vProyectos, revisar: vRevisar, semana: vSemana, clientes: vClientes, analista: vAnalista, ajustes: vAjustes}[sub] || vEquipo;
    const here = [sub, sub2, sub3, sub4].join('/'), back = here === paint.at ? keepState() : null; paint.igual = !!back; paint.at = here;
    view.innerHTML = dib(shell(body())); if (back) back(); const cs = $$('.x-cta', view); if (paint.lleno !== here) cs.forEach(el => el.classList.add('entra')); paint.lleno = cs.length ? here : ''; late(); if (GU && sub === 'ajustes') pliega(); if (INK) { const n = nivel(), c = $('.ex-pan', view); if (c && !paint.igual && paint.niv != null && n !== paint.niv) c.classList.add(n > paint.niv ? 'q-va' : 'q-viene'); paint.niv = n; MIN.llena(); }
  }
  /* «Volver» regresa de verdad (igual que el «atrás» del celular), sin ir dejando pantallas repetidas detrás */
  const pila = []; function vuelveA(h) { const i = pila.lastIndexOf(h); if (i >= 0 && i < pila.length - 1) history.go(i - pila.length + 1); else if (h.startsWith('#/exito')) { pila.pop(); location.replace(h); } else location.hash = h; }
  async function render(el, parts) {
    view = el; sub = ((parts || [])[0] || '').split('?')[0]; sub2 = ((parts || [])[1] || '').split('?')[0]; sub3 = ((parts || [])[2] || '').split('?')[0]; sub4 = sub3 === 'video' ? Math.max(0, Math.min(VQ.length - 1, +(parts || [])[3] || 0)) : 0;
    { const h = location.hash, i = pila.lastIndexOf(h); if (i >= 0) pila.length = i + 1; else pila.push(h); } if (GU && sub !== 'proyectos') despues = ''; paint();
    clearInterval(timer); timer = setInterval(() => { if (!location.hash.startsWith('#/exito')) return clearInterval(timer); if (upl && (upl.busy || upl.files.some(falta))) return; if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.closest('.ex')) return; if ($$('.ex video').some(v => !v.paused)) return; load(true).then(() => suave(paint)); }, 60e3);
    if (C) { await C.init(); await load(); suave(paint); reanuda(); if (C.user()) pushKeep(); }
  }

  /* Al decir que sí: la tarjeta se sella, se encoge y queda como un renglón en «Ya programados» */
  let recien = '';
  async function sella(id, cu) {
    const c = $(`article[data-id="${CSS_(id)}"],details[data-id="${CSS_(id)}"]`, view); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    $$('video', c).forEach(v => v.pause()); c.style.height = c.offsetHeight + 'px';
    const s = document.createElement('div'); s.className = 'x-sellado'; s.innerHTML = dib(`${INK ? `<div class="sello-g">${INK.sello('')}</div>` : '<span>✅</span>'}<b>Programado</b><small>${cu}</small>`); c.appendChild(s); void c.offsetHeight;
    c.classList.add('x-sella'); c.style.height = '190px'; c.scrollIntoView({block: 'center', behavior: 'smooth'}); if (INK) INK.toque(); await sleep(1500);
  }
  /* Pregunta propia (la del navegador puede quedar bloqueada en el celular). op: [clave, texto, principal]; cerrar = '' */
  function pregunta(tit, txt, op) {
    return new Promise(ok => {
      const el = document.createElement('div'), fin = v => { document.removeEventListener('keydown', esc_); el.remove(); ok(v); }, esc_ = e => { if (e.key === 'Escape') fin(''); };
      el.className = 'ex-preg' + (INK ? ' ink' : ''); el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', tit);
      el.innerHTML = `<div><h3>${esc0(tit)}</h3><p>${esc0(txt)}</p>${op.map(([k, t, m]) => `<button type="button" data-v="${k}" class="${m ? 'pri' : ''}">${esc0(t)}</button>`).join('')}</div>`;
      el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) fin(b.dataset.v); else if (e.target === el) fin(''); });
      document.addEventListener('keydown', esc_); document.body.appendChild(el); $('button', el).focus();
    });
  }

  /* ───────── acciones ───────── */
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-a^="ex"]'); if (!b || !b.closest('.ex')) return; const a = b.dataset.a, id = b.dataset.id;
    try {
      if (a === 'exRm') {
        const i = +b.dataset.i, f = upl && upl.files[i]; if (!f) return;
        if (upl.busy && !f.done && upl.cur === f) return toast('Ese archivo se está subiendo; espera a que termine');
        if (f.done && f.saved) { const r = savedRec(f); if (r) { r.deleted = Date.now(); await save(); } }
        if (!f.done) COP.borra(upl.pid, f); URL.revokeObjectURL(f.url); upl.files.splice(i, 1); guardaLista(); if (!upl.files.length && !upl.busy) upl = null; paint();
      }
      else if (a === 'exClr') { if (upl && !upl.busy) { await guardaNotas(); borrSet(upl.pid, null); upl.files.forEach(f => URL.revokeObjectURL(f.url)); upl = null; } paint(); }
      else if (a === 'exPick') pick(b.dataset.pid, b.dataset.t);
      else if (a === 'exFalta') { const f = b.dataset.i != null && upl && upl.files[+b.dataset.i]; pick(b.dataset.pid, b.dataset.t, f || 'falta'); }
      else if (a === 'exMove') { // cambiar el orden del material: así se cuenta la historia
        const p = projById(b.dataset.pid), vis = p.files.filter(f => !f.deleted), i = vis.findIndex(f => f.driveId === id), o = vis[i + +b.dataset.d]; if (!o) return;
        const x = p.files.indexOf(vis[i]), y = p.files.indexOf(o); [p.files[x], p.files[y]] = [p.files[y], p.files[x]]; await save(); paint();
      }
      else if (a === 'exSend') await send(b.dataset.pid);
      else if (a === 'exAtras') { e.preventDefault(); if (histPid) guardaHistoria().catch(() => {}); vuelveA(b.getAttribute('href')); }
      else if (a === 'exVa') { await Promise.race([guardaHistoria().catch(() => {}), sleep(1500)]); const n = +b.dataset.n, p = projById(id), k = enVideo(p); if (n === 1 && sub4 === 0) { if (!k.some(esVid)) return toast('Deja al menos un video'); if (k.length > MAXV) return toast(`Caben ${MAXV}. Quita ${k.length - MAXV}`); } if (INK) INK.toque(); const h = ruta(id, 'video/' + n); n < sub4 ? vuelveA(h) : location.hash = h; }
      else if (a === 'exSel') { const f = fuera[id] = fuera[id] || new Set(), k = b.dataset.k; f.has(k) ? f.delete(k) : f.add(k); if (INK) INK.toque(); const E = enVideo(projById(id)).map(x => x.k); $$('.vs-b', view).forEach(x => { const n = E.indexOf(x.dataset.k); x.classList.toggle('on', n >= 0); x.setAttribute('aria-pressed', n >= 0); $(':scope > i:last-child', x).textContent = n >= 0 ? n + 1 : ''; }); }
      else if (a === 'exCrea') {
        const ks = enVideo(projById(id)); if (!ks.some(esVid)) return toast('Deja al menos un video'); if (ks.length > MAXV) return toast(`Caben ${MAXV} y elegiste ${ks.length}`); b.disabled = true;
        try { await guardaNotas(); await guardaMat(); await guardaHistoria(); await pideAlgo(id, 'reel', ks.map(x => x.k)); } catch (err) { b.disabled = false; throw err; } delete fuera[id]; if (INK) INK.toque(); vuelveA(ruta(id)); await sleep(350); doneSheet(projById(id), 'Tu video va en camino');
      }
      else if (a === 'exPublica') {
        const p = projById(id), L = fotosDe(p).filter(x => FOT.st(p, x).st === 'listo').slice(0, 10), n = datoFot(p).ok; if (!L.length) return;
        if (await pregunta('¿Preparar la publicación?', `El equipo la arma con ${L.length === 1 ? 'tu foto editada' : n > 10 ? 'las primeras 10 fotos editadas' : `tus ${n} fotos editadas`} y escribe el texto. Te la mando para que digas sí o no.`, [['si', 'Sí, prepárala', 1], ['', 'Ahora no']]) !== 'si') return;
        await pideAlgo(id, 'carrusel', L.map(x => x.k)); vuelveA(ruta(id)); await sleep(350); doneSheet(projById(id), 'Tu publicación va en camino');
      }
      else if (a === 'exQuita') {
        const k = b.dataset.k, pid = b.dataset.pid, u = upl && upl.pid === pid ? upl : null, f = u && u.files.find(x => MIN.k(x.file) === k); if (u && u.busy && f && !f.done && u.cur === f) return toast('Ese archivo se está subiendo, espera a que termine');
        if (await pregunta('¿Quitarlo de este tatuaje?', 'Ya no sale en tus fotos ni en tus videos. El archivo se queda en tu Drive.', [['si', 'Sí, quitar', 1], ['', 'Volver']]) !== 'si') return;
        const now = Date.now(); (projById(pid).files || []).filter(x => !x.deleted && MIN.k(x) === k).forEach(x => { x.deleted = now; }); if (f && u.files.includes(f)) { if (!f.done) COP.borra(pid, f); u.files.splice(u.files.indexOf(f), 1); guardaLista(); if (!u.files.length && !u.busy && upl === u) upl = null; } await save(); paint();
      }
      else if (a === 'exDespues') { despues = id; paint(); }
      else if (a === 'exNom') { const n = await pideNombre(projById(id)), p = projById(id); if (!n || !p || n === p.name) return; p.name = n.slice(0, 60); delete p.auto; paint(); await save(); }
      else if (a === 'exIr') location.hash = b.dataset.h;
      else if (a === 'exFtTipo') { const p = projById(id); if (INK) INK.toque(); $$('.ft-tipo', view).forEach(x => x.classList.toggle('on', x === b)); FOT.cambia(p, {tipo: b.dataset.t}); await sleep(260); if (!sub3 && !mats(projById(id)).some(esVid)) location.hash = ruta(id, 'fotos'); else paint(); } // si solo hay fotos, directo a verlas
      else if (a === 'exFtAj') { const p = projById(id), c = b.dataset.c, v = c === 'F' ? +b.dataset.v : b.dataset.v; if (p.foto[c] === v) return; if (INK) INK.toque(); FOT.cambia(p, c === 'tipo' ? {tipo: v, luz: null, luces: {}} : {[c]: v}); paint(); }
      else if (a === 'exFtFoco') { const p = projById(id); if (INK) INK.toque(); FOT.luz(p, b.dataset.k, !conLuz(p.foto, b.dataset.k)); }
      else if (a === 'exFtLuces') { if (INK) INK.toque(); FOT.luz(projById(id), '', b.dataset.v === '1'); }
      else if (a === 'exFtVer') visor(projById(id), b.dataset.k);
      else if (a === 'exFtOtra') { const p = projById(id); fotosDe(p).forEach(x => { const k = FOT.id(id, x.k); if (FOT.r[k] && FOT.r[k].st === 'mal') delete FOT.r[k]; }); FOT.anda(id); paint(); }
      else if (a === 'exFtTodas') { const p = projById(id), L = fotosDe(p).filter(x => FOT.st(p, x).st === 'listo'); b.disabled = true; try { await FOT.guarda(p, L); } catch (e) { b.disabled = false; throw e; } p.foto.baja = Date.now(); save().catch(() => {}); if (INK) INK.toque(); paint(); toast(L.length === 1 ? '✅ Guardada en tu celular' : `✅ ${L.length} fotos guardadas en tu celular`); }
      else if (a === 'exForce') { if (upl && upl.busy) { upl.note = 'Forzando la subida…'; forzar(); paintUp(); } }
      else if (a === 'exPNew') {
        const n = ($('[data-a="exPName"]').value || '').trim(); if (!n) return toast('Ponle nombre al proyecto');
        const pid = 'p' + uid(); D.projects.push({id: pid, name: n.slice(0, 60), about: ($('[data-a="exPAbout"]').value || '').trim().slice(0, 2000), narra: ($('[data-a="exPNarra"]').value || '').trim().slice(0, 2000), emoji: EMOJIS[D.projects.length % EMOJIS.length], files: [], at: Date.now()});
        await save(); borrSet('nuevo', null); location.hash = '#/exito/proyectos/' + pid;
      }
      else if (a === 'exSecs') { const p = projById(id), n = +b.dataset.n; await guardaHistoria().catch(() => {}); p.secs = n; await save(); $$('[data-a="exSecs"]').forEach(x => { const on = +x.dataset.n === n; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); if (!GU) toast(n ? 'Tus próximos videos de este proyecto duran ' + (DURA.find(x => x[0] === n) || [])[1] : 'Duración automática'); }
      else if (a === 'exPEmoji') { const p = projById(id), k = EMOJIS.indexOf(p.emoji); p.emoji = EMOJIS[(k + 1) % EMOJIS.length]; await save(); paint(); }
      else if (a === 'exMore') { projById(id).more = Date.now(); await save(); toast('✨ Listo: en la siguiente vuelta (máx. 1 hora) el equipo saca más contenido con ángulos nuevos.'); }
      else if (a === 'exPDel') { if (GU ? await pregunta('¿Borrar este tatuaje?', 'Se quita de aquí con todo lo que se hizo. Tus archivos se quedan en tu Drive.', [['si', 'Sí, borrar', 1], ['', 'Volver']]) !== 'si' : !confirm('¿Borrar este proyecto y su contenido de la Sala? (Tus archivos se quedan en tu Drive.)')) return; projById(id).deleted = Date.now(); await save(); GU ? vuelveA('#/exito/proyectos') : location.hash = '#/exito/proyectos'; }
      else if (a === 'exOk') {
        const x = pieces().find(y => y.id === id), vs = pieces().filter(y => mismo(x, y)), ya = vs.filter(isProg).filter(y => y.s.status !== 'publicando'), visto = ((x.s.media || [])[0] || {}).url || ''; let r = '';
        if (ya.length) { r = await pregunta('Ya hay otra versión programada', `Está programada la versión ${version(ya[0].s)}. Esta es la versión ${version(x.s)}.`, [['cambia', 'Cambiarla por esta', 1], ['dos', 'Publicar las dos'], ['', 'Volver']]); if (!r) return; }
        b.disabled = true; const now = Date.now(), o = {ok: true, okAt: now, okDe: visto, rep: null};
        try { await decide(() => {
          if (r === 'cambia') { const w = ya[0].s.when; if (w > now + 6e5) o.when = w; ya.forEach(y => setDec(y.id, {ok: null, noAt: now, now: 0, when: 0, rep: id})); }
          vs.filter(porVer).forEach(y => setDec(y.id, {rep: id})); setDec(id, o);
        }); } catch (e) { b.disabled = false; throw e; }
        if (r === 'cambia') ya.forEach(y => { const v = $(`details[data-id="${CSS_(y.id)}"]`, view); if (v) v.remove(); });
        const w = srvOf(id).when, cu = w > now ? when(w) : ''; await sella(id, cu); recien = id; paint(); setTimeout(() => { if (recien === id) recien = ''; }, 1500);
        toast('✅ Programado' + (cu ? ' para el ' + cu : '') + (r === 'cambia' ? (/\.$/.test(cu) ? '' : '.') + ' La otra versión ya no se publica.' : ''));
      }
      else if (a === 'exCancel') {
        if (await pregunta('¿Cancelar esta publicación?', 'No se publica. El video no se borra: se queda en Revisar.', [['si', 'Sí, cancelar', 1], ['', 'Dejarla programada']]) !== 'si') return;
        if (srvOf(id).status === 'publicando') return toast('⚠ Ya se está subiendo a Instagram'); const x = pieces().find(y => y.id === id), otra = pieces().find(y => mismo(x, y) && isProg(y));
        await decide(() => setDec(id, {ok: null, noAt: Date.now(), now: 0, when: 0, rep: otra ? otra.id : null})); paint(); toast('✅ Publicación cancelada. El video sigue en Revisar.');
      }
      else if (a === 'exEditSave') {
        const v = k => { const el = $(`[data-e="${k}"][data-id="${id}"]`); return el ? el.value.trim() : ''; }, s0 = srvOf(id), p0 = s0.plan || {}, ch = {};
        const hook = v('hook').replace(/\s+/g, ' '), cap = v('cap'), tags = v('tags');
        if (cap && cap !== (dec(id).caption || p0.caption)) { ch.caption = cap; ch.capAt = Date.now(); }
        if (tags && tags !== (dec(id).tags || (p0.hashtags || []).join(' '))) { ch.tags = tags; ch.capAt = Date.now(); }
        const redo = hook && hook !== String(dec(id).hookTxt || p0.hook || '').replace(/\*/g, '');
        if (redo) Object.assign(ch, {hookTxt: hook, redo: 'Usa EXACTAMENTE este título en pantalla: «' + hook + '». Lo demás igual.', redoAt: Date.now()});
        if (!Object.keys(ch).length) return toast('No cambiaste nada');
        setDec(id, ch); await save(); toast(redo ? '✏️ Guardado. Rex rehace el video con tu título (~15 min) y se queda programado.' : '💾 Guardado. Se publica con tu descripción.'); paint();
      }
      else if (a === 'exWhen') { try { b.showPicker(); } catch {} }
      else if (a === 'exTTdone') { setDec(id, {tt: dec(id).tt ? 0 : Date.now()}); await save(); paint(); }
      else if (a === 'exNo') { if (await pregunta('¿Descartar este video?', 'No se publica y sale de Revisar. Lo sigues viendo en su proyecto.', [['si', 'Sí, descartar', 1], ['', 'Volver']]) !== 'si') return; await decide(() => setDec(id, {ok: false})); paint(); }
      else if (a === 'exChip') { const t = $(`textarea[data-r="${id}"]`); t.value = (t.value ? t.value + '. ' : '') + b.dataset.t; }
      else if (a === 'exCovOk') { setDec(id, {covOk: (srvOf(id).media || [{}])[0].cover || ''}); await save(); toast('✅ Portada aceptada'); paint(); }
      else if (a === 'exCov') { const txt = ($(`input[data-cv="${id}"]`) || {}).value || '', note = ($(`textarea[data-cn="${id}"]`) || {}).value || ''; setDec(id, {covAt: Date.now(), covMode: b.dataset.m || '', covTxt: txt.trim(), covNote: note.trim(), covOk: ''}); await save(); toast('🖼️ Pía rehace la portada en la próxima vuelta (~10 min). Te aviso.'); paint(); }
      else if (a === 'exRedo') { const t = $(`textarea[data-r="${id}"]`).value.trim(); if (!t) return toast('Escribe qué le cambio'); setDec(id, {redo: t, redoAt: Date.now(), ok: null}); await save(); toast('✏️ Rehaciendo… regresa en 10–15 min, te aviso cuando esté listo.'); paint(); }
      else if (a === 'exRetry') { setDec(id, {retry: Date.now()}); await save(); toast('🔁 Listo: lo reintentan en la siguiente vuelta.'); }
      else if (a === 'exNow') { setDec(id, {now: Date.now()}); await save(); otraCuenta(id); toast('🚀 Se publica en la próxima vuelta (máx. 1 hora).'); }
      else if (a === 'exDel') { setDec(id, {deleted: Date.now()}); await save(); paint(); }
      else if (a === 'exCopy') { const p = srvOf(id).plan; await navigator.clipboard.writeText(p.caption + '\n.\n' + p.hashtags.join(' ')); toast('Caption copiado'); }
      else if (a === 'exCopyTxt') { await navigator.clipboard.writeText(b.dataset.t); toast('Copiado'); }
      else if (a === 'exTikTok') await tiktok(id);
      else if (a === 'exMus') await musica(id);
      else if (a === 'exMusNo') { setDec(id, {mus: null}); await save(); toast('Listo: se queda como estaba antes de la música'); paint(); }
      else if (a === 'exBaja') { toast('Preparando el video…'); const bl = await (await fetch(conMus(srvOf(id).media[0], dec(id)).url)).blob(), l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = 'reel-v.sobrontt.mp4'; document.body.appendChild(l); l.click(); l.remove(); }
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
      guardaLista(); if (f.done) { notas.add(f); await guardaNotas().then(ch => ch && toast('Guardado')).catch(err => toast('⚠ ' + err.message)); }
      return;
    }
    if (t.dataset.a === 'exWhen' && t.value) { setDec(t.dataset.id, {when: Date.parse(t.value + ':00-06:00')}); await save(); otraCuenta(t.dataset.id); late(); toast('📅 Fecha cambiada'); }
    else if (t.dataset.nk) { nota_(t); await Promise.all([guardaNotas(), guardaMat()]).catch(err => toast('⚠ ' + err.message)); }
    else if (t.dataset.a === 'exRefK') { const f = upl && upl.pid === t.dataset.pid && upl.files.find(x => MIN.k(x.file) === t.dataset.k); if (f) { f.ref = t.checked; guardaLista(); } (projById(t.dataset.pid).files || []).filter(x => !x.deleted && MIN.k(x) === t.dataset.k).forEach(x => { x.ref = t.checked; }); paint(); await save(); }
    else if (t.dataset.mn) await guardaMat().then(ch => ch && toast('Guardado')).catch(err => toast('⚠ ' + err.message));
    else if (t.dataset.pa || t.dataset.pn) { histPid = t.dataset.pa || t.dataset.pn; borrSet((t.dataset.pa ? HK : HN)(histPid), {t: t.value, at: Date.now()}); await guardaHistoria().then(ch => ch && toast('Guardado')).catch(err => toast('⚠ ' + err.message)); }
    else if (t.dataset.c) { const k = t.dataset.c; D.cfg[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value.trim(); await save().then(() => toast('Guardado')).catch(err => toast('⚠ ' + err.message)); }
  });
  function nota_(t) {
    const {nk, pid} = t.dataset, f = upl && upl.pid === pid && upl.files.find(x => MIN.k(x.file) === nk), q = ((projById(pid) || {}).files || []).find(x => !x.deleted && MIN.k(x) === nk); if (f) { f.note = t.value; guardaLista(); }
    if (q) { borrSet('n:' + q.driveId, {t: t.value, at: Date.now()}); clearTimeout(matT); matT = setTimeout(() => guardaMat().catch(() => {}), 1500); }
  }
  /* lo que le pide al equipo: el servidor solo arma esto */
  async function pideAlgo(id, kind, ks) { const p = projById(id), x = {id: 'v' + uid(), at: Date.now(), kind, ks}; p.pides = (p.pides || []).slice(-30).concat(x); p.flujo = 2; try { await save(); } catch (e) { p.pides = p.pides.filter(y => y !== x); throw e; } despierta(); }
  const despierta = () => fbAuth().currentUser.getIdToken().then(t => fetch(W + '/hello', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t})})).catch(() => {});
  document.addEventListener('input', e => {
    const t = e.target; if (!t.closest || !t.closest('.ex')) return;
    if (t.dataset.nk) nota_(t); // por archivo: sirve igual si ya subió o si apenas va
    else if (t.dataset.a === 'exNote') { const f = upl && upl.files[+t.dataset.i]; if (f) { f.note = t.value; anota(f); } }
    else if (t.dataset.mn) {
      borrSet('n:' + t.dataset.mn, {t: t.value, at: Date.now()}); clearTimeout(matT); matT = setTimeout(() => guardaMat().catch(() => {}), 1500);
      const f = upl && upl.files.find(x => x.saved && x.saved.driveId === t.dataset.mn); if (f) { f.note = t.value; guardaLista(); }
    }
    else if (t.dataset.pa || t.dataset.pn) { histPid = t.dataset.pa || t.dataset.pn; borrSet((t.dataset.pa ? HK : HN)(histPid), {t: t.value, at: Date.now()}); clearTimeout(histT); histT = setTimeout(() => guardaHistoria().catch(() => {}), 1500); }
    else if (['exPName', 'exPAbout', 'exPNarra'].includes(t.dataset.a)) borrSet('nuevo', {n: $('[data-a="exPName"]').value, t: $('[data-a="exPAbout"]').value, v: $('[data-a="exPNarra"]').value});
  });

  /* El selector de archivos vive FUERA de la pantalla que se redibuja: si paint() lo reemplaza mientras eliges
     (proyecto recién creado, recarga de cada minuto), el navegador entrega los archivos a un input que ya no existe y se pierden. */
  let picker = null, pickPid = '', pickPara = null; // pickPara: el archivo exacto que faltaba, o 'falta' si eliges todos juntos
  function pick(pid, kind, para) { // fotos y videos por separado: varias galerías de Android, si se piden juntos, solo enseñan los videos
    pickPid = pid; pickPara = para || null;
    if (!picker) {
      picker = document.createElement('input'); picker.type = 'file'; picker.multiple = true; picker.hidden = true; picker.id = 'ex-picker';
      picker.addEventListener('change', () => { const fs = [...picker.files]; picker.value = ''; picked(pickPid, fs, pickPara); });
      document.body.appendChild(picker);
    }
    picker.accept = kind === 'todo' ? 'image/*,video/*' : kind === 'image' ? 'image/*' : 'video/*'; picker.multiple = !para || para === 'falta'; picker.click();
  }
  function picked(pid, list, para) {
    list = list.filter(f => esVid(f) || /^image/.test(f.type || '') || /\.(jpe?g|png|webp|hei[cf]|avif)$/i.test(f.name)); if (!list.length) return;
    if (upl && upl.busy && upl.pid !== pid) return toast(GU ? 'Espera a que termine de subir el otro tatuaje' : 'Espera a que termine la subida del otro proyecto');
    if (GU && !pid) { // tatuaje nuevo: se crea al elegir sus archivos, con la fecha de nombre (se cambia con el lápiz)
      const n0 = 'Tatuaje del ' + new Date().toLocaleDateString('es-MX', {timeZone: TZ, day: 'numeric', month: 'long'}), ya = projs().filter(p => p.name === n0 || p.name.startsWith(n0 + ' (')).length; pid = 'p' + uid();
      D.projects.push({id: pid, name: n0 + (ya ? ` (${ya + 1})` : ''), auto: true, about: '', narra: '', emoji: EMOJIS[D.projects.length % EMOJIS.length], files: [], flujo: 2, at: Date.now()}); pila.pop(); location.replace(ruta(pid));
    }
    { const q = projById(pid); if (q) { if (GU) q.flujo = 2; else delete q.flujo; save().catch(() => {}); } } // desde InkBot solo se arma lo que él pida; desde la Sala, como siempre
    if (!upl || upl.pid !== pid) upl = {files: [], pid};
    let ya = 0, no = 0; const base = x => x.replace(/\.[^.]*$/, '');
    list.forEach(f => { // si la app se cerró a medias y los vuelves a elegir: conserva su descripción y no sube dos veces lo mismo
      const g = para && para !== 'falta' && para.ghost && upl.files.includes(para) ? para : upl.files.find(x => x.ghost && tipo(x.file) === tipo(f) && x.file.size === f.size) || upl.files.find(x => x.ghost && tipo(x.file) === tipo(f) && base(x.file.name) === base(f.name));
      if (!g && upl.files.some(x => !x.ghost && x.file.size === f.size && x.file.name === f.name)) { ya++; return; }
      if (!g && para === 'falta') { no++; return; }
      const n = g || {note: ''}; if (g) COP.borra(pid, g);
      Object.assign(n, {loc: g && g.file.name === f.name && g.file.size === f.size ? g.loc : '', chk: true, off: 0, p: 0, saltos: 0, copia: false, fuera: false, file: f, url: URL.createObjectURL(f), ghost: false});
      if (!g) upl.files.push(n); COP.guarda(pid, n);
    });
    if (no) toast(no === 1 ? 'Un video no coincide con los que faltan: usa el botón de cada video' : `${no} no coinciden con los que faltan: usa el botón de cada video`);
    if (ya) toast(ya === 1 ? 'Ese archivo ya está en la lista' : `${ya} archivos ya están en la lista`); upl.err = ''; guardaLista();
    paint(); const im = list.filter(f => tipo(f) === 'image'); im.forEach(f => { const k = FOT.id(pid, MIN.k(f)); FOT.fs.set(k, f); if (FOT.r[k] && FOT.r[k].st === 'mal') delete FOT.r[k]; }); if (im.length) FOT.anda(pid); // las fotos se editan aquí mientras suben
    // arranca sola: si ya hay permiso de Drive sube de una vez; si no, el botón de permiso queda a la vista
    if (upl.busy) return; if (hasDrive() || fijo()) send(pid); else { const b = $('[data-a="exSend"]'); if (b) b.scrollIntoView({behavior: 'smooth', block: 'center'}); }
  }

  /* carpeta del proyecto dentro de «Agentes del Éxito (Sala)» (hereda el permiso del servidor) */
  const raiz = async () => { const root = await folder(); await shareFolder(root); return root; };
  const projFolder = p => carpeta(p, 'folderId', async () => ({name: (p.emoji || '') + ' ' + p.name, parents: [await raiz()]}));
  /* video largo de Cripto Nahual: va a su carpeta dentro de la del equipo (misma subida por pedazos que se reanuda sola) */
  async function subeLargo(file, onp) {
    if (!C.user()) throw new Error('Inicia sesión primero'); await driveToken(); if (!loaded) await load();
    return putFile({file}, await carpeta(D.cfg, 'nahualFolder', async () => ({name: 'Cripto Nahual (videos largos)', parents: [await raiz()]})), onp);
  }
  const savedRec = f => { const p = upl && projById(upl.pid); return f.saved && p && (p.files || []).find(x => x.driveId === f.saved.driveId); };
  async function send(pid) {
    if (!upl || upl.pid !== pid || upl.busy || !upl.files.some(falta) || !projById(pid)) return;
    upl.busy = true; upl.err = ''; upl.note = ''; paint();
    const u = upl; let n = 0; u.files.forEach(f => { f.saltos = 0; }); movio = Date.now(); const reloj = setInterval(paintUp, 3e3);
    try {
      if (!hasDrive()) await driveToken();
      let fid = ''; for (let k = 0; !fid; k++) try { fid = await projFolder(projById(pid)); } catch (e) { if (k >= 4 || !hasDrive()) throw e; u.note = '📶 Se cortó la señal… reintentando'; paintUp(); await conCorte(sleep(2e3 * (k + 1))).catch(() => {}); }
      while (upl === u) { // si uno se atora, sigue con los demás y al final regresa por él
        const pend = u.files.filter(falta); if (!pend.length) break;
        const f = pend.reduce((a, b) => ((b.saltos || 0) < (a.saltos || 0) ? b : a)); u.cur = f; f.p = f.p || 0; u.note = ''; paintUp();
        let driveId; try { driveId = await putFile(f, fid, x => { if (x !== f.p) { movio = Date.now(); u.note = ''; } f.p = x; paintUp(); }, pend.length > 1 ? 4 : 12); }
        catch (e) {
          if (e.perdido) { await Promise.race([COP.cola, sleep(6e4)]); const c = !f.copia && await COP.lee(pid, f); // si la copia venía en camino, la espera
            if (c) { f.file = c; f.copia = true; continue; }
            URL.revokeObjectURL(f.url); Object.assign(f, {ghost: true, copia: false, url: '', p: 0, file: {name: f.file.name, size: f.file.size, type: f.file.type}}); guardaLista(); suave(paint); continue; }
          if (e.alto) throw e; f.saltos = (f.saltos || 0) + 1; if (f.saltos >= 5) throw new Error('La señal no alcanzó para terminar. Lo que ya subió está guardado; toca «Forzar subida» para seguir con lo que falta.'); continue;
        }
        const rec = {driveId, name: f.file.name, type: f.file.type || (/\.(mp4|mov|m4v|webm|3gp)$/i.test(f.file.name) ? 'video/mp4' : 'image/jpeg'), size: f.file.size, note: f.note || '', ref: !!f.ref, at: Date.now()};
        const p = projById(pid); if (p) { // en su lugar de la historia, aunque haya terminado después que los siguientes
          p.files = p.files || []; const sig = u.files.slice(u.files.indexOf(f) + 1).filter(x => x.saved).map(x => x.saved.driveId), i = p.files.findIndex(x => sig.includes(x.driveId));
          if (!p.files.some(x => x.driveId === driveId)) p.files.splice(i < 0 ? p.files.length : i, 0, rec);
        }
        f.done = true; f.saved = rec; f.p = 1; f.loc = ''; COP.borra(pid, f); n++; movio = Date.now(); guardaLista();
        await guardaYa(); // se guarda uno por uno: si se corta la señal no pierdes lo ya subido
        movio = Date.now(); paintUp();
      }
      u.busy = false; paintUp();
      const p = projById(pid), faltan = u.files.filter(f => f.ghost).length, msg = 'Subido a «' + (p ? p.name : '') + '». ' + (GU ? 'Entra y dime qué hacemos.' : 'Vamos a crear tu contenido: regresa en unos 30–60 minutos.');
      if (faltan) { suave(paint); toast(`⚠ ${faltan === 1 ? 'Falta 1 archivo' : `Faltan ${faltan} archivos`}: vuelve a elegirlo${faltan === 1 ? '' : 's'}`); return; }
      if (GU) { u.finAt = Date.now(); if (!$('.x-sub', view)) toast('✅ Ya subió todo'); suave(paint); setTimeout(() => suelta(u), 1700); }
      else { if (escribe()) toast('✅ Ya se subió todo. Sigue escribiendo con calma'); suave(() => { paint(); doneSheet(p, n === 1 ? 'Ya se subió tu archivo' : `Ya se subieron tus ${n} archivos`); }); }
      if (document.hidden && n && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('✅ Material subido', {body: msg, tag: 'exito-up'})).catch(() => {});
    } catch (err) { u.busy = false; u.err = (err && err.message) || String(err); paintUp(); suave(paint); toast('⚠ ' + u.err); }
    finally { clearInterval(reloj); u.cur = null; }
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
  const cloudFolder = () => carpeta(D.cfg, 'cloudFolder', async () => ({name: '☁️ Reels en la nube (INKBOT)', parents: [await raiz()]}));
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

  /* Avisos en este celular. InkBot y Nova Agents comparten sitio, pero cada una lleva SU registro y recibe solo lo suyo: nunca se usa el de
     la otra (así se mezclaban). Si el servidor ya no tiene el de esta app (Google da de baja los viejos), se crea uno nuevo. */
  const APP = ENV.cloud ? 'inkbot' : 'nova', VIEJA = 'exito-push-at', PKEY = ENV.cloud ? VIEJA : 'nova-push-at', pushCan = () => !ENV.noPush && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushAt = (k = PKEY) => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } };
  const pushOk = () => pushCan() && Notification.permission === 'granted' && pushAt() > 0;
  async function pushReg(test) {
    const reg = await navigator.serviceWorker.ready, info = await (await fetch(W + '/info')).json(), {key} = await (await fetch(W + '/push/key')).json();
    let sub = await reg.pushManager.getSubscription(); if (sub && info.apps && !info.apps[APP]) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4)), c => c.charCodeAt(0))});
    const t = await fbAuth().currentUser.getIdToken();
    const r = await (await fetch(W + '/push/sub', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({t, sub: sub.toJSON(), test, app: APP})})).json();
    if (!r.ok || r.app !== APP) throw new Error('El servidor no aceptó este celular');
    try { localStorage.setItem(PKEY, Date.now()); } catch {}
  }
  async function pushOn() {
    if (!pushCan()) throw new Error('Este navegador no permite avisos. Instala la app en tu pantalla de inicio.');
    if (await Notification.requestPermission() !== 'granted') throw new Error('No diste permiso de avisos. Actívalo en los ajustes de notificaciones del celular.');
    await pushReg(true); toast('🔔 Avisos activados: te mandé uno de prueba');
  }
  /* una vez al día renueva el registro sin molestar (solo si ya los habías activado; Nova Agents también si los activaste cuando las dos apps compartían registro) */
  let pushChecked = 0;
  function pushKeep() { if (pushChecked || !pushCan() || Notification.permission !== 'granted' || !(pushAt() || pushAt(VIEJA)) || Date.now() - pushAt() < 864e5) return; pushChecked = 1; pushReg(false).catch(e => { pushChecked = 0; console.warn('avisos', e.message); }); }

  /* ───────── «Ya se subió: regresa en un rato» ─────────
     Tiempos medidos en vueltas reales: 10 min de espera por si subes más + hasta 7 min a la siguiente vuelta + unos 15 a 30 min para ver los clips, escribir la historia y editar. */
  const ETA = 60 * 6e4, clock = t => new Date(t).toLocaleTimeString('es-MX', {timeZone: TZ, hour: 'numeric', minute: '2-digit'});
  function making(p) {
    if (p.flujo === 2) { const ya = ((SRV.proj || {})[p.id] || {}).pidio || [], pd = (p.pides || []).filter(x => !ya.includes(x.id)), w = pieces().filter(x => x.s.projectId === p.id && !x.s.redoDone && ['nuevo', 'editando'].includes(x.s.status)); if (!pd.length && !w.length) return null; const from = Math.min(...pd.map(x => x.at), ...w.map(x => x.s.created || Date.now())); const ks = pd.map(x => x.kind === 'reel').concat(w.map(x => esReel(x.s))); return {edit: !pd.length, at: from + ETA, late: Date.now() > from + ETA, que: ks.every(x => x) ? ks.length > 1 ? 'tus videos' : 'tu video' : ks.length > 1 ? 'lo que pediste' : 'tu publicación'}; }
    const used = ((SRV.proj || {})[p.id] || {}).used || [], pend = (p.files || []).filter(f => !f.deleted && !f.ref && !used.includes(f.driveId));
    const work = pieces().filter(x => x.s.projectId === p.id && !x.s.redoDone && ['nuevo', 'editando'].includes(x.s.status));
    if (!pend.length && !work.length) return null;
    const from = pend.length ? Math.max(p.aboutAt || 0, ...pend.map(f => Math.max(f.at || 0, f.noteAt || 0))) : Math.min(...work.map(x => (x.s.created || 0) - 10 * 6e4));
    return {edit: !pend.length, at: from + ETA, late: Date.now() > from + ETA};
  }
  const bellTxt = () => pushOk() ? `🔔 Te llega una notificación ${ENV.cloud ? '' : 'en InkBot '}cuando esté listo.` : pushCan() ? '🔕 Activa los avisos para que te llegue la notificación.' : 'Lo encuentras en la pestaña Revisar.';
  const etaTxt = m => m.que && !m.late ? `Queda listo en unos 30 a 60 minutos, como a las ${clock(m.at)}` : m.late ? 'Está tardando más de lo normal, pero el equipo sigue en eso.' : m.edit ? `Debe quedar listo hacia las ${clock(m.at)} Si son varias piezas puede tardar más.` : `Regresa en unos 30–60 minutos (como a las ${clock(m.at)}). Si salen varias piezas puede tardar más.`;
  function makingCard(p) {
    const m = making(p); if (!m) return '';
    if (D.cfg.on === false) return '<p class="x-card">⏸️ Tu equipo está en pausa: actívalo en Clientes › Ajustes para que arme tu contenido.</p>';
    return `<div class="x-card"><div class="ex-redoing"><span class="ex-spin"></span><div><b>${m.que ? (m.edit ? 'Editando ' : 'En fila: ') + m.que : m.edit ? '🎬 Estamos editando tu contenido…' : '🎬 Vamos a crear tu contenido'}</b><small>${etaTxt(m)}<br>${bellTxt()}</small></div></div>${!pushOk() && pushCan() ? '<button class="btn pri" data-a="exPush">🔔 Avisarme cuando esté listo</button>' : ''}</div>`;
  }
  function doneSheet(p, tit) {
    const m = p && making(p); if (!m || D.cfg.on === false) return toast('✅ Material subido');
    const old = $('#ex-done'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'ex-done'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:99995;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.7)';
    const btn = 'width:100%;padding:13px;border-radius:12px;font:600 15px ' + (INK ? 'var(--f)' : 'system-ui,sans-serif') + ';cursor:pointer;margin-top:10px;', ask = !pushOk() && pushCan(), main = ENV.cloud ? 'var(--naranja,#FF6A13)' : '#c6f432';
    el.innerHTML = dib(`<div style="width:100%;max-width:380px;background:${INK ? 'var(--surf)' : '#161514'};color:${INK ? 'var(--txt)' : '#f4ebdd'};border:${INK ? '0' : '1px solid rgba(255,255,255,.16)'};border-radius:${INK ? 28 : 18}px;padding:22px 18px;text-align:center;font:15px/1.5 ${INK ? 'var(--f)' : 'system-ui,sans-serif'}">
      ${INK ? `<div class="sello-g">${INK.sello('')}</div>` : '<div style="font-size:40px;line-height:1">✅</div>'}<h3 style="margin:10px 0 6px;font-size:20px;line-height:1.25">${esc(tit)}</h3>
      <p style="margin:0 0 8px">${GU ? 'El equipo ya empezó con' : 'Vamos a crear tu contenido de'} «${esc(p.name)}». ${etaTxt(m)}</p><p style="margin:0;opacity:.8;font-size:14px" data-bell>${bellTxt()} Ya puedes cerrar la app.</p>
      ${ask ? `<button data-x="on" style="${btn}background:${main};color:#111;border:0">🔔 Avisarme cuando esté listo</button>` : ''}
      <button data-x="ok" style="${btn}${ask ? 'background:transparent;color:inherit;border:1px solid rgba(255,255,255,.25)' : `background:${main};color:#111;border:0`}">Entendido</button></div>`);
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) { if (e.target === el) el.remove(); return; }
      if (b.dataset.x === 'ok') return el.remove();
      b.disabled = true; b.textContent = 'Activando…';
      try { await pushOn(); el.remove(); paint(); } catch (err) { b.disabled = false; b.textContent = limpio('🔔 Intentar otra vez'); $('[data-bell]', el).textContent = err.message; }
    });
    document.body.appendChild(el); $('[data-x]', el).focus();
  }
  /* ───────── Ponerle música (musica.js de InkBot): no se vuelve a editar, solo cambia el audio ─────────
     El video con música se guarda en la bodega y su dirección en dec.mus; eso es lo que se publica y se descarga. */
  const INKURL = 'https://soobroon-beep.github.io/InkBot/';
  const traeMus = () => window.INKMUSICA ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = INKURL + 'musica.js?v=' + Math.floor(Date.now() / 6e5); s.onload = ok; s.onerror = () => { s.remove(); ko(new Error('No cargó la música. Revisa tu internet.')); }; document.head.appendChild(s); });
  async function subeMus(id, blob, onp) {
    const C4 = 4 * 1024 * 1024, n = Math.ceil(blob.size / C4), vid = `mus-${id}-${Date.now().toString(36)}.mp4`, t = await fbAuth().currentUser.getIdToken(), h = {authorization: 'Bearer ' + t}; if (blob.size > 60e6) throw new Error('El video pesa demasiado para programarlo. Descárgalo y súbelo tú.');
    for (let k = 0; k < n; k++) for (let v = 0; ; v++) { try { const r = await fetch(`${W}/mus/${vid}?part=${k}`, {method: 'POST', headers: Object.assign({'content-type': 'application/octet-stream'}, h), body: blob.slice(k * C4, (k + 1) * C4)}); if (!r.ok) throw new Error('servidor ' + r.status); onp((k + 1) / n); break; } catch (e) { if (v >= 3) throw new Error('No se pudo guardar el video con música. Revisa tu internet e intenta otra vez.'); await sleep(1500 * (v + 1)); } }
    const j = await (await fetch(`${W}/mus/${vid}/fin`, {method: 'POST', headers: Object.assign({'content-type': 'application/json'}, h), body: JSON.stringify({parts: n, size: blob.size})})).json().catch(() => ({})); if (!j.url) throw new Error('No se pudo guardar el video con música. Intenta otra vez.'); return j.url;
  }
  async function musica(id) {
    await traeMus(); const s = srvOf(id), m = s.media[0], d = dec(id), va = d.mus && d.mus.de === m.url ? d.mus : null;
    window.INKMUSICA.abre({video: m.url, voz: m.voz || '', trae: m.musica != null ? !!m.musica : !!s.beatStyle || /música/.test(s.engine || ''), foto: m.cover || m.thumb || '', sel: va, clase: 's-exito', nombre: 'reel-v.sobrontt',
      guardar: s.status === 'publicado' ? null : async (blob, sel, onp) => { const url = await subeMus(id, blob, onp); setDec(id, {mus: Object.assign({url, de: m.url, at: Date.now()}, sel)}); await save(); toast(`✅ Tu video ya lleva «${sel.nombre}». Así se publica.`); paint(); }});
  }
  async function tiktok(id) {
    const s = srvOf(id), p = s.plan, m = conMus(s.media[0], dec(id)); toast('Preparando el video…');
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
  /* ── resolver desde el inicio y «Por revisar» de Nova Agents (js/revisar.js). Antes de guardar se lee lo último: también decides desde InkBot ── */
  const sinE = t => String(t || '').replace(/^[^\p{L}\p{N}¿¡"«@#$]+/u, '').trim(), nomV = x => sinE(hk0(x)), hk0 = x => String((x.d.hookTxt || (x.s.plan || {}).hook || (x.s.plan || {}).title || (x.p || {}).name || 'Publicación')).replace(/\*/g, ''), esRe = x => ((x.s.media || [])[0] || {}).secs || /\.mp4/i.test((((x.s.media || [])[0]) || {}).url || '');
  const agV = AG.Iris || {}, agS = AG.Sofi || {};
  const lista = () => { if (!C || !C.user()) return []; const V = pieces().filter(needsYou).map(x => { const m = (x.s.media || [])[0] || {}; return {k: 'v:' + x.id, t: nomV(x), s: `${esRe(x) ? 'Reel' : 'Publicación'}${x.p ? ' de ' + x.p.name : ''}, espera tu Sí`, img: m.cover || m.poster || (esRe(x) ? '' : m.url) || '', icon: agV.icon, c: agV.color, ac: [['abre', 'Ver y decidir', 'ver'], ['no', 'No', 'x']]}; });
    return V.concat(convs().filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu').map(c => ({k: 'c:' + c.id, t: c.user ? '@' + c.user : c.name || 'Cliente', s: sinE(STAGE[c.stage][0]), icon: agS.icon, c: agS.color, ac: [['abre', 'Ver', 'chat']]}))); };
  const ver = k => { const id = k.slice(2); if (k[0] === 'c') { const c = convs().find(q => q.id === id); if (!c) return ''; const d = c.data || {}, u = (c.msgs || []).slice(-1)[0]; return `${[['Idea', d.idea], ['Zona', d.zona], ['Tamaño', d.tamano]].filter(f => f[1]).map(f => `<p><b>${f[0]}:</b> ${esc(f[1])}</p>`).join('')}${u ? `<p class="pe-tx">${esc(String(u.t).slice(0, 240))}</p>` : ''}<div class="pe-b">${c.user ? `<a class="btn sm pri" href="https://ig.me/m/${encodeURIComponent(c.user)}" target="_blank" rel="noopener">Abrir chat</a>` : ''}<a class="btn sm" href="#/exito/clientes">Ver en la sala</a></div>`; }
    const x = pieces().find(q => q.id === id); if (!x) return ''; const m = (x.s.media || [])[0] || {}, p = x.s.plan || {}; return `<div class="pe-2">${m.url ? `<div class="pe-m v">${esRe(x) ? `<video src="${esc(m.url)}" ${m.cover ? `poster="${esc(m.cover)}"` : ''} controls playsinline preload="metadata"></video>` : `<img src="${esc(m.url)}" alt="" loading="lazy">`}</div>` : ''}<div><p class="pe-tx">${esc(x.d.caption || p.caption || '')}</p><div class="pe-b"><button type="button" class="btn sm pri" data-pe="si">Sí, programar</button><a class="btn sm" href="#/exito/revisar">Cambiar algo</a></div></div></div>`; };
  async function resuelve(k, a) {
    const id = k.slice(2), visto = ((pieces().find(y => y.id === id) || {s: {}}).s.media || [{}])[0].url || ''; await load(true); const x = pieces().find(y => y.id === id); if (!x || !porVer(x)) throw new Error('Ese video ya no espera tu respuesta'); const now = Date.now(); let otras = []; const vuelve = () => load(true).then(() => { if (srvOf(id).status === 'publicando') throw new Error('Ya se está subiendo a Instagram'); return decide(() => { setDec(id, {ok: null, noAt: Date.now(), now: 0, when: 0, rep: null}); otras.forEach(o => setDec(o, {rep: null})); }); });
    if (a === 'no') { await decide(() => setDec(id, {ok: false})); return {msg: 'Descartado', undo: () => load(true).then(() => decide(() => setDec(id, {ok: null})))}; }
    const u = ((x.s.media || [])[0] || {}).url || ''; if (u !== visto) return {queda: 1, msg: 'El video cambió. Míralo otra vez antes de decir que sí'}; const vs = pieces().filter(y => mismo(x, y)); if (vs.some(y => y.id !== id && isProg(y))) { location.hash = '#/exito/revisar'; return {ir: 1, msg: 'Ya hay otra versión programada. Aquí eliges cuál sale'}; }
    otras = vs.filter(y => y.id !== id && porVer(y)).map(y => y.id); await decide(() => { otras.forEach(o => setDec(o, {rep: id})); setDec(id, {ok: true, okAt: now, okDe: u, rep: null}); }); const w = srvOf(id).when; return {msg: w > now ? 'Programado para el ' + when(w) : 'Programado', undo: vuelve};
  }
  window.SalaExito = {lista, ver, resuelve, fresca: async () => { if (!C) return; await C.init(); await load(); }, cuenta: k => !C || !C.user() ? 0 : k === 'revisar' ? pieces().filter(needsYou).length : k === 'semana' ? pieces().filter(isProg).length : convs().filter(c => STAGE[c.stage] && STAGE[c.stage][1] === 'tu').length, avisos: () => window.SalaExito.cuenta('revisar') + window.SalaExito.cuenta('clientes'), resumen: () => { if (!C || !C.user()) return 'Editan tus videos, los publican y contestan a tus clientes'; const r = window.SalaExito.cuenta('revisar'), c = window.SalaExito.cuenta('clientes'); return r ? plu(r, 'video espera tu Sí', 'videos esperan tu Sí') : c ? plu(c, 'cliente te espera', 'clientes te esperan') : 'Todo va en orden'; }, refugio: () => !C || !C.user() ? {nota: 'Inicia sesión para verlos trabajar'} : D.cfg.on === false ? {nota: 'El equipo está en pausa'} : {at: SRV.at || 0, nota: 'Listos'}, subeLargo, hasDrive, driveFijo: fijo, driveYa: () => calienta(fijo()), pushOn, pushKeep, team: TEAM, render, card, load, busy: () => !!(upl && upl.busy) || cloudBusy, signedIn: () => !!(C && C.user()), cloudAuth, cloudReel, cloudList, cloudDel, cloudRetry};
})();

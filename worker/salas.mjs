/* NOVA AGENTS · SALAS PROPIAS (corre dentro del Worker «sala-exito»): ejecuta lo que elegiste en «Entrega» y lee lo que un navegador no puede.
   /salas/* desde la app (tu sesión de Google) · /ssrv/* desde server/salas.js (token firmado de GitHub).
     con     qué está conectado          haz    hace una salida: aviso, redes, video, pendientes, novahub, drive
     noticias  lo nuevo de hasta 5 temas (Google y Bing)
     lee     abre hasta 5 páginas        ias    lo que quedó sin terminar en Neural Brain
     estado · doc · guarda   solo /ssrv/: tus salas, los documentos que leen sus fuentes y lo que hicieron
   Las publicaciones entran a la fila de Cripto Nahual (nahual_items, kind «sala»): ahí se aprueban, salen a su hora y se confirman, como todo lo demás.
   PRIVACIDAD: repo público, aquí no se escribe ningún dato en los registros. */
import {verifyIdToken, saOf, fsGet} from './fbauth.mjs';
import {pushAll, subsDe} from './webpush.mjs';
import {patch, local, localMs, addDays, safeId, hash} from './zelda.mjs';
import {cleanCfg, insegura, cabeX, gTok, NOMBRE, MIN, H, DAY} from './nahual.mjs';

const APP = 'https://soobroon-beep.github.io/sala-de-agentes/', SEC = 'exito/nahual';
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }, num = v => { const n = +v; return isFinite(n) ? n : 0; }, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [];
const J = s => { try { return typeof s === 'string' ? JSON.parse(s) : s || {}; } catch { return {}; } }, D = (uid, n) => `users/${uid}/data/${n}`;
class Aviso extends Error { constructor(m, st = 422) { super(m); this.st = st; } }

/* ───────── publicar: arma la pieza que entra a la fila de Cripto Nahual (pura, con pruebas) ───────── */
const TF = ['15m', '1h', '4h', '1d'], hhmm = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '') ? h : '';
export function pieza(b, items, now) {
  const sala = safeId(b.sala || '').slice(0, 30), dia = local(now).day, g = obj(b.grafico), nets = arr(b.nets).includes('x') ? g.sym ? ['tt', 'x', 'dc'] : ['x', 'dc'] : ['dc']; // todo lo que va a X va también a Discord y, si lleva gráfico, a TikTok (no acepta puro texto)
  if (!sala) throw new Aviso('Falta la sala', 400);
  const id = 'p_sala_' + hash(sala + '|' + (b.run || now) + '|redes').toLowerCase().replace(/[^a-z0-9]/g, ''), max = Math.max(1, Math.min(6, Math.round(num(b.max)) || 2));
  if (obj(items)[id]) return {ya: true, id};
  const hoy = Object.values(obj(items)).filter(p => p && p.sala === sala && local(num(p.at)).day === dia).length; if (hoy >= max) return {tope: max};
  const txt = {}; for (const n of nets) { const t = clip(obj(b.txt)[n] || (n === 'tt' && obj(b.txt).x) || obj(b.txt).dc || obj(b.txt).x, n === 'x' ? 600 : 1800); if (!t) throw new Aviso('La publicación viene vacía'); const mal = insegura(t); if (mal) throw new Aviso(`No la mandé porque el texto ${mal}`); txt[n] = n === 'x' ? cabeX(t) : t; }
  const auto = b.modo === 'solo', p = {id, kind: 'sala', sala, titulo: clip(b.titulo, 90) || 'De tu sala', por: `De tu sala «${clip(b.nombre, 40)}»`, nets, txt, at: now, ok: auto}; if (auto) p.auto = true;
  const h = hhmm(b.hora); if (g.sym || b.sale === 'ya') p.when = now; else if (b.sale === 'hora' && h) { const t = localMs(dia, h); p.when = t > now + MIN ? t : localMs(addDays(dia, 1), h); }
  if (g.sym) { if (!/^[A-Z0-9]{2,16}USDT$/.test(g.sym) || !TF.includes(g.tf)) throw new Aviso('Moneda o temporalidad no válida', 400); p.pide = {sym: g.sym, tf: g.tf, lectura: g.lectura === true}; }
  // con gráfico sale en cuanto esté la foto: su precio es de ese momento
  if (g.sym || b.hoy) p.exp = Math.max(num(p.when), now) + (g.sym ? 6 : 20) * H; // un precio viejo no sale
  return {p};
}

/* ───────── leer páginas ───────── */
export function texto(html) {
  html = String(html || ''); const tit = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '', q = s => s.replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(+n); } catch { return ''; } }).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  return {titulo: clip(q(tit), 140), texto: q(html.replace(/<title[\s\S]*?<\/title>/i, '')).slice(0, 4000)};
}
export function urlOk(u) { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && !x.username && !x.port && /\.[a-z]{2,}$/i.test(x.hostname) && !/(^|\.)(localhost|internal|local|lan|home|corp)$/i.test(x.hostname) ? x.href : ''; } catch { return ''; } } // solo sitios públicos con nombre: nada de IP ni redes internas
async function abre(u, f = fetch) {
  const url = urlOk(u), t0 = Date.now(); if (!url) return {url: clip(u, 200), ok: false, ms: 0, err: 'La dirección no es válida'};
  try {
    const r = await f(url, {headers: {'user-agent': 'Mozilla/5.0 (compatible; NovaAgents/1.0)', accept: 'text/html,application/xhtml+xml,application/xml,application/json,text/plain'}, redirect: 'follow', signal: AbortSignal.timeout(15e3)}), ms = Date.now() - t0;
    if (!r.ok) return {url, ok: false, ms, err: 'Contestó con error ' + r.status}; const tipo = r.headers.get('content-type') || ''; if (!/text|json|xml/.test(tipo)) return {url, ok: true, ms, titulo: '', texto: 'No es una página de texto (' + clip(tipo, 40) + ')'};
    const rd = r.body.getReader(), dec = new TextDecoder(); let s = '', n = 0; for (;;) { const {done, value} = await rd.read(); if (done) break; n += value.length; s += dec.decode(value, {stream: true}); if (n > 600000) { rd.cancel().catch(() => {}); break; } }
    return Object.assign({url, ok: true, ms}, texto(s));
  } catch (e) { return {url, ok: false, ms: Date.now() - t0, err: /timeout|abort/i.test(e.name + e.message) ? 'Tardó más de 15 segundos' : 'No contestó'}; }
}

/* ───────── noticias de cada tema: un navegador no puede leerlas directo ───────── */
const sinHtml = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const rss = x => [...String(x).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => { const g = k => sinHtml((new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`).exec(m[1]) || [])[1]); return {title: g('title'), link: g('link'), date: Date.parse(g('pubDate')) || 0, source: g('source') || g('News:Source'), d: g('description')}; }).filter(i => i.title);
export async function noticias(temas, f = fetch) {
  const lee = async u => { const r = await f(u, {headers: {'user-agent': 'Mozilla/5.0 (compatible; NovaAgents/1.0)'}, signal: AbortSignal.timeout(10e3)}); return r.ok ? rss(await r.text()) : []; };
  return Promise.all([...new Set(arr(temas).map(t => clip(t, 80)).filter(Boolean))].slice(0, 5).map(async tema => {
    const q = encodeURIComponent(tema), L = (await Promise.allSettled([lee(`https://news.google.com/rss/search?q=${q}+when:7d&hl=es-419&gl=MX&ceid=MX:es-419`), lee(`https://www.bing.com/news/search?q=${q}&format=rss&setlang=es&cc=mx`)])).map((x, i) => (x.value || []).slice(0, 8).map(n => Object.assign(n, i ? {} : {title: n.source && n.title.endsWith(' - ' + n.source) ? n.title.slice(0, -n.source.length - 3) : n.title, d: ''}))), ya = new Set(), items = []; // la descripción de Google solo repite el título
    for (let i = 0; i < 8; i++) for (const l of L) { const n = l[i], k = n && n.title.toLowerCase().replace(/[^\p{L}\d]/gu, '').slice(0, 45); if (n && !ya.has(k)) { ya.add(k); items.push({title: clip(n.title, 200), link: clip(n.link, 500), date: n.date, source: clip(n.source, 60), d: clip(n.d, 220)}); } }
    return {tema, items: items.slice(0, 10)};
  }));
}

/* ───────── Google Drive: un documento por sesión, en la carpeta «Nova Agents» ───────── */
async function aDrive(sec, b) {
  const g = obj(sec.gd); if (!g.refresh) throw new Aviso('Conecta Google Drive en Cripto Nahual, Conexiones'); const h = {authorization: 'Bearer ' + (await gTok(g)).tok}, api = async (u, o = {}) => { const r = await fetch('https://www.googleapis.com/' + u, Object.assign({}, o, {headers: Object.assign({}, h, o.headers || {})})), j = await r.json().catch(() => ({})); if (!r.ok) throw new Aviso('Google Drive ' + r.status, 502); return j; };
  const q = await api('drive/v3/files?' + new URLSearchParams({q: "name='Nova Agents' and mimeType='application/vnd.google-apps.folder' and trashed=false", fields: 'files(id)', pageSize: '1'}));
  const dir = arr(q.files)[0] || await api('drive/v3/files?fields=id', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({name: 'Nova Agents', mimeType: 'application/vnd.google-apps.folder'})});
  const L = 'nova' + Date.now().toString(36), body = `--${L}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name: clip(b.titulo, 100) || 'Nova Agents', mimeType: 'application/vnd.google-apps.document', parents: [dir.id]})}\r\n--${L}\r\ncontent-type: text/plain; charset=UTF-8\r\n\r\n${clip(b.texto, 20000)}\r\n--${L}--`;
  const d = await api('upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {method: 'POST', headers: {'content-type': 'multipart/related; boundary=' + L}, body}); return {ok: true, msg: 'Documento guardado en tu Drive', url: /^https:\/\/docs\.google\.com\//.test(d.webViewLink || '') ? d.webViewLink : ''};
}

/* ───────── hacer una salida ───────── */
const cuando = (t, now) => { const d = local(t).day, h = new Intl.DateTimeFormat('es-MX', {hour: 'numeric', minute: '2-digit', timeZone: 'America/Mexico_City'}).format(t); return `${d === local(now).day ? 'hoy' : 'mañana'} a las ${h}`; };
export async function haz(env, sa, uid, b, now = Date.now()) {
  const rd = n => fsGet(sa, D(uid, n)).then(x => x || {}), nombre = clip(b.nombre, 40) || 'Tu sala';
  if (b.tipo === 'aviso') {
    const n = await pushAll(env, [{title: clip(b.titulo, 80) || nombre, body: clip(b.cuerpo, 300), tag: 'sala-' + safeId(b.sala || 'x').slice(0, 24), url: APP + '#/historial'}]); // nunca «exito…»: es de Nova Agents
    if (!n) throw new Aviso('Ningún celular tiene activados los avisos de Nova Agents'); return {ok: true, msg: 'Aviso enviado a tu celular'};
  }
  if (b.tipo === 'redes') {
    const [c, items, sec] = await Promise.all([rd('nahual_cfg'), rd('nahual_items'), fsGet(sa, SEC).then(x => x || {})]); if (!c.at) throw new Aviso('Enciende primero el equipo de Cripto Nahual'); const cfg = cleanCfg(c); if (!cfg.on) throw new Aviso('El equipo de Cripto Nahual está apagado');
    const r = pieza(b, items, now); if (r.tope) return {no: true, msg: `Ya salieron las ${r.tope} publicaciones de hoy`}; if (r.ya) return {ok: true, msg: 'Ya estaba en la fila', url: '#/nahual'};
    const p = r.p; await patch(sa, D(uid, 'nahual_items'), {[p.id]: p});
    const bf = obj(sec.bf), dc = obj(sec.dc), falta = p.nets.filter(n => n === 'dc' ? !(dc.token && dc.publica) : !(bf.key && obj(obj(bf.redes)[n]).id && !bf.redes[n].caida)).map(n => NOMBRE[n]), ojo = falta.length ? `. Falta conectar ${falta.join(' y ')}` : '';
    if (!p.auto) { if (cfg.avisar && !b.quieto) await pushAll(env, [{title: 'Tienes algo por aprobar', body: `${p.titulo}. ${p.por}.`, tag: 'nahual-revisar', url: APP + '#/nahual'}]).catch(() => {}); return {ok: true, msg: (p.pide ? 'Se le está tomando la foto al gráfico; en unos 30 minutos te espera en Por aprobar' : 'Te espera en Por aprobar') + ojo, url: '#/nahual'}; }
    return {ok: true, msg: (p.pide ? 'Se le está tomando la foto al gráfico y sale solo en unos 30 minutos' : p.when > now + 10 * MIN ? `Sale ${cuando(p.when, now)}` : p.when ? 'Sale en unos minutos' : 'Sale a la mejor hora libre') + ojo, url: '#/nahual/calendario'};
  }
  if (b.tipo === 'video') {
    const c = await rd('nahual_cfg'), idea = clip(b.idea, 400); if (!c.at || !cleanCfg(c).on) throw new Aviso('Enciende primero el equipo de Cripto Nahual'); if (!idea) throw new Aviso('Falta la idea del video', 400);
    const k = 'v_idea' + hash((b.sala || '') + '|' + (b.run || now)).toLowerCase().replace(/[^a-z0-9]/g, ''); await patch(sa, D(uid, 'nahual_long'), {[k]: {id: k, idea, tipo: 'video', st: 'espera', at: now, sala: safeId(b.sala || '')}}); return {ok: true, msg: 'Memo y Tere ya lo tienen. Te llega para aprobar', url: '#/nahual/crear'};
  }
  if (b.tipo === 'pendientes') {
    const c = await rd('personal_cfg'), L = arr(b.lista).map(t => clip(t, 110)).filter(t => t.length > 3).slice(0, 5); if (!c.at) throw new Aviso('Abre primero Tareas y Pendientes'); if (!L.length) throw new Aviso('No hay tareas que guardar', 400);
    const ya = await rd('personal_in'), act = await rd('personal_act'), tengo = new Set(Object.entries(ya).filter(([k, v]) => /^mio_/.test(k) && v && obj(act[v.id]).s !== 'done').map(([, v]) => String(v.t).toLowerCase())), nuevas = L.filter(t => !tengo.has(t.toLowerCase())); if (!nuevas.length) return {no: true, msg: 'Esas tareas ya estaban en tus pendientes'};
    const f = {}; nuevas.forEach((t, i) => { const id = 'mio_' + now.toString(36) + i; f[id] = {id, t, due: 0, at: now}; }); await patch(sa, D(uid, 'personal_in'), f); return {ok: true, msg: nuevas.length === 1 ? '1 pendiente nuevo' : `${nuevas.length} pendientes nuevos`, url: '#/zelda'};
  }
  if (b.tipo === 'novahub') {
    const c = await rd('personal_cfg'); if (!c.hubKey || !env.NOVA) throw new Aviso('Conecta Nova Hub en Tareas y Pendientes, Conexiones');
    const r = await env.NOVA.fetch('https://nova-hub-push/widget/inbox', {method: 'POST', headers: {authorization: 'Bearer ' + c.hubKey, 'content-type': 'application/json'}, body: JSON.stringify({text: clip(`${clip(b.titulo, 90)}\n${b.texto || ''}`, 3000), id: now})}); if (!r.ok) throw new Aviso('Nova Hub no lo guardó', 502); return {ok: true, msg: 'Guardado en tu Bandeja de Nova Hub'};
  }
  if (b.tipo === 'drive') return aDrive(await fsGet(sa, SEC).then(x => x || {}), b);
  throw new Aviso('Esa acción no existe', 400);
}

/* ¿Qué está conectado? La app lo usa para avisarte antes, no después */
export async function conexiones(env, sa, uid) {
  const [sec, c, pc, subs] = await Promise.all([fsGet(sa, SEC).then(x => x || {}), fsGet(sa, D(uid, 'nahual_cfg')).then(x => x || {}), fsGet(sa, D(uid, 'personal_cfg')).then(x => x || {}), subsDe(env, 'nova')]), bf = obj(sec.bf), x = obj(obj(bf.redes).x), dc = obj(sec.dc);
  return {ok: true, aviso: subs.length > 0, nahual: !!c.at && cleanCfg(c).on, x: !!(bf.key && x.id && !x.caida), dc: !!(dc.token && dc.publica), video: !!c.at && cleanCfg(c).on, pendientes: !!pc.at, novahub: !!pc.hubKey, drive: !!obj(sec.gd).refresh};
}

/* ───────── rutas ───────── */
const LEE = new Set(['sala_ctx', 'botlab', 'radar_srv', 'sala_revision', 'personal_srv', 'personal_act', 'exito_srv', 'nahual_srv', 'sala_props', 'sala_auto']), ESCRIBE = new Set(['sala_props']);
export async function salasRoute(req, env, ctx, path, deps) {
  const R = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: Object.assign({'content-type': 'application/json', 'cache-control': 'no-store'}, deps.cors(req))}), sa = saOf(env); if (!sa) return R({error: 'Servidor sin configurar'}, 503);
  const srv = path.startsWith('/ssrv/'), op = path.replace(/^\/s(alas|srv)\//, ''), gc = await deps.config(sa), uid = gc.uid;
  if (srv ? !await deps.trusted(req, env) : !await (deps.verify || verifyIdToken)((/^Bearer (.+)$/.exec(req.headers.get('authorization') || '') || [])[1] || '').then(w => w && uid && w.uid === uid)) return R({error: srv ? 'No autorizado' : 'Inicia sesión con tu cuenta'}, 401);
  if (!uid) return R({ok: false}); let b = {}; if (req.method === 'POST') { const raw = await req.text(); if (raw.length > 950000) return R({error: 'Demasiado grande'}, 413); try { b = JSON.parse(raw || '{}') || {}; } catch { return R({error: 'JSON inválido'}, 400); } }
  try {
    if (op === 'con') return R(await conexiones(env, sa, uid));
    if (op === 'haz' && req.method === 'POST') return R(await haz(env, sa, uid, b));
    if (op === 'lee' && req.method === 'POST') return R({ok: true, paginas: await Promise.all(arr(b.urls).slice(0, 5).map(u => abre(u)))});
    if (op === 'noticias' && req.method === 'POST') return R({ok: true, temas: await noticias(b.temas)});
    if (op === 'ias') return R({ok: true, ias: await deps.ias(sa, gc)});
    if (srv && op === 'estado') { // solo lo que hace falta para trabajar: la memoria compartida y sus llaves no salen de tu cuenta
      const [s, t, a, pr] = await Promise.all(['sala', 'sala_turnos', 'sala_auto', 'sala_prefs'].map(n => fsGet(sa, D(uid, n)).then(x => x || {}))), S = J(s.s), T = J(t.s), x = S.deleted || {};
      return R({ok: true, rooms: arr(S.rooms).filter(r => r && r.id && !(x[r.id] >= num(r.updatedAt))), roomMem: S.roomMem || {}, manuales: arr(S.runs).slice(0, 20), turnos: T, viejos: obj(a.rooms), modelo: pr.aiModel || ''});
    }
    if (srv && op === 'guarda' && req.method === 'POST') { if (typeof b.s !== 'string' || b.s.length > 900000) return R({error: 'Muy grande'}, 413); await patch(sa, D(uid, 'sala_turnos'), {s: b.s, at: Date.now()}); return R({ok: true}); }
    if (srv && op.startsWith('doc/')) { const n = op.slice(4); if (req.method === 'POST') { if (!ESCRIBE.has(n)) return R({error: 'No se puede escribir ahí'}, 403); await patch(sa, D(uid, n), obj(b)); return R({ok: true}); } return LEE.has(n) ? R({ok: true, d: await fsGet(sa, D(uid, n))}) : R({error: 'No se puede leer eso'}, 403); }
    return R({error: 'No existe'}, 404);
  } catch (e) { return R({error: clip(e.message, 200)}, e.st || 502); }
}

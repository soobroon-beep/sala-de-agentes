/* SALA DE AGENTES · piezas del SERVIDOR (corren en GitHub Actions, sin que tengas la app abierta).
   Reutilizan EXACTAMENTE el mismo código que la app: el orquestador (js/engine.js), las salas (js/rooms.js) y las herramientas
   (js/tools.js) de este repo, más el motor de backtest, y Nova Nexus (botlab-engine.js, nova-nexus.js).
   Aquí solo se «imita» el navegador: window, localStorage y tu cuenta (Firestore con la cuenta de servicio en vez del inicio de sesión).
   Variables: FIREBASE_SERVICE_ACCOUNT (obligatoria), GROQ_KEY (respaldo de IA), VORTEX_DIR (copia del repo de VORTEX; por defecto ../). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

const SALA_DIR = path.join(__dirname, '..');
const VORTEX_DIR = process.env.VORTEX_DIR || path.join(SALA_DIR, '..');
const OWNER = 'a8d56a29aa7c5208d7748a84e75e4b14c713c521136174e8a652b7a76ac19b28'; // sha-256 del correo del creador (el mismo de VORTEX)
const PUSH_URL = 'https://vortex-push.soobroon.workers.dev';
const ORIGIN = 'https://soobroon-beep.github.io';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/* ───────── «navegador» mínimo ───────── */
function browserShim() {
  if (globalThis.__salaShim) return; globalThis.__salaShim = true;
  globalThis.window = globalThis; globalThis.self = globalThis;
  const mem = new Map();
  globalThis.localStorage = {getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), clear: () => mem.clear()};
  const nativeFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input, init = {}) => {
    let url = typeof input === 'string' ? input : input.url;
    // Binance bloquea las IP de EE. UU. (donde corre GitHub Actions); su espejo público de datos sí responde
    url = url.replace('https://api.binance.com/api/v3/klines', 'https://data-api.binance.vision/api/v3/klines');
    const headers = Object.assign({}, init.headers || {});
    if (/\.soobroon\.workers\.dev\//.test(url)) headers.origin = ORIGIN; // tus Workers solo responden a tus apps
    return nativeFetch(url, Object.assign({}, init, {headers}));
  };
}
function loadScript(file) { vm.runInThisContext(fs.readFileSync(file, 'utf8'), {filename: file}); }
function loadAll() {
  browserShim();
  for (const f of ['nova-nexus.js', 'botlab-engine.js', 'llm.js']) loadScript(path.join(VORTEX_DIR, f));
  for (const f of ['opciones.js', 'engine.js', 'rooms.js', 'tools.js', 'entregas.js']) loadScript(path.join(SALA_DIR, 'js', f));
  if (!globalThis.CCTBotLab || !globalThis.CCTLLM || !globalThis.SalaEngine || !globalThis.SalaTools) throw new Error('No cargaron las piezas de la sala');
}

/* ───────── tu cuenta (Firestore con la cuenta de servicio) ───────── */
let admin = null, db = null, uid = null;
async function account() {
  if (db) return {db, uid};
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT; if (!raw) throw new Error('Falta FIREBASE_SERVICE_ACCOUNT');
  admin = require('firebase-admin'); admin.initializeApp({credential: admin.credential.cert(JSON.parse(raw))}); db = admin.firestore();
  let page; do { const r = await admin.auth().listUsers(1000, page); page = r.pageToken; for (const u of r.users) if (u.email && crypto.createHash('sha256').update(u.email.trim().toLowerCase()).digest('hex') === OWNER) uid = u.uid; } while (page && !uid);
  if (!uid) throw new Error('No se encontró la cuenta del creador');
  const doc = n => db.doc(`users/${uid}/data/${n}`);
  globalThis.SalaCloud = {
    init: async () => true, user: () => ({uid}), on: () => () => {},
    get: async n => { const s = await doc(n).get(); return s.exists ? s.data() : null; },
    set: async (n, o) => doc(n).set(o),
    pub: async p => { const s = await db.doc(p).get(); return s.exists ? s.data() : null; }
  };
  return {db, uid, admin};
}
const getDoc = async n => globalThis.SalaCloud.get(n);
const setDoc = async (n, o) => globalThis.SalaCloud.set(n, o);
/* El documento «sala» lo escribe la app como {s: '<JSON>'}: aquí solo se lee (tus salas y los ajustes del modo automático) */
async function salaState() { const d = await getDoc('sala'); try { return d && d.s ? JSON.parse(d.s) : {}; } catch { return {}; } }

/* ───────── IA: SIEMPRE gratis y SIEMPRE la de tus apps personales ─────────
   Servidor de Nova Hub (la elegida en Configuración o la automática: Groq y Cloudflare) → Groq directo con la llave de este repo.
   Nunca usa la IA ni las llaves de VORTEX (es para el público), aunque el Taller corra en los Actions de ese repo.
   Tampoco «Tu IA» (de pago): el modo automático corre 24/7 y gastaba saldo sin que usaras la app.
   Si el servidor de Nova Hub contesta 503 es que TODAS sus IAs están en su límite (casi siempre por minuto): se espera, se vuelve a pedir y,
   si sigue igual, contesta la misma IA abierta sin cuenta que ya usa la app (js/ai.js), que no comparte cupo con nadie. ───────── */
/* Último recurso: servicio público sin clave. Más lento y más simple, y a ratos contesta 402 (cupo de todos): por eso se le pregunta dos veces. */
async function abierta(messages, {max, temperature, signal}) {
  const t = AbortSignal.timeout(60e3), r = await fetch('https://text.pollinations.ai/openai', {method: 'POST', headers: {'content-type': 'application/json'}, signal: signal ? AbortSignal.any([signal, t]) : t,
    body: JSON.stringify({model: 'openai-fast', messages, temperature, max_tokens: max})}); // igual que en la app; quien pide JSON ya lo saca del texto
  if (!r.ok) throw new Error('error ' + r.status);
  const j = await r.json(), text = String(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!text) throw new Error('respuesta vacía'); return {text, model: 'pollinations'};
}
let groqMod = null;
let pick = ''; const setPick = v => { pick = String(v || ''); }; // la IA que elegiste en Configuración → IA de tus agentes
const personalKey = () => /vortex/i.test(process.env.GITHUB_REPOSITORY || '') ? '' : process.env.GROQ_KEY || '';
async function ai(messages, o = {}) {
  const spec = o.purpose === 'spec', json = o.purpose === 'json', errs = []; groqMod = groqMod || await import('../worker/groq.mjs');
  const ag = o.agent || {}, tibio = spec ? .3 : json ? .2 : ag.temp == null ? .5 : ag.temp; // cada agente puede traer su propia IA y creatividad
  const max = spec ? 1800 : json ? 1600 : 1100, nova = () => groqMod.openBackup(messages, {json, pick: ag.ia || pick, max, temperature: tibio});
  const stop = e => { if (o.signal && o.signal.aborted) throw new Error('cancelado'); errs.push(e); };
  try { return await nova(); } catch (e) { stop('Nova Hub: ' + clip(e.message, 80)); }
  const key = personalKey();
  if (key) { try { return await groqMod.groqChat(key, messages, {temperature: spec || json ? .25 : .5, max: spec ? 2200 : 1400, json, maxWaitMs: 90e3, signal: o.signal}); } catch (e) { stop('Groq: ' + clip(e.message, 160)); } }
  const espera = async () => { await new Promise(ok => setTimeout(ok, ai.wait)); if (o.signal && o.signal.aborted) throw new Error('cancelado'); };
  await espera(); // límite por minuto: se espera y se intenta otra vez
  try { return await nova(); } catch (e) { stop('Nova Hub (2.º intento): ' + clip(e.message, 60)); }
  const libre = () => abierta(messages, {max, temperature: tibio, signal: o.signal});
  try { return await libre(); } catch (e) { stop('IA abierta: ' + clip(e.message, 60)); }
  await espera(); // ya pasó más de un minuto completo desde el primer intento
  try { return await nova(); } catch (e) { stop('Nova Hub (3.er intento): ' + clip(e.message, 60)); }
  try { return await libre(); } catch (e) { stop('IA abierta (2.º intento): ' + clip(e.message, 60)); }
  throw new Error('Ninguna IA respondió (' + errs.join(' · ') + ')');
}
ai.wait = 45000;

/* ───────── avisos a tu celular (el mismo servidor de avisos de tus bots) ───────── */
async function push(msgs) {
  try {
    const key = require(path.join(VORTEX_DIR, 'scripts', 'bot-push-key.js')).botPushKey(process.env.FIREBASE_SERVICE_ACCOUNT); if (!key || !uid) return;
    const r = await fetch(PUSH_URL + '/bot-push', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({key, uid, msgs: msgs.slice(0, 6)})});
    const j = await r.json().catch(() => ({})); log(`aviso al celular: ${j.sent || 0} enviado(s)${j.error ? ' · ' + j.error : ''}`);
  } catch (e) { log('aviso al celular: ' + clip(e.message, 100)); }
}

/* Lo que es de Nova Agents (informes de tus salas y de la revisión de apps) llega en Nova Agents, no en VORTEX. Como esto corre en los Actions de
   VORTEX, se deja en un buzón privado de tu cuenta (nova_avisos) y «sala-exito» lo manda en su siguiente vuelta (10 min como mucho).
   Si el buzón falla, sale por el camino de antes: nunca se pierde un aviso. */
async function pushNova(msgs) {
  try {
    const c = (await db.doc('exito/config').get()).data() || {}, at = Date.now(), o = {};
    msgs.slice(0, 6).forEach((m, i) => { o['a_' + at.toString(36) + i + Math.random().toString(36).slice(2, 6)] = {title: clip(m.title, 80), body: clip(m.body, 300), tag: clip(m.tag, 60), path: m.path || '#/', at: at + i}; });
    await db.doc(`users/${c.uid || uid}/data/nova_avisos`).set(o, {merge: true}); log(`aviso para Nova Agents: ${Object.keys(o).length} en el buzón`);
  } catch (e) { log('buzón de Nova Agents: ' + clip(e.message, 100)); await push(msgs); }
}

/* Eventos como los guarda la app (sin el contexto pesado), para que el historial se pueda volver a ver en la sala */
function keepEvent(e) {
  const k = Object.assign({}, e); delete k.ctx;
  if (k.data && k.tool === 'market' && k.data.rows) k.data = {rows: k.data.rows.map(r => ({sym: r.sym, regime: r.regime, ch24: r.ch24}))};
  if (k.text && k.text.length > 1600) k.text = k.text.slice(0, 1600) + '…';
  if (k.spec) k.spec = null;
  return k;
}
/* Recorta una lista de sesiones para que el documento quepa (Firestore: 1 MiB) */
function fit(list, max = 850000) { const out = list.slice(); while (out.length > 3 && JSON.stringify(out).length > max) out.pop(); return out; }

module.exports = {SALA_DIR, VORTEX_DIR, log, clip, loadAll, account, getDoc, setDoc, salaState, ai, setPick, push, pushNova, keepEvent, fit};

#!/usr/bin/env node
/* NOVA AGENTS · TUS SALAS PROPIAS, SOLAS (GitHub Actions de ESTE repo, cada media hora; no necesitas la app abierta).
   Trabaja las salas que usan las opciones nuevas (horario por horas y días, entregas, leer páginas…: SalaOpciones.motorDe = 'nova').
   Las salas guardadas antes siguen en server/taller.js, sin cambios. En cada vuelta: ¿a cuál le toca? → sesión → entregas → historial.
   No hay llaves aquí: se identifica con el token firmado de GitHub y el servidor «sala-exito» lee, guarda y publica (worker/salas.mjs).
   PRIVACIDAD: los registros de Actions son públicos; nunca se imprime el nombre de una sala, un pedido ni un resultado. */
'use strict';
const path = require('path'); process.env.VORTEX_DIR = process.env.VORTEX_DIR || path.join(__dirname, '..', 'vortex');
const L = require('./lib.js'), W0 = process.env.SALA_WORKER || 'https://sala-exito.soobroon.workers.dev', KEEP = 30, log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
let gh = null;
async function tok() { if (gh && gh.exp > Date.now()) return gh.t; const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN; if (!u || !t) throw new Error('Solo corre en GitHub Actions'); const j = await (await fetch(u + '&audience=sala-exito', {headers: {authorization: 'bearer ' + t}})).json(); gh = {t: j.value, exp: Date.now() + 4 * 6e4}; return gh.t; }
async function W(op, body) {
  const r = await fetch(W0 + '/ssrv/' + op, {method: body ? 'POST' : 'GET', headers: Object.assign({authorization: 'Bearer ' + await tok()}, body ? {'content-type': 'application/json'} : {}), body: body ? JSON.stringify(body) : undefined}), j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'servidor ' + r.status); return j;
}
/* Las que trabajan ahora: encendidas, con tarea y a su hora. Primero la que más tiempo lleva esperando */
function pendientes(st, O, now) {
  const T = (st.turnos && st.turnos.rooms) || {}, V = st.viejos || {}, last = id => Math.max(+T[id] || 0, +V[id] || 0);
  return (st.rooms || []).filter(r => O.motorDe(r) === 'nova' && O.toca(r.auto, last(r.id), now)).sort((a, b) => last(a.id) - last(b.id));
}
/* «Cada N horas» y «a ciertas horas»: los campos de la sala se llenan con sus respuestas fijas */
const llena = (room, goal) => { const i = {goal}; for (const f of room.inputs || []) if (i[f.id] == null) i[f.id] = Array.isArray(f.def) ? f.def.slice() : f.def; return i; };

async function trabaja(st, {now = Date.now(), manda = W, tope = 4} = {}) {
  const R = globalThis.SalaRooms, O = globalThis.SalaOpciones, EN = globalThis.SalaEntregas, {runSession, chainNext} = require('./sesion.js'), T = {rooms: Object.assign({}, st.turnos && st.turnos.rooms), runs: ((st.turnos && st.turnos.runs) || []).slice()};
  globalThis.__salaMem = st.roomMem || {}; const todas = () => T.runs.concat(st.manuales || []), guarda = () => manda('guarda', {s: JSON.stringify({rooms: T.rooms, runs: L.fit(T.runs.slice(0, KEEP), 700000), at: Date.now()})});
  globalThis.SalaServidor = {pide: (op, b) => manda(op, b && Object.keys(b).length ? b : undefined)}; globalThis.SalaResultado = async id => EN.resultadoDe(todas(), id);
  const L0 = pendientes(st, O, now), entrega = async (room, run, texto) => run.outcome === 'informe' && EN.entrega({room, run, texto: texto || EN.ultimo(run), pedido: run.inputs.goal, ai: (m, o) => L.ai(m, o), manda: a => manda('haz', a), emit: e => { run.events.push(e); log(`  entrega ${e.tipo}: ${e.state}`); }});
  log(L0.length ? `${L0.length} sala(s) por trabajar` : 'Ninguna sala tiene turno ahora');
  for (const [i, raw] of L0.slice(0, tope).entries()) {
    const room = R.normalizeCustom(raw), antes = T.rooms[room.id] || 0; T.rooms[room.id] = now; log(`Sala ${i + 1}: ${room.agents.length} agentes`);
    try {
      await guarda(); // el turno se marca antes de empezar: si algo se corta a la mitad, no se publica dos veces
      const {run, ctx} = await runSession(Object.assign({}, room, {previos: EN.previos(todas(), room)}), llena(room, room.auto.goal), {title: 'Automático · ' + L.clip(room.auto.goal, 70)});
      if (run.outcome === 'error' && room.auto.modo === 'horas') T.rooms[room.id] = antes; /* la IA no contestó y todavía está a tiempo: lo intenta en la siguiente vuelta */ await entrega(room, run, ctx.report); T.runs.unshift(run); log(`  resultado: ${run.outcome}`); await guarda();
      await chainNext({rooms: st.rooms, deleted: {}}, R, room, run, async r => { const t = (st.rooms || []).find(x => x.id === r.room); if (t) await entrega(R.normalizeCustom(t), r); T.runs.unshift(r); await guarda(); });
    } catch (e) { log('  error: ' + String(e.message).slice(0, 120)); T.runs.unshift({id: 'a' + Date.now().toString(36), room: room.id, roomName: room.name, at: Date.now(), inputs: {goal: room.auto.goal}, events: [{type: 'error', text: L.clip(e.message, 300), at: Date.now()}, {type: 'done', outcome: 'error', at: Date.now()}], outcome: 'error', auto: true, title: 'Automático · error'}); await guarda().catch(() => {}); }
  }
  return T;
}
async function main() {
  const st = await W('estado'); if (!st.ok) return log('Todavía no hay cuenta'); L.log = () => {}; // la sesión compartida escribe nombres y textos: aquí no
  L.loadAll(); L.setPick(st.modelo); globalThis.SalaCloud = {init: async () => true, user: () => ({uid: 'dueño'}), on: () => () => {}, pub: async () => null, get: async n => (await W('doc/' + n)).d, set: async (n, o) => { await W('doc/' + n, o); }};
  await trabaja(st);
}
module.exports = {pendientes, trabaja, llena, W};
if (require.main === module) main().then(() => process.exit(0), e => { console.error('Error:', String(e.message).slice(0, 200)); process.exit(1); });

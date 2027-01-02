/* NOVA AGENTS · una sesión en el servidor: la usan server/taller.js (Taller de bots y salas de antes) y server/salas.js (salas con opciones nuevas). */
'use strict';
const L = require('./lib.js');

async function runSession(room, inputs, extra) {
  const mem = (globalThis.__salaMem || {})[room.id]; if (mem && mem.notes) room = Object.assign({}, room, {memory: mem.notes}); // memoria de la sala (la escribes en la app)
  const E = globalThis.SalaEngine, T = globalThis.SalaTools;
  const run = {id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), room: room.id, roomName: room.name, at: Date.now(), inputs, events: [], outcome: null, auto: true, title: (extra && extra.title) || '', ver: room.ver || 1};
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 18 * 6e4);
  const deps = {ai: E.meter((m, o) => L.ai(m, Object.assign({}, o, {signal: ctrl.signal})), run), tools: Object.assign({}, T.fuentes, {backtest: T.backtest}), parseSpec: T.parseSpec, checks: T.checks, signal: ctrl.signal,
    propose: async ctx => { const p = T.buildProposal(ctx); p.auto = true; p.room = room.name + ' · automático'; p.status = 'liga'; if (!room.liga) await T.sendProposal(p); return p; }};
  const emit = e => { run.events.push(L.keepEvent(e)); if (e.type === 'msg') L.log(`  ${e.fromName} → ${e.to}${e.verdict ? ' [' + e.verdict + ']' : ''}`); if (e.type === 'tool' && e.state !== 'run') L.log(`  herramienta ${e.tool}: ${e.state} ${L.clip(e.text, 90)}`); if (e.type === 'note') L.log('  nota: ' + L.clip(e.text, 140)); };
  let ctx; try { ctx = await E.runRoom(room, inputs, deps, {emit}); } finally { clearTimeout(timer); }
  if (ctx.sinAprobar) run.sinAprobar = true; run.outcome = ctx.outcome; run.proposal = ctx.proposal || null; run.ms = Date.now() - run.at;
  return {run, ctx};
}

/* Cadena de salas: el resultado pasa solo a la sala que elegiste (máx. 3 saltos) */
const OK_OUT = ['informe', 'propuesta', 'liga', 'laboratorio', 'rechazado', 'aprobado-sin-enviar'];
async function chainNext(S, R, from, run, push, depth = 0) {
  if (!from.chain || !from.chain.to || depth >= 3 || !OK_OUT.includes(run.outcome)) return;
  const raw = (S.rooms || []).find(x => x.id === from.chain.to && !(S.deleted && S.deleted[x.id])), target = raw ? R.normalizeCustom(raw) : R.BUILTIN.find(x => x.id === from.chain.to);
  if (!target) return; const rep = ((run.events || []).filter(e => e.type === 'msg').slice(-1)[0] || {}).text || '';
  const inputs = {}; for (const f of target.inputs || []) inputs[f.id] = Array.isArray(f.def) ? f.def.slice() : f.def;
  inputs.goal = `${from.chain.goal || (target.auto && target.auto.goal) || 'Continúa con el trabajo de la sala anterior.'}\n\nRESULTADO DE «${from.name}» (sala anterior de la cadena):\n${String(rep).replace(/VEREDICTO:.*$/m, '').trim().slice(0, 2500)}`;
  L.log(`  cadena: «${from.name}» → «${target.name}»`);
  try { const r = await runSession(target, inputs, {title: `Cadena · ${from.name} → ${target.name}`}); r.run.chainOf = {room: from.id, run: run.id}; await push(r.run); await chainNext(S, R, target, r.run, push, depth + 1); }
  catch (e) { L.log('  la cadena falló: ' + L.clip(e.message, 160)); }
}

module.exports = {runSession, chainNext, OK_OUT};

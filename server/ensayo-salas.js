#!/usr/bin/env node
/* NOVA AGENTS · ENSAYO: ¿se crea bien una sala con solo pedirla? (Actions › «Tus salas propias» con «ensayo»)
   Hace lo mismo que la app con pedidos inventados: la diseña la IA de verdad, lee datos reales, enciende a cada agente y la pone a trabajar una vez.
   No lee ni guarda nada de tu cuenta, no manda avisos ni publica. El registro es público: aquí solo van pedidos de prueba. */
'use strict';
const path = require('path'); process.env.VORTEX_DIR = process.env.VORTEX_DIR || path.join(__dirname, '..', 'vortex');
const L = require('./lib.js'), fs = require('fs'), vm = require('vm'), log = console.log, {W} = require('./salas.js');
const PEDIDOS = process.env.PEDIDO ? [process.env.PEDIDO] : [
  'Quiero una sala que me dé un briefing diario a las 8:30: mi clima, las noticias de la IA a nivel nacional e internacional y los eventos locales, y que lo guarde en Nova Hub',
  'Cada lunes dime qué tendencias hay de tatuajes japoneses y dame 3 ideas de videos',
  'Una sala que revise el clima de Xalapa y me avise si va a llover'];
async function una(pedido) {
  const O = globalThis.SalaOpciones, EC = globalThis.SalaEncender, R = globalThis.SalaRooms, leido = [], res = []; let sala = null; log('\n════ ' + pedido);
  const x = await globalThis.SalaArqui.disena(pedido, null, {equipo: d => { sala = d; log(`SALA «${d.name}» · ${O.horarioTxt(d.auto)} · entrega: ${d.salidas.map(s => s.tipo + (s.cuando === 'importante' ? ` (solo si: ${s.criterio})` : '')).join(', ') || 'nada'}`); },
    agente: async a => { const r = await EC.arranca({agente: a, sala, pedido, tools: globalThis.SalaTools.fuentes, ai: (m, o) => L.ai(m, o), falta: () => '', ajusta: globalThis.SalaArqui.ajusta, leido, avisa: (t, d) => log(`   … ${t}: ${d}`)}); res.push(r); EC.prende(a, r);
      log(` ${r.st.toUpperCase()} ${a.name}, ${a.role} · lee: ${O.fuentesDe(a).join(', ') || 'lo de sus compañeros'}${a.cfg ? ' ' + JSON.stringify(a.cfg) : ''}`); for (const p of r.pasos) if (p.d || p.m) log(`     ${p.st} ${p.t}: ${p.m || p.d}`); for (const m of r.descarto || []) log(`     (no era falla: ${m})`); }});
  const t = EC.pasos({sala, resultados: res, falta: () => '', pedido}); log(`DISEÑO: ${x.used} · te toca: ${t.pasos.map(p => p.m).join(' · ') || 'nada'} · no se puede: ${t.no.map(p => p.m).join(' · ') || 'nada'}`);
  const room = R.normalizeCustom(x.d), {run, ctx} = await require('./sesion.js').runSession(room, {goal: room.auto.goal || pedido}, {title: 'ensayo'}); log(`SESIÓN: ${run.outcome}${ctx.sinAprobar ? ' (sin aprobar)' : ''} · rondas ${ctx.round} · ${run.usage.calls} consultas\n${ctx.report}`);
  return res.every(r => r.st === 'ok') && run.outcome === 'informe';
}
async function main() {
  L.log = () => {}; L.loadAll(); const js = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), {filename: f});
  globalThis.document = undefined; globalThis.SalaCloud = {init: async () => true, user: () => null, on: () => () => {}, pub: async () => null, get: async () => null, set: async () => {}}; globalThis.SalaAI = {nova: (m, o) => L.ai(m, {purpose: o.json ? 'spec' : 'text'}), chat: (m, o) => L.ai(m, o)}; js('encender.js'); js('arqui.js');
  try { const r = await W('noticias', {temas: ['inteligencia artificial', 'eventos Orizaba']}); globalThis.SalaServidor = {pide: (op, b) => W(op, b)}; log('Noticias por tu servidor: ' + r.temas.map(t => `${t.tema}: ${t.items.length}`).join(' · ')); } catch (e) { log('Tu servidor todavía no da noticias (' + L.clip(e.message, 80) + '): se leen directo'); }
  let mal = 0; for (const p of PEDIDOS) { try { if (!await una(p)) mal++; } catch (e) { mal++; log('ERROR: ' + L.clip(e.stack || e.message, 500)); } } log(`\n${PEDIDOS.length - mal} de ${PEDIDOS.length} sin ningún aviso`); if (mal) process.exitCode = 1;
}
main().then(() => process.exit(), e => { console.error('Error:', e.message); process.exit(1); });

#!/usr/bin/env node
/* SALA DE AGENTES · MODO AUTOMÁTICO (24/7, en GitHub Actions; no necesitas tener la app abierta).
   Cada turno:
   1) Taller de bots: el equipo (Nova → Orion → Vega → Atlas → Sirius) diseña un bot nuevo y lo prueba con velas reales. El que aprueban
      entra a LA LIGA (server/liga.js): laboratorio de años, y luego compite en vivo contra los demás. A Nova Bot Lab solo llega el campeón.
      Rota estilos, temporalidades y monedas, y aprende de lo que falló antes, también en el laboratorio.
   2) Tus salas propias de antes con «Funcionar solo» encendido: corren su tarea fija cada N horas y dejan el informe en tu historial.
      Las que usan horario, entregas u otras opciones nuevas las trabaja server/salas.js.
   Todo se guarda en users/<tú>/data/sala_auto; la app lo muestra en el historial con la etiqueta «Automático». Nada envía órdenes reales. */
'use strict';
const L = require('./lib.js'), P = require('./plan.js'), LG = require('./liga.js'), {runSession, chainNext} = require('./sesion.js');
const KEEP_RUNS = 30, KEEP_TRIED = 80;

/* Por qué no pasó (para que la siguiente sesión no tropiece igual) */
function whyFailed(ctx) {
  const notes = (ctx.msgs || []).filter(m => m.verdict === 'cambios').slice(-1)[0];
  const b = ctx.bt && ctx.bt.metrics;
  const parts = [];
  if (b) parts.push(`${b.n} ops, ${b.retPct.toFixed(1)}%, caída ${b.maxDDPct.toFixed(1)}%`);
  if (notes) { const m = /Regla fija:([^\n)]*)/.exec(notes.text); parts.push(m ? m[1].trim() : L.clip(notes.text.replace(/\s+/g, ' '), 140)); }
  if (ctx.outcome === 'spec-invalida') parts.push('el estratega no logró una estrategia válida para el motor');
  if (ctx.outcome === 'error') parts.push('falló la IA');
  return L.clip(parts.join(' · '), 220);
}

async function main() {
  L.loadAll(); const {uid} = await L.account(); L.log('Cuenta encontrada. Modo automático de la Sala.');
  L.setPick(((await L.getDoc('sala_prefs').catch(() => null)) || {}).aiModel);
  const S = await L.salaState(); globalThis.__salaMem = S.roomMem || {}; const cfgAll = S.auto || {}; const cfg = Object.assign({on: true, perRun: 2}, cfgAll.taller || {});
  const st = (await L.getDoc('sala_auto')) || {}, runs = Array.isArray(st.runs) ? st.runs : [], tried = Array.isArray(st.tried) ? st.tried : [], last = st.rooms || {};
  const status = {at: Date.now(), taller: '', rooms: [], next: Date.now() + 3 * 36e5};
  const R = globalThis.SalaRooms, taller = R.BUILTIN.find(r => r.id === 'taller-bots');
  const chain = (room, run) => chainNext(S, globalThis.SalaRooms, room, run, async r => { runs.unshift(r); await save(); });
  const save = async () => { await L.setDoc('sala_auto', {runs: L.fit(runs.slice(0, KEEP_RUNS)), tried: tried.slice(0, KEEP_TRIED), rooms: last, status, at: Date.now()}); };

  /* 1) Taller de bots */
  if (cfg.on === false) { status.taller = 'apagado'; L.log('Taller automático apagado en la app.'); }
  else {
    /* La Liga va primero: los que ya compiten avanzan, entran los que esperan y, si alguien cumplió todo, se corona */
    let liga = null; try { liga = await LG.deVerdad(L); L.log(await liga.estadoTxt()); await liga.puerta(); await liga.vuelta(cfg.maxDD); await liga.guarda(); } catch (e) { L.log('  Liga: ' + L.clip(e.message, 200)); }
    if (!liga) { status.taller = 'la Liga no pudo leer sus datos; se intenta en el siguiente turno'; L.log(status.taller); }
    else if (!liga.lugar()) { status.taller = `la Liga está llena: ${liga.cupo} bots compitiendo`; L.log(status.taller); }
    else {
      const n = Math.max(1, Math.min(3, +cfg.perRun || 2)); let made = 0, hechos = 0;
      for (let i = 0; i < n; i++) {
        const lastMarket = runs.find(r => r.room === 'taller-bots'); const rows = lastMarket && (lastMarket.events.find(e => e.type === 'tool' && e.tool === 'market' && e.data) || {}).data;
        const {plan, inputs} = P.planTaller(tried, cfg, P.regimeHint(rows && rows.rows), Date.now());
        L.log(`Sesión ${i + 1}/${n} del Taller: estilo ${plan.style} · ${plan.interval} · ${inputs.coins.length} monedas`);
        try {
          const {run, ctx} = await runSession(Object.assign({liga: true}, taller), inputs, {title: `Automático · ${plan.style} · ${plan.interval}`});
          let why = ''; hechos++;
          if (run.proposal) { // lo aprobó el equipo: ahora el laboratorio decide si entra a competir
            const r = await liga.entra(run.proposal).catch(e => ({ok: false, espera: true, why: L.clip(e.message, 160)})); run.proposal.liga = r.ok ? 'entro' : r.espera ? 'espera' : 'no'; if (r.espera) await globalThis.SalaTools.sendProposal(run.proposal); // no hubo lugar o no contestaron las velas: espera en la puerta
            run.proposal.why = r.ok ? '' : L.clip(r.why, 300);
            why = r.ok ? '' : r.why; run.outcome = r.ok ? 'liga' : r.espera ? 'liga' : 'laboratorio'; const fin = run.events.filter(e => e.type === 'done').pop(); if (fin) fin.outcome = run.outcome; if (r.ok) made++; await liga.guarda();
          }
          runs.unshift(run); tried.unshift({at: run.at, style: plan.style, interval: plan.interval, basket: plan.basket, outcome: run.outcome === 'liga' ? 'propuesta' : run.outcome, why: run.outcome === 'liga' ? '' : why ? L.clip('laboratorio: ' + why, 220) : whyFailed(ctx)});
          L.log(`  resultado: ${run.outcome}${run.proposal ? ' · «' + run.proposal.name + '»' : ''}${why ? ' · ' + L.clip(why, 200) : ''}`);
          if (run.outcome === 'error') { L.log('  la IA no respondió; se intenta en el siguiente turno'); await save(); break; }
        } catch (e) { L.log('  error de la sesión: ' + L.clip(e.message, 200)); runs.unshift({id: 'a' + Date.now().toString(36), room: 'taller-bots', roomName: taller.name, at: Date.now(), inputs, events: [{type: 'error', text: L.clip(e.message, 300), at: Date.now()}, {type: 'done', outcome: 'error', at: Date.now()}], outcome: 'error', auto: true, title: 'Automático · error'}); }
        await save();
      }
      await liga.vuelta(cfg.maxDD); await liga.guarda();
      status.taller = made ? `${made} bot(s) nuevos entraron a la Liga` : `${hechos} sesión(es) sin bot para la Liga (siguen probando)`;
    }
  }

  /* 2) Tus salas propias en modo automático */
  for (const raw of Array.isArray(S.rooms) ? S.rooms : []) {
    if (S.deleted && S.deleted[raw.id]) continue;
    if (globalThis.SalaOpciones.motorDe(raw) === 'nova') continue; /* las que usan las opciones nuevas las trabaja server/salas.js */ const room = R.normalizeCustom(raw); if (!P.dueRoom(room, last[room.id], Date.now())) continue;
    L.log(`Sala propia «${room.name}» (cada ${room.auto.everyHours} h)`);
    const inputs = {goal: room.auto.goal}; for (const f of room.inputs) if (inputs[f.id] == null) inputs[f.id] = Array.isArray(f.def) ? f.def.slice() : f.def;
    try { const {run} = await runSession(room, inputs, {title: 'Automático · ' + L.clip(room.auto.goal, 70)}); runs.unshift(run); last[room.id] = run.at; status.rooms.push(`${room.name}: ${run.outcome}`); await chain(room, run);
      if (run.outcome === 'informe') { const rep = (run.events.filter(e => e.type === 'msg').slice(-1)[0] || {}).text || ''; await L.pushNova([{title: `Informe de ${room.name}`, body: L.clip(rep.replace(/\s+/g, ' '), 260) || 'Informe nuevo en tu historial.', tag: 'sala-room-' + room.id, path: '#/historial'}]); } }
    catch (e) { last[room.id] = Date.now(); status.rooms.push(`${room.name}: error`); L.log('  error: ' + L.clip(e.message, 200)); }
    await save();
  }
  await save(); L.log('Listo: ' + status.taller + (status.rooms.length ? ' · ' + status.rooms.join(' · ') : ''));
}

main().then(() => process.exit(0), e => { console.error('Error:', e.message); process.exit(1); });

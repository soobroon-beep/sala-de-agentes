/* La Liga (server/liga.js): laboratorio, duelos, requisitos, salidas y campeón. Con velas y laboratorio de mentira. */
const test = require('node:test'), assert = require('node:assert'), G = require('../server/liga.js'), D = 864e5, H = 36e5;
const lab = o => Object.assign({days: 1400, m: {n: 200, retPct: 20, dd: 8, pf: 1.4, win: 45}, test: {n: 40, net: 100, retPct: 3}, cost2: 6, jit: {n: 24, pos: 20}, mc: {win: 92, dd95: 20}, reg: {}, exam: {pass: 9, total: 10}}, o);
const spec = (n, tf = '4h') => ({name: n, interval: tf, symbol: 'BTCUSDT', basket: ['BTCUSDT', 'ETHUSDT'], sides: 'both', entry: {long: [n], short: []}, exit: {long: [], short: []}, risk: {capital: 10000}});
const serie = (id, desde, rets) => { let e = 10000; return {id, cap: 10000, desde, d: rets.map((r, i) => [desde + i, e *= 1 + r / 100])}; };

test('laboratorio: pasa el sólido y al frágil se le dice por qué no', () => {
  assert.deepEqual(G.filtro(lab()), []); assert.match(G.filtro(lab({m: {n: 200, retPct: -12.3}}))[0], /pierde 12\.3 % en 47 meses/); assert.match(G.filtro(lab({cost2: -1})).join(), /doble de costos/); assert.match(G.filtro(lab({m: {n: 20, retPct: 5}})).join(), /solo 20 operaciones/);
  assert.match(G.filtro(lab({jit: {n: 24, pos: 5}})).join(), /números exactos/); assert.match(G.filtro(lab({mc: {win: 60, dd95: 50}})).join(), /60 de cada 100.*50 %/); assert.deepEqual(G.filtro(lab({test: {n: 40, net: -40, retPct: -.4}})), [], 'casi en cero al final no lo descarta'); assert.match(G.filtro(lab({liq: true})).join(), /margen/);
});
test('duelos: gana el que gana más y cae menos; perder menos no es ganar', () => {
  const d0 = 6000 * G.JORNADA, T = G.duelos([serie('a', d0, [1, 1, 1, 1, 1, 1]), serie('b', d0, [.2, .1, .2, -1, -1, -1]), serie('c', d0, [-2, -2, -2, -3, -3, -3])]);
  assert.deepEqual(T.get('a'), {w: 4, l: 0, d: 0}); assert.deepEqual(T.get('b'), {w: 1, l: 2, d: 1}); assert.deepEqual(T.get('c'), {w: 0, l: 3, d: 1});
  assert.equal(G.duelos([serie('a', d0 + 1, [1, 1, 1]), serie('b', d0, [1, 1, 1])]).get('a').w, 0, 'una jornada incompleta no cuenta'); assert.equal(G.duelos([]).size, 0);
});
test('requisitos: nadie se corona sin tiempo, operaciones y duelos', () => {
  const b = (live, duel) => ({spec: spec('x'), live: Object.assign({dias: 31, n: 22, ret: 6, dd: 5, pf: 1.6, p: .93}, live), duel: Object.assign({w: 30, l: 12, d: 5}, duel)}), casa = [{live: {dias: 30, ret: 1}}, {live: {dias: 30, ret: 3}}], f = x => Object.fromEntries(x.map(r => [r.k, r.ok]));
  assert.ok(G.requisitos(b(), casa, 25).every(r => r.ok === true)); assert.equal(f(G.requisitos(b({dias: 12}), casa, 25)).dias, null); assert.equal(f(G.requisitos(b({ret: .5}), casa, 25)).tuyos, false); assert.equal(f(G.requisitos(b({}, {w: 5, l: 12}), casa, 25)).duelos, false);
  assert.equal(f(G.requisitos(b({p: .6}), casa, 25)).suerte, false); assert.equal(f(G.requisitos(b({dd: 18}), casa, 25)).caida, false); assert.ok(!('tuyos' in f(G.requisitos(b(), [], 25))));
});
test('salidas de la Liga', () => {
  const b = v => ({live: Object.assign({dias: 10, n: 10, ret: 1, dd: 4}, v)}); assert.equal(G.fuera(b(), 25), ''); assert.match(G.fuera(b({dd: 21}), 25), /cayó 21 %/); assert.match(G.fuera(b({dias: 15, ret: -6}), 25), /perdió 6 % en 15 días/); assert.match(G.fuera(b({dias: 31, ret: -.2}), 25), /no gana/); assert.match(G.fuera(b({dias: 61}), 25), /60 días/);
});
test('tus bots encendidos compiten con sus resultados de verdad', () => {
  const now = 20000 * D + 5 * H, t0 = now - 10 * D, S = (cap, fin) => ({status: 'running', capital: cap, startT: t0, ledger: [{exitT: now - D}], curve: [[t0, cap], [now - 4 * D, cap * 1.02], [now - H, fin]]});
  const r = G.tuyos({items: JSON.stringify({bots: [{id: '1', name: 'Mío', paper: [S(5000, 5250), S(5000, 5150)]}, {id: '2', name: 'Apagado', paper: [Object.assign(S(5000, 9000), {status: 'stopped'})]}, {id: '3', name: 'Archivado', status: 'archived', paper: [S(1, 2)]}]})}, now - 8 * D, now);
  assert.equal(r.length, 1); assert.equal(r[0].live.ret, 4); assert.equal(r[0].live.n, 2); assert.ok(r[0].p.d.length >= 8); assert.deepEqual(G.tuyos(null, 0, now), []);
});

function mesa({malo = () => false, ret = () => .3} = {}) {
  let now = 20000 * D; const docs = {}, avisos = [], L = {getDoc: async n => docs[n] ? JSON.parse(JSON.stringify(docs[n])) : null, setDoc: async (n, o) => { docs[n] = JSON.parse(JSON.stringify(o)); }, push: async m => avisos.push(...m), log() {}, clip: (s, n) => String(s).slice(0, n)};
  const velas = async (s, tf, desde) => { const C = []; for (let t = Math.ceil(desde / (4 * H)) * 4 * H; t + 4 * H <= now; t += 4 * H) C.push({t, c: 1}); return C; };
  const corre = (C, sp, o) => { const i0 = o.tradeFrom, eq = [], trades = []; let e = 10000; C.forEach((c, i) => { if (i >= i0 && i % 6 === 5) { const g = e * ret(sp.name, trades.length) / 100; e += g; trades.push({net: g, exitT: c.t}); } eq.push({t: c.t, e}); }); return {equity: eq, trades, metrics: {retPct: (e / 10000 - 1) * 100, maxDDPct: 2}}; };
  const B = {normalizeSpec: s => s, backtest: corre, backtestBasket: (by, sp, o) => corre(by[sp.basket[0]], sp, o.per(sp.basket[0]))}, LAB = {symsOf: s => s.basket, full: (by, sp) => lab(malo(sp.name) ? {m: {n: 200, retPct: -9}} : {})}, EX = {luck: v => ({p: v.reduce((a, x) => a + x, 0) > 0 ? .95 : .1})};
  return {docs, avisos, abre: () => G.crea({L, B, LAB, EX, velas, now: () => now}).abre(), pasa: d => { now += d * D; }, now: () => now};
}
const prop = (id, name, at, o) => Object.assign({id, name, at, spec: spec(name), metrics: {n: 40}, status: 'liga'}, o);

test('de principio a fin: laboratorio, 30 días compitiendo y un solo campeón a Nova Bot Lab', async () => {
  const m = mesa({malo: n => n === 'Frágil', ret: (n, k) => ({Bueno: k % 3 ? .5 : -.2, Regular: k % 3 ? .1 : -.1, Malo: -.4}[n] || .05)});
  m.docs.sala_props = {items: [prop('viejo', 'Regular', m.now(), {status: 'nueva', auto: true}), {id: 'tuya', name: 'La tuya', status: 'agregada', spec: spec('z')}]};
  let g = await m.abre(); assert.match(await g.estadoTxt(), /0 compitiendo · 0 bots tuyos.*1 nueva, 1 agregada \(tuya\)/); assert.equal(await g.puerta(), 1, 'la propuesta automática sin revisar pasa a la Liga'); assert.deepEqual(await g.entra(prop('b', 'Bueno', m.now(), {auto: true})), {ok: true}); assert.equal((await g.entra(prop('m', 'Malo', m.now()))).ok, true);
  const no = await g.entra(prop('f', 'Frágil', m.now())); assert.equal(no.ok, false); assert.match(no.why, /pierde 9 %/); assert.match((await g.entra(prop('b2', 'Bueno', m.now()))).why, /igual a «Bueno»/); await g.vuelta(25); await g.guarda();
  assert.equal(m.docs.sala_props.items.find(p => p.id === 'viejo').status, 'liga', 'ya no estorba en Nova Bot Lab'); assert.equal(m.docs.sala_props.items.find(p => p.id === 'tuya').status, 'agregada'); assert.equal(m.docs.sala_liga.bots.length, 3); assert.equal(m.docs.sala_liga.tot.lab, 4); assert.equal(m.avisos.length, 0);
  m.pasa(16); g = await m.abre(); await g.vuelta(25); await g.guarda(); assert.ok(!m.docs.sala_liga.bots.some(b => b.name === 'Malo')); assert.match(m.docs.sala_liga.fin[0].why, /perdió/); assert.equal(m.avisos.length, 0, 'todavía nadie cumple el tiempo');
  m.pasa(15); g = await m.abre(); await g.vuelta(25); await g.guarda(); const c = m.docs.sala_props.items.find(p => p.id === 'b'); assert.ok(c, 'el campeón llega a Nova Bot Lab'); assert.equal(c.status, 'nueva'); assert.equal(c.campeon, true); assert.ok(c.spec && c.metrics); assert.match(c.desc, /^Campeón de la Liga: 31 días en vivo/); assert.equal(m.avisos.length, 1); assert.equal(m.docs.sala_liga.tot.campeones, 1);
  assert.equal(m.docs.sala_props.items.filter(p => p.status === 'nueva').length, 1); g = await m.abre(); await g.vuelta(25); await g.guarda(); assert.equal(m.avisos.length, 1, 'no se corona dos veces');
});
test('un campeón a la vez, máximo uno por semana', async () => {
  const m = mesa({ret: (n, k) => (n === 'A' ? (k % 4 ? .5 : -.1) : n === 'B' ? (k % 4 ? .49 : -.1) : -.12)}); let g = await m.abre(); for (const n of ['A', 'B', 'C', 'E', 'F']) await g.entra(prop(n, n, m.now(), {auto: true})); await g.vuelta(25); await g.guarda();
  m.pasa(32); g = await m.abre(); await g.vuelta(25); await g.guarda(); assert.equal(m.avisos.length, 1); m.pasa(8); g = await m.abre(); await g.vuelta(25); await g.guarda(); assert.equal(m.avisos.length, 1, 'el primero sigue sin revisar');
  m.docs.sala_props.items.forEach(p => { p.status = 'agregada'; }); g = await m.abre(); await g.vuelta(25); await g.guarda(); assert.ok(m.avisos.length <= 2); assert.equal(m.docs.sala_props.items.filter(p => p.status === 'nueva').length, m.avisos.length - 1);
});
test('Liga llena: entra uno nuevo solo si otro va perdiendo; «mandarlo ya» se respeta', async () => {
  const m = mesa({ret: (n, k) => n === 'Pierde' ? -.05 : k % 3 ? .2 : -.1}); let g = await m.abre(); await g.entra(prop('p', 'Pierde', m.now())); for (let i = 1; i < G.CUPO; i++) await g.entra(prop('x' + i, 'X' + i, m.now())); assert.equal(g.lugar(), false); assert.equal((await g.entra(prop('n', 'Nuevo', m.now()))).espera, true);
  await g.vuelta(25); await g.guarda(); m.pasa(8); m.docs.sala_props = {items: [Object.assign(prop('x1', 'X1', m.now()), {status: 'nueva', ya: true})]}; g = await m.abre(); await g.vuelta(25); assert.equal(g.lugar(), true); assert.equal((await g.entra(prop('n', 'Nuevo', m.now()))).ok, true); assert.equal(g.estado().bots.length, G.CUPO); assert.match(g.estado().fin[0].why, /dejó su lugar a «Nuevo»/); await g.guarda(); assert.equal(m.docs.sala_props.items[0].status, 'nueva'); assert.equal(m.docs.sala_props.items[0].ya, true);
});

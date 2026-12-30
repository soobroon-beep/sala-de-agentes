const test = require('node:test'), assert = require('node:assert');
const P = require('../server/plan.js');
test('el Taller rota estilos y no repite combinaciones recientes', () => {
  const now = Date.now(), tried = [];
  for (let i = 0; i < 12; i++) { const {plan, inputs} = P.planTaller(tried, {}, null, now, Math.random); assert.ok(P.STYLES.includes(plan.style)); assert.ok(inputs.coins.length >= 6); assert.ok(!tried.some(t => P.comboKey(t) === P.comboKey(plan))); tried.unshift(Object.assign({at: now, outcome: 'rechazado', why: 'pierde'}, plan)); }
});
test('con el mercado en rango favorece rango y rupturas', () => {
  let n = 0; for (let i = 0; i < 400; i++) { const {plan} = P.planTaller([], {}, 'rango', Date.now(), Math.random); if (plan.style === 'rango' || plan.style === 'ruptura') n++; }
  assert.ok(n > 400 * 0.5);
});
test('prefiere las temporalidades que sí pasan el laboratorio, sin abandonar ninguna', () => {
  const now = Date.now(), cuenta = tried => { const o = {}; for (let i = 0; i < 1500; i++) { const {plan} = P.planTaller(tried, {}, null, now, Math.random); o[plan.interval] = (o[plan.interval] || 0) + 1; } return o; }, a = cuenta([]); assert.ok(a['4h'] > a['1h'] && a['1h'] > a['15m'] && a['15m'] > 0, JSON.stringify(a));
  const viejo = now - 5 * 864e5, b = cuenta(Array.from({length: 12}, () => ({at: viejo, style: 'ia', interval: '4h', outcome: 'laboratorio'})).concat(Array.from({length: 4}, () => ({at: viejo, style: 'ia', interval: '1h', outcome: 'propuesta'})))); assert.ok(b['1h'] > b['4h'], JSON.stringify(b));
  const n4 = P.planTaller([], {styles: ['nova'], intervals: ['4h']}, null, now).inputs.goal; assert.match(n4, /a favor de la EMA 200/); assert.match(n4, /costos al doble/);
});
test('pasa al equipo lo que falló antes con ese estilo y respeta tus límites', () => {
  const {inputs} = P.planTaller([{at: Date.now() - 5e6, style: 'nova', interval: '1h', basket: 0, outcome: 'rechazado', why: 'solo 4 operaciones'}], {styles: ['nova'], riskPct: 1, maxDD: 15}, null, Date.now(), () => 0);
  assert.match(inputs.goal, /solo 4 operaciones/); assert.equal(inputs.riskPct, 1); assert.equal(inputs.maxDD, 15);
});
test('salas propias: solo corren encendidas, con tarea y a su hora', () => {
  const r = {auto: {on: true, goal: 'x', everyHours: 6}}, now = Date.now();
  assert.equal(P.dueRoom(r, 0, now), true); assert.equal(P.dueRoom(r, now - 3 * 36e5, now), false); assert.equal(P.dueRoom(r, now - 6 * 36e5, now), true);
  assert.equal(P.dueRoom({auto: {on: true, goal: ''}}, 0, now), false); assert.equal(P.dueRoom({auto: {on: false, goal: 'x'}}, 0, now), false);
});
test('revisión: fallas nuevas, que siguen y resueltas', () => {
  const RV = require('../server/revision.js'), t0 = 1e12;
  const a = RV.mergeIssues([], [{id: 'x', app: 'vortex', sev: 'alta', title: 'cae'}], t0);
  assert.equal(a[0].status, 'nueva');
  const b = RV.mergeIssues(a, [{id: 'x', app: 'vortex', sev: 'alta', title: 'cae'}], t0 + 1);
  assert.equal(b[0].status, 'sigue'); assert.equal(b[0].seen, 2);
  const c = RV.mergeIssues(b, [], t0 + 2); assert.equal(c[0].status, 'resuelta');
});
test('revisión: una prueba que falla en una rama de trabajo no es una falla de la app; en main o dev sí', async () => {
  const RV = require('../server/revision.js'), real = global.fetch, run = (name, head_branch, conclusion, event = 'push') => ({name, head_branch, conclusion, event, status: 'completed', html_url: 'u'}); let runs;
  global.fetch = async () => ({ok: true, json: async () => ({workflow_runs: runs})});
  try {
    runs = [run('Pruebas a fondo', 'estabilizacion/v1.0.0', 'failure'), run('Lista', 'funcion/ecos', 'failure'), run('Lista', 'dev', 'success'), run('Pruebas', 'dev', 'failure'), run('Motor', 'main', 'success', 'schedule'), run('Motor', 'main', 'failure', 'schedule')];
    const a = await RV.actions('x'); assert.deepEqual(a.broken.map(b => b.name), ['Pruebas']); assert.deepEqual(a.flaky.map(b => b.name), ['Motor']); assert.deepEqual(a.prueba, ['Pruebas a fondo', 'Lista']);
    assert.match(RV.inspectText({name: 'V', url: 'u', devs: [], errors: [], http: [], actions: a}), /SIGUEN FALLANDO: «Pruebas» \(1\/1\).*ramas de trabajo.*«Pruebas a fondo», «Lista»/);
  } finally { global.fetch = real; }
});
test('Centinela: conexiones al día quedan bien y las caídas se avisan', () => {
  const {conexiones} = require('../server/revision.js'), H = 36e5, now = Date.now(), bien = {st: {novahub: {at: now - H}, vortex: {at: now - H}}, info: {ok: true, ai: true, ig: {connected: true, exp: now + 30 * 24 * H}}, ia: {ready: true, separada: true}, mcp: {status: 403}, fallas: {'a.js': {n: 0}}};
  const a = conexiones(bien, now); assert.deepEqual(a.alerts, []); assert.equal(a.ok.length, 5);
  const T = o => conexiones(Object.assign({}, bien, o), now).alerts.map(x => x.title).join(' | ');
  assert.match(T({st: {novahub: {at: now - 9 * H}, vortex: {at: now}}}), /^Nova Hub dejó de mandar/); assert.match(T({st: {err: 'x'}}), /No pude leer Neural Brain/); assert.match(T({mcp: {status: 500}}), /Claude, ChatGPT y Gemini no contesta/);
  assert.match(T({ia: {ready: true, separada: false}}), /propia cuenta/); assert.match(T({info: {ok: true, ai: true, ig: {connected: false}}}), /Instagram está desconectado/); assert.match(T({info: {ok: true, ai: true, ig: {connected: true, exp: now + 3 * 24 * H}}}), /por vencer/); assert.match(T({info: {ok: false, status: 0}}), /sala-exito/);
  assert.match(T({fallas: {'bots-learn.js': {n: 3, at: now, m: 'x'}}}), /bots-learn/);
});

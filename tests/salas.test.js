// Salas propias con todas las opciones: catálogo, horario, entregas, servidor y que las salas de antes sigan idénticas
'use strict';
const test = require('node:test'), assert = require('node:assert');
global.window = global; global.self = global;
const O = require('../js/opciones.js'), R = require('../js/rooms.js'), E = require('../js/engine.js'), EN = require('../js/entregas.js'); global.SalaEntregas = EN; require('../js/tools.js'); const T = global.SalaTools;
const mx = s => Date.parse(s + '-06:00'), H = 36e5;

test('una sala guardada antes queda exactamente igual: mismos campos, mismo reloj y mismo servidor', () => {
  const vieja = {id: 'u1', name: 'Vieja', desc: 'd', ask: '¿Qué?', icon: 'robot', color: '#22d3ee', maxRounds: 3, ver: 4, createdAt: 1, updatedAt: 2, chain: {to: 'taller-bots', goal: ''}, auto: {on: true, goal: 'Haz algo', everyHours: 6},
    agents: [{id: 'a', name: 'Ana', role: 'Investiga', icon: 'alien', color: '#548fff', prompt: 'p1', tool: 'web', back: ''}, {id: 'b', name: 'Beto', role: 'Jefe', icon: 'sol', color: '#f06b79', prompt: 'p2', tool: '', back: 'a'}]};
  const r = R.normalizeCustom(vieja); assert.equal(O.motorDe(vieja), 'taller');
  assert.deepEqual(r, {id: 'u1', builtin: false, kind: 'general', name: 'Vieja', color: '#22d3ee', icon: 'circuito', desc: 'd', final: 'report', maxRounds: 3, inputs: [{id: 'goal', label: '¿Qué?', type: 'textarea', placeholder: '', def: ''}],
    agents: [{id: 'a', name: 'Ana', role: 'Investiga', icon: 'brote', color: '#548fff', prompt: 'p1', tool: 'web', output: 'text', back: ''}, {id: 'b', name: 'Beto', role: 'Jefe', icon: 'sol', color: '#f06b79', prompt: 'p2', tool: '', output: 'verdict', back: 'a'}],
    flow: ['a', 'b'], auto: {on: true, goal: 'Haz algo', everyHours: 6}, chain: {to: 'taller-bots', goal: ''}, ver: 4, createdAt: 1, updatedAt: 2});
  assert.equal(O.estilo(r.agents[0]), '', 'sin opciones nuevas, las instrucciones no cambian');
});
test('todas las opciones sobreviven a guardar y volver a abrir', () => {
  const s = {id: 'u2', name: 'N', recuerda: 7, monedas: ['btc', 'sol'], tf: '1h', preguntas: [{label: 'Estilo', tipo: 'opciones', opciones: ['Koi', 'Dragón'], def: 'Dragón'}, {label: '', tipo: 'corto'}, {label: 'Cuántos', tipo: 'numero'}], auto: {on: true, goal: 'g', modo: 'horas', horas: ['20:30', '09:00', 'x'], dias: [5, 1, 9]},
    salidas: [{tipo: 'redes', nets: ['x'], pieza: 'grafico', moneda: 'eth', modo: 'solo', max: 9}, {tipo: 'aviso', cuando: 'importante', criterio: 'c'}, {tipo: 'aviso'}, {tipo: 'inventada'}],
    agents: [{id: 'a', name: 'Ana', prompt: 'p', tools: ['market', 'web', 'nada', 'paginas'], cfg: {urls: 'vortex-nexus.pages.dev, http://x', sala: 'z'}, tono: 'serio', largo: 'corto', reglas: 'r', ia: 'llama', crea: 'creativo', emojis: true}, {id: 'b', name: 'B', prompt: 'p', back: 'a', criterio: 'k'}]}, r = R.normalizeCustom(s), a = r.agents[0];
  assert.deepEqual(a.tools, ['market', 'web', 'paginas']); assert.equal(a.tool, 'market'); assert.deepEqual(a.cfg, {urls: ['https://vortex-nexus.pages.dev']}); assert.equal(a.words, 70); assert.equal(a.temp, .9); assert.equal(a.ia, 'llama');
  assert.deepEqual(r.auto, {on: true, goal: 'g', everyHours: 12, modo: 'horas', horas: ['09:00', '20:30'], dias: [1, 5]}); assert.equal(r.salidas.length, 2); assert.deepEqual([r.salidas[0].nets, r.salidas[0].moneda, r.salidas[0].max, r.salidas[0].modo], [['x', 'dc'], 'ETHUSDT', 6, 'solo'], 'lo que va a X va también a Discord');
  assert.deepEqual(r.inputs.map(f => [f.type, f.def]), [['textarea', ''], ['pills', 'Dragón'], ['text', ''], ['coins', ['BTCUSDT', 'SOLUSDT']], ['pills', '1h']]); assert.equal(O.motorDe(s), 'nova'); assert.match(O.estilo(a), /NUNCA hagas esto.*r/); assert.match(O.estilo(r.agents[1]), /Para aprobar.*k/);
  assert.equal(O.limpiaSalidas([{tipo: 'redes'}])[0].modo, 'preguntar', 'si no eliges, siempre pregunta primero');
});
test('las plantillas son válidas, vienen apagadas y ninguna publica sin preguntar', () => {
  for (const t of R.TEMPLATES) { const r = R.normalizeCustom(Object.assign({id: 'x'}, t)); assert.ok(r.agents.length >= 2 && r.agents.every(a => a.prompt.length > 20), t.id); assert.equal(r.auto.on, false, t.id); for (const s of r.salidas || []) assert.notEqual(s.modo, 'solo', t.id); for (const a of t.agents) for (const f of a.tools || []) assert.ok(O.FUENTES[f], f); }
  for (const f of Object.keys(O.FUENTES)) assert.equal(typeof T.fuentes[f], 'function', 'fuente sin leer: ' + f);
});
test('horario: a su hora de México, una vez, con margen si el servidor llega tarde', () => {
  const a = {on: true, goal: 'x', modo: 'horas', horas: ['09:00', '23:30'], dias: [1, 2, 3, 4, 5]}, L = s => mx('2026-12-' + s); // 28 = lunes
  assert.equal(O.toca(a, 0, L('28T08:59')), false); assert.equal(O.toca(a, 0, L('28T09:00')), true); assert.equal(O.toca(a, L('28T09:04'), L('28T09:30')), false); assert.equal(O.toca(a, L('28T09:04'), L('28T23:31')), true); assert.equal(O.toca(a, 0, L('28T11:59')), true); assert.equal(O.toca(a, 0, L('28T12:01')), false, 'ya es tarde: espera a la siguiente');
  assert.equal(O.toca(a, L('28T09:01'), L('29T00:20')), true, 'la de las 23:30 pasada la medianoche'); assert.equal(O.toca(a, 0, L('27T09:10')), false, 'domingo no'); assert.equal(O.toca(Object.assign({}, a, {goal: ''}), 0, L('28T09:10')), false);
  assert.equal(O.proxima(a, 0, L('25T23:40')), L('28T09:00')); assert.equal(O.toca({on: true, goal: 'x', modo: 'cada', everyHours: 1}, L('28T09:00'), L('28T09:55')), true); assert.equal(O.horarioTxt(a), '9:00 a. m. y 11:30 p. m., de lunes a viernes');
});
test('entiende lo que escribes sin IA', () => {
  const f = t => O.interpreta(t); let x = f('Cada mañana lee el gráfico de Bitcoin y publícalo en X'); assert.ok(x.fuentes.includes('market')); assert.deepEqual(x.salidas, [{tipo: 'redes', pieza: 'grafico'}]); assert.deepEqual(x.auto.horas, ['09:00']);
  x = f('Avísame si https://a.com se cae, cada 6 horas'); assert.deepEqual(x.urls, ['https://a.com']); assert.equal(x.salidas[0].tipo, 'aviso'); assert.deepEqual([x.auto.modo, x.auto.everyHours], ['cada', 6]);
  x = f('Los lunes a las 8 de la noche dime cómo le fue a mis publicaciones'); assert.deepEqual([x.auto.horas, x.auto.dias], [['20:00'], [1]]); assert.ok(x.fuentes.includes('redes')); assert.deepEqual(f('hola'), {fuentes: [], salidas: [], auto: null, urls: []});
});
test('un agente con varias fuentes las lee todas; si una falla, sigue con las demás y lo dice', async () => {
  const room = R.normalizeCustom({id: 'u', name: 'S', agents: [{id: 'a', name: 'A', prompt: 'p', tools: ['web', 'clima'], cfg: {ciudad: 'Xalapa'}}, {id: 'b', name: 'B', prompt: 'p'}]}), pide = [], ev = [];
  const c = await E.runRoom(room, {goal: 'x'}, {ai: async (m, o) => { pide.push(m[1].content); return {text: 'ok\nVEREDICTO: APROBADO', model: 'f'}; }, tools: {web: async () => { throw new Error('caído'); }, clima: async (x, ag) => ({text: 'llueve en ' + ag.cfg.ciudad, summary: 's'})}}, {emit: e => ev.push(e)});
  assert.equal(c.outcome, 'informe'); assert.match(pide[0], /BUSCAR EN INTERNET[\s\S]*caído[\s\S]*CLIMA[\s\S]*llueve en Xalapa/); assert.equal(ev.filter(e => e.type === 'tool' && e.state !== 'run').length, 2);
});

/* ── entregas ── */
const sala = (salidas, x) => R.normalizeCustom(Object.assign({id: 'u9', name: 'Mi sala', salidas, agents: [{name: 'a', prompt: 'x'}, {name: 'b', prompt: 'y'}]}, x));
const ent = async (room, json, texto = 'Resultado: BTC en 100') => { const van = [], ev = await EN.entrega({room, run: {id: 'r1'}, texto, pedido: 'p', ai: async () => { if (json instanceof Error) throw json; return {text: 'Claro: ' + JSON.stringify(json)}; }, manda: async a => { van.push(a); return {ok: true, msg: 'ok'}; }}); return {van, ev}; };
test('entregas: cada salida lleva su texto y «solo si es importante» respeta la condición', async () => {
  const s = sala([{tipo: 'redes', pieza: 'grafico', moneda: 'BTC', modo: 'preguntar'}, {tipo: 'aviso', cuando: 'importante', criterio: 'c'}, {tipo: 'pendientes'}]), j = {redes: {titulo: 't', x: 'equis', dc: 'disco'}, aviso: {titulo: 'T', cuerpo: 'C'}, pendientes: {lista: ['Subir el video']}};
  let r = await ent(s, Object.assign({importa: {aviso: false}}, j)); assert.deepEqual(r.van.map(a => a.tipo), ['redes', 'pendientes']); assert.equal(r.ev[1].state, 'no'); assert.deepEqual(r.van[0].grafico, {sym: 'BTCUSDT', tf: '4h', lectura: false}); assert.equal(r.van[0].run, 'r1');
  r = await ent(s, Object.assign({importa: {aviso: true}}, j)); assert.equal(r.van.length, 3);
});
test('entregas: si la IA no contesta no se publica nada inventado, pero el aviso y la nota sí llegan', async () => {
  const r = await ent(sala([{tipo: 'redes'}, {tipo: 'video'}, {tipo: 'aviso'}, {tipo: 'novahub'}, {tipo: 'aviso', cuando: 'importante'}]), new Error('sin cupo')); assert.deepEqual(r.van.map(a => a.tipo), ['aviso', 'novahub']); assert.deepEqual(r.ev.map(e => e.state), ['err', 'err', 'ok', 'ok']); assert.match(r.van[0].cuerpo, /BTC en 100/);
  assert.deepEqual((await ent(sala([{tipo: 'aviso', cuando: 'importante'}]), new Error('x'))).van, [], 'sin saber si importa, no interrumpe');
});
test('recuerda lo que ya entregó y encuentra el resultado de otra sala', () => {
  const run = (id, at, t) => ({id, room: 'u9', roomName: 'Mi sala', at, outcome: 'informe', events: [{type: 'msg', text: t + '\nVEREDICTO: APROBADO'}]}), L = [run('1', 1e12, 'uno'), run('2', 2e12, 'dos')], p = EN.previos(L, sala([], {recuerda: 3})); assert.match(p, /dos[\s\S]*uno/); assert.ok(!/VEREDICTO/.test(p)); assert.equal(EN.previos(L, sala([])), ''); assert.match(EN.resultadoDe(L, 'u9').text, /^dos/); assert.equal(EN.resultadoDe(L, 'zz'), null);
});

/* ── servidor ── */
const W = () => import('../worker/salas.mjs'), N = () => import('../worker/nahual.mjs');
test('publicar: entra a la fila de Cripto Nahual, espera tu Sí y respeta tope, reglas y repetidos', async () => {
  const S = await W(), n = await N(), now = mx('2026-12-30T10:00'), cfg = n.cleanCfg({modo: 'auto'}), b = {sala: 'u9', nombre: 'Mi sala', run: 'r1', titulo: 't', txt: {x: 'Bitcoin sigue arriba de la nube', dc: 'hola'}, nets: ['x'], modo: 'preguntar', max: 1};
  const {p} = S.pieza(b, {}, now); assert.deepEqual(p.nets, ['x', 'dc']); assert.equal(n.estado(p, null, null, cfg, now + 5 * H), 'revisar', 'ni en modo Automático sale sin preguntar'); assert.equal(n.esVideo(p), false);
  const solo = S.pieza(Object.assign({}, b, {modo: 'solo', sale: 'hora', hora: '09:00'}), {}, now).p; assert.equal(n.estado(solo, null, null, cfg, now), 'programado'); assert.equal(solo.when, mx('2026-12-31T09:00')); assert.equal(n.estado(solo, {s: ''}, null, n.cleanCfg({}), now), 'revisar', 'si la cancelas regresa a Aprobar'); assert.equal(n.agenda({items: {[solo.id]: solo}, act: {}, pub: {}, cfg}, now).plan[0][2], solo.when);
  assert.deepEqual(S.pieza(b, {[p.id]: p}, now), {ya: true, id: p.id}); assert.deepEqual(S.pieza(Object.assign({}, b, {run: 'r2'}), {[p.id]: p}, now), {tope: 1}); assert.throws(() => S.pieza(Object.assign({}, b, {txt: {x: 'Compra ya'}}), {}, now), /compra o venta/);
});
test('publicar con gráfico: no se puede aprobar ni sale hasta que tenga su foto, y caduca', async () => {
  const S = await W(), n = await N(), M = require('../server/nahual/motor.js'), now = mx('2026-12-30T10:00'), cfg = n.cleanCfg({graficos: 0, posts: 0, videos: 0}), {p} = S.pieza({sala: 'u9', run: 'r', txt: {x: 'a', dc: 'b'}, nets: ['x'], modo: 'solo', sale: 'mejor', grafico: {sym: 'SOLUSDT', tf: '4h', lectura: true}}, {}, now);
  assert.equal(n.estado(p, null, null, cfg, now), 'preparando'); assert.equal(n.agenda({items: {a: p}, act: {}, pub: {}, cfg}, now).plan.length, 0); assert.equal(M.falta({ok: true, cfg, items: {a: p}, act: {}, pub: {}}, n, now), 'un gráfico de tus salas'); const lista = Object.assign({}, p, {media: {id: 'n', url: 'https://s/1', foto: true}}); assert.equal(n.estado(lista, null, null, cfg, now), 'programado'); assert.equal(p.when, now); assert.deepEqual([p.nets, p.txt.tt], [['tt', 'x', 'dc'], 'a']); assert.deepEqual(S.pieza({sala: 'u9', run: 'q', txt: {x: 'a', dc: 'b'}, nets: ['x']}, {}, now).p.nets, ['x', 'dc'], 'TikTok no acepta puro texto'); assert.equal(n.estado(lista, null, null, cfg, now + 7 * H), 'vencido');
  assert.throws(() => S.pieza({sala: 'u', run: 'r', txt: {x: 'a'}, nets: ['x'], grafico: {sym: 'x"]', tf: '4h'}}, {}, now), /no válida/); const G = require('../server/nahual/grafico.js'), t = G.textoMoneda({sym: 'DOGEUSDT', tf: '4h', n: 100, d24: 2.1, osc: null, nube: {estado: 'encima', precio: .3214, arriba: .31, abajo: .3}}); assert.match(t.x, /^DOGE en \$0\.321, \+2\.1 % en 24 horas/); assert.equal(n.insegura(t.x + t.dc), ''); assert.ok(n.largoX(t.x) <= 280);
});
test('rutas: sin tu sesión o sin GitHub no contesta nada, y desde Actions solo lee lo permitido', async () => {
  const S = await W(), crypto = require('crypto'), {privateKey} = crypto.generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}, publicKeyEncoding: {type: 'spki', format: 'pem'}}), env = {FB_SA: JSON.stringify({private_key: privateKey, client_email: 'x@y', project_id: 'p'})}, real = global.fetch, escrito = [];
  const docs = {'users/yo/data/sala': {s: {stringValue: JSON.stringify({rooms: [{id: 'u1', updatedAt: 5}, {id: 'u2', updatedAt: 5}], deleted: {u2: 9}, mem: {key: 'SECRETO'}, roomMem: {}})}}, 'users/yo/data/radar_srv': {s: {stringValue: '{}'}}};
  global.fetch = async (u, o = {}) => { u = String(u); if (/oauth2/.test(u)) return Response.json({access_token: 't', expires_in: 3600}); const k = decodeURIComponent((/documents\/([^?]+)/.exec(u) || [])[1] || ''); if (o.method === 'PATCH') { escrito.push(k); return Response.json({}); } return docs[k] ? Response.json({fields: docs[k]}) : Response.json({}, {status: 404}); };
  const deps = {config: async () => ({uid: 'yo'}), cors: () => ({}), trusted: async r => r.headers.get('authorization') === 'Bearer gh', verify: async t => t === 'mio' ? {uid: 'yo'} : t === 'otro' ? {uid: 'otro'} : null, ias: async () => []}, va = (p, t, body) => S.salasRoute(new Request('https://w' + p, {method: body ? 'POST' : 'GET', headers: t ? {authorization: 'Bearer ' + t} : {}, body: body && JSON.stringify(body)}), env, null, p, deps);
  try {
    for (const [p, t] of [['/salas/con', ''], ['/salas/con', 'otro'], ['/salas/con', 'gh'], ['/ssrv/estado', 'mio'], ['/ssrv/estado', '']]) assert.equal((await va(p, t)).status, 401, p + t);
    assert.equal((await va('/salas/estado', 'mio')).status, 404); const st = await (await va('/ssrv/estado', 'gh')).text(); assert.ok(!/SECRETO/.test(st)); assert.deepEqual(JSON.parse(st).rooms.map(r => r.id), ['u1']);
    assert.equal((await va('/ssrv/doc/radar_srv', 'gh')).status, 200); assert.equal((await va('/ssrv/doc/sala', 'gh')).status, 403); assert.equal((await va('/ssrv/doc/botlab', 'gh', {a: 1})).status, 403); assert.equal((await va('/ssrv/guarda', 'gh', {s: '{}'})).status, 200); assert.deepEqual(escrito, ['users/yo/data/sala_turnos']);
    const r = await va('/salas/haz', 'mio', {tipo: 'redes', sala: 'u1', txt: {x: 'a'}}); assert.equal(r.status, 422); assert.match((await r.json()).error, /Cripto Nahual/); assert.equal((await va('/salas/haz', 'mio', {tipo: 'borrar'})).status, 400);
  } finally { global.fetch = real; }
});
test('leer páginas: solo sitios públicos y sin código', async () => {
  const S = await W(); for (const u of ['http://127.0.0.1/', 'http://localhost/', 'https://a.internal/', 'file:///etc/passwd', 'https://u:p@a.com/', 'https://a.com:8080/']) assert.equal(S.urlOk(u), '', u); assert.ok(S.urlOk('https://a.com/x?y=1')); assert.deepEqual(S.texto('<title>Hola</title><style>.a{}</style><script>malo()</script><p>Uno &amp; dos</p>'), {titulo: 'Hola', texto: 'Uno & dos'});
});
test('servidor: trabaja solo la que toca, entrega una vez, guarda el turno antes de empezar y no imprime nada tuyo', async () => {
  global.SalaRooms = R; global.SalaEngine = E; global.SalaOpciones = O; global.SalaTools = T; const L = require('../server/lib.js'), SV = require('../server/salas.js'), now = mx('2026-12-30T09:05'), ai = L.ai, log = console.log, dice = [], llama = [];
  const raw = (id, x) => Object.assign({id, name: 'PRIVADA ' + id, agents: [{id: 'a', name: 'A', prompt: 'x'}, {id: 'b', name: 'B', prompt: 'y'}], salidas: [{tipo: 'aviso'}], auto: {on: true, goal: 'SECRETO', modo: 'horas', horas: ['09:00'], dias: [0, 1, 2, 3, 4, 5, 6]}}, x), st = {rooms: [raw('u1'), raw('u2', {auto: {on: true, goal: 'g', modo: 'horas', horas: ['15:00']}}), {id: 'u3', name: 'vieja', auto: {on: true, goal: 'g', everyHours: 3}, agents: []}, raw('u4')], turnos: {rooms: {u4: now - 6e4}, runs: []}, viejos: {}, roomMem: {}, manuales: []};
  assert.deepEqual(SV.pendientes(st, O, now).map(r => r.id), ['u1']); L.ai = async (m, o) => ({text: o.purpose === 'json' ? '{"aviso":{"titulo":"T","cuerpo":"C"}}' : 'Informe\nVEREDICTO: APROBADO', model: 'f'}); console.log = (...a) => dice.push(a.join(' '));
  let t; try { L.log = () => {}; t = await SV.trabaja(st, {now, manda: async (op, b) => { llama.push([op, b]); return {ok: true, msg: 'ok'}; }}); } finally { L.ai = ai; console.log = log; }
  assert.deepEqual(llama.map(x => x[0]), ['guarda', 'haz', 'guarda']); assert.equal(JSON.parse(llama[0][1].s).rooms.u1, now); assert.equal(llama[1][1].tipo, 'aviso'); assert.equal(t.runs[0].events.slice(-1)[0].type, 'salida'); assert.equal(t.runs[0].outcome, 'informe'); assert.ok(!/PRIVADA|SECRETO|Informe/.test(dice.join('\n')), dice.join('\n')); assert.deepEqual(SV.pendientes(Object.assign({}, st, {turnos: t}), O, now + 30 * 6e4), []);
});

/* ── encender ── */
const EC = require('../js/encender.js'), sp = {name: 'S', salidas: [], auto: {}}, dic = (j, v) => async m => { if (v) v.push(m); if (j instanceof Error) throw j; return {text: JSON.stringify(j)}; };
test('encender: lee sus datos de verdad y la IA contesta; todo bien = verde', async () => {
  const v = [], r = await EC.revisa({agente: {id: 'a', name: 'Lyra', prompt: 'Lee el precio de Bitcoin y dime cómo va', tools: ['market']}, sala: sp, tools: {market: async c => ({text: 'BTC 95,000', summary: c.inputs.coins.join()})}, ai: dic({puede: 'si', falta: [], dice: 'Va en 95,000'}, v)});
  assert.equal(r.st, 'ok'); assert.equal(r.dice, 'Va en 95,000'); assert.match(v[0][1].content, /BTC 95,000/); assert.deepEqual(r.pasos.map(p => p.st), ['ok', 'ok', 'ok']); assert.equal(r.pasos[1].d, 'BTCUSDT');
});
test('encender: si algo falla dice qué y cómo arreglarlo, sin esperar a que trabaje', async () => {
  const T1 = {market: async () => { throw new Error('No se pudieron leer las velas'); }, novahub: async () => { throw new Error('Nova Hub no está conectado: conéctalo'); }, web: async () => ({text: 'x', summary: 's'})}, rev = (a, j, s, f) => EC.revisa({agente: Object.assign({id: 'a', name: 'A'}, a), sala: Object.assign({}, sp, s), tools: T1, ai: dic(j), falta: f}), si = {puede: 'si', falta: [], dice: 'd'};
  let r = await rev({prompt: 'Lee mis notas y resúmelas', tools: ['novahub']}, si); assert.equal(r.st, 'mal', 'su única fuente no contesta'); assert.equal(r.pasos[1].m, 'Nova Hub no está conectado'); assert.equal(r.pasos[1].ir, '#/memoria');
  r = await rev({prompt: 'Lee todo y resúmelo', tools: ['market', 'web']}, si); assert.equal(r.st, 'ojo'); assert.equal((await rev({prompt: 'corto'}, si)).st, 'mal');
  r = await rev({prompt: 'Escribe un resumen y publícalo en X'}, si); assert.equal(r.st, 'ojo'); assert.deepEqual(r.pasos.find(p => p.salida).salida, {tipo: 'redes'}); r = await rev({prompt: 'Escribe un resumen y publícalo en X'}, si, {salidas: [{tipo: 'redes'}]}, () => ''); assert.equal(r.st, 'ok'); r = await rev({prompt: 'Escribe un resumen y publícalo en X'}, si, {salidas: [{tipo: 'redes'}]}, () => ['Falta conectar X', '#/n']); assert.equal(r.pasos.find(p => p.m).m, 'Falta conectar X');
  r = await rev({prompt: 'Contesta el WhatsApp de mis clientes'}, {puede: 'no', falta: ['No puede entrar a WhatsApp'], dice: ''}); assert.equal(r.st, 'mal'); assert.match(JSON.stringify(r.pasos), /Sofi/);
  r = await rev({prompt: 'Haz un resumen de lo que te digan'}, new Error('sin cupo')); assert.equal(r.st, 'mal'); assert.equal(r.ia, false); assert.match(r.pasos[1].m, /No es culpa de tu agente/);
});
test('encender: «nunca hagas X» no cuenta como pedirlo, y al cambiar sus instrucciones la luz se apaga', () => {
  assert.equal(EC.imposibles('Nunca publiques en Instagram').length, 0); assert.equal(EC.imposibles('Publica en Instagram').length, 1); assert.equal(EC.imposibles('Dime si conviene comprar').length, 0); const a = {prompt: 'uno', tools: ['web']}; a.luz = {st: 'ok', f: EC.firma(a)}; assert.equal(EC.luz(a), 'ok'); a.prompt = 'dos'; assert.equal(EC.luz(a), '');
});
test('publicar sin preguntarle solo si lo pide con todas sus letras', () => {
  const m = t => O.interpreta(t).salidas.find(s => s.tipo === 'redes').modo; assert.equal(m('Publícalo en X solo si es importante'), undefined); assert.equal(m('Crea la sala automáticamente y sube un post a X'), undefined); assert.equal(m('Publícalo en X sin preguntarme'), 'solo'); assert.equal(m('Publica en X automáticamente'), 'solo');
});

/* ── que una sala se cree sola y sin avisos de más ── */
test('briefing diario: se completan solas las fuentes, los temas y la ciudad que pidió', () => {
  const p = 'Un briefing diario con mi clima, noticias de IA y eventos locales', A = [{name: 'Orion', role: 'Noticias', prompt: 'Junta las noticias', tools: ['web', 'paginas']}, {name: 'Nova', role: 'Clima', prompt: 'Da el clima', tools: []}, {name: 'Sirius', role: 'Jefe', prompt: 'Revisa todo', tools: ['sala']}];
  assert.deepEqual(O.pideLeer(p), ['clima', 'eventos', 'web']); assert.deepEqual(O.completa(A, p).sort(), ['clima', 'eventos']);
  assert.deepEqual(A[0].tools.includes('paginas'), false, 'sin enlaces no hay páginas que leer'); assert.deepEqual(A[0].cfg.temas, ['inteligencia artificial']); assert.ok(A[1].tools.includes('clima')); assert.equal(A[1].cfg.ciudad, 'Orizaba'); assert.deepEqual(A[2].tools, [], 'sin sala elegida no hay nada que leer'); assert.deepEqual(O.completa(A, p), [], 'la segunda vez no agrega nada');
  assert.deepEqual(O.temas('noticias de IA a nivel nacional e internacional'), ['inteligencia artificial', 'inteligencia artificial en México']); assert.deepEqual(O.pideLeer('Dime el clima, sin noticias de cripto'), ['clima']); assert.deepEqual(O.temas('sin noticias'), []); assert.equal(O.ciudadDe('el clima de Xalapa'), 'Xalapa'); assert.deepEqual(O.pideLeer('Resumen Diario IA y Local. Clima, IA y eventos cada mañana'), ['clima', 'eventos']); assert.ok(O.pideLeer('Recuérdame mis eventos de la semana').includes('agenda'));
  const r = R.normalizeCustom({id: 'x', name: 'n', agents: A}); assert.deepEqual(r.agents[0].cfg.temas, ['inteligencia artificial'], 'se guarda');
});
test('internet: cada tema tiene su búsqueda, y un tema sin novedades no es una falla', async () => {
  const pide = [], real = global.SalaServidor; global.SalaServidor = {pide: async (op, b) => { pide.push([op, b.temas]); return {temas: b.temas.map(tema => ({tema, items: /nada/.test(tema) ? [] : [{title: 'Nota de ' + tema, date: Date.now() - H, source: 'Diario'}]}))}; }}; const f = global.fetch; global.fetch = async () => { throw new Error('x'); };
  try { const w = await T.fuentes.web({inputs: {goal: 'resumen'}, room: {auto: {goal: 'resumen'}}}, {cfg: {temas: ['ia', 'nada']}}); assert.deepEqual(pide[0], ['noticias', ['ia', 'nada']]); assert.match(w.text, /TEMA «ia»:\n- Nota de ia \(Diario\)[\s\S]*TEMA «nada»:\nHoy no hay noticias nuevas/); const e = await T.fuentes.eventos({inputs: {}}, {cfg: {ciudad: 'Orizaba'}}); assert.match(e.text, /EVENTOS:[\s\S]*Orizaba/); } finally { global.SalaServidor = real; global.fetch = f; }
});
test('servidor: junta Google y Bing sin repetir, y si uno no contesta sirve el otro', async () => {
  const S = await W(), it = (t, s, d) => `<item><title>${t}</title><link>https://a</link><pubDate>Sat, 02 Jan 2027 08:00:00 GMT</pubDate><source url="u">${s}</source><description>${d}</description></item>`, g = it('Sale un modelo nuevo - El País', 'El País', '&lt;a&gt;x&lt;/a&gt;'), b = it('Sale un modelo nuevo', 'Bing', 'd') + it('Otra &amp; más', 'B', 'detalle');
  let r = await S.noticias(['ia', 'ia', ''], async u => new Response(/google/.test(u) ? g : b)); assert.equal(r.length, 1); assert.deepEqual(r[0].items.map(i => i.title), ['Sale un modelo nuevo', 'Otra & más']); assert.equal(r[0].items[1].d, 'detalle');
  r = await S.noticias(['ia'], async u => { if (/google/.test(u)) throw new Error('no'); return new Response(b); }); assert.equal(r[0].items.length, 2);
});
test('encender: que falte un dato o no poder comprobarlo no es una falla; lo imposible y lo suyo sí', () => {
  for (const m of ['No hay noticias de IA a nivel nacional e internacional; no se proporcionaron fuentes de IA', 'Faltan datos de eventos locales y avances recientes en IA; no se incluyeron en la información recibida', 'No puede verificar datos externos de clima o noticias en tiempo real, solo lo que le pasen.', 'No puede guardar en Nova Hub']) assert.equal(EC.deVerdad(m), false, m);
  for (const m of ['No puede enviar la información por correo', 'No puede leer los movimientos de tu banco', 'No puede comprar boletos de los eventos', 'No puede manejar un dron']) assert.equal(EC.deVerdad(m), true, m);
});
test('encender a un equipo: se corrige solo, usa lo que leyeron los demás y solo deja lo que te toca', async () => {
  const a = {id: 'a', name: 'Orion', prompt: 'Lee las noticias, mándalas por correo electrónico y resúmelas', tools: ['web']}, j = {id: 'j', name: 'Sirius', prompt: 'Revisa todo y entrega el resumen final'}, sala = {name: 'S', salidas: [{tipo: 'aviso'}, {tipo: 'novahub'}], auto: {}, agents: [a, j]}, leido = [], vio = []; let fallas = 1;
  const pon = x => EC.arranca({agente: x, sala, pedido: 'resumen de noticias', leido, espera: async () => {}, tools: {web: async () => { if (fallas-- > 0) throw new Error('HTTP 503'); return {text: 'Nota uno', summary: '1'}; }}, falta: () => '', ajusta: async (y, m) => { y.prompt = 'Lee las noticias y resúmelas'; vio.push(m); return true; }, ai: async m => { vio.push(m[1].content); return {text: '{"puede":"parte","falta":["No puede verificar los datos externos"],"dice":"ok"}'}; }});
  const r = await pon(a); assert.equal(r.st, 'ok'); assert.ok(vio.some(x => /No manda correos/.test(x) && x.length < 120)); assert.doesNotMatch(a.prompt, /correo/); const r2 = await pon(j); assert.equal(r2.st, 'ok'); assert.match(vio.at(-1), /LO QUE LEYERON SUS COMPAÑEROS:[\s\S]*Nota uno/);
  const t = EC.pasos({sala, resultados: [r, r2], falta: k => k === 'aviso' ? ['Activa los avisos en tu celular', '#/n'] : ['Inicia sesión para usarlo', ''], pedido: 'Mándame un correo con las noticias'}); assert.deepEqual(t.pasos.map(p => p.hace), ['push', 'login']); assert.match(t.no[0].m, /No manda correos/);
});
test('una sala tuya siempre entrega: si el jefe no queda conforme, da lo que hay y nada público sale', async () => {
  const room = R.normalizeCustom({id: 'u', name: 'S', maxRounds: 2, agents: [{id: 'a', name: 'A', prompt: 'p', tools: ['clima']}, {id: 'b', name: 'B', prompt: 'p', back: 'a'}]}), vio = [], c = await E.runRoom(room, {goal: 'x'}, {tools: {clima: async () => ({text: 'hoy 20 grados'})}, ai: async m => { vio.push(m); return {text: m.length > 2 ? 'Buenos días, hoy 20 grados y ya.' : 'Falta algo\nVEREDICTO: CAMBIOS', model: 'f'}; }}, {});
  assert.equal(c.outcome, 'informe'); assert.equal(c.sinAprobar, true); assert.match(c.report, /^Buenos días/); assert.match(vio[1][1].content, /AHORA ES[\s\S]*DATOS REALES QUE LEYÓ EL EQUIPO[\s\S]*20 grados/, 'el jefe revisa contra los datos');
  const van = []; await EN.entrega({room: sala([{tipo: 'redes'}, {tipo: 'novahub'}]), run: {id: 'r', sinAprobar: true}, texto: c.report, ai: async () => ({text: '{"redes":{"x":"a","dc":"b"}}'}), manda: async a => { van.push(a.tipo); return {ok: true}; }}); assert.deepEqual(van, ['novahub']);
});
test('al diseñarla: el horario que escribiste manda y no agrega entregas que no pediste', async () => {
  global.SalaAI = {nova: async (m, o) => ({text: o.json ? JSON.stringify({name: 'T', agents: [{name: 'A', role: 'Busca', prompt: 'x', tools: ['web', 'novahub']}, {name: 'B', role: 'Jefe', prompt: 'y'}], salidas: [{tipo: 'pendientes'}, {tipo: 'novahub'}], auto: {on: true, goal: 'g', modo: 'cada', everyHours: 12}}) : 'Eres un agente que hace su parte con los datos que la app le da y la entrega clara.'})}; global.SalaRooms = R; global.SalaOpciones = O; require('../js/arqui.js'); const dis = async t => (await global.SalaArqui.disena(t, null, {})).d;
  let d = await dis('Cada lunes dime qué tendencias hay de tatuajes japoneses'); assert.deepEqual([d.auto.modo, d.auto.dias, d.auto.goal], ['horas', [1], 'g']); assert.deepEqual(d.salidas.map(s => s.tipo), ['aviso']); assert.deepEqual(d.agents[0].tools, ['web']); assert.deepEqual(d.agents[0].cfg.temas, ['tatuajes japoneses']);
  d = await dis('Revisa el clima de Xalapa y avísame si va a llover, cada 12 horas'); assert.deepEqual([d.auto.modo, d.auto.everyHours], ['cada', 12]); assert.deepEqual([d.salidas[0].cuando, d.salidas[0].criterio.slice(0, 11)], ['importante', 'va a llover']);
  const v = {id: 'u', name: 'V', agents: [{id: 'a', name: 'A', prompt: 'lee', tools: []}, {id: 'b', name: 'B', prompt: 'y'}], salidas: [{tipo: 'redes', modo: 'solo'}], auto: {on: true, goal: 'clima', modo: 'horas', horas: ['07:00']}}, r = await global.SalaArqui.disena('V. clima', null, {}, v); assert.equal(r.d.salidas[0].modo, 'solo', 'arreglar una sala no cambia lo que ya elegiste'); assert.deepEqual(r.d.auto.horas, ['07:00']); assert.deepEqual(r.d.agents[0].tools, ['clima']); assert.equal(r.d.agents[0].prompt, 'lee');
});

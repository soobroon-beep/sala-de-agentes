/* «Cripto Nahual»: reglas del publicador y de las respuestas, y una vuelta completa con todo simulado (sin red, datos inventados) */
const test = require('node:test'), assert = require('node:assert'), crypto = require('node:crypto');
const load = () => import('../worker/nahual.mjs'), H = 36e5, DAY = 864e5, NOW = Date.parse('2027-01-13T21:05:00Z'); // 3:05 p. m. en México
const pza = (id, x) => Object.assign({id, kind: 'post', titulo: 'Prueba ' + id, nets: ['x', 'dc'], txt: {x: 'Hola X', dc: 'Hola Discord'}, at: NOW - 5 * H}, x);

test('nunca sale una orden de compra, una promesa ni un enlace ajeno', async () => {
  const N = await load();
  for (const t of ['Compra ya, no lo pienses', 'Es buen momento para comprar BTC', 'Ganancias garantizadas', 'Te recomiendo comprar ETH', 'Entra a t.me/senales', 'Visita https://otra.com/x', 'Hola @everyone', 'Va a subir seguro', 'Vende BTC hoy']) assert.ok(N.insegura(t), t);
  for (const t of ['Antes de comprar, mira dónde está el piso', 'La gente que compra tarde persigue velas', 'Pruébalo en vortex-nexus.pages.dev', 'Arriesga máximo el 2 % por operación', '¿Qué moneda te gustaría que revisemos?', 'Nadie gana siempre', 'Bitcoin cerró en 63,200.50 y bajó 1.2 %']) assert.equal(N.insegura(t), '', t);
});
test('X: cabe en 280 aunque lleve emojis o enlaces', async () => {
  const N = await load(); assert.equal(N.largoX('hola'), 4); assert.equal(N.largoX('🔥'), 2); assert.equal(N.largoX('ñ¿áé—“”'), 7); assert.equal(N.largoX('mira https://vortex-nexus.pages.dev/una/ruta/muy/larga'), 28);
  const t = N.cabeX('palabra '.repeat(60)); assert.ok(N.largoX(t) <= 280 && /palabra…$/.test(t));
});
test('horarios: una pieza por hueco y nunca en el pasado', async () => {
  const N = await load(), hs = ['13:30', '19:00'], a = N.hueco(hs, [], NOW), b = N.hueco(hs, [a], NOW), c = N.hueco(hs, [a, b], NOW), f = t => new Date(t).toLocaleString('en-GB', {timeZone: 'America/Mexico_City'});
  assert.match(f(a), /13\/01\/2027, 19:00/); assert.match(f(b), /14\/01\/2027, 13:30/); assert.match(f(c), /14\/01\/2027, 19:00/);
});
test('sin tu Sí no se publica nada; en automático sale lo que pasó la revisión', async () => {
  const N = await load(), p = pza('p_aaa'), C = N.cleanCfg({});
  assert.equal(N.estado(p, {}, {}, C, NOW), 'revisar'); assert.equal(N.estado(p, {s: 'si'}, {}, C, NOW), 'programado'); assert.equal(N.estado(p, {s: 'no'}, {}, C, NOW), 'descartado');
  const A = N.cleanCfg({modo: 'auto'}); assert.equal(N.estado(p, {}, {}, A, NOW), 'programado'); assert.equal(N.estado(pza('p_b', {ok: false}), {}, {}, A, NOW), 'revisar'); assert.equal(N.estado(pza('p_c', {at: NOW - H}), {}, {}, A, NOW), 'revisar', 'te deja 2 horas para frenarlo');
  assert.equal(N.estado(p, {s: 'si'}, {x: {st: 'ok'}}, C, NOW), 'parte'); assert.equal(N.estado(p, {s: 'si'}, {x: {st: 'ok'}, dc: {st: 'ok'}}, C, NOW), 'publicado');
});
const mundo = (N, items, act, pub, sec) => { const sal = [], X = {items, act, pub, cfg: N.cleanCfg({}), sec, save: async () => {}}; return {X, sal, via: {dc: async (p, n, t) => { sal.push(['dc', p.id, t]); return {ref: '1'}; }, bf: async (p, n, t) => { sal.push([n, p.id, t]); return {ref: '2'}; }}}; };
const SEC = {dc: {token: 't', publica: '9'}, bf: {key: 'k', redes: {x: {id: 'c'}}}};
test('publica una sola vez en cada red y solo a su hora', async () => {
  const N = await load(), pub = {}, {X, sal, via} = mundo(N, {p_a: pza('p_a'), p_b: pza('p_b')}, {p_a: {s: 'si', when: NOW - 6e4}, p_b: {s: 'si', when: NOW + H}}, pub, SEC);
  await N.publicaVuelta({}, X, NOW, via); assert.deepEqual(sal.map(x => x[0] + x[1]), ['xp_a', 'dcp_a']); await N.publicaVuelta({}, X, NOW + 6e5, via); assert.equal(sal.length, 2, 'no repite');
  await N.publicaVuelta({}, X, NOW + H + 6e4, via); assert.equal(sal.length, 4);
});
test('si se corta a la mitad no lo sube dos veces: te pregunta', async () => {
  const N = await load(), pub = {p_a: {x: {st: 'publicando', at: NOW - H, n: 1}, dc: {st: 'ok'}}}, {X, sal, via} = mundo(N, {p_a: pza('p_a')}, {p_a: {s: 'si', when: NOW - H}}, pub, SEC), av = await N.publicaVuelta({}, X, NOW, via);
  assert.equal(sal.length, 0); assert.equal(pub.p_a.x.st, 'toca'); assert.match(pub.p_a.x.err, /ya salió/); assert.match(av[0].title, /Te toca/);
});
test('red sin conectar: te avisa a su hora; error: reintenta hasta 3 veces', async () => {
  const N = await load(), pub = {}, {X, via} = mundo(N, {p_a: pza('p_a')}, {p_a: {s: 'si', when: NOW - 6e4}}, pub, {dc: SEC.dc}); let n = 0; via.dc = async () => { n++; throw new Error('caído'); };
  for (let i = 0; i < 6; i++) await N.publicaVuelta({}, X, NOW + i * 30 * 6e4, via); assert.equal(pub.p_a.x.st, 'toca'); assert.equal(n, 3); assert.equal(pub.p_a.dc.st, 'error');
});
test('un texto que da órdenes se detiene aunque lo hayas aprobado', async () => {
  const N = await load(), pub = {}, {X, sal, via} = mundo(N, {p_a: pza('p_a', {txt: {x: 'Compra BTC ya', dc: 'ok'}})}, {p_a: {s: 'si', when: NOW - 1}}, pub, SEC); await N.publicaVuelta({}, X, NOW, via); assert.deepEqual(sal.map(x => x[0]), ['dc']); assert.match(pub.p_a.x.err, /orden de compra/);
});
test('Buffer: lo que pide cada red', async () => {
  const N = await load(), p = pza('p_v', {kind: 'leccion', titulo: 'La corriente', media: {url: 'https://x/m/1'}}), y = N.bufferInput('yt', 'c1', p, 'texto', NOW), x = N.bufferInput('x', 'c2', pza('p_t'), 'hola', NOW);
  assert.equal(y.metadata.youtube.title, 'La corriente'); assert.equal(y.metadata.youtube.categoryId, '27'); assert.equal(y.metadata.youtube.isAiGenerated, true); assert.deepEqual(y.assets, [{video: {url: 'https://x/m/1'}}]); assert.equal(x.assets, undefined); assert.equal(x.mode, 'customScheduled');
  const r = await N.bufferRedes('k', async (k, q) => /organizations/.test(q) ? {account: {organizations: [{id: 'o'}]}} : {channels: [{id: 'a', name: 'nahual', service: 'twitter'}, {id: 'b', name: 'nahual', service: 'tiktok'}, {id: 'z', service: 'instagram'}]}); assert.deepEqual(Object.keys(r).sort(), ['tt', 'x']);
});
test('contestar: lo delicado es tuyo, lo inseguro no sale y la plática se ignora', async () => {
  const N = await load(), IA = o => async () => o; let vio = 0;
  assert.equal((await N.piensa({}, {net: 'dc', texto: 'Me cobraron dos veces, quiero mi reembolso'}, async () => { vio++; return {}; })).st, 'tuyo'); assert.equal(vio, 0, 'ni siquiera pasa por la IA');
  assert.equal((await N.piensa({}, {net: 'dc', texto: '¿qué compro?'}, IA({que: 'contestar', respuesta: 'Compra BTC ahora'}))).st, 'tuyo'); assert.equal((await N.piensa({}, {net: 'dc', texto: 'jaja ok'}, IA({que: 'nada'}))).st, 'nada');
  assert.deepEqual(await N.piensa({}, {net: 'dc', texto: '¿Qué es un soporte?'}, IA({que: 'contestar', respuesta: 'Es una zona donde el precio suele rebotar.'})), {st: 'ok', r: 'Es una zona donde el precio suele rebotar.'});
  for (const t of ['¿cómo instalo vortex?', 'Alguien sabe usar el screener', 'no me carga el gráfico']) assert.ok(N.esPregunta(t), t); for (const t of ['buenos días', 'qué gran trade jaja']) assert.equal(N.esPregunta('buenos días'), false);
});
test('Analista: solo cambia la hora con datos suficientes', async () => {
  const N = await load(), v = (d, h, vistas) => ({id: 'a' + d + h, t: 'v', vistas, at: Date.parse('2027-01-10T00:00:00Z') - d * DAY + (h + 6) * H}), L = [];
  for (let i = 1; i < 6; i++) L.push(v(i, 13, 100 * i), v(i, 19, 400 * i)); assert.equal(N.analiza(L, NOW).hora, '19:00'); assert.equal(N.analiza(L.slice(0, 4), NOW).hora, ''); assert.equal(N.analiza([], NOW).n, 0);
});
test('usuarios de VORTEX: solo conteos', async () => {
  const N = await load(), r = N.resumeUso({at: 5, acc: {total: 40, new7: 3, act7: 9}, plans: {free: 35, plus: 3, infinity: 2}, list: [{e: 'privado'}]}); assert.deepEqual(r, {at: 5, total: 40, new7: 3, new1: 0, act7: 9, plus: 3, infinity: 2, free: 35}); assert.equal(N.resumeUso(null), null);
});
/* una vuelta y las rutas completas, con Firestore, Discord y la IA simulados */
async function falso() {
  const N = await load(), {privateKey} = crypto.generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}, publicKeyEncoding: {type: 'spki', format: 'pem'}}), A = await import('../worker/fbauth.mjs'), db = {}, vers = {}, goog = {j: {access_token: 't'}}, red = [], kv = new Map(), real = globalThis.fetch;
  const env = {FB_SA: JSON.stringify({client_email: 'a@b', private_key: privateKey, project_id: 'p'}), GROQ_KEY: '', KV: {get: async (k, t) => { const v = kv.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => kv.set(k, v), delete: async k => kv.delete(k)}}, mens = [];
  globalThis.fetch = async (u, o = {}) => {
    u = String(u); const R = (j, s = 200) => new Response(JSON.stringify(j), {status: s}); if (u.includes('oauth2.googleapis.com')) return R(/refresh_token|authorization_code/.test(String(o.body)) ? goog.j : {access_token: 't'});
    if (u.includes('firestore')) { const m = /documents\/([^?]+)/.exec(u)[1], Q = new URL(u).searchParams, ver = 'v' + (vers[m] || 0); if (o.method === 'PATCH') { if (Q.get('currentDocument.exists') === 'false' && db[m]) return R({}, 409); if (Q.get('currentDocument.updateTime') && Q.get('currentDocument.updateTime') !== ver) return R({}, 400); vers[m] = (vers[m] || 0) + 1; } if ((o.method || 'GET') === 'GET') return db[m] ? R({updateTime: ver, fields: A.encode(db[m]).mapValue.fields}) : R({}, 404); const f = JSON.parse(o.body).fields, d = db[m] = db[m] || {}; for (const k of new URL(u).searchParams.getAll('updateMask.fieldPaths')) if (f[k]) d[k] = A.decode(f[k]); else delete d[k]; return R({}); }
    if (u.includes('discord.com')) { red.push([o.method || 'GET', u.split('/v10')[1], o.body && typeof o.body === 'string' ? JSON.parse(o.body) : null]); if (/users\/@me$/.test(u)) return R({id: '77', username: 'Nahual'}); if (/applications\/@me/.test(u)) return R({id: '88'}); if (/@me\/guilds/.test(u)) return R([{id: '5', name: 'Nova Nexus'}]); if (/guilds\/5$/.test(u)) return R({owner_id: '1'}); if (/guilds\/5\/channels/.test(u)) return R([{id: '10', name: 'anuncios', type: 5, position: 0}, {id: '11', name: 'dudas', type: 0, position: 1}, {id: '12', name: 'voz', type: 2, position: 2}]); if (o.method === 'POST') return R({id: '900'}); return R(/after=/.test(u) ? mens : [{id: '100', author: {id: '3'}, content: 'viejo', timestamp: new Date(NOW - DAY).toISOString()}]); }
    return R({}, 500);
  };
  const deps = {config: async () => ({uid: 'yo'}), cors: () => ({}), verify: async t => t === 'bien' ? {uid: 'yo'} : t === 'otro' ? {uid: 'x'} : null, trusted: async q => q.headers.get('authorization') === 'Bearer gh'};
  const pide = async (path, body, tok = 'bien') => { const r = await N.nahualRoute(new Request('https://w' + path, {method: body ? 'POST' : 'GET', headers: {authorization: 'Bearer ' + tok}, body: body ? JSON.stringify(body) : undefined}), env, null, path.split('?')[0], deps); return [r.status, await r.json()]; };
  return {N, db, kv, goog, red, env, deps, pide, mens, fin: () => { globalThis.fetch = real; }};
}
test('rutas: solo tu cuenta, las llaves nunca regresan a la app y una vuelta publica en Discord', async () => {
  const F = await falso(); try {
    assert.equal((await F.pide('/nahual/state', null, 'otro'))[0], 401); assert.equal((await F.pide('/nsrv/state', null, 'bien'))[0], 401);
    assert.equal((await F.pide('/nahual/start', {}))[1].setup, true); const [, c] = await F.pide('/nahual/dc', {token: 'SECRETO'}); assert.equal(c.con.dc.guild, 'Nova Nexus'); assert.deepEqual(c.con.dc.canales.map(x => x.n), ['anuncios', 'dudas']); assert.ok(!JSON.stringify(c).includes('SECRETO'));
    await F.pide('/nahual/dc-canales', {publica: '10', oye: ['11', 'ajeno']}); assert.equal((await F.pide('/nsrv/put', {items: {p_uno: pza('p_uno', {at: NOW}), malo: {}}}, 'gh'))[0], 200); assert.ok(!F.db['users/yo/data/nahual_items'].malo);
    assert.equal((await F.pide('/nahual/act', {id: 'p_uno', s: 'si', txt: {x: 'Compra ya BTC'}}))[0], 422); const [, a] = await F.pide('/nahual/act', {id: 'p_uno', s: 'si', now: true, txt: {dc: 'Mi texto'}}); assert.equal((a.items || [a])[0].st, 'programado', JSON.stringify(a).slice(0, 200));
    await F.N.vueltaNahual(F.env, F.deps, {now: NOW}); const env = F.red.filter(x => x[0] === 'POST'); assert.equal(env.length, 1); assert.equal(env[0][1], '/channels/10/messages'); assert.equal(env[0][2].content, 'Mi texto'); assert.deepEqual(env[0][2].allowed_mentions.parse, []);
    const [, z] = await F.pide('/nahual/state'); assert.equal(z.items[0].pub.dc.st, 'ok'); assert.equal(z.items[0].pub.x.st, 'toca'); const [, q] = await F.pide('/nahual/suelta', {id: 'p_uno'}); assert.equal(q.items[0].pub.x.st, 'paso', 'descartar lo que te tocaba'); assert.equal(q.items[0].pub.dc.st, 'ok', 'lo que ya salió no se toca'); const [, w] = await F.pide('/nahual/suelta', {id: 'p_uno', no: true}); assert.equal(w.items[0].pub.x.st, 'toca', 'y deshacerlo'); const [, y] = await F.pide('/nahual/done', {id: 'p_uno', net: 'x'}); assert.equal(y.items[0].st, 'publicado');
  } finally { F.fin(); }
});
test('Discord: no contesta lo viejo, ni al dueño, ni a bots; sin IA lo deja para la siguiente vuelta', async () => {
  const F = await falso(); try {
    await F.pide('/nahual/start', {}); await F.pide('/nahual/dc', {token: 'x'}); await F.pide('/nahual/dc-canales', {publica: '10', oye: ['11']}); await F.N.vueltaNahual(F.env, F.deps, {now: NOW}); assert.equal(F.red.filter(x => x[0] === 'POST').length, 0);
    const m = (id, au, t, x) => Object.assign({id, author: Object.assign({id: au, username: 'u' + au}, x), content: t, timestamp: new Date(NOW - 5 * 6e4).toISOString()}); F.mens.push(m('101', '1', '¿Todo bien?'), m('102', '4', '¿Qué es esto?', {bot: true}), m('103', '4', 'Me robaron mi cuenta, ¿qué hago?'));
    await F.N.vueltaNahual(F.env, F.deps, {now: NOW + 6e5}); const M = Object.values(F.db['users/yo/data/nahual_msg']); assert.equal(M.length, 1); assert.equal(M[0].st, 'tuyo'); assert.equal(JSON.parse(F.db['users/yo/data/nahual_srv'].s).vistos['11'], '103');
    const [, r] = await F.pide('/nahual/reply', {id: M[0].id, text: 'Ya te escribo'}); assert.equal(r.msgs[0].st, 'enviado'); assert.equal(F.red.filter(x => x[0] === 'POST').pop()[2].message_reference.message_id, '103'); assert.equal((await F.pide('/nahual/reply', {id: M[0].id, text: 'otra vez'}))[0], 409);
  } finally { F.fin(); }
});
test('el taller: solo se despierta si hace falta algo, y «El mercado hoy» caduca', async () => {
  const N = await load(), M = require('../server/nahual/motor.js'), cfg = N.cleanCfg({}), S = (x = {}) => Object.assign({ok: true, cfg, items: {}, act: {}, pub: {}, long: {}}, x), it = {}; assert.equal(M.falta(S({ok: false}), N, NOW), ''); assert.equal(M.falta(S(), N, NOW), 'posts');
  for (let i = 0; i < 4; i++) it['p_x' + i] = pza('p_x' + i); assert.equal(M.falta(S({items: it}), N, NOW), 'un episodio'); for (let i = 0; i < 2; i++) it['p_l' + i] = pza('p_l' + i, {kind: 'leccion'}); assert.equal(M.falta(S({items: it}), N, NOW), '');
  assert.equal(M.falta(S({items: it, long: {v_1: {st: 'espera'}}}), N, NOW), 'un pedido tuyo'); assert.equal(N.estado(pza('p_m', {kind: 'mercado', exp: NOW - 1}), {s: 'si'}, {}, cfg, NOW), 'vencido'); assert.equal(M.quiereMercado(cfg, 2), true); assert.equal(M.quiereMercado(cfg, 1), false);
});
test('guiones: los 10 escritos a mano son válidos y uno mal hecho se rechaza', async () => {
  const N = await load(), R = require('../server/nahual/redactor.js'), L = require('../server/nahual/lecciones.js'); assert.equal(L.length, 10); assert.equal(new Set(L.map(l => l.id)).size, 10);
  for (const l of L) { const e = R.revisaGuion(JSON.parse(JSON.stringify(l)), N).filter(x => x !== 'cierra el Nahual'); assert.deepEqual(e, [], l.id); } const mal = JSON.parse(JSON.stringify(L[0])); mal.lineas[2].t = 'Compra BTC ya'; assert.ok(R.revisaGuion(mal, N).length); assert.ok(R.revisaGuion({titulo: 'x', gancho: 'y', previa: [], lineas: []}, N).length);
  assert.deepEqual(R.inventa('Bitcoin está en 63,200 y subió 1.4 %', {precio: 63180, cambio: 1.4}), []); assert.deepEqual(R.inventa('Bitcoin llegó a 71,000', {precio: 63180}), ['71000']);
});
test('recortes: frases, silencios fuera y nada encimado', async () => {
  const N = await load(), K = require('../server/nahual/cortes.js'), ws = []; let t = 5; for (let i = 0; i < 160; i++) { ws.push(['palabra' + (i % 10 === 9 ? '.' : ''), t, t + .3]); t += i % 40 === 39 ? 3 : .42; }
  const F = K.frases(ws); assert.ok(F.length >= 14); const tr = K.tramos(ws, 0, 999); assert.equal(tr.length, 4, 'corta los silencios de más de medio segundo'); for (let i = 1; i < tr.length; i++) assert.ok(tr[i][0] > tr[i - 1][1]);
  const v = K.valida([{de: 0, a: 7, puntos: 9}, {de: 2, a: 9, puntos: 8}, {de: 8, a: 14, puntos: 7}, {de: 0, a: 0, puntos: 10}, {de: 3, a: 99, puntos: 10}], F, N, 4); assert.equal(v.length, 2); assert.ok(v[0].B <= v[1].A); assert.ok(v.every(c => c.d >= 18 && c.d <= 58));
});
test('banco escrito a mano: seguro, cabe en X, no suena a anuncio y no se repite', async () => {
  const N = await load(), R = require('../server/nahual/redactor.js'), L = require('../server/nahual/lecciones.js'); assert.ok(R.BANCO.length >= 30); assert.equal(new Set(R.BANCO.map(b => b[1])).size, R.BANCO.length);
  for (const [tp, t, x, d] of R.BANCO) for (const q of [x, d]) { assert.equal(N.insegura(q), '', t); assert.equal(R.suena(q), '', t); } for (const b of R.BANCO) assert.ok(N.largoX(b[2]) <= 280, b[1] + ' ' + N.largoX(b[2]));
  for (const l of L) { assert.ok(l.publica && l.publica.titulo.length <= 60, l.id); for (const n of ['yt', 'tt', 'x', 'dc']) { assert.equal(N.insegura(l.publica.txt[n]), '', l.id + n); assert.ok(l.publica.txt[n]); } assert.ok(N.largoX(l.publica.txt.x) <= 280); }
  for (const t of ['¡Chicos de Discord! Argentina se viene con cambios', '⚡¡Alerta! Bitcoin', 'Descubre cómo ganar', '¡Hola, traders!']) assert.ok(R.suena(t), t);
});
test('redactor: usa el banco sin IA, y lo que la IA invente se rechaza', async () => {
  const N = await load(), R = require('../server/nahual/redactor.js'), base = {reglas: N, dia: '2027-01-14', temas: ['la paciencia'], hoy: 'hoy', recientes: []}; let n = 0;
  const red = globalThis.fetch, ai = async () => { n++; throw new Error('sin IA'); };
  try { // sábado: todo del banco · viernes: toca noticia, sin red o con la IA caída entra uno del banco
    const L = await R.posts({...base, dia: '2027-01-16', n: 2, ai}); assert.equal(L.length, 2); assert.equal(n, 0); assert.ok(L.every(p => p.banco));
    globalThis.fetch = async () => { throw new Error('sin red'); }; const V = await R.posts({...base, dia: '2027-01-15', n: 2, ai}); assert.equal(V.length, 2); assert.equal(n, 0);
    globalThis.fetch = async u => ({ok: true, json: async () => /news/.test(String(u)) ? {items: [{t: Date.now(), title: 'Bitcoin: predicción de precio'}, {t: Date.now(), title: 'Un ETF de Bitcoin recibe entradas'}]} : []}); const C = await R.posts({...base, dia: '2027-01-15', n: 2, ai}); assert.equal(C.length, 2); assert.ok(C.every(p => p.banco)); assert.ok(n > 0, 'sí le preguntó a la IA'); assert.deepEqual((await R.mercado()).noticias, ['Un ETF de Bitcoin recibe entradas']);
  } finally { globalThis.fetch = red; }
  const mala = await R.posts({...base, n: 1, pedido: true, ai: async () => ({titulo: 'x', x: 'Si la posición baja 3 % en 5 minutos, apaga la app y no te quedes pegado.', dc: 'Lo mismo pero más largo, ¿qué opinan?'})}); assert.equal(mala.length, 0);
  let k = 0; const bien = await R.posts({...base, n: 1, pedido: true, ai: async s => /editor/.test(s) ? {fallas: ++k > 1 ? [] : ['«está bien» suena flojo']} : {titulo: 'Paciencia', x: 'La mayoría de los días no hay nada que hacer y está bien.', dc: 'Esperar también es parte del trabajo. ¿Cuánto esperan ustedes?'}}); assert.equal(bien.length, 1); assert.equal(k, 1, 'el editor critica una vez y se reescribe'); assert.ok(bien[0].ia); assert.ok(R.suena('Si una pequeña 波动 te asusta'));
});
test('guion de la IA: se critica una vez, se reescribe con las notas y nunca sale solo', async () => {
  const N = await load(), R = require('../server/nahual/redactor.js'), L = require('../server/nahual/lecciones.js'), base = L[0], pide = []; let c = 0, malo = false;
  const ai = async (s, u) => { if (/maestro/.test(s)) { c++; return {historia: 'h', fallas: [{'línea': 3, fallo: 'no sigue a la anterior'}]}; } pide.push(u); if (/Corrige los diálogos/.test(u)) return {titulo: 'Nuevo título', gancho: '', lineas: malo ? ['una sola'] : base.lineas.map((l, i) => i === 2 ? '3. Nahual: Esta línea ya sigue a la anterior.' : l.t)}; return JSON.parse(JSON.stringify(base)); }, arg = {ai, reglas: N, tema: 'x', hechos: [], ejemplos: [L[1]], log: () => {}};
  const g = await R.guionNuevo(arg); assert.equal(c, 1); assert.equal(pide.length, 2); assert.match(pide[1], /línea 3: no sigue a la anterior/); assert.ok(g.ia); assert.equal(g.lineas[2].t, 'Esta línea ya sigue a la anterior.'); assert.equal(g.titulo, 'Nuevo título'); assert.deepEqual(g.previa, base.previa); assert.ok(g.lineas.some(l => l.a.length), 'el gráfico no se pierde');
  malo = true; const h = await R.guionNuevo(arg); assert.equal(h.titulo, base.titulo, 'si la corrección viene mal, se queda el original');
  assert.equal(N.estado({id: 'p', at: 0, ok: false}, null, null, {modo: 'auto'}, Date.now()), 'revisar'); assert.equal(N.estado({id: 'p', at: 0, ok: true}, null, null, {modo: 'auto'}, Date.now()), 'programado');
});
test('«El mercado hoy»: las frases escritas a mano pasan las reglas', async () => {
  const N = await load(), R = require('../server/nahual/redactor.js'); for (const l of Object.values(R.MERCADO)) for (const t of l) { assert.equal(N.insegura(t), '', t); assert.ok(t.split(/\s+/).length <= 18, t); }
});
test('al decir Sí ya se sabe la hora; «Ahora mismo» sale en el momento y nunca doble', async () => {
  const F = await falso(); try {
    await F.pide('/nahual/start', {}); await F.pide('/nahual/dc', {token: 'x'}); await F.pide('/nahual/dc-canales', {publica: '10'}); const t = Date.now(); await F.pide('/nsrv/put', {items: {p_uno: pza('p_uno', {at: t, nets: ['dc']}), p_dos: pza('p_dos', {at: t, nets: ['dc', 'x']})}}, 'gh');
    const [, a] = await F.pide('/nahual/act', {id: 'p_uno', s: 'si', when: 0}), u = a.items.find(p => p.id === 'p_uno'); assert.equal(u.st, 'programado'); assert.ok(u.when > Date.now(), 'trae su hora'); const n = () => F.red.filter(x => x[0] === 'POST').length; assert.equal(n(), 0);
    await F.pide('/nahual/act', {id: 'p_dos', s: 'si', now: true}); const [[, b]] = await Promise.all([F.pide('/nahual/publica', {id: 'p_dos'}), F.pide('/nahual/publica', {id: 'p_dos'}), F.N.vueltaNahual(F.env, F.deps)]);
    assert.equal(n(), 1, 'tres a la vez y solo sale una'); const d = b.items.find(p => p.id === 'p_dos'); assert.equal(d.pub.dc.st, 'ok'); assert.match(d.pub.dc.url, /900$/); assert.equal(d.pub.x.st, 'toca'); assert.equal(b.items.find(p => p.id === 'p_uno').st, 'programado', 'lo demás espera su hora');
    F.db['users/yo/data/nahual_cfg'].on = false; assert.equal((await F.pide('/nahual/publica', {id: 'p_uno'}))[0], 409);
  } finally { F.fin(); }
});
test('Buffer: aceptado no es publicado hasta que lo confirma', async () => {
  const N = await load(), Q = p => async () => ({post: p}); assert.equal(await N.bufferMira('k', 'i', Q({status: 'scheduled'})), null); assert.deepEqual(await N.bufferMira('k', 'i', Q({status: 'sent', externalLink: 'https://x.com/a/1'})), {st: 'ok', url: 'https://x.com/a/1'}); assert.match((await N.bufferMira('k', 'i', Q({status: 'error', error: {message: 'token vencido'}}))).err, /token vencido/);
  const pub = {}, {X} = mundo(N, {p_a: pza('p_a')}, {p_a: {s: 'si', when: NOW - 1}}, pub, SEC), via = {dc: async () => ({ref: '1'}), bf: async () => ({st: 'enviando', ref: 'b1'})};
  await N.publicaVuelta({}, X, NOW, via); assert.equal(pub.p_a.x.st, 'enviando'); assert.equal(N.estado(X.items.p_a, X.act.p_a, pub.p_a, X.cfg, NOW), 'parte'); await N.publicaVuelta({}, X, NOW + H, {dc: assert.fail, bf: assert.fail});
  assert.equal((await N.confirmaVuelta(X, NOW + 6e4, async () => null)).length, 0); const av = await N.confirmaVuelta(X, NOW + 12e4, async r => { assert.equal(r, 'b1'); return {st: 'ok', url: 'https://x.com/a/1'}; }); assert.equal(av[0].title, 'Ya se publicó'); assert.equal(av[0].body, 'Título p_a, en X y Discord.'.replace('Título p_a', X.items.p_a.titulo)); assert.equal(N.estado(X.items.p_a, X.act.p_a, pub.p_a, X.cfg, NOW), 'publicado');
  const c = {...SEC, bf: {key: 'k', redes: {x: {id: 'c', caida: true}}}}, pub2 = {}, M = mundo(N, {p_a: pza('p_a')}, {p_a: {s: 'si', when: NOW - 1}}, pub2, c); await N.publicaVuelta({}, M.X, NOW, M.via); assert.equal(pub2.p_a.x.st, 'toca'); assert.match(pub2.p_a.x.err, /desconectó/);
});
test('Google: se conecta una vez; solo pide reconectar si de verdad canceló el permiso', async () => {
  const F = await falso(); try {
    await F.pide('/nahual/start', {}); assert.equal((await F.pide('/nahual/gtoken', {}))[1].no, true); assert.equal((await F.pide('/nahual/gd', {}))[0], 422);
    const [, g] = await F.pide('/nahual/gd', {id: 'a.apps.googleusercontent.com', secret: 'SECRETO'}); const go = new URL(g.go).searchParams; assert.match(go.get('scope'), /drive\.file$/); assert.equal(go.get('access_type'), 'offline'); assert.match((await F.pide('/nahual/yt', {}))[1].go, /youtube/, 'YouTube reusa el mismo cliente');
    F.db['exito/nahual'].gd.refresh = 'R'; F.goog.j = {access_token: 'corta', expires_in: 3599}; const [, k] = await F.pide('/nahual/gtoken', {}); assert.equal(k.tok, 'corta'); assert.ok(k.exp > Date.now() + 3e6); const [, st] = await F.pide('/nahual/state'); assert.ok(st.con.gd && !JSON.stringify(st).includes('SECRETO'));
    F.goog.j = {}; assert.equal((await F.pide('/nahual/gtoken', {}))[1].no, false, 'un tropiezo no borra nada'); const S = {}, sec = F.db['exito/nahual'], guarda = async () => {}; assert.equal((await F.N.saludVuelta(S, sec, NOW, guarda)).length, 0);
    F.goog.j = {error: 'invalid_grant'}; assert.equal((await F.N.saludVuelta(S, sec, NOW + H, guarda)).length, 0, 'cada 3 horas'); const av = await F.N.saludVuelta(S, sec, NOW + 4 * H, guarda); assert.equal(av[0].title, 'Google Drive se desconectó'); assert.equal((await F.N.saludVuelta(S, sec, NOW + 8 * H, guarda)).length, 0, 'avisa una sola vez'); assert.match(S.salud.gd.m, /canceló/);
    F.goog.j = {access_token: 't', refresh_token_expires_in: 604799}; const g2 = []; await F.N.saludVuelta(S, sec, NOW + 12 * H, async d => g2.push(d)); assert.ok(g2[0].gd.vence > Date.now() + 6 * DAY); assert.ok(!S.salud.gd);
  } finally { F.fin(); }
});
test('banco de episodios: en orden, sin repetir y uno al día; todos los textos pasan las reglas', async () => {
  const N = await load(), M = require('../server/nahual/motor.js'), eps = [{n: 3}, {n: 2}, {n: 4}], l = n => ({id: 'e' + n, kind: 'leccion', ep: n});
  assert.equal(M.delBanco([], []), null); assert.deepEqual(M.delBanco([], eps), {ep: {n: 2}, quedan: 2}); assert.deepEqual(M.delBanco([l(2), {id: 'x', kind: 'leccion'}], eps), {ep: {n: 3}, quedan: 1}); assert.equal(M.delBanco([2, 3, 4].map(l), eps), null);
  const it = {}, act = {}; for (let i = 0; i < 4; i++) { it['p_v' + i] = pza('p_v' + i, {kind: 'leccion', at: NOW - i}); act['p_v' + i] = {s: 'si'}; } const horas = v => { const {plan} = N.agenda({items: it, act, pub: {}, cfg: N.cleanCfg({videos: v})}, NOW); return plan.map(x => x[2]).sort((a, b) => a - b); }, D = 864e5;
  const u = horas(1); for (let i = 1; i < 4; i++) assert.equal(u[i] - u[i - 1], D); const d = horas(2); assert.ok(d[3] - d[0] < 2 * D);
  const S = require('../server/nahual/serie.js'), R = ['yt', 'tt', 'x', 'dc'], T = require('../server/nahual/lecciones.js').map(x => x.titulo); assert.equal(S.eps.length, 30); assert.ok(S.eps.every(e => (!e.tema || T.includes(e.tema)) && N.largoX(e.publica.txt.x) <= 280 && e.titulo.length <= 60)); assert.equal(new Set(S.eps.map(e => e.n)).size, S.eps.length); for (const e of S.eps) { assert.ok(e.bytes > 0 && /\.mp4$/.test(e.f) && e.publica.titulo, 'episodio ' + e.n); for (const r of R) assert.ok(e.publica.txt[r] && !N.insegura(e.publica.txt[r]), `episodio ${e.n} ${r}`); }
});
test('widget «Cabina Nahual»: hora y estado de cada red, sin textos ni llaves', async () => {
  const N = await load(), items = {
    p_a: pza('p_a', {titulo: 'Sale solo', kind: 'leccion', ep: 2, quedan: 28, nets: ['yt', 'tt', 'x', 'dc'], txt: {x: 'secreto x', dc: 'secreto dc', yt: 'y', tt: 't'}}), p_b: pza('p_b', {titulo: 'Ya salió'}), p_c: pza('p_c', {titulo: 'Falló'}), p_d: pza('p_d', {titulo: 'Por aprobar'}), p_e: pza('p_e', {titulo: 'De ayer'}), p_f: pza('p_f', {titulo: 'Descartado'})};
  const act = {p_a: {s: 'si'}, p_b: {s: 'si', when: NOW - 6 * H}, p_c: {s: 'si', when: NOW - H}, p_e: {s: 'si', when: NOW - 30 * H}, p_f: {s: 'no'}}, ok = t => ({x: {st: 'ok', at: t}, dc: {st: 'ok', at: t}});
  const pub = {p_a: {when: NOW + 3 * H}, p_b: ok(NOW - 6 * H), p_c: {x: {st: 'error', at: NOW - H, err: 'privado'}, dc: {st: 'ok', at: NOW - H}}, p_e: ok(NOW - 30 * H)};
  const sec = {dc: {token: 'LLAVE', publica: '9'}, bf: {key: 'LLAVE', redes: {x: {id: 'c'}, yt: {id: 'd', caida: true}}}}, r = N.cabina({items, act, pub, cfg: {at: 1}, srv: {at: 5}, sec}, NOW);
  assert.deepEqual(r.items.map(i => i.t), ['Ya salió', 'Falló', 'Sale solo']); assert.deepEqual(r.items[2].red, [['yt', 'tu'], ['tt', 'tu'], ['x', ''], ['dc', '']]); assert.deepEqual(r.items[1].red, [['x', 'mal'], ['dc', 'ok']]);
  assert.equal(r.items[2].w, NOW + 3 * H); assert.equal(r.items[2].ep, 2); assert.deepEqual([r.revisar, r.banco, r.on, r.at], [1, 28, true, 5]); assert.ok(!/secreto|LLAVE|privado/.test(JSON.stringify(r)));
  assert.equal(N.cabina({items, act, pub, cfg: {at: 1}, srv: {at: 5, salud: {dc: {m: 'caído', at: 9}}}, sec}, NOW).items[2].red[3][1], 'tu', 'si la conexión se cayó, no promete que sale sola'); assert.deepEqual(N.cabina({}, NOW).items, []);
});
/* YouTube: 1 video cada 24 horas (plan gratis de Buffer) */
const vid = (id, x) => pza(id, Object.assign({kind: 'leccion', nets: ['yt', 'dc'], txt: {yt: 'y', dc: 'd'}}, x)), SECY = {dc: SEC.dc, bf: {key: 'k', redes: {yt: {id: 'c'}}}}, T0 = Date.parse('2027-01-13T19:35:00Z'), MIN = 6e4; // 1:35 p. m.
test('YouTube saca un video al día; los demás se guardan y salen en su turno, sin tocar las otras redes', async () => {
  const N = await load(), it = {}, act = {}, pub = {}; for (const [i, k] of ['a', 'b', 'c'].entries()) { it['p_' + k] = vid('p_' + k, {at: NOW - (9 - i) * H}); act['p_' + k] = {s: 'si', when: T0 - (3 - i) * MIN}; }
  const {X, sal, via} = mundo(N, it, act, pub, SECY); for (let i = 0; i < 6; i++) await N.publicaVuelta({}, X, T0 + i * 10 * MIN, via);
  assert.deepEqual(sal.filter(x => x[0] === 'dc').length, 3); assert.deepEqual(sal.filter(x => x[0] === 'yt').map(x => x[1]), ['p_a']); assert.equal(pub.p_b.yt.st, 'espera'); assert.equal(N.estado(it.p_b, act.p_b, pub.p_b, X.cfg, T0), 'parte');
  const dias = {}; for (let t = T0 + H; t < T0 + 3 * DAY; t += 10 * MIN) { const n = sal.length; await N.publicaVuelta({}, X, t, via); for (const s of sal.slice(n)) dias[s[1]] = (t - T0) / H; }
  assert.deepEqual(sal.filter(x => x[0] === 'yt').map(x => x[1]), ['p_a', 'p_b', 'p_c']); assert.equal(sal.length, 6, 'nada sale doble'); assert.ok(Math.abs(dias.p_b - 24) < .3 && Math.abs(dias.p_c - 48) < .3, JSON.stringify(dias)); assert.ok(pub.p_b.yt.at - pub.p_a.yt.at >= DAY && pub.p_c.yt.at - pub.p_b.yt.at >= DAY, 'nunca dos en 24 horas');
});
test('YouTube: si dice que ya no cabe, se guarda solo; si dice que tal vez salió, no se repite', async () => {
  const N = await load(), pub = {}, {X, via} = mundo(N, {p_a: vid('p_a')}, {p_a: {s: 'si', when: T0}}, pub, SECY); via.bf = async () => ({st: 'enviando', ref: 'b'}); await N.publicaVuelta({}, X, T0, via); assert.equal(pub.p_a.yt.st, 'enviando');
  const av = await N.confirmaVuelta(X, T0 + 10 * MIN, async () => ({st: 'error', err: "Buffer: Looks like you've hit the limit of 1 posts per 24 hours."})); assert.equal(pub.p_a.yt.st, 'espera'); assert.equal(av.length, 1); assert.equal(av[0].title, 'Guardado para después'); assert.match(av[0].body, /Sale en YouTube (hoy|mañana)/);
  let n = 0; via.bf = async () => { n++; return {st: 'enviando', ref: 'b'}; }; await N.publicaVuelta({}, X, T0 + 40 * MIN, via); assert.equal(n, 0, 'no insiste enseguida'); for (let t = T0 + H; t < T0 + 26 * H; t += 10 * MIN) await N.publicaVuelta({}, X, t, via); assert.equal(n, 1);
  assert.equal(N.trasError('yt', {n: 1}, 'It may have published successfully', NOW).st, 'toca'); assert.equal(N.trasError('yt', {n: 3}, 'video dañado', NOW).st, 'error'); assert.equal(N.trasError('yt', {n: 1}, 'caído', NOW).st, 'espera'); assert.equal(N.trasError('x', {n: 1}, 'caído', NOW).st, 'error'); assert.equal(N.esLimite('Text exceeds the character limit'), false);
  const viejo = {p_v: {dc: {st: 'ok', at: T0 - DAY}, yt: {st: 'error', n: 3, at: T0 - H, err: 'Buffer: daily posting limit'}}}, V = mundo(N, {p_v: vid('p_v')}, {p_v: {s: 'si', when: T0 - DAY}}, viejo, {dc: SEC.dc}); await N.publicaVuelta({}, V.X, T0, V.via); assert.equal(viejo.p_v.yt.st, 'espera', 'lo que ya había fallado por el límite también se guarda, aunque YouTube esté desconectado');
});
test('lo que ya no es actual no sale tarde, y lo que caduca pasa primero', async () => {
  const N = await load(), pub = {p_z: {yt: {st: 'ok', at: T0 - DAY}}, p_a: {yt: {st: 'espera', at: T0 - DAY}, dc: {st: 'ok', at: T0 - DAY}}}, it = {p_z: vid('p_z'), p_a: vid('p_a'), p_m: vid('p_m', {kind: 'mercado', exp: T0 + 6 * H})}, act = {p_z: {s: 'si', when: T0 - DAY}, p_a: {s: 'si', when: T0 - DAY}, p_m: {s: 'si', when: T0 - MIN}}, {X, sal, via} = mundo(N, it, act, pub, SECY);
  assert.deepEqual(N.colaYT(X, T0).map(q => q.id), ['p_m', 'p_a']); await N.publicaVuelta({}, X, T0, via); assert.deepEqual(sal.filter(x => x[0] === 'yt').map(x => x[1]), ['p_m']);
  assert.equal(N.caduca(vid('p_l')), 0); assert.ok(N.caduca(vid('p_c', {kind: 'corte', titulo: 'Bitcoin en 63,200'}))); assert.equal(N.caduca(vid('p_c', {kind: 'corte', titulo: 'Qué es un soporte'})), 0); for (const t of ['Ahorita está en soporte', 'hoy Bitcoin cayó', 'La última hora del ETF']) assert.ok(N.deActualidad(t), t); for (const t of ['Hoy te enseño qué es un soporte', 'Arriesga el 2 %']) assert.equal(N.deActualidad(t), false, t);
  const O = {items: {p_z: vid('p_z'), p_a: vid('p_a'), p_n: vid('p_n')}, act: {p_z: {s: 'si', when: T0 - H}, p_a: {s: 'si', when: T0 - DAY}, p_n: {s: 'si', when: T0 + 3 * H}}, pub: {p_z: {yt: {st: 'ok', at: T0 - H}, dc: {st: 'ok', at: T0}}, p_a: {dc: {st: 'ok', at: T0}, yt: {st: 'espera', at: T0}}}, cfg: X.cfg}; assert.deepEqual(N.colaYT(O, T0).map(q => q.id), ['p_a', 'p_n'], 'uno nuevo no se le adelanta al guardado');
  O.act.p_n.when = T0 + 40 * H; assert.equal(N.colaYT(O, T0).find(q => q.id === 'p_n').when >= T0 + 40 * H, true, 'la hora que él elige no se adelanta');
  const p2 = {p_c: {dc: {st: 'ok', at: T0}, yt: {st: 'espera', at: T0}}}, C = mundo(N, {p_c: vid('p_c', {kind: 'corte', hasta: T0 + H})}, {p_c: {s: 'si', when: T0}}, p2, SECY); await N.publicaVuelta({}, C.X, T0 + 2 * H, C.via); assert.equal(C.sal.length, 0); assert.equal(p2.p_c.yt.st, 'paso'); assert.equal(N.estado(C.X.items.p_c, C.X.act.p_c, p2.p_c, C.X.cfg, T0), 'publicado');
});
test('botones: dejar para después y quitar de la fila; el widget enseña el turno de YouTube aparte', async () => {
  const F = await falso(); try {
    await F.pide('/nahual/start', {}); const t = Date.now(); await F.pide('/nsrv/put', {items: {p_uno: vid('p_uno', {at: t}), p_dos: vid('p_dos', {at: t, kind: 'corte', hasta: t - 1})}}, 'gh'); const A = F.db['users/yo/data/nahual_act'] = {p_uno: {s: 'si', when: t - H}, p_dos: {s: 'si', when: t - H}}; F.db['users/yo/data/nahual_pub'] = {p_uno: {dc: {st: 'ok', at: t - H}, yt: {st: 'error', n: 3, at: t, err: 'x'}}, p_dos: {dc: {st: 'ok', at: t}, yt: {st: 'error', n: 3, at: t, err: 'x'}}};
    const [, a] = await F.pide('/nahual/guarda', {id: 'p_uno'}), u = a.items.find(p => p.id === 'p_uno'); assert.equal(u.pub.yt.st, 'espera'); assert.ok(u.ytw >= t); assert.ok(a.ytLibre > u.ytw); assert.equal((await F.pide('/nahual/guarda', {id: 'p_dos'}))[0], 409);
    const w = F.N.cabina({items: {p_uno: vid('p_uno')}, act: A, pub: {p_uno: F.db['users/yo/data/nahual_pub'].p_uno}, cfg: {at: 1}, srv: {at: 5}, sec: SECY}, t).items.find(i => i.id === 'p_uno_yt'); assert.deepEqual(w.red, [['yt', '']]); assert.ok(w.w >= t);
    const [, q] = await F.pide('/nahual/guarda', {id: 'p_uno', quita: true}); assert.equal(q.items.find(p => p.id === 'p_uno').st, 'publicado'); assert.equal((await F.pide('/nahual/guarda', {id: 'p_uno', quita: true}))[0], 409);
  } finally { F.fin(); }
});
/* El gráfico del día */
const GR = require('../server/nahual/grafico.js'), MOT = require('../server/nahual/motor.js');
const serie = (cs, t = 110, b = 100) => ({cs: cs.map((c, i) => Array.isArray(c) ? {t: i, o: c[0], h: c[1], l: c[2], c: c[3]} : {t: i, o: c, h: c + 1, l: c - 1, c}), top: cs.map(() => t), bot: cs.map(() => b)}), donde = cs => { const s = serie(cs); return GR.nube(s.cs, s.top, s.bot).estado; };
test('gráfico del día: reconoce qué pasa con la nube', () => {
  const r = (n, v) => Array(n).fill(v); assert.equal(donde(r(20, 130)), 'encima'); assert.equal(donde(r(20, 80)), 'debajo'); assert.equal(donde([...r(19, 130), 105]), 'dentro');
  assert.equal(donde([...r(17, 130), 105, 120, 125]), 'rebote'); assert.equal(donde([...r(17, 130), [130, 131, 108, 120], 122, 125]), 'rebote', 'solo la mecha tocó'); assert.equal(donde([...r(17, 80), 105, 90, 85]), 'rechazo');
  assert.equal(donde([...r(15, 80), 105, 106, 120, 125, 126]), 'rompio'); assert.equal(donde([...r(15, 130), 105, 104, 90, 85, 84]), 'perdio'); assert.equal(donde([...r(15, 80), 105, 106, 120]), 'saliendo_arriba', 'con la vela abierta no se afirma'); assert.throws(() => GR.nube([{c: 1}], [NaN], [NaN]));
});
const azar = (n, s = 9) => { const r = () => (s = (s * 16807) % 2147483647) / 2147483647, o = []; let p = 50000; for (let i = 0; i < n; i++) { const a = p; p *= 1 + (r() - .5) * .01; o.push({t: i, o: a, c: p, h: Math.max(a, p) * (1 + r() * .002), l: Math.min(a, p) * (1 - r() * .002)}); } return o; };
test('gráfico del día: encuentra tu nube y tu oscilador entre las líneas, y si no los reconoce no inventa', () => {
  const cs = azar(500), k = 2 / 101; let e = cs[0].c; const em = cs.map(x => e += (x.c - e) * k), arr = em.map(x => x + 200), aba = em.map(x => x - 200), otra = cs.map(x => x.c * 1.03);
  const B = GR.bordes(cs, [{t: 'Banda', v: otra}, {t: 'EMA Cloud Bot', v: aba}, {t: 'EMA Cloud Top', v: arr}]); assert.equal(B.n, 100); assert.equal(B.top, arr); const S = GR.bordes(cs, [{t: 'Plot 1', v: aba}, {t: 'Plot 2', v: otra}, {t: 'Plot 3', v: arr}]); assert.equal(S.top, arr); assert.throws(() => GR.bordes(cs, [{t: 'x', v: otra}]), /nube/);
  const o = GR.onda(cs), r = GR.oscilador(cs, [cs.map(x => x.c), o.mf, o.wt]); assert.equal(r.valor, +o.wt[499].toFixed(1)); assert.equal(r.sube, o.wt[499] >= o.wt[498]); assert.equal(r.flujo, o.mf[499] >= 0 ? 'positivo' : 'negativo'); assert.equal(GR.oscilador(cs, [cs.map(x => x.c)]), null); assert.equal(GR.oscilador(cs, []), null);
});
test('gráfico del día: todos los textos caben en X y pasan las reglas', async () => {
  const N = await load(), O = [null, {zona: 'sobrecompra', sube: false, flujo: 'negativo'}, {zona: '', sube: true, flujo: 'positivo'}], E = Object.keys(GR.ROTULO); assert.equal(E.length, 9);
  for (const estado of E) for (const osc of O) for (const momento of ['manana', 'noche']) for (const dia of [0, 1, 2]) for (const dom of [null, {nube: {precio: 9.51, lado: -1}}]) {
    const L = {tf: '1h', n: 100, osc, d24: -.7, nube: {estado, precio: 148581, arriba: 148820, abajo: 148376, lado: 0}}, t = GR.textos({L, dom: momento === 'noche' ? dom : null, momento, manana: 148000, dia}); assert.ok(N.largoX(t.x) <= 280, t.x); assert.equal(N.insegura(t.x), '', t.x); assert.equal(N.insegura(t.dc), '', t.dc); assert.ok(!/undefined|NaN|—/.test(t.x + t.dc)); assert.match(t.x, /148,581/); assert.equal(N.insegura(t.tt), ''); assert.ok(t.tt.startsWith(t.x) && /#bitcoin/.test(t.tt)); assert.equal(/Oscilador/.test(t.x), !!osc);
  }
});
test('gráfico del día: sale solo dos veces al día, con sus imágenes, y no se repite', async () => {
  const N = await load(), cfg = N.cleanCfg({}), T = h => Date.parse(`2027-01-13T${h}:00-06:00`), P = (mo, at) => ({id: 'p_graf_' + mo, kind: 'grafico', momento: mo, dia: '2027-01-13', titulo: 'Bitcoin', nets: ['x', 'dc'], txt: {x: 'a', dc: 'b'}, ok: true, at, exp: at + 1.5 * H, media: {id: 'n_g', url: 'https://s/m/1', poster: 'https://s/m/1', foto: true, mas: ['https://s/m/2'], masId: ['n_g1']}});
  assert.deepEqual([cfg.graficos, cfg.horasGrafico], [2, ['08:00', '21:30']]); assert.equal(MOT.tocaGrafico(cfg, [], T('07:30')), ''); assert.equal(MOT.tocaGrafico(cfg, [], T('07:50')), 'manana'); assert.equal(MOT.tocaGrafico(cfg, [], T('12:00')), ''); assert.equal(MOT.tocaGrafico(cfg, [], T('21:41')), 'noche'); assert.equal(MOT.tocaGrafico(cfg, [P('noche', T('21:35'))], T('21:41')), ''); assert.equal(MOT.tocaGrafico(N.cleanCfg({graficos: 0}), [], T('08:00')), ''); assert.equal(MOT.tocaGrafico(N.cleanCfg({graficos: 1}), [], T('21:41')), '');
  const t = T('08:02'), g = P('manana', t), post = pza('p_post', {at: t - H}), {X, sal, via} = mundo(N, {p_graf_manana: g, p_post: post}, {p_post: {s: 'si', when: T('09:00')}}, {}, {dc: SEC.dc, bf: {key: 'k', redes: {x: {id: 'c'}}}}); assert.equal(N.estado(g, null, null, cfg, t), 'programado'); assert.equal(N.estado(g, {s: 'no'}, null, cfg, t), 'descartado'); assert.equal(N.estado(g, null, null, cfg, t + 2 * H), 'vencido', 'un precio viejo no sale'); assert.equal(N.estado(g, null, null, N.cleanCfg({graficos: 0}), t), 'revisar');
  await N.publicaVuelta({}, X, t + 5 * 6e4, via); assert.deepEqual(sal.map(s => s[1]), ['p_graf_manana', 'p_graf_manana']); await N.publicaVuelta({}, X, t + 15 * 6e4, via); assert.equal(sal.length, 2, 'no sale doble');
  assert.deepEqual(N.bufferInput('x', 'c', g, 'a', t).assets, [{image: {url: 'https://s/m/1'}}, {image: {url: 'https://s/m/2'}}]); const g2 = Object.assign({}, g, {nets: ['tt', 'x', 'dc'], txt: {x: 'a', dc: 'b', tt: 'c'}, media: Object.assign({}, g.media, {tt: ['https://s/m/t0']})}), w = mundo(N, {p_graf_manana: g2}, {}, {}, {dc: SEC.dc, bf: {key: 'k', redes: {x: {id: 'c'}, tt: {id: 'd'}}}}); await N.publicaVuelta({}, w.X, t + 5 * 6e4, w.via); assert.equal(w.sal.length, 3, 'también en TikTok'); assert.deepEqual(N.bufferInput('tt', 'd', g2, 'c', t).assets, [{image: {url: 'https://s/m/t0'}}], 'TikTok lleva la vertical'); assert.equal(N.bufferInput('x', 'c', g2, 'a', t).assets.length, 2);
  assert.deepEqual(N.bufferInput('x', 'c', vid('v', {media: {url: 'u'}}), 'a', t).assets, [{video: {url: 'u'}}]);
});
test('gráfico del día: de VORTEX solo sale lo que se dibuja, nunca llaves ni webhooks', async () => {
  const N = await load(), st = {light: false, discord: {url: 'https://discord.com/api/webhooks/1/abc'}, tcast: {url: 'secreto'}, alerts: [{id: 'a'}], drawings: {BTC: [1]}, chartStyle: {bg: '#000'}, tabs: [{n: 'ATLAS', i: '4h'}, {n: 'Cloud', i: '1h', c: 'candles', cfg: {indicators: {volume: true}, pine: [{sid: 'cat:nova-osc', on: true, inputs: {0: '#ff0000', 1: 'sk-abcdefghijklmnop1234'}}, {sid: 'cat:x', on: true, hide: true}, {sid: 'cat:y', on: false}, {sid: 'cat:nova-atlas', on: true}]}}]}, r = N.pestana(st), t = JSON.stringify(r);
  assert.equal(r.tf, '4h'); assert.equal(N.pestana({tabs: [{n: 'CLOUD', i: '15m'}]}).tf, '4h'); assert.deepEqual(r.snap.pine.map(x => x.sid), ['cat:nova-osc']); assert.equal(r.snap.pine[0].inputs[0], '#ff0000'); assert.equal(r.snap.chartStyle.bg, '#000'); assert.ok(!/webhook|secreto|sk-|alerts|drawings/.test(t)); assert.equal(N.pestana({tabs: []}), null);
});
test('envío cortado: Buffer dice si llegó; no se confunde con otra publicación y nada sale doble', async () => {
  const N = await load(), corte = {st: 'publicando', at: NOW - 7 * 6e4, n: 1}, pub = {p_a: {when: NOW - 1, x: {...corte}, dc: {st: 'ok'}}, p_b: {x: {st: 'enviando', ref: 'deB', at: NOW - 7 * 6e4}}}, {X, sal, via} = mundo(N, {p_a: pza('p_a')}, {p_a: {s: 'si', when: NOW - 1}}, pub, SEC); let L = [{node: {id: 'deB', channelId: 'cx', createdAt: new Date(NOW - 6.9 * 6e4).toISOString()}}];
  const q = async (k, s) => /organizations/.test(s) ? {account: {organizations: [{id: 'o'}]}} : /channels\(/.test(s) ? {channels: [{id: 'cx'}]} : {posts: {edges: L}}, busca = (c, d, ya) => N.buscaBuffer('k', 'cx', d, ya, q);
  await N.retoma(X, NOW, busca, ['x']); assert.equal(pub.p_a.x, undefined); await N.publicaVuelta({}, X, NOW, via); assert.equal(sal.filter(x => x[0] !== 'dc').length, 1);
  pub.p_a.x = {...corte}; L = L.concat({node: {id: 'mio', channelId: 'cx', createdAt: new Date(NOW - 6.8 * 6e4).toISOString()}}); await N.retoma(X, NOW, busca, ['x']); assert.equal(pub.p_a.x.ref, 'mio'); assert.equal(pub.p_a.x.st, 'enviando');
  pub.p_a.x = {...corte}; await N.retoma(X, NOW, (c, d, ya) => N.buscaBuffer('k', 'otro', d, ya, q), ['x']); assert.equal(pub.p_a.x.st, 'publicando', 'si no se sabe, no se repite');
});
test('revisión en vivo del Nahual: no enseña llaves ni nombres', async () => {
  const N = await load(), r = await N.saludNahual({bf: {key: 'SECRETA', redes: {x: {id: 'cx', name: 'micuenta'}}}, dc: {token: 'TOK', publica: '1'}}, {items: {p_a: pza('p_a')}, act: {}, pub: {}, cfg: N.cleanCfg({}), srv: {}}, NOW, async (k, s) => /organizations/.test(s) ? {account: {organizations: [{id: 'o'}]}} : {channels: [{id: 'cx', name: 'micuenta', service: 'twitter'}]}, async () => ({}));
  assert.deepEqual([r.redes.x.viva, r.redes.dc.viva, r.redes.yt.viva, r.cfg.modo], [true, true, false, 'aprobar']); assert.ok(!/SECRETA|TOK|micuenta/.test(JSON.stringify(r)));
});
test('Buffer pausó YouTube en el plan gratis: los videos se guardan, se prueba una vez al día y se avisa una sola vez', async () => {
  const N = await load(), E = 'Buffer: Automatic publishing to YouTube is not available on the Free plan right now. Use notification scheduling (Notify Me) instead, or upgrade your plan.', vid = (id, d) => pza(id, {kind: 'corte', titulo: id, nets: ['yt'], txt: {yt: 'La nube'}, media: {id: 'm', video: 'https://s/v.mp4', poster: 'p'}, at: NOW - d}), pub = {p_v: {yt: {st: 'error', n: 3, at: NOW - 9 * 36e5, err: E}}};
  const {X, via} = mundo(N, {p_v: vid('p_v', 3e6), p_w: vid('p_w', 2e6)}, {p_v: {s: 'si', when: NOW - 9 * 36e5}, p_w: {s: 'si', when: NOW - 1e3}}, pub, {bf: {key: 'k', redes: {yt: {id: 'cy'}}}}); let n = 0, falla = true; via.bf = async () => { n++; if (falla) throw new Error(E); return {st: 'ok'}; }; const av = [];
  for (let t = 0; t < 3 * 24 * 6; t++) av.push(...await N.publicaVuelta({}, X, NOW + t * 6e5, via)); assert.ok(n >= 2 && n <= 4, 'intentos: ' + n); assert.equal(av.filter(a => a.title === 'YouTube está en pausa').length, 1); assert.ok(!av.some(a => /No salió/.test(a.title))); assert.ok(N.enPausa(pub)); assert.equal(pub.p_v.yt.st, 'espera'); assert.equal(pub.p_w.yt.st, 'espera');
  falla = false; for (let t = 3 * 24 * 6; t < 7 * 24 * 6; t++) await N.publicaVuelta({}, X, NOW + t * 6e5, via); assert.deepEqual([pub.p_v.yt.st, pub.p_w.yt.st, N.enPausa(pub)], ['ok', 'ok', false]);
});
/* El mapa de liquidaciones */
const LIQ = require('../server/nahual/liquidaciones.js'), zlib = require('node:zlib');
const zip = t => { const d = zlib.deflateRawSync(Buffer.from(t)), n = Buffer.from('a.csv'), l = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt16LE(n.length, 28); e.writeUInt32LE(0x06054b50, 0); e.writeUInt32LE(30 + n.length + d.length, 16); return Buffer.concat([l, n, d, c, n, e]); };
const csvDe = dia => 'create_time,symbol,sum_open_interest,sum_open_interest_value\n' + Array.from({length: 288}, (_, i) => `${dia} ${new Date(i * 3e5).toISOString().slice(11, 19)},BTCUSDT,1,${1e9 + i}`).join('\n');
test('liquidaciones: el interés abierto sale de los archivos diarios de Binance y, si no alcanza, no se inventa', async () => {
  const now = Date.parse('2027-01-13T23:00:00Z'), log = () => {}, baja = async u => { const b = zip(csvDe(/metrics-(\d{4}-\d\d-\d\d)\.zip$/.exec(u)[1])); return {ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length)}; };
  const o = await LIQ.interes({now, baja, log}); assert.equal(o.length, 180); assert.equal(new Date(o[1].timestamp).toISOString(), '2026-12-14T04:00:00.000Z'); assert.equal(o[1].sumOpenInterestValue, String(1e9 + 48)); assert.ok(o.every((x, i) => !i || x.timestamp - o[i - 1].timestamp === 4 * H));
  assert.equal(await LIQ.interes({now, baja: async () => ({ok: false}), log}), null); assert.equal(await LIQ.interes({now, baja: async () => ({ok: true, arrayBuffer: async () => new ArrayBuffer(40)}), log}), null, 'archivo dañado'); assert.equal(await LIQ.interes({now: now + 5 * 24 * H, baja: async u => /2027-01-1[4-8]/.test(u) ? {ok: false} : baja(u), log}), null, 'viejo');
});
test('liquidaciones: el texto dice las zonas de la imagen, cabe en X y nunca asegura nada', async () => {
  const N = await load(), P = 148581, z = (k, v) => ({p: P * k, v}), R = LIQ.lectura({up: [z(1.061, 2), z(1.012, 5)], dn: [z(.93, 3)]}, P); assert.equal(R.lado, 1); assert.equal(R.up[0].p, P * 1.012, 'primero la más cercana'); assert.equal(R.fuerte.v, 5); assert.equal(LIQ.lectura({up: [z(1.01, 5)], dn: [z(.99, 5.2)]}, P).lado, 0); assert.equal(LIQ.lectura({up: [], dn: [z(.99, 1)]}, P).lado, -1); assert.throws(() => LIQ.lectura({up: [], dn: []}, P));
  for (const C of [{up: [z(1.012, 5), z(1.061, 2)], dn: [z(.93, 3), z(.9, 1)]}, {up: [z(1.01, 1)], dn: [z(.99, 4), z(.887, 3)]}, {up: [z(1.01, 5), z(1.104, 4)], dn: [z(.99, 5), z(.88, 5)]}, {up: [], dn: [z(.99, 1)]}, {up: [z(1.01, 1)], dn: []}]) for (const src of ['oi', 'vol']) for (const dia of [0, 1, 2]) {
    const L = {precio: P, d24: -1.2, src, R: LIQ.lectura(C, P)}, t = LIQ.textos({L, dia}); assert.ok(N.largoX(t.x) <= 280, t.x); for (const n of ['x', 'dc']) { assert.equal(N.insegura(t[n]), '', t[n]); assert.ok(!/undefined|NaN|—/.test(t[n])); for (const q of [...C.up, ...C.dn]) assert.ok(t[n].includes('$' + Math.round(q.p).toLocaleString('en-US')), t[n]); } assert.match(t.dc, src === 'oi' ? /interés abierto/ : /con el volumen/); assert.match(t.dc, /estimación/);
  }
});
test('liquidaciones: sale solo una vez al día, únicamente en X y Discord, y se puede apagar', async () => {
  const N = await load(), cfg = N.cleanCfg({}), T = h => Date.parse(`2027-01-13T${h}:00-06:00`), t = T('17:04'), p = {id: 'p_liq_a', kind: 'grafico', momento: 'liq', dia: '2027-01-13', titulo: 'Liquidaciones de Bitcoin', nets: ['x', 'dc'], txt: {x: 'a', dc: 'b'}, ok: true, at: t, exp: t + 1.5 * H, media: {id: 'n_l', url: 'https://s/m/l', poster: 'https://s/m/l', foto: true}};
  assert.deepEqual([cfg.liq, cfg.horaLiq], [true, '17:00']); assert.equal(N.cleanCfg({horaLiq: '99:00'}).horaLiq, '17:00'); assert.deepEqual(['16:40', '16:50', '18:29', '18:40'].map(h => MOT.tocaLiq(cfg, [], T(h))), [false, true, true, false]); assert.equal(MOT.tocaLiq(cfg, [p], t), false); assert.equal(MOT.tocaLiq(N.cleanCfg({liq: false}), [], t), false); assert.equal(MOT.tocaGrafico(cfg, [p], T('21:41')), 'noche', 'no estorba al gráfico del día');
  assert.equal(N.estado(p, null, null, N.cleanCfg({graficos: 0}), t), 'programado', 'no depende del gráfico del día'); assert.equal(N.estado(p, null, null, N.cleanCfg({liq: false}), t), 'revisar'); assert.equal(N.estado(p, null, null, cfg, t + 2 * H), 'vencido');
  const {X, sal, via} = mundo(N, {p_liq_a: p}, {}, {}, {dc: SEC.dc, bf: {key: 'k', redes: {x: {id: 'c'}, tt: {id: 'd'}}}}); await N.publicaVuelta({}, X, t + 5 * 6e4, via); await N.publicaVuelta({}, X, t + 15 * 6e4, via); assert.equal(sal.length, 2); assert.deepEqual(Object.keys(X.pub.p_liq_a).filter(k => N.REDES ? N.REDES.includes(k) : ['yt', 'tt', 'x', 'dc'].includes(k)).sort(), ['dc', 'x']);
  const s = LIQ.soloMapa({luz: false, snap: {indicators: {ema20: true}, pine: [{sid: 'cat:x'}], stdParams: {liqmap: {gain: 150, real: 'Sí'}}, chartStyle: {up: '#fff'}}}); assert.deepEqual(s.tab.snap.indicators, {liqmap: true}); assert.deepEqual(s.tab.snap.pine, []); assert.equal(s.tab.snap.stdParams.liqmap.gain, 150); assert.equal(s.tab.snap.chartStyle.up, '#fff');
  const q = N.soloColores({light: true, chartStyle: {up: '#0f0', apiKey: 'x'}, stdParams: {liqmap: {gain: 120}}, discord: {url: 'https://x'}}); assert.deepEqual(q, {snap: {chartStyle: {up: '#0f0'}, stdParams: {liqmap: {gain: 120}}}, tf: '4h', luz: true}, 'sin la pestaña CLOUD también sale, y nada más se lee'); assert.deepEqual(LIQ.soloMapa({}).tab.snap.indicators, {liqmap: true}); assert.equal(LIQ.soloMapa(q).tab.snap.stdParams.liqmap.gain, 120); assert.ok(N.soloColores(null));
});

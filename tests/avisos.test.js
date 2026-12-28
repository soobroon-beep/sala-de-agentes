/* Cada app recibe solo sus avisos: InkBot lo del tatuaje, Nova Agents lo demás. */
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const sub = n => { const e = crypto.createECDH('prime256v1'); e.generateKeys(); return {endpoint: 'https://fcm.googleapis.com/fcm/send/' + n, keys: {p256dh: e.getPublicKey('base64url'), auth: crypto.randomBytes(16).toString('base64url')}}; };
async function mundo(t) {
  const P = await import('../worker/webpush.mjs'), kv = new Map(), llega = [], muertos = new Set(), real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async u => { const n = String(u).split('/').pop(); if (muertos.has(n)) return new Response('', {status: 410}); llega.push(n); return new Response('', {status: 201}); };
  const env = {KV: {get: async (k, ty) => { const v = kv.get(k); return v == null ? null : ty === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => void kv.set(k, v)}};
  const manda = async tag => { llega.length = 0; const n = await P.pushAll(env, [{title: 'x', body: 'y', tag}]); assert.equal(n, llega.length); return llega.join(); };
  return {P, kv, env, manda, muertos};
}
const NOVA = ['zelda-abc', 'zelda-resumen', 'nahual-ok', 'nahual-revisar', 'nahual', 'radar', 'nova-test', 'algo-nuevo', undefined], INK = ['exito', 'exito-rev', 'exito-pub', 'exito-nube', 'exito-vigia', 'exito-test'];

test('con las dos apps registradas, cada aviso llega a una sola', async t => {
  const m = await mundo(t); await m.P.addSub(m.env, sub('ink')); await m.P.addSub(m.env, sub('nova'), 'nova');
  for (const x of NOVA) assert.equal(await m.manda(x), 'nova', String(x)); for (const x of INK) assert.equal(await m.manda(x), 'ink', x);
});
test('como está hoy (solo InkBot, registro viejo): lo de Nova Agents ya no cae en InkBot', async t => {
  const m = await mundo(t); m.kv.set('push:subs', JSON.stringify([sub('ink')]));
  for (const x of NOVA) assert.equal(await m.manda(x), '', String(x)); for (const x of INK) assert.equal(await m.manda(x), 'ink', x);
});
test('sin InkBot, los clientes no se pierden; un registro vive en una sola app y los muertos se borran', async t => {
  const m = await mundo(t), s = sub('uno'), L = k => JSON.parse(m.kv.get(k) || '[]').length;
  await m.P.addSub(m.env, s); await m.P.addSub(m.env, s, 'nova'); assert.equal(L('push:subs'), 0); assert.equal(L('push:nova'), 1); assert.equal(await m.manda('exito'), 'uno');
  await m.P.addSub(m.env, sub('ink')); assert.equal(await m.manda('exito'), 'ink'); m.muertos.add('ink'); assert.equal(await m.manda('exito'), ''); assert.equal(L('push:subs'), 0); assert.equal(L('push:nova'), 1);
  assert.equal(await m.P.addSub(m.env, sub('x'), 'otra'), false);
});
test('todas las etiquetas del código van a su app', () => {
  const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), tags = f => [...lee(f).matchAll(/tag: '([a-z-]+)'/g)].map(x => x[1]);
  for (const f of ['server/exito.js', 'server/nube.js']) for (const x of tags(f)) assert.match(x, /^exito(-|$)/, f + ' ' + x);
  for (const f of ['worker/zelda.mjs', 'worker/nahual.mjs', 'server/radar.js']) for (const x of tags(f)) assert.doesNotMatch(x, /^exito/, f + ' ' + x);
});

/* Informes de tus salas y de la revisión de apps: del buzón a Nova Agents */
test('buzón: llega a Nova Agents una sola vez, espera si no hay celular y tira lo de ayer', async t => {
  const m = await mundo(t), W = await import('../worker/exito.mjs'), A = await import('../worker/fbauth.mjs'), push = globalThis.fetch, db = {'exito/config': {uid: 'u1'}}, D = 'users/u1/data/nova_avisos', now = Date.now();
  const {privateKey} = crypto.generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}, publicKeyEncoding: {type: 'spki', format: 'pem'}}); m.env.FB_SA = JSON.stringify({private_key: privateKey, client_email: 'a@b', project_id: 'p'});
  let salen = 0; globalThis.fetch = async (u, o = {}) => { u = String(u);
    if (u.includes('oauth2')) return new Response(JSON.stringify({access_token: 't', expires_in: 3600}));
    if (u.includes('firestore')) { const x = new URL(u), p = x.pathname.split('/documents/')[1]; if (o.method !== 'PATCH') return db[p] ? new Response(JSON.stringify({fields: Object.fromEntries(Object.entries(db[p]).map(([k, v]) => [k, A.encode(v)]))})) : new Response('{}', {status: 404});
      const f = JSON.parse(o.body).fields; db[p] = Object.assign({}, db[p]); for (const k of x.searchParams.getAll('updateMask.fieldPaths')) if (k in f) db[p][k] = A.decode(f[k]); else delete db[p][k]; return new Response('{}'); }
    salen++; return push(u, o); };
  assert.equal(await W.buzonNova(m.env, now), 0, 'sin buzón no hace nada');
  db[D] = {a_uno: {title: 'Revisión', body: 'x', tag: 'sala-rev-1', path: '#/revision', at: now}, a_viejo: {title: 'Ayer', body: 'x', tag: 'sala-room-1', at: now - 2 * 864e5}};
  await m.P.addSub(m.env, sub('ink')); assert.equal(await W.buzonNova(m.env, now), 0); assert.deepEqual(Object.keys(db[D]), ['a_uno'], 'espera a Nova Agents, nunca cae en InkBot'); assert.equal(salen, 0);
  await m.P.addSub(m.env, sub('nova'), 'nova'); assert.equal(await W.buzonNova(m.env, now), 1); assert.deepEqual(Object.keys(db[D]), []); assert.equal(await W.buzonNova(m.env, now), 0, 'no repite'); assert.equal(salen, 1);
  db[D] = {a_dos: {title: 'Otra', body: 'x', tag: 'sala-room-1', path: '#/historial', at: now}}; m.muertos.add('nova'); assert.equal(await W.buzonNova(m.env, now), 0); assert.equal(db[D].a_dos.title, 'Otra', 'si nadie lo recibió, regresa al buzón');
});
test('el servidor deja el informe en el buzón y, si falla, lo manda por el camino de antes', async t => {
  const Mod = require('node:module'), carga = Mod._load, real = globalThis.fetch, puesto = []; let roto = false, vortex = 0; const correo = 'x@x';
  const doc = p => ({get: async () => ({exists: true, data: () => p === 'exito/config' ? {uid: 'u9'} : null}), set: async (o, op) => { if (roto) throw new Error('sin permiso'); puesto.push([p, o, op]); }});
  const hash = crypto.createHash; crypto.createHash = (...a) => { const h = hash(...a); return a[0] === 'sha256' ? {update: s => s === correo ? {digest: () => 'a8d56a29aa7c5208d7748a84e75e4b14c713c521136174e8a652b7a76ac19b28'} : h.update(s)} : h; };
  Mod._load = function (n, ...r) { return n === 'firebase-admin' ? {credential: {cert: x => x}, initializeApp: () => {}, firestore: () => ({doc}), auth: () => ({listUsers: async () => ({users: [{email: correo, uid: 'u1'}]})})} : /bot-push-key/.test(n) ? {botPushKey: () => 'k'} : carga.call(this, n, ...r); };
  const antes = process.env.FIREBASE_SERVICE_ACCOUNT, win = globalThis.SalaCloud; process.env.FIREBASE_SERVICE_ACCOUNT = '{}'; globalThis.fetch = async u => { assert.match(String(u), /vortex-push.*\/bot-push$/); vortex++; return new Response('{"sent":1}'); };
  t.after(() => { Mod._load = carga; globalThis.fetch = real; crypto.createHash = hash; globalThis.SalaCloud = win; if (antes == null) delete process.env.FIREBASE_SERVICE_ACCOUNT; else process.env.FIREBASE_SERVICE_ACCOUNT = antes; });
  const L = require('../server/lib.js'); await L.account(); await L.pushNova([{title: 'Informe', body: 'b', tag: 'sala-room-1', path: '#/historial'}]);
  assert.equal(puesto[0][0], 'users/u9/data/nova_avisos'); assert.deepEqual(puesto[0][2], {merge: true}); const [k, v] = Object.entries(puesto[0][1])[0]; assert.match(k, /^a_\w+$/); assert.equal(v.path, '#/historial'); assert.equal(vortex, 0);
  roto = true; await L.pushNova([{title: 'Informe', body: 'b', tag: 'x'}]); assert.equal(vortex, 1);
});

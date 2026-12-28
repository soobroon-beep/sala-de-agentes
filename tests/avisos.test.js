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

/* Ponerle música: solo su cuenta puede guardar el video y se publica la versión con música solo si es para el video actual */
const test = require('node:test'), assert = require('node:assert');
const kv = new Map(), env = {IG_APP_SECRET: 's', FB_SA: JSON.stringify({client_email: 'a@b', private_key: 'x'}), KV: {put: async (k, v) => kv.set(k, v), get: async (k, t) => t === 'json' ? JSON.parse(kv.get(k) || 'null') : kv.get(k) || null}};
const yo = async () => ({uid: 'yo'}), otro = async () => ({uid: 'x'}), conf = async () => ({uid: 'yo'}), C = 4 * 1024 * 1024;
test('sube el video en pedazos y regresa su dirección', async () => {
  const {musSube, mediaSig} = await import('../worker/exito.mjs'), id = 'mus-p1-abc.mp4';
  const pon = (k, n, q = yo) => musSube(new Request(`https://w/mus/${id}?part=${k}`, {method: 'POST', headers: {authorization: 'Bearer t'}, body: new Uint8Array(n)}), env, id, q, conf);
  assert.equal((await pon(0, C)).status, 200); assert.equal((await pon(1, 10)).status, 200);
  assert.equal((await pon(0, 5, otro)).status, 401); assert.equal((await pon(0, C + 1)).status, 400); assert.equal((await pon(99, 5)).status, 400);
  const fin = (b, i = id) => musSube(new Request(`https://w/mus/${i}/fin`, {method: 'POST', body: JSON.stringify(b)}), env, i + '/fin', yo, conf);
  assert.equal((await fin({parts: 2, size: 10})).status, 400);
  const j = await (await fin({parts: 2, size: C + 10})).json(); assert.equal(j.url, `https://w/m/${id}?s=${await mediaSig('s', id)}`);
  assert.equal(JSON.parse(kv.get('exmeta:' + id)).size, C + 10);
  assert.equal((await fin({parts: 1, size: 5}, 'p1-v1.mp4')).status, 400); // no puede pisar los videos del equipo
});
test('se publica con música solo si es para esta versión', async () => {
  const w = await import('../worker/exito.mjs'), s = require('../server/exito.js'), m = {type: 'video', url: 'A', cover: 'c'};
  const si = {mus: {url: 'B', de: 'A'}}, viejo = {mus: {url: 'B', de: 'Z'}};
  assert.equal(w.conMusica(m, si).url, 'B'); assert.equal(w.conMusica(m, si).cover, 'c'); assert.equal(w.conMusica(m, viejo).url, 'A'); assert.equal(w.conMusica(m, {}).url, 'A'); assert.equal(w.conMusica(m, {mus: null}).url, 'A');
  const st = {plan: {}, media: [m]}; assert.equal(s.conMusica(st, si).media[0].url, 'B'); assert.equal(st.media[0].url, 'A'); assert.equal(s.conMusica(st, viejo).media[0].url, 'A');
});

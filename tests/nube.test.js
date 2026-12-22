/* ☁️ Reels en la nube · subida con la app cerrada: servidor (pedazos → Drive) y espera hasta que llegan todos */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const {runCloud, getFile} = require('../server/nube');
const LOC = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=abc';
test('el servidor pasa cada pedazo a Drive y solo acepta al dueño', async () => {
  const {upOpen, upPart} = await import('../worker/exito.mjs'), kv = new Map(), env = {FB_SA: JSON.stringify({client_email: 'a@b', private_key: 'x'}), KV: {put: async (k, v) => kv.set(k, v), get: async k => JSON.parse(kv.get(k) || 'null')}};
  const open = (files, uid = 'yo') => upOpen(new Request('https://w/up/open', {method: 'POST', body: JSON.stringify({t: 't', files})}), env, async () => ({uid}), async () => ({uid: 'yo'}));
  assert.strictEqual((await open([{loc: LOC, size: 5}], 'otro')).status, 401);
  for (const bad of ['https://malo.com/?upload_id=1', 'https://www.googleapis.com.malo.com/upload/drive/v3/files?upload_id=1', 'https://www.googleapis.com/drive/v3/files?upload_id=1']) assert.strictEqual((await open([{loc: bad, size: 5}])).status, 400);
  assert.strictEqual((await open([{loc: LOC, size: 1e9}])).status, 400);
  const {urls} = await (await open([{loc: LOC, size: 5}, {loc: LOC + '2', size: 3}])).json(); assert.strictEqual(urls.length, 2);
  const seen = [], f0 = global.fetch; global.FixedLengthStream = class extends TransformStream { constructor() { super(); } };
  global.fetch = async (u, o) => { seen.push([u, o.method, await new Response(o.body).text()]); return new Response('{}', {status: 200}); };
  const send = (u, body) => upPart(new Request('https://w' + u, {method: 'POST', body, headers: {'content-length': String(body.length)}}), env, u.slice(4), {waitUntil() {}});
  try {
    assert.strictEqual((await send(urls[1], 'abc')).status, 200); assert.deepStrictEqual(seen[0], [LOC + '2', 'PUT', 'abc']);
    assert.strictEqual((await send(urls[0], 'abc')).status, 400); assert.strictEqual((await send('/up/' + 'a'.repeat(64) + '/0', 'abc')).status, 410);
  } finally { global.fetch = f0; }
});
test('espera a que lleguen todos los pedazos, luego los une; a las 24 h avisa', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nube-')), body = {a: 'hola ', b: 'mundo', s: '{}'}, driveGet = async (id, out) => { fs.writeFileSync(out, body[id]); return out; };
  assert.strictEqual(fs.readFileSync(await getFile({parts: ['a', 'b'], size: 10}, path.join(tmp, 'x'), driveGet), 'utf8'), 'hola mundo');
  await assert.rejects(getFile({parts: ['a', 'b'], size: 11}, path.join(tmp, 'y'), driveGet), /incompleto/);
  const job = {id: 'n1', at: Date.now(), bg: true, folder: 'F', title: 'T', files: [{role: 'clip', parts: ['a', 'b'], driveId: 'a', name: 'c.mp4'}, {role: 'snap', parts: ['s'], driveId: 's'}]}, srv = {}, o = {app: {cloud: [job]}, srv, save: async () => {}, driveGet, putMedia: async () => '', push: async () => {}, tmp, log() {}, dry: true};
  await runCloud({...o, driveList: async () => ['a']}); assert.deepStrictEqual([srv.cloud.n1.status, srv.cloud.n1.got, srv.cloud.n1.of], ['subiendo', 1, 3]);
  await runCloud({...o, driveList: async () => { throw new Error('caído'); }}); assert.strictEqual(srv.cloud.n1.status, 'subiendo');
  job.at -= 25 * 3600e3; await runCloud({...o, driveList: async () => ['a']}); assert.strictEqual(srv.cloud.n1.status, 'error'); assert.match(srv.cloud.n1.err, /no terminaron/);
});

/* Programar y cancelar: se publica exactamente el video que él vio al decir Sí, nunca otra versión */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), {execFileSync} = require('node:child_process');
test('su Sí vale solo para el video que vio (igual en el servidor y en el Vigía)', async () => {
  const w = await import('../worker/exito.mjs'), s = require('../server/exito.js'), st = {media: [{url: 'A'}]};
  for (const v of [w.vale, s.vale]) {
    assert.equal(v(st, {ok: true}), true); // aprobado antes de este cambio
    assert.equal(v(st, {ok: true, okDe: 'A', okAt: 5}), true); assert.equal(v(st, {ok: true, okDe: 'Z', okAt: 5}), false);
    assert.equal(v(st, {ok: true, okDe: 'Z', okAt: 5, redoAt: 9}), true); // él cambió el título de lo ya programado
    assert.equal(v(st, {ok: null, okDe: 'A'}), false); assert.equal(v(st, {ok: false}), false);
  }
});
/* Corre una vuelta completa del servidor con todo simulado (sin red): regresa cómo quedó cada pieza y qué video se mandó a Instagram */
function vuelta({items, dec, dec2, falla}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prog-')), now = Date.now(), out = path.join(dir, 'out.json');
  const srv = {at: now, items, proj: {p1: {used: ['a', 'b'], ideas: [], moreDone: 0}}, report: {at: now}, trends: {at: now, list: []}};
  const app = d => ({s: JSON.stringify({items: [], cfg: {horaFija: true}, projects: [{id: 'p1', name: 'Prueba', files: []}], dec: d})});
  fs.writeFileSync(path.join(dir, 'm.js'), `const fs = require('fs'), R = o => new Response(JSON.stringify(o)), out = {ig: [], push: []}; let n = 0;
    const [a, b, srv, falla] = ${JSON.stringify([app(dec), app(dec2 || dec), {s: JSON.stringify(srv)}, !!falla])};
    globalThis.fetch = async (u, o = {}) => { u = String(u); const body = String(o.body || '');
      if (u.startsWith('http://oidc')) return R({value: 't'});
      if (u.endsWith('/srv/state')) return R({uid: 'u', ig: {token: 't', userId: 'me', username: 'x'}, docs: {exito: n++ ? b : a, exito_srv: srv}});
      if (u.endsWith('/srv/save')) { out.srv = JSON.parse(JSON.parse(body).s); fs.writeFileSync(${JSON.stringify(out)}, JSON.stringify(out)); return R({ok: true}); }
      if (u.endsWith('/push/send')) { out.push.push(...JSON.parse(body).msgs); fs.writeFileSync(${JSON.stringify(out)}, JSON.stringify(out)); return R({sent: 1}); }
      if (u.endsWith('/srv/brain')) return R({ok: true, n: 1});
      if (/graph\\.instagram/.test(u)) { if (/media_publish/.test(u)) return R({id: 'pub'}); if (/\\/me\\/media/.test(u)) { if (falla) return new Response(JSON.stringify({error: {message: 'falla de prueba'}}), {status: 500}); out.ig.push(new URLSearchParams(body || u.split('?')[1]).get('video_url')); return R({id: 'c'}); } return R({status_code: 'FINISHED', permalink: 'l'}); }
      return new Response('sin red', {status: 599}); };`);
  execFileSync(process.execPath, ['-r', path.join(dir, 'm.js'), path.join(__dirname, '../server/exito.js')], {env: {PATH: process.env.PATH, HOME: process.env.HOME, ACTIONS_ID_TOKEN_REQUEST_URL: 'http://oidc/?x=1', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'x'}, stdio: 'pipe', timeout: 60e3});
  return JSON.parse(fs.readFileSync(out, 'utf8'));
}
test('desde Edita y Publica solo se arma lo que él pidió, con lo que eligió', () => {
  const {pedidos} = require('../server/exito.js'), f = (n, t) => ({driveId: 'd' + n, name: n, size: 1, type: t}), A = Date.now(), pr = {files: [f('a.mp4', 'video/mp4'), f('b.jpg', 'image/jpeg'), f('c.jpg', 'image/jpeg'), Object.assign(f('v.mp4', 'video/mp4'), {ref: true})]};
  assert.deepEqual(pedidos(pr, {}, A), {listos: [], hechos: []}); // subió, pero no ha pedido nada
  pr.pides = [{id: '1', at: A, kind: 'reel', ks: ['a.mp4|1', 'c.jpg|1']}, {id: '2', at: A, kind: 'carrusel', ks: ['b.jpg|1', 'c.jpg|1']}, {id: '3', at: A, kind: 'reel', ks: ['a.mp4|1', 'z.mp4|9']}];
  const r = pedidos(pr, {}, A); assert.deepEqual(r.listos.map(x => [x.kind, x.files.map(y => y.name)]), [['reel', ['a.mp4', 'c.jpg']], ['carrusel', ['b.jpg', 'c.jpg']]]); assert.deepEqual(r.hechos, ['1', '2']); // el 3 espera a que termine de subir
  assert.deepEqual(pedidos(pr, {pidio: ['1', '2']}, A).listos, []); assert.deepEqual(pedidos(pr, {pidio: ['1', '2']}, A + 7 * 36e5).listos[0].files.map(y => y.name), ['a.mp4']);
});
const reel = (url, status, when) => ({status, when, created: 1, readyAt: 2, projectId: 'p1', kind: 'reel', files: [{driveId: 'a'}, {driveId: 'b'}], plan: {kind: 'reel', hook: 'Título', caption: 'c', hashtags: ['#x'], trail: []}, media: [{type: 'video', url, cover: 'https://x/c.jpg', secs: 50}]});
const YA = () => Date.now() - 1000, LUEGO = () => Date.now() + 5 * 3600e3;
test('cambiar la versión programada: sale la nueva y la vieja regresa a Revisar', () => {
  const r = vuelta({items: {vieja: reel('V1', 'aprobado', YA()), nueva: reel('V2', 'revisar', YA())}, dec: {vieja: {ok: null, noAt: 9, rep: 'nueva'}, nueva: {ok: true, okAt: 9, okDe: 'V2', now: 9}}});
  assert.equal(r.srv.items.vieja.status, 'revisar'); assert.equal(r.srv.items.nueva.status, 'publicado'); assert.deepEqual(r.ig, ['V2']);
});
test('si el video cambió después de su Sí, no se publica: se le vuelve a preguntar', () => {
  const r = vuelta({items: {x: reel('OTRO', 'aprobado', YA())}, dec: {x: {ok: true, okAt: 9, okDe: 'VISTO'}}});
  assert.equal(r.srv.items.x.status, 'revisar'); assert.deepEqual(r.ig, []);
});
test('cancelar cuando la vuelta ya había empezado también cuenta', () => {
  const r = vuelta({items: {x: reel('V1', 'aprobado', YA())}, dec: {x: {ok: true}}, dec2: {x: {ok: null, noAt: 9}}});
  assert.equal(r.srv.items.x.status, 'revisar'); assert.deepEqual(r.ig, []);
});
test('lo programado para después se queda programado', () => {
  const r = vuelta({items: {x: reel('V1', 'aprobado', LUEGO())}, dec: {x: {ok: true, okDe: 'V1', okAt: 9}}});
  assert.equal(r.srv.items.x.status, 'aprobado'); assert.deepEqual(r.ig, []);
});
test('si Instagram falla se queda programado con el mismo video (antes se volvía a editar)', () => {
  const r = vuelta({items: {x: reel('V1', 'aprobado', YA())}, dec: {x: {ok: true, okDe: 'V1', okAt: 9}}, falla: true}), x = r.srv.items.x;
  assert.equal(x.status, 'aprobado'); assert.equal(x.media[0].url, 'V1'); assert.equal(x.pubTries, 1); assert.match(x.pubErr, /falla de prueba/); assert.equal(r.push.length, 1);
});

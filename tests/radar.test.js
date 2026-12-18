'use strict';
const test = require('node:test'), assert = require('node:assert');
const R = require('../server/radar');

function candles(path) { let t = 0; return path.map((c, i) => { const o = i ? path[i - 1] : c; t += 4 * 3600e3; return {t, o, h: Math.max(o, c) * 1.002, l: Math.min(o, c) * .998, c, v: 100}; }); }

test('Orión: tendencia alcista larga → régimen alcista; desplome que pierde la nube → señal bajista', () => {
  const up = Array.from({length: 200}, (_, i) => 100 + i * .5 + Math.sin(i / 3));
  const a = R.structure(candles(up), 'BTC'); assert.strictEqual(a.regime, 1);
  const crash = up.concat(Array.from({length: 6}, (_, i) => up[199] - (i + 1) * 9));
  const b = R.structure(candles(crash), 'BTC'); assert.ok(b.score < -1, 'score ' + b.score); assert.ok(b.notes.some(n => /nube|mínimo/.test(n)));
});

test('agrupa velas de 1 h en 4 h', () => {
  const c = Array.from({length: 10}, (_, i) => ({t: i, o: i, h: i + 1, l: i - 1, c: i + .5, v: 1}));
  const g = R.group(c, 4); assert.strictEqual(g.length, 2); assert.strictEqual(g[0].o, 2); assert.strictEqual(g[1].c, 9.5); assert.strictEqual(g[1].v, 4);
});

const mk = (s, extra = {}) => Object.assign({ok: true, conf: 1, score: s, notes: []}, extra);
test('Oráculo: pocas y fuertes — avisa solo con confluencia contra la tendencia y dos revisiones seguidas', () => {
  const read = {orion: mk(-1.6, {id: 'orion', regime: 1}), leviatan: mk(-1.4, {id: 'leviatan'}), heraldo: mk(-1.2, {id: 'heraldo'}), atlas: mk(-1, {id: 'atlas'}), pulso: mk(-.8, {id: 'pulso'}), cronos: {id: 'cronos', ok: true, hot: true, notes: []}};
  const v1 = R.oracle(read, {}); assert.strictEqual(v1.dir, -1); assert.strictEqual(v1.kind, 'giro'); assert.strictEqual(v1.notify, false, 'la primera vez solo confirma');
  const v2 = R.oracle(read, {last: {strongDir: -1, streak: 1}}); assert.strictEqual(v2.notify, true);
  const v3 = R.oracle(read, {last: {strongDir: -1, streak: 2}, alerts: [{at: Date.now() - 3600e3, dir: -1}]}); assert.strictEqual(v3.notify, false, 'descanso tras un aviso igual');
});

test('Oráculo: noticias solas o señales mezcladas no avisan; continuación tampoco', () => {
  const onlyNews = {orion: mk(.1, {id: 'orion', regime: 0}), leviatan: mk(0, {id: 'leviatan'}), heraldo: mk(2, {id: 'heraldo'}), atlas: mk(2, {id: 'atlas'}), pulso: mk(0, {id: 'pulso'})};
  assert.strictEqual(R.oracle(onlyNews, {last: {strongDir: 1, streak: 5}}).notify, false);
  const mixed = {orion: mk(1.5, {id: 'orion', regime: -1}), leviatan: mk(-1.5, {id: 'leviatan'}), heraldo: mk(1.5, {id: 'heraldo'}), atlas: mk(-1.2, {id: 'atlas'}), pulso: mk(1, {id: 'pulso'})};
  assert.strictEqual(R.oracle(mixed, {last: {strongDir: 1, streak: 5}}).notify, false);
  const cont = {orion: mk(1.6, {id: 'orion', regime: 1}), leviatan: mk(1.5, {id: 'leviatan'}), heraldo: mk(1.2, {id: 'heraldo'}), atlas: mk(1, {id: 'atlas'}), pulso: mk(.8, {id: 'pulso'})};
  const vc = R.oracle(cont, {last: {strongDir: 1, streak: 3}}); assert.strictEqual(vc.kind, 'continuacion'); assert.strictEqual(vc.notify, false);
});

test('mide si los avisos acertaron', () => {
  const now = Date.now(), al = [{at: now - 25 * 3600e3, dir: 1, p0: 100}, {at: now - 30 * 3600e3, dir: -1, p0: 100}];
  const r = R.score(al, 104, now); assert.strictEqual(r.n, 2); assert.strictEqual(r.hits, 1); assert.strictEqual(al[0].r24, 4);
});

test('lee RSS', () => {
  const x = R.rss(`<rss><channel><item><title><![CDATA[Bitcoin &amp; ETFs]]></title><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`, 'X');
  assert.strictEqual(x[0].title, 'Bitcoin & ETFs'); assert.ok(x[0].t > 0);
});

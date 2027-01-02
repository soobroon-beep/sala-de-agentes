/* El refugio: los agentes caminan sin atravesar muebles, todos caben y cada sala cuenta solo lo que pasó */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), R = __dirname + '/../';
global.window = global; global.document = {currentScript: null}; global.matchMedia = () => ({matches: false}); require(R + 'js/refugio.js'); require(R + 'js/refugio-salas.js');
const {mapa, ruta, reparte} = window.SalaRefugio, PL = JSON.parse(fs.readFileSync(R + 'refugio/plano.json', 'utf8'));
for (const forma of ['ancha', 'alta']) {
  const M = mapa(PL[forma]);
  test(`${forma}: los lugares se pueden pisar y están separados`, () => {
    for (const l of M.L) { const [x, y] = l.baja || [l.x, l.y]; assert.ok(!M.choca(x, y), `${l.g} ${x.toFixed(1)},${y.toFixed(1)}`); assert.ok(!M.choca(l.d[0], l.d[1]), `entrega ${l.g} ${l.d}`); }
    M.L.forEach((a, i) => M.L.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 1.15, `${a.g} y ${b.g} muy juntos`))); assert.ok(!M.choca(...M.frente));
  });
  test(`${forma}: de cualquier lugar a cualquier otro se llega sin atravesar muebles`, () => {
    const p = l => l.baja ? {x: l.baja[0], y: l.baja[1]} : {x: l.x, y: l.y};
    for (const a of M.L) for (const b of M.L) { if (a === b) continue; const P = ruta(M, p(a), p(b)); let mal = 0; for (let i = 1; i < P.length; i++) { const n = Math.ceil(Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y) / .1) || 1; for (let k = 0; k <= n; k++) if (M.choca(P[i - 1].x + (P[i].x - P[i - 1].x) * k / n, P[i - 1].y + (P[i].y - P[i - 1].y) * k / n)) mal++; } assert.ok(mal <= 4, `${a.g} → ${b.g}: ${mal}`); }
  });
  test(`${forma}: un equipo de 13 cabe, cada quien en su lugar`, () => { const ag = Array.from({length: 13}, (_, i) => ({id: 'a' + i, role: ['Guionista', 'Revisor', 'Editor', 'Comunidad', 'Publicador'][i % 5]})), {de} = reparte(M, ag); assert.strictEqual(new Set(de.values()).size, 13); });
}
test('la última sesión se cuenta con lo que pasó, en orden', () => { const P = window.SalaEnRefugio.pasosDe([{type: 'msg', agent: 'a', to: 'b', text: 'x'}, {type: 'msg', agent: 'b', to: 'user', verdict: 'aprobado'}]); assert.deepStrictEqual(P.map(p => [p.de, p.a]), [['a', 'b'], ['b', '']]); assert.strictEqual(P[1].txt, 'Aprobó'); });
test('todo lo que pide el plano existe y se mueve sin trabar la página', () => {
  for (const f of ['ancha', 'alta']) { for (const x of ['', ...PL[f].muebles.map(m => '-' + m.n), '-luz0', '-luz3', '-brasa']) assert.ok(fs.existsSync(`${R}refugio/${f}${x}.webp`), f + x); }
  const css = fs.readFileSync(R + 'css/refugio.css', 'utf8'); assert.ok(!/backdrop-filter|stroke-dashoffset/.test(css)); for (const k of css.match(/@keyframes [\s\S]*?\}\s*\}/g)) assert.ok(!/(left|top|width|height|box-shadow|filter):/.test(k), k.slice(0, 60)); assert.ok(!/pointermove|mousemove/.test(fs.readFileSync(R + 'js/refugio.js', 'utf8')));
});

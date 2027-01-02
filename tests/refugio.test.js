/* El refugio y el panel: cada agente en su área, caminos que no atraviesan nada y ninguna parte de la app perdida */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), R = __dirname + '/../', lee = f => fs.readFileSync(R + f, 'utf8');
global.window = global; global.document = {currentScript: null}; global.matchMedia = () => ({matches: false}); require(R + 'js/refugio.js');
const {mapa, ruta, reparte, AREA} = window.SalaRefugio, P = JSON.parse(lee('refugio/plano.json')), M = mapa(P), piso = z => z > P.losa[2] - .6 ? 1 : 0;
const choca = q => P.obs.some(o => o[4] === piso(q.z || 0) && Math.abs(q.x - o[0]) < o[2] - .02 && Math.abs(q.y - o[1]) < o[3] - .02), base = (p, z) => ({x: p[0], y: p[1], z: piso(z) ? P.losa[2] : 0});
test('cada área tiene su lugar y nadie queda encima de otro', () => {
  for (const k of Object.keys(AREA)) assert.ok(M.L.some(l => l.a === k), k); M.L.forEach((a, i) => M.L.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 1, `${a.a} y ${b.a} muy juntos`)));
  for (const l of M.L) for (const k of ['d', 'e']) if (l[k]) assert.ok(!choca(base(l[k], l.z)), `${l.a} ${k} ${l[k]}`);
});
test('de cualquier lugar a cualquier otro se llega sin atravesar muebles, también al segundo piso', () => {
  const sale = l => base(l.e || [l.x, l.y], l.z), llega = l => base(l.d || l.e || [l.x, l.y], l.z); let n = 0;
  for (const a of M.L) for (const b of M.L) { if (a === b) continue; const Q = ruta(M, sale(a), llega(b)); let mal = 0; for (let i = 1; i < Q.length; i++) { if (Math.abs(Q[i].z - Q[i - 1].z) > .1) continue; const s = Math.ceil(Math.hypot(Q[i].x - Q[i - 1].x, Q[i].y - Q[i - 1].y) / .1) || 1; for (let k = 0; k <= s; k++) if (choca({x: Q[i - 1].x + (Q[i].x - Q[i - 1].x) * k / s, y: Q[i - 1].y + (Q[i].y - Q[i - 1].y) * k / s, z: Q[i].z})) mal++; } n++; assert.ok(mal <= 3, `${a.a} → ${b.a}: ${mal}`); }
  assert.ok(n > 500);
});
test('cada quien en el área de lo que hace, y quien recibe tiene asiento en la sala de espera', () => {
  const ag = [['a', 'Analista de mercado'], ['b', 'Guionista'], ['c', 'Editor de video'], ['d', 'Publicador'], ['e', 'Comunidad'], ['f', 'Jefa de revisión']].map(([id, role]) => ({id, role})), {casa, espera} = reparte(M, ag, new Set(['b', 'c', 'd']));
  assert.deepStrictEqual(ag.slice(1).map(a => casa.get(a.id).a), ['biblioteca', 'estudio', 'publicar', 'mensajes', 'tablero']); for (const k of ['b', 'c', 'd']) assert.strictEqual(espera.get(k).a, 'espera'); assert.ok(!espera.has('a'));
  const m = Array.from({length: 18}, (_, i) => ({id: 'x' + i, role: ['Guionista', 'Revisor', 'Editor', 'Comunidad', 'Publicador', 'Analista'][i % 6]})); assert.strictEqual(new Set(reparte(M, m, new Set()).casa.values()).size, 18);
});
test('nadie camina por caminar: solo para entregar, ir a su área o esperar', () => { const s = lee('js/refugio.js'); assert.ok(!/Math\.random\(\)[^;]{0,80}anda\(/.test(s)); assert.ok(!/setInterval\([^)]*anda/.test(s)); });
test('todo lo que pide el plano existe y se mueve sin trabar la página', () => {
  for (const x of ['cuarto', 'cielo', 'monte', 'aurora1', 'aurora2', 'brasa', 'fuego', 'fuego-quieto', 'carpeta', ...P.muebles.map(m => m.n)]) assert.ok(fs.existsSync(`${R}refugio/${x}.webp`), x);
  for (const f of ['css/refugio.css', 'css/nova.css']) { const css = lee(f).replace(/backdrop-filter:none/g, ''); assert.ok(!/backdrop-filter|stroke-dashoffset|background-attachment/.test(css), f); for (const k of css.match(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g) || []) assert.ok(!/[{;](left|top|width|height|box-shadow|filter|margin)[\w-]*:/.test(k), k.slice(0, 80)); }
});
test('ninguna sala perdió una de sus partes al pasar al panel', () => {
  const d = lee('js/panel-salas.js'), sala = k => { const i = d.indexOf(`def('${k}'`), j = d.indexOf("\n  def('", i + 5); return d.slice(i, j < 0 ? undefined : j); };
  for (const [f, k] of [['dia', 'zelda'], ['nahual', 'nahual'], ['vortex-redes', 'vortex']]) { const T = lee(`js/${f}.js`).match(/TABS = \[(.*?)\]\s*(?:,\s*\w+ =|;)/s)[1], K = [...T.matchAll(/\['(\w*)', '/g)].map(x => x[1]); assert.ok(K.length >= 3, k); for (const t of K) assert.ok(t === 'equipo' ? /equipoMas/.test(sala(k)) : sala(k).includes(`['${t}', '`), `${k}: ${t}`); }
  for (const t of ['', 'revisar', 'semana', 'proyectos', 'clientes', 'analista', 'ajustes']) assert.ok(sala('exito').includes(`['${t}', '`), 'exito: ' + t); assert.ok(/SalaRadar\.ajustes\(\)/.test(sala('radar')));
  const a = lee('js/app.js'); for (const t of ['liga', 'sesiones', 'ajustes', 'memoria', 'revision', 'consumo']) assert.ok(a.includes(`['${t}', '`), t); for (const h of ['#/historial', '#/revision', '#/memoria', '#/consumo', '#/editor/nueva', '#/pendientes']) assert.ok(lee('index.html').includes(`href="${h}"`), h);
});
test('cada archivo de la página existe y está en la copia sin conexión', () => { const sw = lee('sw.js'); for (const m of lee('index.html').matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)/g)) { assert.ok(fs.existsSync(R + m[1]), m[1]); assert.ok(sw.includes(m[1]), 'sw: ' + m[1]); } });

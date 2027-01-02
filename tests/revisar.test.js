/* Por revisar: cada botón que se ve en el inicio hace algo de verdad, y se puede deshacer */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), R = __dirname + '/../', lee = f => fs.readFileSync(R + f, 'utf8');
const M = {SalaDia: 'js/dia.js', SalaNahual: 'js/nahual.js', SalaVortex: 'js/vortex-redes.js', SalaExito: 'js/exito.js'};
for (const [m, f] of Object.entries(M)) test(`${m} dice qué tiene, lo enseña y lo resuelve`, () => {
  const s = lee(f), pub = s.slice(s.lastIndexOf('window.' + m + ' = {')).slice(0, 200); for (const k of ['lista', 'ver', 'resuelve', 'fresca']) assert.ok(pub.includes(k), k);
  const i = s.lastIndexOf('async function resuelve('), fn = s.slice(i, s.indexOf('\n  }\n', i)), L = s.slice(s.lastIndexOf('const lista = '), i), ac = new Set([...L.matchAll(/\[+'(\w+)', (?:'|i\.no)/g)].map(x => x[1]).concat([...L.matchAll(/bt\('(\w+)'/g)].map(x => x[1]), [...L.matchAll(/data-pe="(\w+)"/g)].map(x => x[1]))); ac.delete('abre'); assert.ok(ac.size >= 2, [...ac].join());
  for (const a of ac) if (!['si', 'done', 'snooze'].includes(a)) assert.ok(fn.includes(`'${a}'`), `${m}: «${a}» no hace nada`); assert.ok(/undo:/.test(fn));
});
test('el dinero no pasa por la IA y «No fui yo» no cierra el cargo', () => { const s = lee('js/dia.js'), i = s.indexOf('async function resuelve('), fn = s.slice(i, s.indexOf('\n  }\n', i)); assert.ok(!/api\('(draft|add)'/.test(fn)); assert.ok(/s === 'no' \? 'open'/.test(fn)); });
test('sin parches: una sola pantalla para resolver', () => { assert.ok(/SalaRevisar/.test(lee('js/app.js'))); assert.ok(lee('sw.js').includes('js/revisar.js')); assert.ok(!/filaPend/.test(lee('js/app.js'))); });

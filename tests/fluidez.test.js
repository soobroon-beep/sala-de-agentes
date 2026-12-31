/* La página no se traba: lo 3D va en hilos aparte y solo Zelda sigue el mouse */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), lee = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
test('las criaturas no siguen el mouse ni se dibujan en la página', () => {
  for (const f of ['src/criaturas/motor.js', 'js/criaturas.js', 'js/criaturas-3d.js', 'js/fluidez.js']) assert.ok(!/pointermove|mousemove/.test(lee(f)), f);
  assert.match(lee('js/criaturas.js'), /new Worker\(url\)/); assert.match(lee('js/zelda-hilo.js'), /new Worker\(src\)/); assert.match(lee('js/zelda-hilo.js'), /pointermove/);
});
test('Zelda se carga por su hilo y todo queda guardado para abrir sin conexión', () => {
  const h = lee('index.html'), sw = lee('sw.js'); assert.ok(!/<script src="zelda\/zelda\.js/.test(h)); assert.ok(h.indexOf('js/zelda-hilo.js') < h.indexOf('js/fluidez.js'));
  for (const f of ['js/zelda-hilo.js', 'js/criaturas-3d.js', 'zelda/zelda.js?v=2']) assert.ok(sw.includes("'" + f + "'"), f); assert.match(lee('js/zelda-hilo.js'), /zelda\.js\?v=2/);
});

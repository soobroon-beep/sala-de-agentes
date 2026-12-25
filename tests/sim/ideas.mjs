/* ¿El equipo de edición tiene ideas distintas? Ciro (con la IA de verdad) dirige varias historias INVENTADAS y se compara qué decide en cada una.
   No filma, no publica ni avisa. Uso: GROQ_KEY=… node tests/sim/ideas.mjs [cuántas] */
import {createRequire} from 'module'; import * as g from '../../worker/groq.mjs';
const require = createRequire(import.meta.url), B = require('../../server/pro/banco.js'), D = require('../../server/pro/direccion.js');
const CASOS = [
  ['Gato samurái en el brazo', 'Un *samurái* que casi no cabía', ['Me pidieron un gato con casco.', 'No cabía en el brazo.', 'Lo acomodé con la pata arriba.', 'Y así quedó.']],
  ['Dragón en toda la espalda, cinco sesiones', 'Cinco sesiones para *un* dragón', ['Empezamos por la cabeza.', 'La segunda sesión fue pura escama.', 'La sombra se llevó dos días.', 'Hoy lo terminamos.']],
  ['Retrato de su abuela, homenaje', 'Lo que ella *cantaba*', ['Trajo una foto vieja.', 'Era su abuela.', 'Cuidé cada arruga.', 'No dijo nada, solo la vio.']],
  ['Cover de un nombre con una carpa koi', 'Debajo hay un *nombre*', ['Aquí decía otra cosa.', 'La tinta vieja no se borra, se esconde.', 'La escama más oscura va justo encima.', 'Ya no se lee.']],
  ['Calavera con flores, línea gruesa', 'Una sola *línea*', ['No levanté la mano.', 'Si tiemblas se nota.', 'Luego el negro.', 'Listo.']],
  ['Mariposa pequeña en la muñeca', 'El más chico *también* cuesta', ['Mide cuatro centímetros.', 'Aquí un milímetro es mucho.', 'Trabajé con lupa.', 'Así quedó.']]];
const R = require('../../server/nahual/ia.js').respaldo(g, console.log), ia = (sis, u, o) => R(sis, u, {temperature: o.temperature, max: o.max + 900, maxWaitMs: 170e3, effort: 'medium', prefer: 'openai/gpt-oss-120b'}), hist = [], n = Math.min(CASOS.length, +process.argv[2] || 6); let con = 0;
for (let i = 0; i < n; i++) { const [desc, gancho, voz] = CASOS[i];
  const d = {desc, about: '', gancho, T: 40, voz: true, clips: [1, 2, 3, 4, 5].map(k => ({n: k, tipo: k < 5 ? 'video' : 'foto', dur: k < 5 ? 12 : 0, tag: k === 1 ? 'diseno' : ''})), escenas: voz.map((v, k) => ({voz: v, fin: k === 3})), hist};
  const c = await D.concepto(d, {ia, srv: null, log: console.log}); if (c.ia) con++; hist.unshift({id: 'x' + i, date: Date.now() - (n - i) * 6e4, rating: 0, receta: c.receta, style: c.receta.look});
  console.log(`\n${desc}${c.ia ? '' : '  [SIN IA]'}\n  idea: ${c.idea}\n  ${B.dice(c.receta)}\n  por qué: ${c.por}`); }
console.log('\nVARIEDAD (opciones distintas en ' + n + ' reels):'); for (const p of B.PARTES) console.log(`  ${p}: ${new Set(hist.flatMap(h => [].concat(h.receta[p]))).size} de ${Object.keys(B.BANCO[p]).length}`);
console.log(`\nCon IA: ${con} de ${n}`); process.exit(con < n / 2 ? 1 : 0);

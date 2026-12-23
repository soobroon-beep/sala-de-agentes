/* Reconstruye js/criaturas-3d.js y los retratos. Necesita (fuera del repo): npm i three esbuild playwright-core, y Chrome.
   Uso: node src/criaturas/build.mjs <carpeta con node_modules> [retratos] */
import {createRequire} from 'module'; import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const dir = path.resolve(process.argv[2] || '.'), req = createRequire(dir + '/x.js'), aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.resolve(aqui, '../..');
await req('esbuild').build({entryPoints: [aqui + '/index.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: raiz + '/js/criaturas-3d.js', nodePaths: [dir + '/node_modules'], legalComments: 'none', banner: {js: '/* Generado por src/criaturas/build.mjs · incluye three.js (licencia MIT, threejs.org) */'}});
console.log('js/criaturas-3d.js', Math.round(fs.statSync(raiz + '/js/criaturas-3d.js').size / 1024) + ' KB');
if (process.argv[3]) {
  const b = await req('playwright-core').chromium.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), p = await b.newPage(); await p.addScriptTag({path: raiz + '/js/criaturas-3d.js'});
  const o = await p.evaluate(() => window.NovaBots3D.retrato(320)), bin = s => Buffer.from(s.split(',')[1], 'base64'); fs.mkdirSync(raiz + '/icons/nova', {recursive: true}); for (const [id, v] of Object.entries(o)) fs.writeFileSync(`${raiz}/icons/nova/${id}.webp`, bin(v.webp));
  await b.close(); console.log(Object.keys(o).length + ' retratos');
}

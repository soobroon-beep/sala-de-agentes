/* Reconstruye js/criaturas-3d.js con el motor y las mallas. Necesita (fuera del repo): npm i esbuild.
   Uso: node src/criaturas/build.mjs <carpeta con node_modules>
   Los dibujos (criaturas/), los retratos (icons/nova/) y mallas.json los hace armar.py; dónde está cada ojo, brazo o pieza se dice en piezas.py. */
import {createRequire} from 'module'; import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const req = createRequire(path.resolve(process.argv[2] || '.') + '/x.js'), aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.resolve(aqui, '../..');
await req('esbuild').build({entryPoints: [aqui + '/index.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: raiz + '/js/criaturas-3d.js', legalComments: 'none', banner: {js: '/* Generado por src/criaturas/build.mjs: no editar aquí */'}});
console.log('js/criaturas-3d.js', Math.round(fs.statSync(raiz + '/js/criaturas-3d.js').size / 1024) + ' KB');

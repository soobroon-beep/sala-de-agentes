/* Prueba del Editor Pro en el servidor de verdad, con una sesión INVENTADA (dibujos hechos con ffmpeg): no toca nada de él, no publica ni avisa.
   Uso: node tests/sim/pro.mjs <carpeta de salida> */
import fs from 'fs'; import path from 'path'; import {execFileSync} from 'child_process'; import {createRequire} from 'module';
const require = createRequire(import.meta.url), {renderWithInkBot} = require('../../server/inkbot-render.js'), dir = path.resolve(process.argv[2] || 'prueba-pro'); fs.mkdirSync(dir, {recursive: true});
const ff = a => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]), clips = [];
['0.2', '1.1', '2.4', '3.6'].forEach((h, i) => { const f = path.join(dir, `clip${i + 1}.mp4`); ff(['-f', 'lavfi', '-i', `mandelbrot=s=540x960:r=30:start_scale=${i + 1}`, '-f', 'lavfi', '-i', 'anoisesrc=a=.03:c=brown', '-t', '9', '-vf', `hue=H=${h}:s=.7,scale=1080:1920`, '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', f]); clips.push({file: f, name: `clip${i + 1}.mp4`}); });
const foto = path.join(dir, 'final.jpg'); ff(['-ss', '5', '-i', clips[3].file, '-frames:v', '1', '-q:v', '2', foto]); clips.push({file: foto, name: 'final.jpg'});
const S = (voz, cells, texto, efecto, fin, montaje) => ({voz, cells, texto, ritmo: 'normal', efecto: efecto || '', fin: !!fin, montaje: montaje || ''});
const scenes = [S('Esta es una prueba del editor nuevo.', [3], ''), S('Aquí el dibujo todavía es una idea.', [11], 'Diseño'), S('El problema es que hay que acomodarlo bien.', [15], 'El reto', 'golpe', false, 'lupa'), S('Primero va la línea, despacio y sin prisa.', [21, 25], 'Línea'), S('Luego la sombra y al final el color.', [30, 34], 'Color', '', false, 'pasos'), S('Y ya terminado se entiende todo.', [37], '', 'destello', true), S('Cuéntame qué te parece.', [37], '', '', true)];
const plan = {story: true, scenes, hook: 'Una *prueba* del editor', lines: [], narration: scenes.map(s => s.voz).join(' '), question: '', caption: '', hashtags: [], day: '', time: '', audioTip: '', endText: 'Agenda por DM', tools: [], title: '', hookType: 'reto', hours: 0};
const out = path.join(dir, 'reel.mp4'), t = Date.now(), r = await renderWithInkBot({clips, story: {plan, voice: true, ctx: '', hook: plan.hook}, desc: 'prueba', about: '', outFile: out, style: process.env.LOOK || undefined, T: 28, log: console.log});
console.log(`\nEDITOR: ${r.editor} · ${Math.round(r.T)} s · voz ${r.voiceEngine} · tardó ${Math.round((Date.now() - t) / 1000)} s`);
console.log('IDEA: ' + (r.idea || '(banco de ideas)')); (r.trail || []).forEach(x => console.log(`  ${x.a || ''} ${x.t}`));
// revisión automática: duración, negros, congelados y una hoja de cuadros chiquita en el registro (todo es inventado, no hay datos suyos)
const rev = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i '${out}' -vf blackdetect=d=0.1,freezedetect=n=-60dB:d=0.8 -af volumedetect -f null - 2>&1 | grep -E 'Duration|black_start|freeze_|mean_volume' || true`]).toString(); console.log(rev);
ff(['-i', out, '-vf', `fps=12/${Math.round(r.T)},scale=150:-1,tile=6x2`, '-frames:v', '1', '-q:v', '9', path.join(dir, 'hoja.jpg')]); console.log('HOJA ' + fs.readFileSync(path.join(dir, 'hoja.jpg')).toString('base64'));
if (r.editor !== 'pro') { console.error('El Editor Pro no terminó: salió con el clásico'); process.exit(1); } process.exit(0);

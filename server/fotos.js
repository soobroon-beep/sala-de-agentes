/* Agentes del Éxito · fotos editadas para el carrusel: la MISMA edición que él ve en el Taller (js/fotos-motor.js), aquí con Node.
   Solo entra si en el proyecto dijo si el tatuaje es a color o en tinta negra (p.foto.tipo). Si algo falla, la foto sale como la subió. */
'use strict';
const M = require('../js/fotos-motor.js'), {execFileSync} = require('child_process'), fs = require('fs');
const LADO = 2400; // Instagram recibe 1080×1350: con esto sobra detalle y es rápido
const medidas = f => { const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim().split(',').map(Number); return [w, h]; };
function lee(f, png) { // ffmpeg endereza la foto según cómo se tomó; por eso se mide después de convertirla
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-vf', `scale='min(1,${LADO}/max(iw,ih))*iw':-1:flags=lanczos`, '-frames:v', '1', png]); const [W, H] = medidas(png);
  const d = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {maxBuffer: 2e9}); fs.unlinkSync(png); return {W, H, d: new Uint8ClampedArray(d.buffer, d.byteOffset, d.length)};
}
const opciones = t => ({tipo: t.tipo, fuerza: t.F || 1});
const conLuz = (t, k) => t.luces && t.luces[k] != null ? !!t.luces[k] : t.luz == null ? t.tipo === 'negro' : !!t.luz; // lo que eligió para esa foto (igual que en js/exito.js)
function edita(im, D, R, sem, luz, out) {
  const {W, H, d} = im, mp = M.prepara(D, R, sem), m = M.margen(W, H), o = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y += 256) { const ya = Math.max(0, y - m), yb = Math.min(H, y + 256 + m), y1 = Math.min(H, y + 256); o.set(M.franja(d.subarray(ya * W * 4, yb * W * 4), W, H, ya, y, y1, R, mp)[luz ? 1 : 0], y * W * 4); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-pix_fmt', 'yuvj444p', '-q:v', '2', out], {input: o}); return out;
}
/* archivos: [{file, k}] las fotos del carrusel (k = nombre|tamaño) · foto: lo que guardó el Taller en el proyecto → rutas ya editadas, en el mismo orden */
function juego(archivos, foto, log = () => {}) {
  if (!foto || !foto.tipo || !archivos.length) return archivos.map(x => x.file); let med = foto.med && foto.med.pielL ? foto.med : null;
  if (!med) med = M.resume(archivos.map(({file: f}) => { const im = lee(f, f + '.m.png'), D = M.mide(M.reduce(im.d, im.W, im.H)); delete D.m; return D; }));
  const R = M.receta(med, opciones(foto));
  return archivos.map(({file: f, k}, i) => { try { const im = lee(f, f + '.e.png'); return edita(im, M.mide(M.reduce(im.d, im.W, im.H)), R, i, conLuz(foto, k), f.replace(/\.[a-z0-9]+$/i, '') + '-edit.jpg'); } catch (e) { log('  foto sin editar: ' + String(e.message).slice(0, 100)); return f; } });
}
module.exports = {juego, opciones, conLuz};

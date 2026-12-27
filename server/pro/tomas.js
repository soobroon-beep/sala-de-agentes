/* Editor Pro · TOMAS: con ffmpeg corta cada toma del archivo original, le pone su rampa de velocidad, la encuadra,
   la estabiliza si viene movida, la limpia y le da el color del look. HyperFrames recibe cada toma lista, cuadro por cuadro. */
'use strict';
const fs = require('fs'), path = require('path'), {execFile, execFileSync} = require('child_process');
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), n4 = x => +(+x).toFixed(4), par = x => Math.max(2, Math.round(x / 2) * 2);
const ff = a => new Promise((ok, ko) => execFile('ffmpeg', ['-y', '-loglevel', 'error', ...a], {maxBuffer: 32e6}, (e, so, se) => e ? ko(new Error('ffmpeg: ' + String(se || e.message).trim().split('\n').slice(-2).join(' ').slice(0, 260))) : ok()));

/* Color de cada look, en una sola tabla (.cube) para que sea rápido. Cuida la piel y los tonos del tatuaje: contraste, saturación
   y una tinta ligera en sombras y luces. [curva en sombras, curva en luces, saturación, brillo, tinta sombras rgb, tinta luces rgb] */
const COLOR = {
  base: [.025, .035, 1.1, .01, [0, 0, 0], [0, 0, 0]], calido: [.025, .035, 1.1, .005, [0, 0, -.005], [.016, .003, -.016]], punch: [.05, .05, 1.1, 0, [0, 0, 0], [0, 0, 0]], suave: [.008, .012, 1.07, .015, [0, 0, 0], [0, 0, 0]],
  cine: [.03, .035, 1.03, -.005, [-.03, .002, .03], [.034, .006, -.035]], japon: [.028, .035, 1.08, .004, [.008, 0, -.004], [.016, .002, -.016]], dark: [.075, .025, .87, -.012, [0, 0, .006], [.006, 0, 0]],
  neon: [.03, .035, 1.27, 0, [.02, -.004, .05], [.01, 0, .02]], mono: [.05, .05, 0, .01, [0, 0, 0], [0, 0, 0]], vintage: [-.03, -.02, .87, 0, [.03, .012, -.01], [.012, 0, -.04]]
};
function cubo(g, bn, dir) {
  const f = path.join(dir, `color-${g}${bn ? '-bn' : ''}.cube`); if (fs.existsSync(f)) return f;
  const [so, lu, sat, br, ts, tl] = COLOR[g] || COLOR.base, N = 33, L = ['LUT_3D_SIZE 33'], cv = x => x - so * Math.sin(Math.PI * cl(x / .5, 0, 1)) * (x < .5 ? 1 : 0) + lu * Math.sin(Math.PI * cl((x - .5) / .5, 0, 1)) * (x > .5 ? 1 : 0);
  for (let b = 0; b < N; b++) for (let gg = 0; gg < N; gg++) for (let r = 0; r < N; r++) {
    let c = [r, gg, b].map(v => cv(v / (N - 1))), y = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; const sh = Math.pow(1 - y, 2) * Math.min(1, y * 6), hi = y * (1 - Math.pow(y, 6)); // ni el negro ni el blanco se pintan
    c = c.map((v, i) => y + (v - y) * (bn ? 0 : sat) + br + (bn ? 0 : ts[i] * sh + tl[i] * hi)); L.push(c.map(v => cl(v, 0, 1).toFixed(5)).join(' '));
  }
  fs.writeFileSync(f, L.join('\n') + '\n'); return f;
}
const color = (g, bn, dir) => `lut3d=file=${cubo(g, bn, dir)}`;

/* Tiempo: en qué segundo del reel cae cada segundo del clip (rampas incluidas), como suma de tramos rectos */
function nudos(s, D, pre, post) {
  const V = s.speed || 1, r = s.ramp && s.ramp.length > 2 ? s.ramp : [0, 1], d = s.outDur || D, m = r.length - 1, k = [];
  const v0 = Math.max(.2, r[1] * m * V), v1 = Math.max(.2, (1 - r[m - 1]) * m * V);
  if (pre > 0) k.push([-pre * v0, -pre]);
  r.forEach((c, i) => k.push([c * d * V, i / m * d])); const extra = D - d + post; if (extra > .001) k.push([d * V + extra * v1, d + extra]);
  return k; // [segundo del clip desde srcStart, segundo de la toma]
}
function setpts(k, off) { // off: cuánto antes de srcStart empieza lo que lee ffmpeg
  const t0 = k[0][1], p = []; for (let i = 0; i < k.length - 1; i++) { const a = k[i][0] + off, b = k[i + 1][0] + off; if (b - a > 1e-5) p.push(`${n4((k[i + 1][1] - k[i][1]) / (b - a))}*clip(T-${n4(a)},0,${i === k.length - 2 ? 1e4 : n4(b - a)})`); }
  return {expr: `(${p.join('+')})/TB`, t0};
}
/* centro del encuadre que sigue a la aguja (o fijo) */
function sigue(track, eje, c, off) {
  if (!track || track.length < 3) return String(n4(c)); const v = track.map(x => c * .45 + x[eje] * .55), q = track.map((x, i) => [x[0] - off, (v[Math.max(0, i - 1)] + v[i] * 2 + v[Math.min(v.length - 1, i + 1)]) / 4]);
  let e = String(n4(q[0][1])); for (let i = 0; i < q.length - 1; i++) { const d = q[i + 1][0] - q[i][0]; if (d > .02) e += `+${n4((q[i + 1][1] - q[i][1]) / d)}*clip(t-${n4(q[i][0])},0,${n4(d)})`; } return e;
}
/* j: {src, out, w0,h0 (tamaño del archivo), start, D, pre, post, s (toma), z (acercamiento), cx, cy, ow, oh, track, fps, grade, bn, stab, blur} */
async function toma(j) {
  const k = nudos(j.s || {speed: 1}, j.D, j.pre || 0, j.post || 0), a = j.start + k[0][0], ss = Math.max(0, a), off = j.start - ss, need = k[k.length - 1][0] - k[0][0], tot = (j.pre || 0) + j.D + (j.post || 0);
  const ar = j.ow / j.oh, cov = j.w0 / j.h0 > ar ? [j.h0 * ar, j.h0] : [j.w0, j.w0 / ar], cw = par(cl(cov[0] / j.z, 16, j.w0)), ch = par(cl(cov[1] / j.z, 16, j.h0)); // recorte en el archivo original
  const {expr} = setpts(k, off), v = []; let trf = '';
  if (j.stab) { // estabilizador de dos pasadas (solo clips movidos). «copy» es obligatorio: sin él, ffmpeg 8 escribe sobre los cuadros que el decodificador aún usa y la toma se deshace
    trf = j.out + '.trf'; try { await ff(['-ss', n4(ss), '-t', n4(need + .4), '-i', j.src, '-vf', `vidstabdetect=shakiness=5:accuracy=6:stepsize=12:result=${trf}`, '-f', 'null', '-']); v.push('copy', `vidstabtransform=input=${trf}:smoothing=18:zoom=3:optzoom=0:interpol=bilinear`); } catch { trf = ''; }
  }
  v.push(`crop=w=${cw}:h=${ch}:x='clip((${sigue(j.track, 1, j.cx, ss)})*iw-ow/2,0,iw-ow)':y='clip((${sigue(j.track, 2, j.cy, ss)})*ih-oh/2,0,ih-oh)'`);
  if ((j.s && j.s.speed || 1) >= 1.6) v.push('tmix=frames=2'); // lo rápido lleva desenfoque de movimiento natural
  v.push(`setpts='${expr}'`, `fps=${j.fps}:start_time=0`, `scale=${par(j.ow)}:${par(j.oh)}:flags=lanczos`, 'hqdn3d=1:1:2.5:2.5', color(j.grade, j.bn, path.dirname(j.out)), 'unsharp=5:5:.45:3:3:0', ...(j.blur ? [`gblur=sigma=${j.blur}`, 'eq=brightness=-.12'] : []), `tpad=stop_mode=clone:stop_duration=${n4(tot)}`, 'format=yuv420p');
  await ff(['-ss', n4(ss), '-t', n4(need + .4), '-i', j.src, '-an', '-vf', v.join(','), '-t', n4(tot), '-r', String(j.fps), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-g', String(j.fps), '-movflags', '+faststart', j.out]);
  if (trf) fs.rmSync(trf, {force: true}); if (!fs.existsSync(j.out) || fs.statSync(j.out).size < 2000) throw new Error('una toma salió vacía'); return j.out;
}
/* foto (o cuadro fijo de un clip) con el mismo color; w = ancho máximo que se va a ver */
async function foto(j) {
  const src = j.t != null ? ['-ss', n4(j.t), '-i', j.src] : ['-i', j.src], v = [];
  if (j.crop) { const ar = j.ow / j.oh, cov = j.w0 / j.h0 > ar ? [j.h0 * ar, j.h0] : [j.w0, j.w0 / ar], cw = Math.round(cov[0] / j.z), ch = Math.round(cov[1] / j.z); v.push(`crop=${cw}:${ch}:${Math.round(cl(j.cx * j.w0 - cw / 2, 0, j.w0 - cw))}:${Math.round(cl(j.cy * j.h0 - ch / 2, 0, j.h0 - ch))}`, `scale=${par(j.ow)}:${par(j.oh)}:flags=lanczos`); }
  else v.push(`scale='min(iw,${par(j.w)})':-2:flags=lanczos`);
  v.push('format=yuv444p', color(j.grade, j.bn, path.dirname(j.out)), 'unsharp=5:5:.4:3:3:0', ...(j.blur ? [`gblur=sigma=${j.blur}`, 'eq=brightness=-.12'] : []));
  await ff([...src, '-vf', v.join(','), '-frames:v', '1', '-q:v', '2', '-pix_fmt', 'yuvj444p', j.out]); return j.out;
}
/* tamaño real de un archivo ya con su giro */
function tam(f) { const o = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation:stream_tags=rotate:format=duration', '-of', 'json', f]).toString()), s = o.streams[0], r = Math.abs(+((s.side_data_list || []).map(x => x.rotation).find(x => x != null) || (s.tags || {}).rotate || 0)) % 180; return {w: r ? s.height : s.width, h: r ? s.width : s.height, dur: +(o.format || {}).duration || 0}; }
/* varias a la vez, sin ahogar al servidor */
async function enTandas(L, n, fn) { const q = L.slice(); await Promise.all(Array.from({length: n}, async () => { while (q.length) await fn(q.shift()); })); }
module.exports = {toma, foto, tam, enTandas, nudos, setpts, cubo, COLOR};

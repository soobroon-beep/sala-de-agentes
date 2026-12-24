/* Recortes: de tu video largo salen los mejores momentos en vertical, con subtítulos palabra por palabra y el Criptonahual moviendo la boca con tu voz.
   Escucha con Whisper (Groq, gratis) → la IA escoge ideas completas → se quitan los silencios → se filma con el mismo estudio de la miniserie. */
'use strict';
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const est = require('./estudio.js'), red = require('./redactor.js');
const ff = a => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], {stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 1e8});
const info = f => { const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', f])), v = j.streams.find(s => s.codec_type === 'video'); return {dur: +j.format.duration, w: v ? v.width : 0, h: v ? v.height : 0, audio: j.streams.some(s => s.codec_type === 'audio')}; };

async function escucha(file, dir, key, dur, log) { // palabras con su tiempo, por tramos de 15 minutos
  const out = []; for (let t = 0, k = 0; t < dur; t += 900, k++) {
    const a = path.join(dir, `oir${k}.mp3`); ff(['-ss', String(t), '-t', '900', '-i', file, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '40k', a]);
    for (let n = 0; ; n++) {
      const fd = new FormData(); fd.append('file', new Blob([fs.readFileSync(a)]), 'a.mp3'); fd.append('model', 'whisper-large-v3-turbo'); fd.append('language', 'es'); fd.append('response_format', 'verbose_json'); fd.append('timestamp_granularities[]', 'word'); fd.append('prompt', 'Trading, VORTEX, Bitcoin, soporte, resistencia, stop loss, liquidaciones, BingX.');
      const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {method: 'POST', headers: {authorization: 'Bearer ' + key}, body: fd, signal: AbortSignal.timeout(180e3)}).catch(e => ({ok: false, status: e.message, headers: new Map()}));
      if (r.ok) { for (const w of (await r.json()).words || []) if (+w.end > +w.start) out.push([String(w.word).trim(), +w.start + t, +w.end + t]); break; }
      if (n >= 5) throw new Error('No pude escuchar el video (' + r.status + ')'); await new Promise(o => setTimeout(o, Math.min(120, +(r.headers.get('retry-after') || 0) || 20 * (n + 1)) * 1000));
    } log(`  escuché ${Math.min(dur, t + 900) / 60 | 0} de ${dur / 60 | 0} min`); fs.unlinkSync(a); }
  return out;
}
/* palabras → frases (por signos o por pausas) */
function frases(ws) { const r = []; let c = []; for (let i = 0; i < ws.length; i++) { c.push(ws[i]); const n = ws[i + 1], p = n ? n[1] - ws[i][2] : 9; if (p > 1.1 || (c.length > 5 && (/[.!?…]$/.test(ws[i][0]) || p > .55)) || c.length >= 34) { r.push({a: c[0][1], b: ws[i][2], t: c.map(x => x[0]).join(' '), ws: c}); c = []; } } if (c.length) r.push({a: c[0][1], b: c[c.length - 1][2], t: c.map(x => x[0]).join(' '), ws: c}); return r; }
/* sin silencios largos: tramos del video original que se quedan */
function tramos(ws, a, b) { const w = ws.filter(x => x[1] >= a - .01 && x[2] <= b + .01), r = []; for (const x of w) { const u = r[r.length - 1]; if (u && x[1] - u[1] < .65) u[1] = x[2]; else r.push([x[1], x[2]]); } return r.map(([p, q], i) => [Math.max(i ? r[i - 1][1] + .02 : 0, p - .12), q + .18]); }
function valida(L, F, reglas, max) { // de 18 a 58 segundos, ideas completas y sin encimarse
  const ok = []; for (const c of (Array.isArray(L) ? L : []).filter(c => c && Number.isInteger(c.de) && Number.isInteger(c.a) && c.de >= 0 && c.a >= c.de && c.a < F.length).sort((x, y) => (+y.puntos || 0) - (+x.puntos || 0))) {
    const A = F[c.de].a, B = F[c.a].b, tr = tramos(F.slice(c.de, c.a + 1).flatMap(f => f.ws), A, B), d = tr.reduce((s, [p, q]) => s + q - p, 0), txt = F.slice(c.de, c.a + 1).map(f => f.t).join(' ');
    if (d < 18 || d > 58 || (+c.puntos || 0) < 6 || reglas.insegura(txt) || ok.some(o => A < o.B && B > o.A)) continue; ok.push({A, B, tr, d, txt, F: F.slice(c.de, c.a + 1), titulo: String(c.titulo || '').slice(0, 60), gancho: String(c.gancho || '').slice(0, 60), por: String(c.por || '').slice(0, 160), puntos: +c.puntos}); if (ok.length >= max) break;
  } return ok; }
async function escoge(F, ai, reglas, nota, max) {
  const T = []; for (let i = 0, s = 0; i < F.length; i = s) { let n = 0; while (s < F.length && n < 9000) n += F[s++].t.length + 12; const b = F.slice(i, s); const j = await ai(red.SIS, `Esta es la transcripción de un video largo de trading, por frases numeradas. Escoge hasta ${max} fragmentos que funcionen SOLOS como video corto de 20 a 55 segundos.\nBUENOS: una enseñanza completa, una confesión, un error con su lección, una explicación clara. Empiezan con una frase fuerte y terminan con la idea cerrada.\nMALOS: saludos, «como les decía», órdenes de compra o venta, predicciones, partes que no se entienden sin lo de antes.\n${nota ? 'El dueño pide: ' + nota + '\n' : ''}Si no hay ninguno bueno, devuelve la lista vacía.\n${b.map((f, k) => `${i + k} [${Math.round(f.b - f.a)}s] ${f.t}`).join('\n')}\n"gancho": máximo 6 palabras para poner en pantalla, fiel a lo que se dice. "titulo": máximo 5 palabras. "puntos" de 1 a 10. {"cortes":[{"de":0,"a":0,"titulo":"","gancho":"","por":"","puntos":0}]}`).catch(() => null); if (j) T.push(...(j.cortes || [])); }
  return valida(T, F, reglas, max);
}
const ENC = {izquierda: .02, centro: .19, derecha: .36};
async function arma(file, c, dir, salida, {encuadre = 'centro', log = console.log, solo} = {}) {
  fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(path.join(dir, 'c'), {recursive: true}); const v = info(file), partes = [];
  c.tr.forEach(([a, b], i) => { const f = path.join(dir, `t${i}.mp4`); ff(['-ss', a.toFixed(3), '-t', (b - a).toFixed(3), '-i', file, '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '1', f.replace('.mp4', '.mov')]); partes.push(f.replace('.mp4', '.mov')); });
  const lista = path.join(dir, 'l.txt'), jun = path.join(dir, 'j.mov'); fs.writeFileSync(lista, partes.map(p => `file '${path.resolve(p)}'`).join('\n')); ff(['-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', jun]);
  const ar = 1080 / 1040, cw = Math.min(v.w, v.h * ar), ch = cw / ar, x = v.w > v.h * 1.15 ? Math.min(v.w - cw, v.w * (ENC[encuadre] ?? .19)) : (v.w - cw) / 2, y = Math.max(0, (v.h - ch) * (v.h > v.w ? .3 : .5));
  ff(['-i', jun, '-vf', `crop=${cw | 0}:${ch | 0}:${x | 0}:${y | 0},scale=1080:1040:flags=lanczos,fps=30`, '-q:v', '3', path.join(dir, 'c', '%05d.jpg')]); const wav = path.join(dir, 'voz.wav'); ff(['-i', jun, '-af', 'highpass=f=70,loudnorm=I=-16:TP=-2:LRA=9', '-ac', '1', '-ar', '48000', wav]);
  const nf = fs.readdirSync(path.join(dir, 'c')).length, pcm = fs.readFileSync(wav).subarray(44), N = 1600, env = []; for (let i = 0; i + N * 2 <= pcm.length; i += N * 2) { let s = 0; for (let k = 0; k < N; k += 4) { const q = pcm.readInt16LE(i + k * 2) / 32768; s += q * q; } env.push(+Math.sqrt(s / (N / 4)).toFixed(4)); }
  const nt = t => { let o = 0; for (const [a, b] of c.tr) { if (t < a) return o; if (t <= b) return o + t - a; o += b - a; } return o; }, lineas = c.F.map(f => { const ws = f.ws.map(([w, a, b]) => [w, +nt(a).toFixed(3), +nt(b).toFixed(3)]); return {w: 'C', t: f.t, ws, t0: ws[0][1], dur: ws[ws.length - 1][2] - ws[0][1], env: []}; });
  const g = {corte: true, titulo: c.titulo || 'Cripto Nahual', sub: 'Con Cripto Nahual', gancho: c.gancho, nf, env, lineas, T: nf / 30 + 2.4}; if (solo) return est.filma(g, path.join(dir, 'foto'), {log, solo, cuadros: path.join(dir, 'c')});
  const mudo = await est.filma(g, path.join(dir, 'mudo.mp4'), {log, cuadros: path.join(dir, 'c')}); ff(['-i', mudo, '-i', wav, '-c:v', 'copy', '-af', 'apad=pad_dur=2.4,loudnorm=I=-14:TP=-1.5:LRA=9', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', '-movflags', '+faststart', salida]); return {file: salida, T: g.T, plan: g};
}
module.exports = {escucha, frases, tramos, valida, escoge, arma, info};

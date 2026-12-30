/* Arma el video vertical 1080×1920: la app filmada, cámara, luz, textos, salto a velocidad luz, cierre con el enlace y música.
   g: {T, nota, objs: {id: {tipo: tel|pc|suelto, w, h}}, tomas: [{obj, dir, de, en}], K: {id: [[segundo, cámara, dura]]}, textos: [[de, a, texto, 'abajo'?]], fin: {t, txt, link}}
   en = segundo del video donde entra la toma · de = desde qué segundo de la toma. Las cámaras se explican en escena.html. */
'use strict';
const fs = require('fs'), path = require('path'), {spawn, execFileSync} = require('child_process'), est = require('../nahual/estudio.js'), {VX} = require('./app.js');
async function monta(g, salida, {log = console.log, solo = null} = {}) {
  const br = await est.pw().chromium.launch({executablePath: process.env.CHROMIUM || est.CHROME(), args: ['--no-sandbox']}), N = Math.round(g.T * 30), t0 = Date.now(), dat = g.tomas.map(x => Object.assign(JSON.parse(fs.readFileSync(path.join(x.dir, 'toques.json'))), {N: fs.readdirSync(x.dir).filter(f => /\.jpg$/.test(f)).length})), golpes = [];
  try {
    const p = await (await br.newContext({viewport: {width: 1080, height: 1920}})).newPage(); p.on('pageerror', e => log('  escena: ' + e.message.slice(0, 160)));
    await p.route('**/*', rt => { const u = new URL(rt.request().url()).pathname, f = u.startsWith('/vx/') ? path.join(VX(), u.slice(4)) : u.startsWith('/t/') ? path.join(g.tomas[+u.split('/')[2]].dir, path.basename(u)) : path.join(__dirname, 'escena.html'); return fs.existsSync(f) ? rt.fulfill({path: f}) : rt.abort(); });
    await p.goto('http://escena.local/'); await p.evaluate(x => window.pon(x), g);
    const Vy = g.tomas.map((x, i) => { let y = null; return (dat[i].vela || []).map(v => v ? (y = y == null ? v[1] : y + (v[1] - y) * .12) : y); }); // la cámara sigue a la vela con suavidad
    const uno = async n => { const t = n / 30, V = {}; g.tomas.forEach((x, i) => { if (t < x.en - 1e-6) return; const d = dat[i], c = Math.min(d.N - 1, Math.round(((x.de || 0) + t - x.en) * 30)), v = V[x.obj] = {src: `/t/${i}/${String(c).padStart(5, '0')}.jpg`}; if (d.vela) { v.vela = d.vela[c]; v.vy = Vy[i][c]; }
        const q = d.toques.find(z => c >= z.n - 11 && c < z.n + 18), f = d.focos.find(z => c >= z.n && c < z.n + z.k); if (q) { v.toque = {x: q.x, y: q.y, k: (c - q.n) / 30}; if (c === q.n) golpes.push([+t.toFixed(3), 'toque']); } if (f) v.foco = {x: f.x, y: f.y, w: f.w, h: f.h, t: (c - f.n) / 30, d: f.k / 30}; });
      await p.evaluate(([n, V]) => window.cuadro(n, V), [n, V]); return p.screenshot({type: 'jpeg', quality: 93}); };
    if (solo) { const r = []; for (const s of solo) { const f = `${salida}-${String(Math.round(s * 100)).padStart(4, '0')}.jpg`; fs.writeFileSync(f, await uno(Math.round(s * 30))); r.push(f); } return r; }
    const mudo = salida.replace(/\.mp4$/, '.mudo.mp4'), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', mudo], {stdio: ['pipe', 'inherit', 'inherit']}), fin = new Promise((ok, ko) => ff.on('close', c => c ? ko(new Error('ffmpeg ' + c)) : ok()));
    for (let n = 0; n < N; n++) if (!ff.stdin.write(await uno(n))) await new Promise(r => ff.stdin.once('drain', r)); ff.stdin.end(); await fin;
    const wav = salida.replace(/\.mp4$/, '.wav'), plan = salida.replace(/\.mp4$/, '.json'); fs.writeFileSync(plan, JSON.stringify({T: g.T, fin: g.fin.t, cambios: Object.values(g.K).flat().filter(k => k[0] > .5 && (k[2] || 1) >= .8).map(k => [k[0] - (k[2] || 1), k[2] || 1]), golpes: golpes.concat(g.golpes || []), tono: g.tono || 0})); execFileSync('python3', [path.join(__dirname, 'musica.py'), plan, wav], {stdio: 'inherit'});
    const tmp = salida.replace(/\.mp4$/, '.tmp.mp4'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mudo, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', tmp]); fs.renameSync(tmp, salida); for (const f of [mudo, wav, plan]) fs.unlinkSync(f);
    log(`  ${path.basename(salida)}: ${g.T} s armados en ${Math.round((Date.now() - t0) / 1000)} s`); return salida;
  } finally { await br.close(); }
}
module.exports = {monta};

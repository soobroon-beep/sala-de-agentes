/* Estudio de Cripto Nahual: guion (datos) → voces → escena cuadro por cuadro → MP4 vertical 1080×1920.
   Uso directo: node estudio.js guion.json salida.mp4   ·   Variables: VORTEX_DIR (copia del repo de VORTEX, solo se lee), KOKORO (voces). */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), {spawn, execFileSync} = require('child_process');
const AQUI = __dirname, RAIZ = path.join(AQUI, '..', '..'), VX = () => process.env.VORTEX_DIR || path.join(RAIZ, '..', 'vortex');
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg'};
const CHROME = () => ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'].find(p => fs.existsSync(p));
const pw = () => { for (const m of ['playwright-core', 'playwright', '/opt/npm-tools/node_modules/playwright']) { try { return require(m); } catch {} } throw new Error('Falta playwright-core'); };

function servidor(cuadros) {
  const vx = path.resolve(VX());
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); let f;
    if (cuadros && /^\/f\/\d{5}\.jpg$/.test(u)) f = path.join(cuadros, path.basename(u)); else
    if (u.startsWith('/n/')) { const n = path.basename(u); f = /woff2$/.test(n) ? path.join(RAIZ, 'fonts', n) : path.join(AQUI, n); } else f = path.join(vx, u === '/' ? 'index.html' : path.normalize(u).replace(/^(\.\.[/\\])+/, ''));
    fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } if (u === '/pixel-model.js') d = String(d).replace("(pose === 'celebrate' ? t * 5 % (Math.PI * 2) : 0)", '0'); /* que festeje sin dar la espalda */ r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); r.end(d); });
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv)));
}
/* cuándo entra cada línea */
function tiempos(g, voz) { let t = g.entrada == null ? .35 : g.entrada; g.lineas.forEach((l, i) => { l.dur = voz[i].dur; l.env = voz[i].env; t += l.pausa || 0; l.t0 = +t.toFixed(3); t += l.dur + (l.aire == null ? .4 : l.aire); }); g.T = +(t + 2.5).toFixed(2); g.golpes = g.lineas.flatMap(l => (l.a || []).filter(a => !['quita', 'sincarta', 'velas'].includes(a[1])).map(a => [l.t0 + (a[0] || 0), a[1] === 'pixel' ? (a[2] === 'cae' ? 'baja' : 'sube') : a[1] === 'carta' ? 'brillo' : 'pop'])).concat([[Math.max(0, g.T - 2.5), 'brillo']]); return g; }

async function pagina(br, port, g, log) {
  const sinVx = !!g.corte; let filmando = false; // ya filmando, VORTEX no debe recargar velas: apagaría las del guion
  const cx = await br.newContext({viewport: {width: 540, height: 960}, serviceWorkers: 'block', isMobile: true, hasTouch: true, deviceScaleFactor: 2, screen: {width: 390, height: 844}, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36'});
  const p = await cx.newPage(); p.on('pageerror', e => log('  escena: ' + e.message.slice(0, 160)));
  const kl = () => { const iv = 36e5, end = Math.floor(Date.now() / iv) * iv, a = []; for (let i = 0; i < 300; i++) { const o = 63000 + 300 * Math.sin(i / 8), c = 63000 + 300 * Math.sin((i + 1) / 8); a.push([end - (299 - i) * iv, o, Math.max(o, c) + 30, Math.min(o, c) - 30, c, 100, 0, '1', 1, '1', '1', '0']); } return a; };
  await p.route('**/*', rt => { const u = rt.request().url(); if (u.startsWith(`http://127.0.0.1:${port}`)) return /tour/.test(u) ? rt.abort() : rt.continue(); if (/klines/.test(u) && !filmando) return rt.fulfill({json: kl(), headers: {'access-control-allow-origin': '*'}}); return rt.abort(); }); // nada sale a internet: VORTEX corre con datos de ejemplo
  await p.addInitScript(() => { try { localStorage.setItem('vx-style', 'clasico'); localStorage.setItem('vx_tour_done', '1'); } catch {} });
  await p.goto(`http://127.0.0.1:${port}/n/escena.html`);
  if (sinVx) { await p.waitForFunction(() => window.inicia && document.getElementById('n').contentWindow.eval('ready'), null, {timeout: 60e3, polling: 300}); await p.evaluate(x => window.inicia(x), g); return p; }
  await p.waitForFunction(() => { const w = document.getElementById('v').contentWindow; return window.PX && w.CCT_DEBUG && w.__cctReplay; }, null, {timeout: 90e3, polling: 300});
  await new Promise(r => setTimeout(r, 3000));
  await p.evaluate(() => { const w = document.getElementById('v').contentWindow, d = w.document; for (const s of ['#plGate', '#vxSplash', '.vt-ov', '#welcome']) d.querySelectorAll(s).forEach(e => e.remove()); if (w.CCTPlans) w.CCTPlans.can = () => true; const b = d.querySelector('.bottom-nav [data-view="chartView"], #tabDock [data-v="chartView"]'); if (b) b.click(); });
  await p.waitForFunction(() => document.getElementById('v').contentWindow.CCT_DEBUG.geo, null, {timeout: 30e3, polling: 300}); await new Promise(r => setTimeout(r, 800)); filmando = true; await p.evaluate(x => window.inicia(x), g); return p;
}
async function filma(g, mudo, {log = console.log, solo = null, cuadros = ''} = {}) {
  const srv = await servidor(cuadros), port = srv.address().port, N = Math.round(g.T * 30), exe = CHROME(); if (!exe) throw new Error('No hay Chrome');
  const br = await pw().chromium.launch({executablePath: exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling']});
  try {
    const p = await pagina(br, port, g, log), t0 = Date.now();
    if (solo) { solo = solo.map(x => x < 1 ? Math.round(x * N) : x); const r = []; let k = 0; const paso = +process.env.PASO || 1; for (let n = 0; n <= Math.max(...solo); n++) { if (n % paso && !solo.includes(n)) continue; const b = await p.evaluate(n => window.cuadro(n), n); if (solo.includes(n)) { const f = `${mudo}-${k++}.jpg`; fs.writeFileSync(f, Buffer.from(b, 'base64')); r.push(f); } } log(`  ${((Date.now() - t0) / (Math.max(...solo) + 1)).toFixed(0)} ms por cuadro`); return r; }
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', mudo], {stdio: ['pipe', 'inherit', 'inherit']});
    const fin = new Promise((ok, ko) => ff.on('close', c => c ? ko(new Error('ffmpeg ' + c)) : ok()));
    for (let n = 0; n < N; n++) { const b = await p.evaluate(n => window.cuadro(n), n); if (!ff.stdin.write(Buffer.from(b, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if (n % 300 === 0) log(`  cuadro ${n} de ${N}`); }
    ff.stdin.end(); await fin; log(`  filmado en ${Math.round((Date.now() - t0) / 1000)} s`); return mudo;
  } finally { await br.close(); srv.close(); }
}
function voces(g, dir) { fs.mkdirSync(dir, {recursive: true}); const f = path.join(dir, 'guion.json'); fs.writeFileSync(f, JSON.stringify(g)); execFileSync('python3', [path.join(AQUI, 'voz.py'), f, dir], {stdio: 'inherit'}); return JSON.parse(fs.readFileSync(path.join(dir, 'voz.json'), 'utf8')); }
async function produce(guion, salida, o = {}) {
  const dir = o.dir || salida + '.tmp', g = tiempos(JSON.parse(JSON.stringify(guion)), voces(guion, dir)), plan = path.join(dir, 'plan.json'); fs.writeFileSync(plan, JSON.stringify(g));
  if (o.solo) return filma(g, path.join(dir, 'foto'), o);
  execFileSync('python3', [path.join(AQUI, 'musica.py'), plan, dir, path.join(dir, 'audio.wav')], {stdio: 'inherit'});
  const mudo = await filma(g, path.join(dir, 'mudo.mp4'), o);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mudo, '-i', path.join(dir, 'audio.wav'), '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', '-movflags', '+faststart', salida]);
  return {file: salida, T: g.T, plan: g};
}
module.exports = {produce, tiempos, filma, voces, servidor, CHROME, pw};
if (require.main === module) produce(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), process.argv[3], process.argv[4] ? {solo: process.argv[4].split(',').map(Number)} : {}).then(r => console.log(r.file || r), e => { console.error(e); process.exit(1); });

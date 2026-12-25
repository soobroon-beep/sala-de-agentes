/* Editor Pro · edita los Reels con HyperFrames (github.com/heygen-com/hyperframes, Apache 2.0), gratis y en el servidor.
   InkBot decide QUÉ se ve (tomas, voz, música y tiempos) y manda su línea de tiempo; aquí se cortan las tomas (tomas.js),
   se arma la escena (montaje.js, escena.js, textos.js) y HyperFrames la filma cuadro por cuadro. Si algo falla, InkBot termina el reel con su motor. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawn, execFileSync} = require('child_process');
const {toma, foto, tam, enTandas} = require('./tomas'), {arma} = require('./escena');
const VERSION = '0.10.72', CASA = process.env.PRO_HOME || path.join(os.homedir(), '.editor-pro'), REC = path.join(__dirname, 'recursos');
const LIMPIO = () => { const e = {}; for (const k of ['PATH', 'HOME', 'TMPDIR', 'LANG', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'http_proxy', 'https_proxy', 'no_proxy', 'NODE_EXTRA_CA_CERTS', 'NODE_OPTIONS', 'HYPERFRAMES_BROWSER_PATH', 'PUPPETEER_EXECUTABLE_PATH', 'LD_LIBRARY_PATH', 'FONTCONFIG_PATH']) if (process.env[k]) e[k] = process.env[k]; return Object.assign(e, {HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', CI: '1'}); }; // sin las llaves del servidor
function corre(cmd, args, {cwd, ms, log} = {}) { return new Promise((ok, ko) => { const p = spawn(cmd, args, {cwd, env: LIMPIO(), detached: true, stdio: ['ignore', 'pipe', 'pipe']}); let o = ''; const add = b => { o = (o + b).slice(-6000); }; p.stdout.on('data', add); p.stderr.on('data', add); const t = setTimeout(() => { try { process.kill(-p.pid, 'SIGKILL'); } catch {} ko(new Error('tardó demasiado')); }, ms || 6e5); p.on('error', e => { clearTimeout(t); ko(e); }); p.on('close', c => { clearTimeout(t); c ? ko(new Error(o.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map(x => x.trim()).filter(x => x && !/^@hf|█|░/.test(x)).slice(-4).join(' ').slice(0, 400) || 'salió con ' + c)) : ok(o); }); if (log) void log; }); }

/* se instala solo la primera vez que hay algo que editar */
let listo = null;
function prepara(log) {
  return listo = listo || (async () => {
    const bin = path.join(CASA, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs');
    if (!fs.existsSync(bin)) { fs.mkdirSync(CASA, {recursive: true}); fs.writeFileSync(path.join(CASA, 'package.json'), '{"private":true}'); await corre('npm', ['install', `hyperframes@${VERSION}`, 'gsap@3.14.2', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: CASA, ms: 3e5}); log(`  editor pro: HyperFrames ${VERSION} instalado`); }
    if (!process.env.HYPERFRAMES_BROWSER_PATH) { try { await corre(process.execPath, [bin, 'browser', 'ensure'], {cwd: CASA, ms: 24e4}); } catch { const c = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find(f => fs.existsSync(f)); if (c) process.env.HYPERFRAMES_BROWSER_PATH = c; } }
    return bin;
  })().catch(e => { listo = null; throw e; });
}

/* edl: línea de tiempo de InkBot · files: {nombre: ruta del archivo} · wav: ruta de la mezcla de audio · out: MP4 final */
async function editaPro({edl, files, wav, out, dir, log = console.log, solo = false}) {
  const t0 = Date.now(), P = fs.mkdtempSync(path.join(dir || os.tmpdir(), 'pro-')), m = path.join(P, 'm'), rr = path.join(P, 'r'), nc = Math.max(2, os.cpus().length);
  if (!edl || edl.v !== 1 || !Array.isArray(edl.shots) || !edl.shots.length || !(edl.T > 1 && edl.T < 200)) throw new Error('línea de tiempo no válida');
  fs.mkdirSync(m); fs.mkdirSync(rr);
  const dims = {}; for (const s of edl.shots) if (!dims[s.file]) { if (!files[s.file]) throw new Error('no encuentro ' + s.file); dims[s.file] = tam(files[s.file]); }
  for (const o of edl.overlays || []) for (const x of [o.src, o.srcA, o.srcB]) if (x && files[x.file] && !dims[x.file]) dims[x.file] = tam(files[x.file]);
  const bin = await prepara(log);
  for (const f of fs.readdirSync(REC)) if (f !== 'letras.json') fs.copyFileSync(path.join(REC, f), path.join(rr, f)); fs.copyFileSync(path.join(CASA, 'node_modules', 'gsap', 'dist', 'gsap.min.js'), path.join(rr, 'gsap.min.js'));
  if (edl.logo && /^data:image\/png;base64,/.test(edl.logo)) fs.writeFileSync(path.join(m, 'logo.png'), Buffer.from(edl.logo.split(',')[1], 'base64')); else edl.logo = '';
  if (wav) { fs.copyFileSync(wav, path.join(m, 'audio.wav')); edl.audio = true; }
  const E = arma(edl, dims); fs.writeFileSync(path.join(P, 'index.html'), E.html);
  await enTandas(E.tomas, nc, j => { const g = dims[j.file], q = Object.assign({}, j, {src: files[j.file], out: path.join(P, j.out), w0: g.w, h0: g.h}); return j.tipo === 'foto' ? foto(q) : toma(q); });
  const t1 = Date.now(); log(`  editor pro: ${E.tomas.length} tomas listas en ${Math.round((t1 - t0) / 1000)} s · ${E.bloques.filter(b => b.m !== 'toma').map(b => b.m).join(', ') || 'tomas completas'}`);
  if (solo) return {dir: P, bin, E};
  const v = path.join(P, 'video.mp4');
  await corre(process.execPath, [bin, 'render', P, '-o', v, '--fps', String(edl.fps || 30), '--workers', String(Math.min(4, nc)), '--crf', '18', '--max-bitrate', '10M', '--quiet'], {cwd: P, ms: Math.max(12e5, edl.T * 3e4)});
  if (!fs.existsSync(v) || fs.statSync(v).size < 5e4) throw new Error('HyperFrames no entregó video');
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v]).toString() || 0; if (Math.abs(dur - edl.T) > 1) throw new Error(`el video salió de ${dur.toFixed(1)} s y debía durar ${edl.T.toFixed(1)}`);
  fs.copyFileSync(v, out); fs.rmSync(P, {recursive: true, force: true}); log(`  editor pro: reel de ${Math.round(edl.T)} s filmado en ${Math.round((Date.now() - t1) / 1000)} s`);
  return {file: out, bloques: E.bloques, secs: Math.round((Date.now() - t0) / 1000)};
}
module.exports = {editaPro, prepara, VERSION};

/* La IA del taller: Gemma 4 (abierta, de Google) corriendo dentro de GitHub Actions. Sin llave y sin cupo diario, así no le quita IA gratis a Sofi
   ni a Zelda, que comparten GROQ_KEY. Se baja solo cuando de verdad hay algo que escribir (7 GB) y se apaga antes de filmar.
   Si no prende, contesta la de siempre (Groq y su respaldo). */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), {execFileSync, spawn} = require('child_process');
const PUERTO = 8099, REPO = 'google/gemma-4-12B-it-qat-q4_0-gguf', DIR = path.join(os.tmpdir(), 'nahual-ia'), espera = ms => new Promise(o => setTimeout(o, ms));
let proc = null, muerta = '', prendiendo = null;
const baja = (u, f) => execFileSync('curl', ['-fsSL', '--retry', '3', '--connect-timeout', '20', '--max-time', '900', '-o', f, u]);
async function arma(log) {
  fs.mkdirSync(DIR, {recursive: true}); const bin = path.join(DIR, 'motor'), gguf = path.join(DIR, 'modelo.gguf');
  if (!fs.existsSync(bin)) {
    const h = process.env.GH_API_TOKEN ? {authorization: 'Bearer ' + process.env.GH_API_TOKEN} : {}, r = await fetch('https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=5', {headers: h}); if (!r.ok) throw new Error('llama.cpp ' + r.status);
    let a = null; for (const x of await r.json()) { a = (x.assets || []).find(f => /bin-ubuntu-x64\.(tar\.gz|zip)$/.test(f.name)); if (a) break; } if (!a) throw new Error('llama.cpp no trae versión para Ubuntu');
    const f = path.join(DIR, a.name), t = bin + '_'; baja(a.browser_download_url, f); fs.mkdirSync(t, {recursive: true}); execFileSync(/zip$/.test(f) ? 'unzip' : 'tar', /zip$/.test(f) ? ['-q', '-o', f, '-d', t] : ['-xzf', f, '-C', t]); fs.renameSync(t, bin);
  }
  if (!fs.existsSync(gguf)) {
    const r = await fetch(`https://huggingface.co/api/models/${REPO}/tree/main`); if (!r.ok) throw new Error('modelo ' + r.status);
    const f = (await r.json()).filter(x => /\.gguf$/i.test(x.path) && !/mmproj|assistant|mtp/i.test(x.path)).sort((a, b) => b.size - a.size)[0]; if (!f || f.size > 9e9) throw new Error('no encontré el modelo'); const t0 = Date.now(); baja(`https://huggingface.co/${REPO}/resolve/main/${f.path}`, gguf + '_'); fs.renameSync(gguf + '_', gguf); log(`IA del taller: ${f.path} (${(f.size / 1e9).toFixed(1)} GB en ${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  return {bin: execFileSync('find', [bin, '-name', 'llama-server', '-type', 'f'], {encoding: 'utf8'}).trim().split('\n')[0], gguf};
}
async function prende(log) {
  const {bin, gguf} = await arma(log); if (!bin) throw new Error('falta llama-server'); const reg = fs.openSync(path.join(DIR, 'registro.txt'), 'w');
  proc = spawn(bin, ['-m', gguf, '-c', '12288', '-np', '1', '-t', String(os.cpus().length), '--host', '127.0.0.1', '--port', String(PUERTO), '--jinja', '--reasoning-budget', '0', '--cache-ram', '0'], {stdio: ['ignore', reg, reg], env: {PATH: process.env.PATH, LD_LIBRARY_PATH: path.dirname(bin)}}); // sin llaves en su entorno
  proc.unref(); let fin = ''; const yo = proc; // si el taller acaba, la IA no lo detiene
  yo.on('exit', c => { fin = 'se cerró (' + c + ')'; if (proc === yo) proc = null; }); yo.on('error', e => { fin = e.message; });
  for (let i = 0; i < 120; i++) { await espera(1500); if (fin) throw new Error(fin + ' ' + fs.readFileSync(path.join(DIR, 'registro.txt'), 'utf8').trim().split('\n').slice(-3).join(' | ').slice(-300)); if (await fetch(`http://127.0.0.1:${PUERTO}/health`).then(r => r.ok, () => false)) return; } throw new Error('no arrancó');
}
/* con http a mano: fetch corta a los 5 minutos y aquí una respuesta larga puede tardar más */
const pide = (body, ms) => new Promise((ok, mal) => { const b = JSON.stringify(body), r = http.request({host: '127.0.0.1', port: PUERTO, path: '/v1/chat/completions', method: 'POST', headers: {'content-type': 'application/json', 'content-length': Buffer.byteLength(b)}}, s => { let t = ''; s.setEncoding('utf8'); s.on('data', d => { t += d; }); s.on('end', () => s.statusCode === 200 ? ok(JSON.parse(t)) : mal(new Error('IA del taller ' + s.statusCode + ' ' + t.slice(0, 120)))); }); r.setTimeout(ms, () => r.destroy(new Error('IA del taller tardó demasiado'))); r.on('error', mal); r.end(b); });
function apaga() { if (proc) { proc.kill('SIGKILL'); proc = null; } }
process.on('exit', apaga);
/* una pregunta a la IA del taller (la prende si hace falta) */
async function taller(G, log, s, u, o = {}) {
  if (!process.env.GITHUB_ACTIONS) throw new Error('solo corre en el taller'); if (muerta) throw new Error('no prendió: ' + muerta);
  try {
    if (!proc) { prendiendo = prendiendo || prende(log).finally(() => { prendiendo = null; }); await prendiendo; }
    const t0 = Date.now(), j = await pide({messages: [{role: 'system', content: s}, {role: 'user', content: u}], temperature: o.temperature ?? .8, top_p: .95, top_k: 64, max_tokens: o.max || 2500, response_format: {type: 'json_object'}, chat_template_kwargs: {enable_thinking: false}}, 14 * 6e4), k = j.usage || {};
    log(`  escribió ${k.completion_tokens || '?'} de ${k.prompt_tokens || '?'} en ${Math.round((Date.now() - t0) / 1000)} s`); return G.parseJSON(j.choices[0].message.content);
  } catch (e) { if (!proc) muerta = e.message; throw e; }
}
/* ai(sistema, usuario, opciones) → objeto. Primero la del taller; si no puede, la de siempre. */
function crea(G, log) {
  const otra = (s, u, o) => G.groqJSON(process.env.GROQ_KEY, s, u, Object.assign({temperature: .75, max: 3200, maxWaitMs: 90e3}, o));
  return async (s, u, o = {}) => {
    if (process.env.GITHUB_ACTIONS && !muerta) try { return await taller(G, log, s, u, o); } catch (e) { log('  IA del taller: ' + String(e.message).slice(0, 300)); }
    return otra(s, u, o);
  };
}
/* al revés, para los editores de video: primero la de siempre (contesta en segundos) y, si se acabó el cupo del día, la del taller (tarda unos minutos) */
function respaldo(G, log) {
  let sinCupo = false;
  return async (s, u, o = {}) => {
    let e1 = null; if (!sinCupo) try { return await G.groqJSON(process.env.GROQ_KEY, s, u, o); } catch (e) { e1 = e; sinCupo = /límite gratuito/.test(e.message); }
    if (!process.env.GITHUB_ACTIONS || muerta) throw e1 || new Error('sin cupo'); log('  sin cupo de la IA rápida: contesta la del taller');
    return taller(G, log, s, u, {temperature: o.temperature, max: Math.min(o.max || 2000, 2000)});
  };
}
module.exports = {crea, respaldo, apaga};

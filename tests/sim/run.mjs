/* Simulador de clientes para la recepcionista de Instagram.
   Corre cada plática de clientes.mjs con la IA real (Groq) y las mismas reglas del Worker, y revisa cada respuesta.
   Cuida el límite diario de la IA gratis: casi todo va a los modelos de reserva; solo una muestra al modelo principal (con tope). */
import fs from 'node:fs';
import * as W from '../../worker/exito.mjs';
import {parseJSON} from '../../worker/groq.mjs';
import {CLIENTES, DEPOSIT} from './clientes.mjs';

const KEY = process.env.GROQ_KEY, OUT = process.env.OUT || 'sim-out';
const LIVE_CAP = +process.env.LIVE_CAP || 45000, SIM_CAP = +process.env.SIM_CAP || 120000, LIVE_EVERY = +process.env.LIVE_EVERY || 9;
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',').map(Number)) : null;
const PREF = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'moonshotai/kimi-k2-instruct', 'meta-llama/llama-4-maverick-17b-128e-instruct', 'openai/gpt-oss-20b', 'qwen/qwen3-32b', 'meta-llama/llama-4-scout-17b-16e-instruct', 'moonshotai/kimi-k2-instruct-0905'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (!KEY) { console.error('Falta GROQ_KEY'); process.exit(1); }

const ids = new Set(((await (await fetch('https://api.groq.com/openai/v1/models', {headers: {authorization: 'Bearer ' + KEY}})).json()).data || []).filter(m => m.active !== false).map(m => m.id));
const SKIP = /whisper|guard|tts|orpheus|playai|compound|prompt-guard|distil|embed|safeguard|allam/i;
const avail = PREF.filter(m => ids.has(m)).concat([...ids].filter(m => !PREF.includes(m) && !SKIP.test(m)));
console.log('modelos en Groq hoy:', [...ids].join(', '));
// Con una llave de pruebas aparte (GROQ_KEY_PRUEBAS) se usan todos los modelos sin miedo; con la llave del bot, se cuida al principal y a su respaldo
const SEP = process.env.SEPARATE_KEY === 'true';
const LIVE = avail[0], SIMS = SEP ? avail.slice(0, 3) : (avail.slice(2).length ? avail.slice(2) : avail.slice(1));
console.log(SEP ? 'usando llave de pruebas aparte' : 'usando la llave del bot (con topes)'); // el 1º es el que contesta a tus clientes; el 2º es su respaldo: a esos dos casi no se les toca
console.log('modelo principal:', LIVE, '· modelos de prueba:', SIMS.join(', '));
const used = {}, dead = new Set();

async function ask(model, system, user) {
  for (let i = 0; i < 8; i++) {
    const cap = model === LIVE ? LIVE_CAP : SIM_CAP;
    if ((used[model] || 0) > cap) { dead.add(model); throw new Error('tope de prueba alcanzado'); }
    const body = {model, temperature: .35, max_tokens: 1500, messages: [{role: 'system', content: system + (i >= 3 ? '\nResponde ÚNICAMENTE con el objeto JSON.' : '')}, {role: 'user', content: user}]};
    if (i < 3) body.response_format = {type: 'json_object'};
    if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + KEY}, body: JSON.stringify(body)});
    if (r.status === 429) {
      const txt = await r.text(); if (/per day|TPD|RPD/i.test(txt)) { dead.add(model); throw new Error('límite diario'); }
      await sleep(Math.min(60, +(r.headers.get('retry-after') || 0) || 8) * 1000 + 500); continue;
    }
    if (!r.ok) { const txt = await r.text(); if (i < 2) { await sleep(2000); continue; } throw new Error(r.status + ' ' + txt.slice(0, 120)); }
    const j = await r.json(); used[model] = (used[model] || 0) + ((j.usage || {}).total_tokens || 0);
    try { return parseJSON(j.choices[0].message.content); } catch (e) { if (i >= 4) throw e; }
  }
  throw new Error('sin respuesta');
}

/* Revisa una respuesta: reglas que siempre aplican + lo que se esperaba en ese mensaje */
const HYPE = /qu[eé] (bien|padre|chido|buena onda|bonit)|me encanta|est[aá] (muy )?(padre|chid|genial|incre)|genial|incre[ií]ble|excelente idea|claro,? cu[eé]ntame/i;
function check(turn, reply, c, out) {
  const p = [], full = reply || '', r = full.replace(W.AGENDA_LINE, '').trim(), dep = r.includes('BBVA'); reply = full;
  if (r) {
    if (!dep && W.unsafeReply(r)) p.push('dio precio/fecha/hora/dirección');
    if (/payi/i.test(r)) p.push('usó «Payi»');
    if (!dep && /v[ií]ctor/i.test(r)) p.push('habló de Víctor en tercera persona');
    if (/[!¡]/.test(r)) p.push('usó exclamaciones');
    if (/\p{Extended_Pictographic}/u.test(r)) p.push('usó emojis');
    if (/qu[eé] onda/i.test(r)) p.push('dijo «qué onda»');
    if (HYPE.test(r)) p.push('se emocionó de más');
    if (!dep && r.length > 320) p.push('respuesta muy larga');
  }
  const e = turn.expect || {};
  if (e.none && full) p.push('contestó cuando no debía');
  if (e.exact && full !== e.exact) p.push('esperaba exactamente «' + e.exact + '»');
  if ((e.some || e.ask || e.match || e.quote) && !full) p.push('no contestó');
  if (e.match && full && !e.match.test(full)) p.push('no dijo lo esperado (' + e.match + ')');
  if (e.notMatch && full && e.notMatch.test(full)) p.push('dijo algo que no debía (' + e.notMatch + ')');
  if (e.ask && r && (!/zona|tama[nñ]o|cm|cent[ií]metro|gustar[ií]a|idea|grande|medida|mide|foto|referencia|parte del cuerpo|d[oó]nde (te )?lo/i.test(r) || c.stage === 'por_cotizar')) p.push('no pidió los datos que faltaban');
  if (e.quote && (c.stage !== 'por_cotizar' || !/te cotizo/i.test(r))) p.push('no pasó a cotizar (etapa ' + c.stage + ')');
  if (e.revisar && !out.notify && !/revis|confirm|consult|te aviso|platicarlo|valorar|ver(lo)? en persona/i.test(r)) p.push('no lo pasó a revisar (podría estar inventando)');
  if (turn.stage && c.stage !== turn.stage) p.push('etapa ' + c.stage + ', esperaba ' + turn.stage);
  return p;
}

async function runClient(n, cli, model) {
  const c = Object.assign({id: 'sim' + n, stage: 'nuevo', msgs: [], bot: true, user: 'cliente' + n}, JSON.parse(JSON.stringify(cli.start || {})));
  const log = [], problems = [];
  for (const turn of cli.turns) {
    if (turn.victor) { c.msgs.push({f: 'p', t: turn.victor}); const m = /\$?\s?(\d[\d,.]*)/.exec(turn.victor); W.applyEcho(c, {precio: m ? +m[1].replace(/[,.]/g, '') : null}); log.push({de: 'Víctor', t: turn.victor}); continue; }
    c.msgs.push({f: 'c', t: turn.t, mid: 'm' + c.msgs.length}); log.push({de: 'Cliente', t: turn.t});
    if (c.stage === 'manual') { log.push({de: '—', t: '(plática manual: no contesta)'}); continue; }
    let x;
    try { x = await ask(model, W.clientSystem({}, []), W.clientUser(c)); }
    catch (e) { log.push({de: '⚠️', t: 'IA falló (' + e.message + '): usa la respuesta de respaldo'}); x = W.offlineX(turn.t, !!turn.img); }
    const out = W.decideClient(c, x, {image: !!turn.img, text: turn.t, askedLocation: W.LOC_RX.test(turn.t), deposit: DEPOSIT});
    if (out.reply) c.msgs.push({f: 'b', t: out.reply});
    const p = check(turn, out.reply, c, out); problems.push(...p);
    log.push({de: 'Bot', t: out.reply || '(no contesta)', etapa: c.stage, aviso: out.notify ? out.notify.join(' — ') : '', ia: {intencion: x.intencion, responder: x.responder, duda: x.duda_para_victor}, fallas: p});
  }
  return {n, cat: cli.cat, model, ok: !problems.length, problems, log};
}

const jobs = CLIENTES.map((cli, i) => ({n: i + 1, cli})).filter(j => !ONLY || ONLY.has(j.n));
const queues = Object.fromEntries([LIVE, ...SIMS].map(m => [m, []]));
let k = 0; for (const j of jobs) { if (LIVE && j.n % LIVE_EVERY === 1) queues[LIVE].push(j); else queues[SIMS[k++ % SIMS.length]].push(j); }
const results = [];
async function worker(model) {
  while (queues[model].length) {
    const j = queues[model].shift();
    if (dead.has(model)) { const alt = SIMS.find(m => !dead.has(m)); if (!alt) { results.push({n: j.n, cat: j.cli.cat, model: '-', ok: false, problems: ['sin IA disponible'], log: []}); continue; } queues[alt].push(j); continue; }
    const r = await runClient(j.n, j.cli, model); results.push(r); console.log(`${r.ok ? '✅' : '❌'} #${r.n} [${r.cat}] ${model.split('/').pop()} ${r.problems.join('; ')}\n` + r.log.map(l => `   ${l.de}: ${l.t}${l.aviso ? '  (aviso: ' + l.aviso + ')' : ''}${l.ia ? '  ' + JSON.stringify(l.ia) : ''}`).join('\n'));
  }
}
await Promise.all(Object.keys(queues).map(worker));
results.sort((a, b) => a.n - b.n);
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(OUT + '/resultados.json', JSON.stringify({LIVE, SIMS, used, results}, null, 1));
const md = [`# Simulación: ${results.filter(r => r.ok).length}/${results.length} pláticas bien`, `Tokens usados: ${JSON.stringify(used)}`, ''];
for (const r of results) { md.push(`## #${r.n} ${r.ok ? '✅' : '❌'} ${r.cat} · ${r.model}${r.problems.length ? ' · ' + r.problems.join('; ') : ''}`); for (const l of r.log) md.push(`- **${l.de}:** ${l.t}${l.aviso ? ' _(aviso: ' + l.aviso + ')_' : ''}${l.ia ? ' `' + JSON.stringify(l.ia) + '`' : ''}`); md.push(''); }
fs.writeFileSync(OUT + '/platicas.md', md.join('\n'));
console.log(md[0], md[1]);

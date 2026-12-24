const test = require('node:test'), assert = require('node:assert');
const res = (status, body, headers = {}) => ({status, ok: status >= 200 && status < 300, headers: {get: k => headers[k.toLowerCase()] || null}, json: async () => body, text: async () => JSON.stringify(body)});
const models = ids => res(200, {data: ids.map(id => ({id, active: true}))});
const reply = t => res(200, {choices: [{message: {content: t}}]});

test('groqChat salta un modelo retirado (404) y respeta el 429 con su retry-after', async () => {
  const G = await import('../worker/groq.mjs'), seen = []; let n429 = 0;
  const fetchFn = async (url, o) => {
    if (/models$/.test(url)) return models(['llama-3.3-70b-versatile', 'openai/gpt-oss-120b']);
    const m = JSON.parse(o.body).model; seen.push(m);
    if (m === 'openai/gpt-oss-120b' && n429++ === 0) return res(429, {}, {'retry-after': '1'});
    if (m === 'llama-3.3-70b-versatile') return res(404, {error: 'model not found'});
    return reply('hola');
  };
  const t0 = Date.now(), out = await G.groqChat('k-' + Math.random(), [{role: 'user', content: 'x'}], {fetchFn, maxWaitMs: 20e3});
  assert.equal(out.text, 'hola'); assert.match(out.model, /gpt-oss-120b/);
  assert.ok(Date.now() - t0 >= 1000, 'esperó lo que pidió Groq');
  assert.deepEqual(seen, ['openai/gpt-oss-120b', 'openai/gpt-oss-120b']); // el preferido primero; tras el 429 lo reintenta y responde
});

test('groqChat dice qué pasó con cada modelo cuando ninguno responde', async () => {
  const G = await import('../worker/groq.mjs');
  let first = null; // la lista de modelos puede venir de la caché de la prueba anterior: el primero que se pruebe da 404 y el resto 500
  const fetchFn = async (url, o) => { if (/models$/.test(url)) return models(['a-model', 'b-model']); const m = JSON.parse(o.body).model; first = first || m; return res(m === first ? 404 : 500, {}); };
  await assert.rejects(() => G.groqChat('k2', [{role: 'user', content: 'x'}], {fetchFn, maxWaitMs: 5000}), /^Error: \S+ 404 · \S+ 500/);
});

test('lib.ai: si la IA gratis de VORTEX está en su límite, contesta Groq', async () => {
  const L = require('../server/lib.js'), realFetch = global.fetch; process.env.GROQ_KEY = 'k3';
  globalThis.CCTLLM = {chat: async () => { throw new Error('Free limit reached: 1 reply every 45 seconds per network. Retry after 21s'); }};
  global.fetch = async (url, o) => /models$/.test(url) ? models(['openai/gpt-oss-120b']) : reply('respuesta del equipo');
  try { const r = await L.ai([{role: 'user', content: 'x'}]); assert.equal(r.text, 'respuesta del equipo'); assert.match(r.model, /Groq/); }
  finally { global.fetch = realFetch; delete process.env.GROQ_KEY; }
});

test('lib.ai: si Groq tampoco puede, espera el «Retry after» de VORTEX y le vuelve a preguntar', async () => {
  const L = require('../server/lib.js'); let calls = 0;
  globalThis.CCTLLM = {chat: async () => { if (calls++ === 0) throw new Error('Free limit reached. Retry after 1s'); return {text: 'ya', model: 'vortex'}; }};
  const r = await L.ai([{role: 'user', content: 'x'}]); // sin GROQ_KEY
  assert.equal(r.text, 'ya'); assert.equal(calls, 2);
});

test('groqJSON: si Groq se queda sin cupo contesta el respaldo de Nova Hub (enlace interno del Worker)', async () => {
  const G = await import('../worker/groq.mjs'), realFetch = global.fetch; let got;
  global.fetch = async url => /models$/.test(url) ? models(['openai/gpt-oss-120b']) : res(429, {error: 'requests per day (RPD)'}, {'retry-after': '9000'});
  G.setBackup({fetch: async (url, o) => { got = JSON.parse(o.body); return res(200, {model: 'gemma-4 · Cloudflare', used: 'gemma', choices: [{message: {content: '{"ok":true}'}}]}); }});
  try { assert.deepEqual(await G.groqJSON('k4', 'sis', 'usr', {maxWaitMs: 1000}), {ok: true}); assert.equal(got.task, 'json'); assert.equal(got.messages.length, 2); }
  finally { global.fetch = realFetch; G.setBackup(null); }
});

test('lib.ai: usa primero la IA elegida y, si nada más contesta, la de respaldo', async () => {
  const L = require('../server/lib.js'), realFetch = global.fetch; let body, vx = 0;
  globalThis.CCTLLM = {chat: async () => { vx++; throw new Error('caída'); }};
  global.fetch = async (url, o) => { body = JSON.parse(o.body); return res(200, {model: 'x', choices: [{message: {content: 'listo'}}]}); };
  try {
    L.setPick('llama'); assert.equal((await L.ai([{role: 'user', content: 'x'}])).text, 'listo'); assert.equal(body.pick, 'llama'); assert.equal(vx, 0);
    L.setPick(''); assert.equal((await L.ai([{role: 'user', content: 'x'}])).text, 'listo'); assert.equal(body.pick, undefined); assert.equal(vx, 1);
  } finally { global.fetch = realFetch; L.setPick(''); }
});

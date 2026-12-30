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

test('groqJSON: si Groq se queda sin cupo contesta el respaldo de Nova Hub (enlace interno del Worker)', async () => {
  const G = await import('../worker/groq.mjs'), realFetch = global.fetch; let got;
  global.fetch = async url => /models$/.test(url) ? models(['openai/gpt-oss-120b']) : res(429, {error: 'requests per day (RPD)'}, {'retry-after': '9000'});
  G.setBackup({fetch: async (url, o) => { got = JSON.parse(o.body); return res(200, {model: 'gemma-4 · Cloudflare', used: 'gemma', choices: [{message: {content: '{"ok":true}'}}]}); }});
  try { assert.deepEqual(await G.groqJSON('k4', 'sis', 'usr', {maxWaitMs: 1000}), {ok: true}); assert.equal(got.task, 'json'); assert.equal(got.messages.length, 2); }
  finally { global.fetch = realFetch; G.setBackup(null); }
});

test('lib.ai: IA de tus apps personales (la elegida), luego Groq propio, y nunca la de VORTEX', async () => {
  const L = require('../server/lib.js'), realFetch = global.fetch, repo = process.env.GITHUB_REPOSITORY; let body, hub = true, libre = false, groq = 0, vueltas = 0, abiertas = 0; const urls = [];
  globalThis.CCTLLM = {chat: async () => { throw new Error('no se debe usar la IA de VORTEX'); }}; process.env.GROQ_KEY = 'k3'; process.env.GITHUB_REPOSITORY = 'x/sala-de-agentes'; L.ai.wait = 1;
  global.fetch = async (url, o) => { urls.push(url); if (/nova-hub-push/.test(url)) { body = JSON.parse(o.body); vueltas++; return hub === true || hub === vueltas ? res(200, {model: 'x', choices: [{message: {content: 'listo'}}]}) : res(503, {}); } if (/pollinations/.test(url)) { abiertas++; return libre === true || libre === abiertas ? reply('<think>mmm</think>desde la abierta') : res(429, {}); } if (/models$/.test(url)) return models(['openai/gpt-oss-120b']); groq++; return reply('desde groq'); };
  try {
    L.setPick('llama'); assert.equal((await L.ai([{role: 'user', content: 'x'}])).text, 'listo'); assert.equal(body.pick, 'llama');
    L.setPick(''); hub = false; assert.equal((await L.ai([{role: 'user', content: 'x'}])).text, 'desde groq'); assert.equal(groq, 1);
    process.env.GITHUB_REPOSITORY = 'x/Vortex-By-Nova-Nexus'; await assert.rejects(() => L.ai([{role: 'user', content: 'x'}]), /Ninguna IA/); assert.equal(groq, 1, 'en los Actions de VORTEX no gasta su llave');
    // el 503 que cortaba las sesiones del Taller: espera, vuelve a pedir, prueba la IA abierta y pide una última vez
    const pide = () => L.ai([{role: 'user', content: 'x'}]); vueltas = 0; hub = 2; assert.equal((await pide()).text, 'listo'); assert.equal(vueltas, 2);
    vueltas = 0; hub = false; libre = true; const p = await pide(); assert.equal(p.text, 'desde la abierta'); assert.equal(p.model, 'pollinations'); assert.equal(vueltas, 2);
    vueltas = 0; hub = 3; libre = false; assert.equal((await pide()).text, 'listo'); assert.equal(vueltas, 3); hub = false; await assert.rejects(pide, /Nova Hub: .*2\.º intento.*IA abierta: error 429.*3\.er intento/);
    libre = 2; abiertas = 0; assert.equal((await pide()).text, 'desde la abierta'); assert.equal(abiertas, 2); libre = false;
    const c = new AbortController(); c.abort(); await assert.rejects(() => L.ai([{role: 'user', content: 'x'}], {signal: c.signal}), /cancelado/); assert.equal(groq, 1);
    assert.ok(!urls.some(u => /vortex-push/.test(u)));
  } finally { global.fetch = realFetch; L.setPick(''); delete process.env.GROQ_KEY; if (repo == null) delete process.env.GITHUB_REPOSITORY; else process.env.GITHUB_REPOSITORY = repo; }
});

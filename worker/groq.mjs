/* IA gratis (Groq) a prueba de fallas, para la Sala: la usan Sofi (Worker) y el equipo de contenido (GitHub Actions).
   · Pregunta a Groq qué modelos existen HOY y usa el mejor disponible (si retiran uno, no se rompe nada).
   · Respeta los límites gratuitos (429): espera lo que Groq pide y reintenta.
   · Si el modo JSON falla, reintenta pidiendo texto y saca el JSON de la respuesta. */
const PREF = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'moonshotai/kimi-k2-instruct', 'meta-llama/llama-4-maverick-17b-128e-instruct', 'openai/gpt-oss-20b', 'qwen/qwen3-32b', 'meta-llama/llama-4-scout-17b-16e-instruct', 'llama-3.1-8b-instant'];
const SKIP = /allam|whisper|guard|tts|orpheus|playai|compound|prompt-guard|distil|embed/i;
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
let cache = {at: 0, list: null};
/* RESPALDO: si Groq se queda sin cupo o se cae, contesta el servidor de Nova Hub con sus otras IAs abiertas y gratis
   (Cloudflare: Llama, Gemma, GLM, Mistral…). En el Worker se llega por el enlace interno NOVA (setBackup en exito.mjs);
   en GitHub Actions, por internet. Las pruebas pasan su propio fetchFn y no lo usan. */
const NOVA_AI = 'https://nova-hub-push.soobroon.workers.dev/ai';
let nova = null; export function setBackup(service) { nova = service || null; }
export async function openBackup(messages, {json = false, max = 1400, temperature = .5, pick = '', signal, ms = nova ? 25e3 : 90e3} = {}) {
  const init = {method: 'POST', headers: {'content-type': 'application/json', origin: 'https://soobroon-beep.github.io'}, signal: signal || AbortSignal.timeout(ms),
    body: JSON.stringify(Object.assign({messages, max_tokens: max, temperature, task: json ? 'json' : 'chat'}, pick ? {pick} : {}))};
  const r = await (nova ? nova.fetch(NOVA_AI, init) : fetch(NOVA_AI, init)); if (!r.ok) throw new Error('respaldo ' + r.status);
  const j = await r.json(), text = String(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim();
  if (!text) throw new Error('respaldo vacío'); return {text, model: String(j.model || 'respaldo'), used: j.used || ''};
}
export async function groqModels(key, fetchFn = fetch, now = Date.now()) {
  if (cache.list && now - cache.at < 3600e3) return cache.list;
  let list = PREF;
  try {
    const r = await fetchFn('https://api.groq.com/openai/v1/models', {headers: {authorization: 'Bearer ' + key}});
    if (r.ok) { const ids = ((await r.json()).data || []).filter(m => m && m.id && m.active !== false && !SKIP.test(m.id)).map(m => m.id); const pref = PREF.filter(m => ids.includes(m)); list = pref.length ? pref.concat(ids.filter(m => !pref.includes(m)).slice(0, 2)) : ids.slice(0, 4); if (!list.length) list = PREF; }
  } catch {}
  cache = {at: now, list}; return list;
}
/* Modelo gratis que SÍ ve imágenes hoy (Groq los cambia seguido) */
export async function groqVision(key, fetchFn = fetch) {
  const pref = ['qwen/qwen3.8-27b', 'qwen/qwen3.6-27b'];
  try {
    const r = await fetchFn('https://api.groq.com/openai/v1/models', {headers: {authorization: 'Bearer ' + key}});
    if (r.ok) { const see = ((await r.json()).data || []).filter(m => m && m.id && m.active !== false && /qwen3\.\d+-\d+b|-vl|vision|llama-4|scout|maverick/i.test(m.id) && !/guard/i.test(m.id)).map(m => m.id); if (see.length) return see.sort((a, b) => (pref.indexOf(a) + 1 || 9) - (pref.indexOf(b) + 1 || 9)); }
  } catch {}
  return pref;
}
/* images: data URLs (máx. 3). Espera los límites gratuitos y reintenta. → {data, model} */
export async function groqSee(key, prompt, images, {max = 1200, fetchFn = fetch, maxWaitMs = 150e3} = {}) {
  let last = ''; const t0 = Date.now();
  for (const model of await groqVision(key, fetchFn)) {
    let plain = false;
    for (let n = 0; n < 5; n++) {
      const body = {model, temperature: .2, max_completion_tokens: max, messages: [{role: 'user', content: [{type: 'text', text: prompt}].concat(images.slice(0, 3).map(u => ({type: 'image_url', image_url: {url: u}})))}]};
      if (!plain) { body.response_format = {type: 'json_object'}; if (/qwen/.test(model)) body.reasoning_effort = 'none'; }
      try {
        const r = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + key}, body: JSON.stringify(body)});
        if (r.status === 429) { const ra = Math.max(3, +(r.headers.get('retry-after') || 0) || 20), day = /per day|TPD|RPD/i.test(await r.text().catch(() => '')); last = model + (day ? ' límite del día' : ' 429'); if (n >= 4 || day || Date.now() - t0 + ra * 1000 > maxWaitMs) break; await sleep(ra * 1000 + 500); continue; }
        if (r.status === 400 && !plain) { plain = true; last = model + ' 400'; continue; }
        if (!r.ok) { last = model + ' ' + r.status; break; }
        const j = await r.json(); return {data: parseJSON(j.choices[0].message.content), model};
      } catch (e) { last = model + ': ' + e.message; break; }
    }
  }
  throw new Error('IA de visión: ' + (last || 'sin modelos'));
}
export function parseJSON(t) {
  t = String(t || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  try { return JSON.parse(t); } catch {}
  const m = t.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch {} }
  throw new Error('la respuesta no traía JSON');
}
export async function groqJSON(key, system, user, o = {}) {
  try { return await groqJSON0(key, system, user, o); }
  catch (e) {
    if (o.fetchFn && o.fetchFn !== fetch) throw e;
    try { return parseJSON((await openBackup([{role: 'system', content: system}, {role: 'user', content: user}], {json: true, max: o.max || 2500, temperature: o.temperature})).text); }
    catch (e2) { throw new Error(e.message + ' · ' + e2.message); }
  }
}
/* maxReq: cuántas veces insiste en total. Cloudflare gratis da 50 conexiones por vuelta: sin tope, con la IA saturada se las acababa y el aviso ya no salía */
async function groqJSON0(key, system, user, {temperature = .5, max = 2500, fetchFn = fetch, maxWaitMs = 60e3, maxReq = Infinity, effort = 'low', prefer = ''} = {}) {
  if (!key) throw new Error('Falta la llave de la IA (GROQ_KEY)');
  let list = await groqModels(key, fetchFn); const t0 = Date.now(); let last = '', req = 0;
  if (prefer) { const see = prefer === 'qwen' ? await groqVision(key, fetchFn) : [prefer]; list = [...see.slice(0, 1), ...list.filter(m => !see.includes(m))]; }
  for (const model of list) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (++req > maxReq) break;
      const body = {model, temperature, max_tokens: max, messages: [{role: 'system', content: system + (attempt === 2 ? '\nResponde ÚNICAMENTE con el objeto JSON, sin texto antes ni después.' : '')}, {role: 'user', content: user}]};
      if (attempt < 2) body.response_format = {type: 'json_object'};
      if (/gpt-oss/.test(model)) body.reasoning_effort = effort; else if (/qwen/.test(model) && prefer) body.reasoning_effort = 'none';
      try {
        const r = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + key}, body: JSON.stringify(body)});
        if (r.status === 429) { const real = +(r.headers.get('retry-after') || 0), day = /per day|TPD|RPD/i.test(await r.text().catch(() => '')), ra = Math.min(prefer ? 65 : 30, real || 4 * (attempt + 1)); if (day || real > 300 || Date.now() - t0 + ra * 1000 > maxWaitMs) { last = (last ? last + ' · ' : '') + model + (day ? ': límite gratuito del día' : ': límite gratuito por minuto'); break; } await sleep(ra * 1000 + 300); continue; }
        if (r.status === 400 || r.status === 422) { const txt = await r.text().catch(() => ''); last = model + ' ' + r.status + ' ' + txt.slice(0, 90); if (/model/i.test(txt) && /not|decommission|exist/i.test(txt)) break; attempt = Math.max(attempt, 1); continue; } // JSON inválido → reintenta sin modo JSON
        if (!r.ok) { last = model + ' ' + r.status; if (r.status === 401) throw new Error('La llave de Groq no sirve (401): revisa el secreto GROQ_KEY'); break; }
        const j = await r.json(); const out = parseJSON(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
        if (out && typeof out === 'object') return out;
      } catch (e) { if (/401/.test(e.message)) throw e; last = model + ': ' + e.message; }
    }
  }
  cache.at = 0; // la próxima vez vuelve a preguntar qué modelos hay
  throw new Error('IA sin respuesta (' + last + ')');
}
/* Lo mismo pero para texto libre o JSON con mensajes ya armados (el equipo del Taller y las salas en modo automático).
   Devuelve {text, model}. Un modelo retirado (404) se salta y la lista se vuelve a pedir la próxima vez. */
export async function groqChat(key, messages, {temperature = .5, max = 1400, json = false, fetchFn = fetch, maxWaitMs = 90e3, signal} = {}) {
  if (!key) throw new Error('Falta la llave de la IA (GROQ_KEY)');
  const list = await groqModels(key, fetchFn), t0 = Date.now(), errs = [];
  for (const model of list) {
    let note = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      if (signal && signal.aborted) throw new Error('cancelado');
      const body = {model, temperature, max_tokens: max, messages};
      if (json && attempt < 2) body.response_format = {type: 'json_object'};
      if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
      try {
        const r = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + key}, body: JSON.stringify(body), signal});
        if (r.status === 429) { const ra = Math.min(30, +(r.headers.get('retry-after') || 0) || 4 * (attempt + 1)); note = '429'; if (Date.now() - t0 + ra * 1000 > maxWaitMs) break; await sleep(ra * 1000 + 300); continue; }
        if (r.status === 400 || r.status === 422) { const txt = await r.text().catch(() => ''); note = r.status + ''; if (/model/i.test(txt) && /not|decommission|exist/i.test(txt)) break; if (json) { attempt = Math.max(attempt, 1); continue; } break; }
        if (!r.ok) { note = r.status + ''; if (r.status === 401) throw new Error('La llave de Groq no sirve (401): revisa el secreto GROQ_KEY'); break; }
        const j = await r.json(), text = String(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
        if (text) return {text, model: model + ' · Groq'}; note = 'vacía';
      } catch (e) { if (/401|cancelado/.test(e.message) || (signal && signal.aborted)) throw e; note = String(e.message).slice(0, 50); break; }
    }
    errs.push(model + ' ' + (note || '?'));
    if (Date.now() - t0 > maxWaitMs) break;
  }
  cache.at = 0;
  throw new Error(errs.join(' · ') || 'Groq sin modelos');
}

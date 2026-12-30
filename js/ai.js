/* SALA DE AGENTES · IA de los agentes y piezas compartidas con VORTEX.
   Se cargan EN VIVO de tu VORTEX publicado (así el motor de backtest, Nova Nexus y la IA son siempre los mismos que en Nova Bot Lab);
   si no responde, se usa la copia de respaldo guardada en este repositorio (carpeta vortex/).
   IA: la que elijas en Configuración o la automática, siempre gratis, desde el servidor de Nova Hub (tus apps personales).
   Nunca usa la IA ni el cupo de VORTEX, que es para el público. */
(function () {
  'use strict';
  const LIVE = 'https://vortex-nexus.pages.dev/', FILES = ['nova-nexus.js', 'botlab-engine.js', 'llm.js'];
  const load = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error(src)); }; document.head.appendChild(s); });
  const ok = f => f === 'llm.js' ? !!window.CCTLLM : f === 'botlab-engine.js' ? !!window.CCTBotLab : !!window.NovaNexus;
  let ready = null, source = '';
  function boot() {
    if (ready) return ready;
    ready = (async () => {
      const from = {};
      for (const f of FILES) {
        try { await Promise.race([load(LIVE + f + '?v=' + Math.floor(Date.now() / 36e5)), new Promise((_, ko) => setTimeout(() => ko(new Error('tiempo')), 8000))]); } catch {}
        if (!ok(f)) { try { await load('vortex/' + f); } catch {} from[f] = 'respaldo'; } else from[f] = 'en vivo';
      }
      source = Object.values(from).every(x => x === 'en vivo') ? 'VORTEX en vivo' : 'copia de respaldo';
      if (!window.CCTBotLab || !window.CCTLLM) throw new Error('No se pudieron cargar las piezas de VORTEX');
      return true;
    })();
    return ready;
  }

  /* La Sala usa SIEMPRE IA gratis. Ya no lee «Tu IA» de tu cuenta: tus agentes trabajan solos
     y gastaban tu clave de pago. Se borra la copia que quedó guardada en este navegador. */
  try { localStorage.removeItem('cct_ownai_v1'); } catch {}
  /* IAs que se pueden elegir: mismos ids que CATALOG (worker/ai.mjs de Nova Hub) y MODELS (brain-learn.js de Neural Brain) */
  const NOVA = 'https://nova-hub-push.soobroon.workers.dev/ai', KEY = 'sala_ai_model';
  const MODELS = [['gpt-oss', 'GPT-OSS 120B'], ['qwen', 'Qwen 3.8'], ['llama', 'Llama 3.3'], ['gemma', 'Gemma 4'], ['glm', 'GLM 4.7 Flash'], ['mistral', 'Mistral Small'], ['gpt-oss-mini', 'GPT-OSS 20B']];
  let pick = ''; const valid = v => MODELS.some(m => m[0] === v) ? v : '';
  try { pick = valid(localStorage.getItem(KEY)); } catch {}
  function setPick(v) { pick = valid(v); try { localStorage.setItem(KEY, pick); } catch {} return pick; }
  function label() { const m = MODELS.find(x => x[0] === pick); return m ? m[1] : 'Automática gratis'; }
  async function nova(messages, o = {}) { // tu servidor de Nova Hub: contesta la elegida y, si no puede, la siguiente que esté libre
    const ctl = new AbortController(), kill = () => ctl.abort(), t = setTimeout(kill, 90000); if (o.signal) { if (o.signal.aborted) kill(); else o.signal.addEventListener('abort', kill, {once: true}); }
    try {
      const r = await fetch(NOVA, {method: 'POST', headers: {'content-type': 'application/json'}, signal: ctl.signal, body: JSON.stringify(Object.assign({messages, max_tokens: o.maxTokens || 1100, temperature: o.temperature == null ? .5 : o.temperature, task: o.json ? 'json' : 'chat'}, valid(o.pick) || pick ? {pick: valid(o.pick) || pick} : {}))});
      if (!r.ok) throw new Error('IA ' + r.status); const j = await r.json(), text = String(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim();
      if (!text) throw new Error('respuesta vacía'); return {text, model: String(j.model || '')};
    } finally { clearTimeout(t); }
  }

  async function chat(messages, o) {
    const spec = !!(o && o.purpose === 'spec'), json = !!(o && o.purpose === 'json'), ag = o && o.agent || {}, sig = o && o.signal, out = {maxTokens: spec || json ? 1800 : 1100, temperature: spec ? .3 : json ? .2 : ag.temp == null ? .5 : ag.temp, json, pick: ag.ia, signal: sig}; // cada agente puede traer su propia IA y creatividad
    try { return await nova(messages, out); }
    catch (e) { if (sig && sig.aborted) throw e; try { return await abierta(messages, out); } catch { throw e; } }
  }

  async function abierta(messages, o) { // último recurso: servicio público sin clave (lento, pero no depende de ninguna cuenta)
    const r = await fetch('https://text.pollinations.ai/openai', {method: 'POST', headers: {'content-type': 'application/json'}, signal: o.signal, body: JSON.stringify({model: 'openai-fast', messages, temperature: o.temperature, max_tokens: o.maxTokens})});
    if (!r.ok) throw new Error('IA ' + r.status); const j = await r.json(), text = String(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim(); if (!text) throw new Error('respuesta vacía'); return {text, model: 'pollinations'};
  }

  window.SalaAI = {boot, chat, nova, label, MODELS, pick: () => pick, setPick, source: () => source, resetOwn: () => {}};
})();

/* Voz narrada del Taller de Éxito (y de los Reels en la nube) — que suene a persona, no a robot.
   Orden: 1) Tu voz clonada / voz de ElevenLabs (ELEVEN_KEY [+ ELEVEN_VOICE])
          2) Voz natural de Gemini (GEMINI_KEY, gratis ~10 al día) con dirección de actuación: tatuador de Veracruz platicando
          3) Voz de Microsoft Edge (gratis, sin llave) como respaldo
   El tiempo de cada palabra (subtítulos karaoke) sale de ElevenLabs / Edge, o se mide con Whisper de Groq (GROQ_KEY, gratis)
   escuchando la voz ya grabada, así cada palabra se ilumina justo cuando suena. */
'use strict';
const fs = require('fs'), path = require('path');
const VOICES = {jorge: 'es-MX-JorgeNeural', dalia: 'es-MX-DaliaNeural'};
const GEM_VOICE = {jorge: 'Orus', hombre: 'Orus', dalia: 'Aoede', mujer: 'Aoede'};
const ELEVEN_DEF = {jorge: 'pNInz6obpgDQGcFmaJgB', hombre: 'pNInz6obpgDQGcFmaJgB', dalia: 'EXAVITQu4vr4xnSDxMaL', mujer: 'EXAVITQu4vr4xnSDxMaL'};
const clean = t => String(t || '').replace(/[*_#]/g, '').replace(/\s+/g, ' ').trim();
const timeout = (p, ms, msg) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error(msg)), ms))]);

// Guion → texto que se lee natural: sin emojis ni hashtags, números como se dicen y pausas donde respira una persona
function speakable(text) {
  let t = clean(String(text || '').replace(/#[\wáéíóúñ]+/gi, '')).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/#\w+/g, '').replace(/@(\w)/g, '$1');
  t = t.replace(/\bcm\b/gi, 'centímetros').replace(/\bhrs?\b/gi, 'horas').replace(/\bDM\b/g, 'mensaje').replace(/\s+([,.!?])/g, '$1');
  return t.replace(/\s+/g, ' ').trim();
}

function wav(pcm, rate) {
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]);
}

async function eleven(text, dir, voiceId) {
  const key = process.env.ELEVEN_KEY; if (!key) throw new Error('sin ELEVEN_KEY');
  const r = await timeout(fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps`, {method: 'POST', headers: {'xi-api-key': key, 'content-type': 'application/json'},
    body: JSON.stringify({text, model_id: 'eleven_multilingual_v2', voice_settings: {stability: .38, similarity_boost: .8, style: .4, use_speaker_boost: true}})}), 90e3, 'ElevenLabs tardó');
  if (!r.ok) throw new Error('ElevenLabs ' + r.status);
  const j = await r.json(), file = path.join(dir, 'voz-eleven.mp3'); fs.writeFileSync(file, Buffer.from(j.audio_base64, 'base64'));
  const al = j.alignment || j.normalized_alignment, words = []; let cur = '', a = null, b = 0;
  if (al && al.characters) al.characters.forEach((ch, k) => { if (/\s/.test(ch)) { if (cur) words.push({w: cur, start: a, end: b}); cur = ''; a = null; } else { if (a == null) a = al.character_start_times_seconds[k]; cur += ch; b = al.character_end_times_seconds[k]; } });
  if (cur) words.push({w: cur, start: a, end: b});
  return {file, words, engine: 'ElevenLabs'};
}

// Gemini TTS: se le da dirección de actor (cómo decirlo), no solo el texto
async function gemini(text, dir, voice, mood) {
  const key = process.env.GEMINI_KEY; if (!key) throw new Error('sin GEMINI_KEY');
  const dirn = `Lee este guion en español de México como un tatuador de Veracruz que le platica a la cámara en un Reel: voz grave y cálida, relajado pero seguro, ritmo ágil y natural, con pequeñas pausas donde una persona respira y un poco más de fuerza en la primera frase para enganchar${mood ? '. Tono: ' + mood : ''}. Que suene a plática real, nada de locutor de comercial ni de robot. No agregues nada al texto.\n\n`;
  let last = null;
  for (const model of ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-pro-preview-tts']) {
    try {
      const r = await timeout(fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {method: 'POST', headers: {'x-goog-api-key': key, 'content-type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{text: dirn + text}]}], generationConfig: {responseModalities: ['AUDIO'], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: GEM_VOICE[voice] || voice || 'Orus'}}}}})}), 120e3, 'Gemini tardó');
      if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch {} throw new Error(`Gemini ${r.status} ${m.slice(0, 90)}`); }
      const j = await r.json(), part = ((((j.candidates || [])[0] || {}).content || {}).parts || []).find(p => p.inlineData);
      if (!part) throw new Error('Gemini no devolvió audio');
      const rate = +((String(part.inlineData.mimeType).match(/rate=(\d+)/) || [])[1] || 24000), buf = Buffer.from(part.inlineData.data, 'base64');
      const file = path.join(dir, 'voz-gemini.wav'); fs.writeFileSync(file, /wav/i.test(part.inlineData.mimeType) ? buf : wav(buf, rate));
      return {file, words: [], engine: 'Gemini (' + model.replace(/-preview.*/, '') + ')'};
    } catch (e) { last = e; }
  }
  throw last;
}

async function edge(text, dir, voice, rate) {
  const {MsEdgeTTS, OUTPUT_FORMAT} = await import('msedge-tts');
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICES[voice] || voice || VOICES.jorge, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, {wordBoundaryEnabled: true});
  const r = await timeout(tts.toFile(dir, text, {rate: rate || '+4%'}), 60e3, 'la voz tardó demasiado');
  try { tts.close(); } catch {}
  const words = [];
  try {
    const meta = JSON.parse(fs.readFileSync(r.metadataFilePath, 'utf8')), items = (meta.Metadata || meta || []).flat ? (meta.Metadata || meta).flat() : [];
    for (const m of items) { if (!m || m.Type !== 'WordBoundary' || !m.Data) continue; const d = m.Data, w = (d.text && d.text.Text) || d.Text || ''; if (!w.trim()) continue; const start = d.Offset / 1e7, end = (d.Offset + (d.Duration || 0)) / 1e7; words.push({w, start, end: Math.max(end, start + .08)}); }
  } catch {}
  return {file: r.audioFilePath, words, engine: 'Edge (Jorge)'};
}

// Whisper (Groq, gratis) escucha la voz ya grabada y da el tiempo exacto de cada palabra; se emparejan con las palabras del guion
async function whisperWords(file, text) {
  const key = process.env.GROQ_KEY; if (!key) throw new Error('sin GROQ_KEY');
  const fd = new FormData();
  fd.append('file', new Blob([fs.readFileSync(file)]), path.basename(file)); fd.append('model', 'whisper-large-v3-turbo'); fd.append('language', 'es');
  fd.append('response_format', 'verbose_json'); fd.append('timestamp_granularities[]', 'word'); fd.append('prompt', clean(text).slice(0, 600));
  const r = await timeout(fetch('https://api.groq.com/openai/v1/audio/transcriptions', {method: 'POST', headers: {authorization: 'Bearer ' + key}, body: fd}), 60e3, 'Whisper tardó');
  if (!r.ok) throw new Error('Whisper ' + r.status);
  const j = await r.json(), heard = (j.words || []).map(x => ({w: x.word, start: +x.start, end: +x.end})).filter(x => x.end > x.start);
  if (!heard.length) throw new Error('Whisper no dio palabras');
  return alignScript(clean(text).split(/\s+/).filter(Boolean), heard);
}
// las palabras del guion (con su ortografía y signos) se pegan a los tiempos que escuchó Whisper
const norm = w => String(w).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
function alignScript(script, heard) {
  const out = []; let j = 0;
  for (let i = 0; i < script.length; i++) {
    const s = norm(script[i]); let hit = -1;
    for (let k = j; k < Math.min(heard.length, j + 4); k++) if (norm(heard[k].w) === s || (s.length > 3 && norm(heard[k].w).startsWith(s.slice(0, 4)))) { hit = k; break; }
    if (hit >= 0) { out.push({w: script[i], start: heard[hit].start, end: heard[hit].end}); j = hit + 1; }
    else out.push({w: script[i], start: null, end: null});
  }
  // las que no se oyeron claro se reparten entre sus vecinas
  for (let i = 0; i < out.length; i++) if (out[i].start == null) {
    let a = i; while (a < out.length && out[a].start == null) a++;
    const t0 = i ? out[i - 1].end : (heard[0] ? heard[0].start : 0), t1 = a < out.length ? out[a].start : (heard[heard.length - 1] ? heard[heard.length - 1].end : t0 + .4 * (a - i)), n = a - i, d = Math.max(.08, (t1 - t0) / n);
    for (let k = 0; k < n; k++) out[i + k] = {w: out[i + k].w, start: t0 + k * d, end: t0 + (k + 1) * d - .02};
    i = a - 1;
  }
  return out;
}

async function narrate(text, dir, {voice = 'jorge', rate = '+4%', mood = ''} = {}) {
  fs.mkdirSync(dir, {recursive: true});
  const tx = speakable(text); if (!tx) throw new Error('sin texto para la voz');
  const tries = [], errs = [];
  if (process.env.ELEVEN_KEY) tries.push(() => eleven(tx, dir, process.env.ELEVEN_VOICE || ELEVEN_DEF[voice] || ELEVEN_DEF.jorge));
  if (process.env.GEMINI_KEY) tries.push(() => gemini(tx, dir, voice, mood));
  tries.push(() => edge(tx, dir, voice, rate));
  for (const fn of tries) {
    try {
      const v = await fn();
      if (!v.file || !fs.existsSync(v.file) || fs.statSync(v.file).size < 2000) throw new Error('la voz salió vacía');
      if (!v.words.length || v.engine.startsWith('Gemini')) { try { v.words = await whisperWords(v.file, tx); v.timing = 'Whisper'; } catch (e) { errs.push('tiempos: ' + e.message); } }
      v.text = tx; v.errs = errs; return v;
    } catch (e) { errs.push(e.message); }
  }
  throw new Error(errs.join(' · ') || 'sin voz');
}
module.exports = {narrate, VOICES, speakable, alignScript};

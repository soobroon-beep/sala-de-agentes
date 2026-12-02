/* Voz narrada GRATIS (voces neuronales de Microsoft Edge, sin llave) con el tiempo de cada palabra,
   para que INKBOT ponga los subtítulos karaoke sincronizados con la voz. Voz por defecto: Jorge (México). */
'use strict';
const fs = require('fs'), path = require('path');
const VOICES = {jorge: 'es-MX-JorgeNeural', dalia: 'es-MX-DaliaNeural'};

async function narrate(text, dir, {voice = 'jorge', rate = '+8%'} = {}) {
  const {MsEdgeTTS, OUTPUT_FORMAT} = await import('msedge-tts');
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICES[voice] || voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, {wordBoundaryEnabled: true});
  fs.mkdirSync(dir, {recursive: true});
  const r = await Promise.race([tts.toFile(dir, String(text).replace(/[*_#]/g, ''), {rate}), new Promise((_, ko) => setTimeout(() => ko(new Error('la voz tardó demasiado')), 60e3))]);
  try { tts.close(); } catch {}
  const audio = r.audioFilePath; if (!audio || !fs.existsSync(audio) || fs.statSync(audio).size < 2000) throw new Error('la voz salió vacía');
  let words = [];
  try {
    const raw = fs.readFileSync(r.metadataFilePath, 'utf8'), meta = JSON.parse(raw);
    const items = (meta.Metadata || meta || []).flat ? (meta.Metadata || meta).flat() : [];
    for (const m of items) { if (!m || m.Type !== 'WordBoundary' || !m.Data) continue; const d = m.Data, w = (d.text && d.text.Text) || d.Text || ''; if (!w.trim()) continue; const start = d.Offset / 1e7, end = (d.Offset + (d.Duration || 0)) / 1e7; words.push({w, start, end: Math.max(end, start + .08)}); }
  } catch {}
  return {file: audio, words};
}
module.exports = {narrate, VOICES};

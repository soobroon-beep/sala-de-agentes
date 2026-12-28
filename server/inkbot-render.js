/* Agentes del Éxito · EDICIÓN con el motor de Reels de INKBOT (el mismo de tu celular), corriendo en un Chrome invisible del servidor.
   Abre https://soobroon-beep.github.io/InkBot/, le pasa tus clips en tu orden, usa el plan (gancho, textos, caption) que escribió
   el Estratega y descarga el MP4 1080×1920. InkBot decide tomas, voz, música y textos; la edición final la hace el Editor Pro (server/pro).
   Si Chrome no puede (o InkBot falla), exito.js usa el editor de respaldo con ffmpeg. */
'use strict';
const fs = require('fs'), path = require('path');
const INKBOT = process.env.INKBOT_URL || 'https://soobroon-beep.github.io/InkBot/';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'].find(p => { try { return fs.existsSync(p); } catch { return false; } });


// La voz natural del servidor (ElevenLabs / Gemini / Edge + tiempos de Whisper) disponible dentro de InkBot
// La IA de textos del servidor (Groq, gratis, con espera de límites) para el guion por escenas del modo Historia
/* La IA de los que escriben y editan: la rápida (Groq) y, sin cupo, la abierta que corre aquí mismo. Se apaga antes de filmar para dejar memoria. */
let IA_ = null; const pregunta = async (log, s, u, o) => { const G = await import('../worker/groq.mjs'); IA_ = IA_ || require('./nahual/ia').respaldo(G, log); return IA_(s, u, o); };
async function exposeAI(page, log) {
  await page.exposeFunction('__AIJSON', async (prompt, o) => {
    try { return {data: await pregunta(log, 'Eres un guionista mexicano de documentales cortos. Escribes como se habla. Respondes solo JSON válido.', prompt, {temperature: (o && o.temperature) || .7, max: 2000, maxWaitMs: 230e3, effort: 'medium', prefer: 'qwen'})}; }
    catch (e) { log('  guion: ' + String(e.message).slice(0, 140)); return {err: String(e.message)}; }
  });
}
const VOICES_ = new Map(); // la misma narración no se graba dos veces (cuando Iris pide otra versión)
async function exposeVoice(page, dir, log, mood) {
  let n = 0;
  await page.exposeFunction('__NARRATE', async (text, genero) => {
    const vk = genero + '|' + text; if (VOICES_.has(vk)) return VOICES_.get(vk);
    try { const v = await require('./tts').narrate(text, path.join(dir, 'voz-nube-' + (n++)), {voice: genero === 'mujer' ? 'dalia' : 'jorge', mood}); log(`  voz: ${v.engine}${v.timing ? ' · tiempos ' + v.timing : ''}`); const out = {b64: fs.readFileSync(v.file).toString('base64'), words: v.words || [], engine: v.engine}; VOICES_.set(vk, out); return out; }
    catch (e) { log('  voz del servidor: ' + String(e.message).slice(0, 120)); return {err: e.message}; }
  });
}

/* 🎬 EDITOR PRO: InkBot arma la línea de tiempo (tomas, voz, música y textos) y server/pro la edita con HyperFrames usando los clips.
   La página recibe el MP4 ya terminado. Si algo falla devuelve {err} y InkBot termina el reel con su propio motor: nunca se queda sin video. */
async function exposePro(page, clips, dir, log) {
  if (process.env.EDITOR_PRO === '0') return; const listos = new Map(); let n = 0;
  await page.route('**/__pro/*.mp4', rt => { const f = listos.get(rt.request().url().split('/').pop()); return f ? rt.fulfill({path: f, contentType: 'video/mp4'}) : rt.abort(); });
  await page.exposeFunction('__HF_RENDER', async ({edl, wav}) => { require('./nahual/ia').apaga();
    const id = `pro-${Date.now().toString(36)}-${n++}`, w = path.join(dir, id + '.wav');
    try {
      if (wav) fs.writeFileSync(w, Buffer.from(wav, 'base64'));
      const files = {}; for (const c of clips) files[path.basename(c.file)] = c.file;
      await require('./pro').editaPro({edl, files, wav: wav ? w : null, out: path.join(dir, id + '.mp4'), dir, log}); listos.set(id + '.mp4', path.join(dir, id + '.mp4')); return {url: `/__pro/${id}.mp4`};
    } catch (e) { log('  editor pro no pudo (' + String(e.message).slice(0, 220) + '): lo termina el editor clásico'); return {err: String(e.message).slice(0, 200)}; }
    finally { fs.rmSync(w, {force: true}); }
  });
}

/* El mismo audio sin música: lo guarda junto al video para «Ponerle música» (musica.js de InkBot) */
async function exponeVoz(page, dir) { const V = new Map(); let n = 0; await page.exposeFunction('__VOZ_SOLA', b64 => { const id = 'z' + n++, f = path.join(dir, `vozsola-${Date.now().toString(36)}-${id}.wav`); fs.writeFileSync(f, Buffer.from(b64, 'base64')); V.set(id, f); return id; }); return V; }

/* 🎬 EL EQUIPO DE EDICIÓN dirige cada reel: Ciro (idea), Remi (cortes y cámara) y Dara (composición y texto). InkBot les pregunta dos veces:
   antes de cortar y ya con las tomas. srv = historial del Taller para aprender de lo que aprobó o descartó. Deja la bitácora en «nota». */
async function exposeDirector(page, {srv, log, nota = {}} = {}) {
  if (process.env.EDITOR_PRO === '0') return; const D = require('./pro/direccion'), M = new Map(); let n = 0;
  const ia = process.env.GROQ_KEY ? (sis, u, o) => pregunta(log, sis, u, {temperature: o.temperature, max: o.max + 900, maxWaitMs: 170e3, effort: 'medium', prefer: 'openai/gpt-oss-120b'}) : null;
  await page.exposeFunction('__DIRECTOR', async q => {
    try {
      if (q.fase === 'concepto') { const id = 'd' + n++, c = await D.concepto(q.d, {ia, srv, log}); M.set(id, {d: Object.assign({}, q.d, {idea: c.idea}), c}); log(`  Ciro${c.ia ? '' : ' (banco de ideas)'}: ${require('./pro/banco').dice(c.receta)}`); return {id, receta: c.receta, idea: c.idea, ritmos: D.ritmos(q.d.escenas || [], c.receta.ritmo, c.receta.efectos), edit: D.EDIT[c.receta.ritmo]}; }
      const x = M.get(q.id); if (!x) return {err: 'sin concepto'}; const m = await D.montaje(q.edl, x.c.receta, x.d, {ia, log}); nota.receta = x.c.receta; nota.idea = x.c.idea; nota.trail = D.resumen(x.c, m, q.edl);
      log(`  Remi y Dara${m.ia ? '' : ' (reglas del oficio)'}: ${m.tomas.filter(t => t.tr === '').length} cortes secos · ${m.escenas.map(e => e.montaje).filter(Boolean).join(', ') || 'pantalla completa'}`); return {tomas: m.tomas, escenas: m.escenas};
    } catch (e) { log('  dirección: ' + String(e.message).slice(0, 160)); return {err: String(e.message).slice(0, 160)}; }
  });
}

/* clips: [{file, name, type, note, city}] · plan: formato de InkBot {hook, lines, narration, caption, hashtags, day, time, audioTip, endText} */
async function renderWithInkBot({clips, editor, srv, receta, idea, pedido, plan, tpl, about, desc, outFile, voice, music = 'beat', beatStyle, hookMode, style, lookPatch, ref, T: secs, story, genero, log = console.log, timeoutMs = 45 * 60e3}) {
  if (!CHROME) throw new Error('No hay Google Chrome en este servidor');
  const {chromium} = require('playwright-core');
  const browser = await chromium.launch({executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-features=VaapiVideoEncoder', '--disable-dev-shm-usage']});
  try {
    const ctx = await browser.newContext({acceptDownloads: true, serviceWorkers: 'block', viewport: {width: 430, height: 900}});
    await ctx.addInitScript(g => { try { localStorage.setItem('reels-cfg-v1', JSON.stringify({genero: g, handle: '@v.sobrontt', ciudad: 'Orizaba, Veracruz', estilo: 'neo-japonés', voz: 'off', cta: 'Agenda por DM 📩', marca: true, showHandle: true, sfx: true})); } catch {} }, genero || 'hombre');

    // la IA que ve tus clips usa la llave gratis de Groq del servidor (solo en esta sesión, no se guarda)
    if (process.env.GROQ_KEY || process.env.GEMINI_KEY) await ctx.addInitScript(k => { window.__VISION_KEYS = k; }, {groq: process.env.GROQ_KEY || '', gemini: process.env.GEMINI_KEY || ''});
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') log('  InkBot: ' + m.text().slice(0, 160)); });
    const VZ = await exponeVoz(page, path.dirname(outFile)), nota = {}; if (editor !== 'clasico') { await exposePro(page, clips, path.dirname(outFile), log); await exposeDirector(page, {srv, log, nota}); }
    await page.goto(INKBOT, {waitUntil: 'load', timeout: 90e3});
    await page.waitForFunction(() => window.REELS && window.REELS._t && window.REELS._t.createOne, null, {timeout: 60e3});
    // tus clips entran como archivos reales (igual que cuando los eliges en el celular), en tu orden
    await page.evaluate(() => { window.REELS.open(); window.REELS._t.S.clips = []; });
    await page.waitForSelector('#rv-file', {state: 'attached', timeout: 30e3});
    await page.setInputFiles('#rv-file', clips.map(c => c.file));
    await page.waitForFunction(n => window.REELS._t.S.clips.length >= n, clips.length, {timeout: 60e3});
    if (story && story.onVision) await page.exposeFunction('__ONVISION', v => story.onVision(v));
    if (story) { await exposeAI(page, log); await exposeVoice(page, path.dirname(outFile), log); }
    const info = clips.map(c => ({city: !!c.city, note: c.note || ''}));
    const vb = voice && voice.file && fs.existsSync(voice.file) ? {b64: fs.readFileSync(voice.file).toString('base64'), words: voice.words || []} : null;
    let hasRef = false; // video viral de referencia: se copia su ritmo de cortes (no su audio)
    if (ref && ref.file && fs.existsSync(ref.file)) {
      await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'exito-ref'; i.style.display = 'none'; document.body.appendChild(i); });
      await page.setInputFiles('#exito-ref', ref.file); hasRef = true;
    }
    const dl = page.waitForEvent('download', {timeout: timeoutMs}); dl.catch(() => {}); // si InkBot falla antes, el error que cuenta es el de abajo
    const res = await page.evaluate(async ({info, plan, tpl, about, desc, vb, music, beatStyle, hookMode, style, lookPatch, hasRef, refNote, secs, story, receta, idea, pedido}) => {
      const R = window.REELS, T = R._t; R.open();
      try { await document.fonts.load('150px "Bebas Neue"'); await document.fonts.load('900 70px Montserrat'); await document.fonts.load('800 50px Montserrat'); if (T.loadFonts) await T.loadFonts(); } catch {}
      T.S.clips.forEach((c, i) => { c.city = info[i] && info[i].city; c.note = info[i] && info[i].note; });
      T.S.desc = desc || ''; T.S.about = about || ''; T.S.narra = story && story.narra || ''; if (story && story.dur) T.S.dur = String(story.dur); T.S.audio = music === 'none' ? 'trend' : 'beat'; // beat INKBOT (taiko + koto, libre de derechos) al ritmo de los cortes
      const report = []; for (const c of T.S.clips) { try { await T.analyzeClip(c, () => {}); } catch (e) { c.bad = true; c.err = String(e && e.message || e); } report.push({name: c.name, kind: c.kind, dur: c.dur, bad: !!c.bad, err: c.err || ''}); }
      T.S.clips = T.S.clips.filter(c => !c.bad); if (!T.S.clips.length) throw new Error('InkBot no pudo abrir ningún clip');
      if (story && story.vision && T.useVision) T.useVision(story.vision); // ya los vio: no se vuelve a gastar la IA
      const keys = Object.keys(T.TPL).filter(k => !T.TPL[k].cuts && !/^c_/.test(k)), key = story ? 'historia' : keys.includes(tpl) ? tpl : keys[Math.floor(Math.random() * keys.length)];
      let key2 = key, cloneInfo = null;
      if (hasRef) { try { const f = document.getElementById('exito-ref').files[0], c = await T.cloneFromVideo(f, '', refNote || '', () => {}); c.hasAudio = false; c.name = 'Ritmo del viral de referencia'; const LSK = 'reels-tpl-v1', cur = JSON.parse(localStorage.getItem(LSK) || '[]'); cur.push(c); localStorage.setItem(LSK, JSON.stringify(cur)); key2 = c.id; cloneInfo = {cuts: c.cuts.length, dur: c.dur}; } catch (e) { cloneInfo = {err: String(e && e.message || e)}; } }
      let voice = null; // voz narrada (hecha en el servidor) con el tiempo de cada palabra → subtítulos karaoke
      if (vb) { try { const bin = Uint8Array.from(atob(vb.b64), ch => ch.charCodeAt(0)), buf = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bin.buffer); voice = {buffer: buf, words: vb.words && vb.words.length ? vb.words : null, engine: 'edge', dur: buf.duration}; if (!voice.words) { if (T.alignWhole && T.refineWords) voice.words = T.refineWords(buf, T.alignWhole(buf, plan.narration || '')); else { const ws = String(plan.narration || '').split(/\s+/).filter(Boolean), d = buf.duration / Math.max(1, ws.length); voice.words = ws.map((w, i) => ({w, start: i * d, end: (i + 1) * d - .03})); } } } catch (e) { voice = null; } }
      const extra = {receta: receta || undefined, idea: idea || undefined, pedido: pedido || undefined, beatStyle: beatStyle || undefined, hookMode: hookMode || undefined, T: secs || undefined, style: style || undefined, lookPatch: lookPatch || undefined}; // look de la edición que eligió Dara
      const r = await T.createOne(key2, 0, () => {}, story && key2 === 'historia' ? Object.assign(extra, {storyCtx: story.ctx, storyHook: story.hook, storyStrict: story.strict, plan: story.plan || undefined}, story.voice ? {voiceOn: true} : {voiceOff: true}) : Object.assign(extra, voice ? {plan: plan || undefined, voiceOn: true, voice} : {plan: plan || undefined, voiceOff: true}));
      const a = document.createElement('a'); a.href = r.url; a.download = 'reel.mp4'; document.body.appendChild(a); a.click();
      return {trae: !!r.trae, vozId: r.vozId || '', editor: r.editor || 'clasico', hookMode: r.look && r.look.hookMode || '', clone: cloneInfo, beatStyle: r.beatStyle || '', voice: !!r.voice, voiceEngine: r.voice || '', audioMode: T.S.audio, tpl: cloneInfo && !cloneInfo.err ? key : key, tplName: r.tplName, style: r.style || '', styleName: r.styleName || '', seen: r.seen || '', seenWarn: r.seenWarn || [], seenBy: r.seenBy || '', tools: r.tools || [], T: r.T, hook: r.hook, warn: r.warn || '', plan: r.plan, look: r.look || null, visionErr: r.visionErr || '', vision: T.S.vision ? JSON.parse(JSON.stringify(Object.assign({}, T.S.vision, {refs: undefined}))) : null, clips: report, edl: T.lastEDL || null};
    }, {receta: receta || null, idea: idea || '', pedido: pedido || '', info, plan, tpl, about, desc, vb, music, beatStyle, hookMode, style, lookPatch, hasRef, refNote: ref && ref.note, secs, story: story ? {narra: story.narra || '', dur: story.dur || 0, ctx: story.ctx || '', hook: story.hook || '', plan: story.plan || null, vision: story.vision || null, voice: story.voice !== false, strict: !!story.strict} : null});
    const d = await dl; await d.saveAs(outFile);
    if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 50e3) throw new Error('InkBot entregó un video vacío');
    return Object.assign(res, {voz: VZ.get(res.vozId) || ''}, nota);
  } finally { await browser.close().catch(() => {}); }
}


/* ☁️ Reels en la nube: arma el reel EXACTAMENTE como lo pediste en el Creador de Reels del celular.
   snap = {S: tus elecciones (plantilla, estilo, audio, gancho, versiones…), ls: tus ajustes guardados de Reels, clips: [{city}], audio}
   Corre el mismo «Crear reel» del celular (createAll) y descarga cada versión. */
async function renderCloud({clips, audio, snap, srv, outDir, log = console.log, timeoutMs = 70 * 60e3}) {
  if (!CHROME) throw new Error('No hay Google Chrome en este servidor');
  const {chromium} = require('playwright-core');
  const browser = await chromium.launch({executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-features=VaapiVideoEncoder', '--disable-dev-shm-usage']});
  try {
    const ctx = await browser.newContext({acceptDownloads: true, serviceWorkers: 'block', viewport: {width: 430, height: 900}});
    await ctx.addInitScript(ls => { try { if (sessionStorage.getItem('nube-ls')) return; for (const k of Object.keys(ls || {})) localStorage.setItem(k, ls[k]); sessionStorage.setItem('nube-ls', '1'); } catch {} }, snap.ls || {});
    if (process.env.GROQ_KEY || process.env.GEMINI_KEY) await ctx.addInitScript(k => { window.__VISION_KEYS = k; }, {groq: process.env.GROQ_KEY || '', gemini: process.env.GEMINI_KEY || ''});
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') log('  InkBot: ' + m.text().slice(0, 160)); });
    const VZ = await exponeVoz(page, outDir); await exposeVoice(page, outDir, log); if (process.env.GROQ_KEY) await exposeAI(page, log); await exposePro(page, clips, outDir, log); await exposeDirector(page, {srv, log});
    await page.goto(INKBOT, {waitUntil: 'load', timeout: 90e3});
    await page.waitForFunction(() => window.REELS && window.REELS._t && window.REELS._t.createAll, null, {timeout: 60e3});
    await page.evaluate(() => { window.REELS.open(); window.REELS._t.S.clips = []; });
    await page.waitForSelector('#rv-file', {state: 'attached', timeout: 30e3});
    await page.setInputFiles('#rv-file', clips.map(c => c.file));
    await page.waitForFunction(n => window.REELS._t.S.clips.length >= n, clips.length, {timeout: 60e3});
    if (audio) { await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'nube-audio'; i.style.display = 'none'; document.body.appendChild(i); }); await page.setInputFiles('#nube-audio', audio); }
    const work = page.evaluate(async ({snap, info, hasAudio}) => {
      const R = window.REELS, T = R._t, S = T.S; R.open();
      try { await document.fonts.load('150px "Bebas Neue"'); await document.fonts.load('900 70px Montserrat'); await document.fonts.load('800 50px Montserrat'); if (T.loadFonts) await T.loadFonts(); } catch {}
      S.clips.forEach((c, i) => { c.city = !!(info[i] && info[i].city); });
      Object.assign(S, snap.S || {});
      if (hasAudio && snap.audio) {
        const f = document.getElementById('nube-audio').files[0];
        if (snap.audio.kind === 'mine') { S.musicFile = f; S.music = null; }
        else if (snap.audio.key) await T.IDB.set(snap.audio.key, snap.audio.store === 'ab' ? await f.arrayBuffer() : f);
      } else if (S.audio === 'mine' || S.audio === 'tlib' || S.audio === 'clone') S.audio = 'beat'; // el audio no llegó: música INKBOT
      S.versions = Math.max(1, Math.min(3, +S.versions || 1));
      await T.createAll();
      if (!S.results.length) { const e = document.querySelector('#rv-results .rv-err'); throw new Error(e ? e.textContent.replace(/^⚠\s*/, '') : 'InkBot no terminó el video'); }
      let hist = []; try { const ids = S.results.map(r => r.id); hist = (JSON.parse(localStorage.getItem('reels-hist-v1') || '[]') || []).filter(h => ids.includes(h.id)); } catch {}
      return {hist, res: S.results.map(r => ({trae: !!r.trae, vozId: r.vozId || '', hid: r.id, idea: r.idea || '', editor: r.editor || 'clasico', type: r.blob && r.blob.type || '', tplName: r.tplName || '', styleName: r.styleName || '', T: r.T, warn: r.warn || '', trendTip: r.trendTip || '', seen: r.seen || '',
        plan: {hook: r.plan.hook || '', caption: r.plan.caption || '', hashtags: r.plan.hashtags || [], day: r.plan.day || '', time: r.plan.time || '', audioTip: r.plan.audioTip || ''}}))};
    }, {snap, info: snap.clips || [], hasAudio: !!audio});
    let tmo; const out = await Promise.race([work, new Promise((_, ko) => { tmo = setTimeout(() => ko(new Error('Tardó demasiado en armarse')), timeoutMs); })]).finally(() => clearTimeout(tmo));
    const files = [];
    for (let i = 0; i < out.res.length; i++) {
      const dl = page.waitForEvent('download', {timeout: 120e3});
      await page.evaluate(i => { const r = window.REELS._t.S.results[i], a = document.createElement('a'); a.href = r.url; a.download = 'reel' + i; document.body.appendChild(a); a.click(); a.remove(); }, i);
      const f = path.join(outDir, `nube-${i}.${/webm/.test(out.res[i].type) ? 'webm' : 'mp4'}`); await (await dl).saveAs(f);
      if (!fs.existsSync(f) || fs.statSync(f).size < 50e3) throw new Error('InkBot entregó un video vacío');
      files.push(Object.assign({file: f, voz: VZ.get(out.res[i].vozId) || ''}, out.res[i]));
    }
    return {files, hist: out.hist};
  } finally { await browser.close().catch(() => {}); }
}

module.exports = {renderWithInkBot, renderCloud, exposePro, exposeDirector, CHROME};

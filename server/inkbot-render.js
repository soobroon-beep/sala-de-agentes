/* Agentes del Éxito · EDICIÓN con el motor de Reels de INKBOT (el mismo de tu celular), corriendo en un Chrome invisible del servidor.
   Abre https://soobroon-beep.github.io/InkBot/, le pasa tus clips en tu orden, usa el plan (gancho, textos, caption) que escribió
   el Estratega y descarga el MP4 1080×1920. Así cada mejora que le hagamos al editor de InkBot sirve también aquí.
   Si Chrome no puede (o InkBot falla), exito.js usa el editor de respaldo con ffmpeg. */
'use strict';
const fs = require('fs'), path = require('path');
const INKBOT = process.env.INKBOT_URL || 'https://soobroon-beep.github.io/InkBot/';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'].find(p => { try { return fs.existsSync(p); } catch { return false; } });

/* clips: [{file, name, type, note, city}] · plan: formato de InkBot {hook, lines, narration, caption, hashtags, day, time, audioTip, endText} */
async function renderWithInkBot({clips, plan, tpl, about, desc, outFile, voice, music = 'beat', beatStyle, hookMode, style, lookPatch, ref, T: secs, log = console.log, timeoutMs = 25 * 60e3}) {
  if (!CHROME) throw new Error('No hay Google Chrome en este servidor');
  const {chromium} = require('playwright-core');
  const browser = await chromium.launch({executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-features=VaapiVideoEncoder', '--disable-dev-shm-usage']});
  try {
    const ctx = await browser.newContext({acceptDownloads: true, viewport: {width: 430, height: 900}});
    await ctx.addInitScript(() => { try { localStorage.setItem('reels-cfg-v1', JSON.stringify({handle: '@v.sobrontt', ciudad: 'Orizaba, Veracruz', estilo: 'neo-japonés', voz: 'off', cta: 'Agenda por DM 📩', marca: true, showHandle: true, sfx: true})); } catch {} });
    // la IA que ve tus clips usa la llave gratis de Groq del servidor (solo en esta sesión, no se guarda)
    if (process.env.GROQ_KEY || process.env.GEMINI_KEY) await ctx.addInitScript(k => { window.__VISION_KEYS = k; }, {groq: process.env.GROQ_KEY || '', gemini: process.env.GEMINI_KEY || ''});
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') log('  InkBot: ' + m.text().slice(0, 160)); });
    await page.goto(INKBOT, {waitUntil: 'load', timeout: 90e3});
    await page.waitForFunction(() => window.REELS && window.REELS._t && window.REELS._t.createOne, null, {timeout: 60e3});
    // tus clips entran como archivos reales (igual que cuando los eliges en el celular), en tu orden
    await page.evaluate(() => { window.REELS.open(); window.REELS._t.S.clips = []; });
    await page.waitForSelector('#rv-file', {state: 'attached', timeout: 30e3});
    await page.setInputFiles('#rv-file', clips.map(c => c.file));
    await page.waitForFunction(n => window.REELS._t.S.clips.length >= n, clips.length, {timeout: 60e3});
    const info = clips.map(c => ({city: !!c.city}));
    const vb = voice && voice.file && fs.existsSync(voice.file) ? {b64: fs.readFileSync(voice.file).toString('base64'), words: voice.words || []} : null;
    let hasRef = false; // video viral de referencia: se copia su ritmo de cortes (no su audio)
    if (ref && ref.file && fs.existsSync(ref.file)) {
      await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'exito-ref'; i.style.display = 'none'; document.body.appendChild(i); });
      await page.setInputFiles('#exito-ref', ref.file); hasRef = true;
    }
    const dl = page.waitForEvent('download', {timeout: timeoutMs});
    const res = await page.evaluate(async ({info, plan, tpl, about, desc, vb, music, beatStyle, hookMode, style, lookPatch, hasRef, refNote, secs}) => {
      const R = window.REELS, T = R._t; R.open();
      try { await document.fonts.load('150px "Bebas Neue"'); await document.fonts.load('900 70px Montserrat'); await document.fonts.load('800 50px Montserrat'); if (T.loadFonts) await T.loadFonts(); } catch {}
      T.S.clips.forEach((c, i) => { c.city = info[i] && info[i].city; });
      T.S.desc = desc || ''; T.S.about = about || ''; T.S.audio = music === 'none' ? 'trend' : 'beat'; // beat INKBOT (taiko + koto, libre de derechos) al ritmo de los cortes
      const report = []; for (const c of T.S.clips) { try { await T.analyzeClip(c, () => {}); } catch (e) { c.bad = true; c.err = String(e && e.message || e); } report.push({name: c.name, kind: c.kind, dur: c.dur, bad: !!c.bad, err: c.err || ''}); }
      T.S.clips = T.S.clips.filter(c => !c.bad); if (!T.S.clips.length) throw new Error('InkBot no pudo abrir ningún clip');
      const keys = Object.keys(T.TPL).filter(k => !T.TPL[k].cuts && !/^c_/.test(k)), key = keys.includes(tpl) ? tpl : keys[Math.floor(Math.random() * keys.length)];
      let key2 = key, cloneInfo = null;
      if (hasRef) { try { const f = document.getElementById('exito-ref').files[0], c = await T.cloneFromVideo(f, '', refNote || '', () => {}); c.hasAudio = false; c.name = 'Ritmo del viral de referencia'; const LSK = 'reels-tpl-v1', cur = JSON.parse(localStorage.getItem(LSK) || '[]'); cur.push(c); localStorage.setItem(LSK, JSON.stringify(cur)); key2 = c.id; cloneInfo = {cuts: c.cuts.length, dur: c.dur}; } catch (e) { cloneInfo = {err: String(e && e.message || e)}; } }
      let voice = null; // voz narrada (hecha en el servidor) con el tiempo de cada palabra → subtítulos karaoke
      if (vb) { try { const bin = Uint8Array.from(atob(vb.b64), ch => ch.charCodeAt(0)), buf = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bin.buffer); voice = {buffer: buf, words: vb.words && vb.words.length ? vb.words : null, engine: 'edge', dur: buf.duration}; if (!voice.words) { const ws = String(plan.narration || '').split(/\s+/).filter(Boolean), d = buf.duration / Math.max(1, ws.length); voice.words = ws.map((w, i) => ({w, start: i * d, end: (i + 1) * d - .03})); } } catch (e) { voice = null; } }
      const extra = {beatStyle: beatStyle || undefined, hookMode: hookMode || undefined, T: secs || undefined, style: style || undefined, lookPatch: lookPatch || undefined}; // look de la edición que eligió Dara
      const r = await T.createOne(key2, 0, () => {}, Object.assign(extra, voice ? {plan: plan || undefined, voiceOn: true, voice} : {plan: plan || undefined, voiceOff: true}));
      const a = document.createElement('a'); a.href = r.url; a.download = 'reel.mp4'; document.body.appendChild(a); a.click();
      return {clone: cloneInfo, beatStyle: r.beatStyle || '', voice: !!voice, audioMode: T.S.audio, tpl: cloneInfo && !cloneInfo.err ? key : key, tplName: r.tplName, style: r.style || '', styleName: r.styleName || '', seen: r.seen || '', seenWarn: r.seenWarn || [], seenBy: r.seenBy || '', tools: r.tools || [], T: r.T, hook: r.hook, warn: r.warn || '', plan: r.plan, clips: report, edl: T.lastEDL || null};
    }, {info, plan, tpl, about, desc, vb, music, beatStyle, hookMode, style, lookPatch, hasRef, refNote: ref && ref.note, secs});
    const d = await dl; await d.saveAs(outFile);
    if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 50e3) throw new Error('InkBot entregó un video vacío');
    return res;
  } finally { await browser.close().catch(() => {}); }
}

module.exports = {renderWithInkBot, CHROME};

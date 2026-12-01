/* Agentes del Éxito · EDICIÓN con el motor de Reels de INKBOT (el mismo de tu celular), corriendo en un Chrome invisible del servidor.
   Abre https://soobroon-beep.github.io/InkBot/, le pasa tus clips en tu orden, usa el plan (gancho, textos, caption) que escribió
   el Estratega y descarga el MP4 1080×1920. Así cada mejora que le hagamos al editor de InkBot sirve también aquí.
   Si Chrome no puede (o InkBot falla), exito.js usa el editor de respaldo con ffmpeg. */
'use strict';
const fs = require('fs'), path = require('path');
const INKBOT = process.env.INKBOT_URL || 'https://soobroon-beep.github.io/InkBot/';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'].find(p => { try { return fs.existsSync(p); } catch { return false; } });

/* clips: [{file, name, type, note, city}] · plan: formato de InkBot {hook, lines, narration, caption, hashtags, day, time, audioTip, endText} */
async function renderWithInkBot({clips, plan, tpl, about, desc, outFile, log = console.log, timeoutMs = 25 * 60e3}) {
  if (!CHROME) throw new Error('No hay Google Chrome en este servidor');
  const {chromium} = require('playwright-core');
  const browser = await chromium.launch({executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-features=VaapiVideoEncoder', '--disable-dev-shm-usage']});
  try {
    const ctx = await browser.newContext({acceptDownloads: true, viewport: {width: 430, height: 900}});
    await ctx.addInitScript(() => { try { localStorage.setItem('reels-cfg-v1', JSON.stringify({handle: '@v.sobrontt', ciudad: 'Orizaba, Veracruz', estilo: 'neo-japonés', voz: 'off', cta: 'Agenda por DM 📩', marca: true, showHandle: true, sfx: true})); } catch {} });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') log('  InkBot: ' + m.text().slice(0, 160)); });
    await page.route('https://clips.exito.local/**', route => {
      const i = +new URL(route.request().url()).pathname.split('/').pop(), c = clips[i];
      if (!c) return route.fulfill({status: 404, body: ''});
      route.fulfill({status: 200, path: c.file, headers: {'content-type': c.type || 'application/octet-stream', 'access-control-allow-origin': '*'}});
    });
    await page.goto(INKBOT, {waitUntil: 'load', timeout: 90e3});
    await page.waitForFunction(() => window.REELS && window.REELS._t && window.REELS._t.createOne, null, {timeout: 60e3});
    const info = clips.map((c, i) => ({url: 'https://clips.exito.local/' + i, name: c.name, type: c.type, city: !!c.city}));
    const dl = page.waitForEvent('download', {timeout: timeoutMs});
    const res = await page.evaluate(async ({info, plan, tpl, about, desc}) => {
      const R = window.REELS, T = R._t; R.open();
      try { await document.fonts.load('150px "Bebas Neue"'); await document.fonts.load('900 70px Montserrat'); await document.fonts.load('800 50px Montserrat'); } catch {}
      const files = [];
      for (let i = 0; i < info.length; i++) { const b = await (await fetch(info[i].url)).blob(); files.push(new File([b], info[i].name, {type: info[i].type || b.type, lastModified: 1e12 + i * 1000})); }
      T.S.clips = []; T.addFiles(files); T.S.clips.forEach((c, i) => { c.city = info[i] && info[i].city; });
      T.S.desc = desc || ''; T.S.about = about || ''; T.S.audio = 'trend';
      for (const c of T.S.clips) { try { await T.analyzeClip(c, () => {}); } catch (e) { c.bad = true; } }
      T.S.clips = T.S.clips.filter(c => !c.bad); if (!T.S.clips.length) throw new Error('InkBot no pudo abrir ningún clip');
      const keys = Object.keys(T.TPL).filter(k => !T.TPL[k].cuts && !/^c_/.test(k)), key = keys.includes(tpl) ? tpl : keys[Math.floor(Math.random() * keys.length)];
      const r = await T.createOne(key, 0, () => {}, {plan: plan || undefined, voiceOff: true});
      const a = document.createElement('a'); a.href = r.url; a.download = 'reel.mp4'; document.body.appendChild(a); a.click();
      return {tpl: key, tplName: r.tplName, T: r.T, hook: r.hook, warn: r.warn || '', plan: r.plan};
    }, {info, plan, tpl, about, desc});
    const d = await dl; await d.saveAs(outFile);
    if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 50e3) throw new Error('InkBot entregó un video vacío');
    return res;
  } finally { await browser.close().catch(() => {}); }
}

module.exports = {renderWithInkBot, CHROME};

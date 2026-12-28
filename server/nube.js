/* Agentes del Éxito · ☁️ REELS EN LA NUBE
   Lo que mandas desde el Creador de Reels de INKBOT con «☁️ En la nube»: tus clips + tus ajustes de ese reel
   (users/<tú>/data/exito → cloud[]). Aquí se bajan de tu Drive, se arma el reel con el mismo editor de INKBOT
   (Chrome invisible) tal como lo pediste, se guarda en la bodega y te llega el aviso para bajarlo en INKBOT.
   Va antes que todo lo demás en cada vuelta, para que no esperes a que el equipo termine sus piezas. */
'use strict';
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const INKBOT = 'https://soobroon-beep.github.io/InkBot/';
const ff = a => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], {stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 64e6});
const dur = f => { try { return +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim() || 0; } catch { return 0; } };

/* Clips del celular → H.264 que el Chrome del servidor sí abre (los celulares graban en HEVC). Respeta los 60 fps. */
function normClip(src, out) {
  ff(['-i', src, '-vf', "scale='if(gt(iw,ih),-2,min(1080,iw))':'if(gt(iw,ih),min(1080,ih),-2)',fps='min(60,source_fps)',format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', out]);
  return out;
}
function normClipSafe(src, out) { try { return normClip(src, out); } catch { ff(['-i', src, '-vf', "scale='if(gt(iw,ih),-2,min(1080,iw))':'if(gt(iw,ih),min(1080,ih),-2)',fps=30,format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', out]); return out; } }
/* El video final como MP4 que Instagram/TikTok aceptan (audio AAC, «faststart»; si salió WebM se convierte) */
function finalMp4(src, out) {
  if (/\.mp4$/i.test(src)) { try { ff(['-i', src, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]); return out; } catch {} } // el audio del celular sale en Opus: Instagram quiere AAC
  ff(['-i', src, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]); return out;
}
function thumbOf(src, out) { ff(['-ss', String(Math.min(1.5, Math.max(0, dur(src) / 2))), '-i', src, '-vf', 'scale=270:-2', '-frames:v', '1', '-q:v', '4', out]); return out; }

/* jobs: lo que mandó el celular · srv.cloud: lo que va haciendo el servidor */
/* Un archivo mandado en segundo plano llega en pedazos (cada uno es un archivo de Drive): se vuelven a unir aquí */
async function getFile(f, out, driveGet) {
  if (!Array.isArray(f.parts) || f.parts.length < 2) return driveGet(f.parts ? f.parts[0] : f.driveId, out);
  fs.writeFileSync(out, ''); for (const [i, id] of f.parts.entries()) { const p = await driveGet(id, out + '.p' + i); fs.appendFileSync(out, fs.readFileSync(p)); fs.unlinkSync(p); }
  if (f.size && fs.statSync(out).size !== f.size) throw new Error('Un clip llegó incompleto'); return out;
}
const WAIT = 24 * 3600e3; // lo que se espera a que el celular termine de subir
async function runCloud({app, srv, save, subeVoz, driveGet, driveList, putMedia, push, tmp, log, dry}) {
  srv.cloud = srv.cloud || {};
  const jobs = (app.cloud || []).filter(j => j && j.id && !j.deleted && Array.isArray(j.files));
  for (const k of Object.keys(srv.cloud)) if (!jobs.some(j => j.id === k)) delete srv.cloud[k];
  const todo = jobs.filter(j => { const st = srv.cloud[j.id]; if (!st || st.status === 'subiendo') return true; if (j.retry && j.retry !== st.retryDone) return true; if (st.status === 'editando' && Date.now() - (st.startAt || 0) > 90 * 6e4) return true; return st.status === 'nuevo'; }).sort((a, b) => a.at - b.at);
  if (!todo.length) return 0;
  log(`☁️ Reels en la nube: ${todo.length} en fila`);
  const {renderCloud} = require('./inkbot-render');
  let n = 0;
  for (const j of todo) {
    if (j.bg && j.folder) { // se está subiendo con la app cerrada: se arma cuando ya llegaron todos los pedazos
      let have; try { have = new Set(await driveList(j.folder)); } catch (e) { log('  ☁️ no pude revisar la subida: ' + clip(e.message, 80)); continue; }
      const ids = j.files.flatMap(f => f.parts || [f.driveId]), got = ids.filter(id => have.has(id)).length, s0 = srv.cloud[j.id] || {};
      if (got < ids.length) {
        const late = Date.now() - j.at > WAIT; log(`  ☁️ «${clip(j.title, 40)}»: ${got}/${ids.length} pedazos subidos`);
        if (late) { srv.cloud[j.id] = Object.assign(s0, {status: 'error', err: 'Tus clips no terminaron de subir. Vuelve a mandarlo desde Crear reel.', errAt: Date.now()}, j.retry ? {retryDone: j.retry} : {}); await save(); }
        else if (s0.status !== 'subiendo' || s0.got !== got) { srv.cloud[j.id] = Object.assign(s0, {status: 'subiendo', got, of: ids.length}); await save(); }
        continue;
      }
    }
    const st = srv.cloud[j.id] = Object.assign(srv.cloud[j.id] || {}, {status: 'editando', startAt: Date.now(), err: ''});
    if (j.retry) st.retryDone = j.retry;
    await save();
    const t0 = Date.now();
    try {
      const dir = fs.mkdtempSync(path.join(tmp, 'nube-' + j.id.slice(-8) + '-'));
      const snapF = j.files.find(f => f.role === 'snap'); if (!snapF) throw new Error('Faltan los ajustes del reel');
      const snap = JSON.parse(fs.readFileSync(await getFile(snapF, path.join(dir, 'ajustes.json'), driveGet), 'utf8'));
      const clips = [];
      for (const [k, f] of j.files.filter(f => f.role === 'clip').entries()) {
        const ext = (String(f.name || '').match(/\.[a-z0-9]+$/i) || [/^image/.test(f.type) ? '.jpg' : '.mp4'])[0], raw = await getFile(f, path.join(dir, 'src' + k + ext), driveGet);
        try {
          if (/^video/.test(f.type) || /\.(mp4|mov|m4v|webm|3gp|mkv)$/i.test(ext)) clips.push({file: normClipSafe(raw, path.join(dir, `clip${k + 1}.mp4`))});
          else clips.push({file: /\.(jpe?g|png|webp)$/i.test(ext) ? raw : (ff(['-i', raw, '-frames:v', '1', '-q:v', '2', path.join(dir, `foto${k + 1}.jpg`)]), path.join(dir, `foto${k + 1}.jpg`))});
        } catch (e) { log(`  ☁️ no pude leer «${clip(f.name, 40)}»: se omite`); }
      }
      if (!clips.length) throw new Error('No pude abrir ninguno de tus archivos');
      const af = j.files.find(f => f.role === 'audio'); let audio = null;
      if (af) { try { audio = await getFile(af, path.join(dir, 'audio' + ((String(af.name).match(/\.[a-z0-9]+$/i) || [''])[0] || '.bin')), driveGet); } catch (e) { log('  ☁️ sin tu audio: ' + clip(e.message, 80)); } }
      log(`  ☁️ «${clip(j.title, 40)}»: ${clips.length} clip(s)${audio ? ' + audio' : ''} · plantilla ${(snap.S || {}).tpl || 'auto'} · ${(snap.S || {}).versions || 1} versión(es)`);
      const r = await renderCloud({clips, audio, snap, srv, outDir: dir, log});
      const media = [];
      for (const [i, v] of r.files.entries()) {
        const out = finalMp4(v.file, path.join(dir, `final-${i}.mp4`)), th = thumbOf(out, path.join(dir, `th-${i}.jpg`)), tag = Date.now().toString(36);
        media.push({url: dry ? 'dry' : await putMedia(`nube-${j.id}-${i}-${tag}.mp4`, out, 'video/mp4'), thumb: dry ? '' : await putMedia(`nube-${j.id}-${i}-${tag}.jpg`, th, 'image/jpeg'), secs: Math.round(dur(out)), musica: !!v.trae, voz: subeVoz ? await subeVoz(v.voz, `nube-${j.id}-${i}-${tag}z.m4a`, dir) : '',
          hid: v.hid || '', idea: v.idea || '', tplName: v.tplName, styleName: v.styleName, hook: String(v.plan.hook || '').replace(/\*/g, ''), caption: v.plan.caption, hashtags: v.plan.hashtags, day: v.plan.day, time: v.plan.time, warn: v.warn, trendTip: v.trendTip});
      }
      Object.assign(st, {status: 'listo', doneAt: Date.now(), mins: Math.round((Date.now() - t0) / 6e4), media, hist: (r.hist || []).slice(0, 3), err: ''});
      n++; log(`  ☁️ listo en ${st.mins} min: ${media.length} video(s) · editor ${r.files.map(f => f.editor || 'clasico').join(', ')}`);
      if (!dry) await push([{title: '☁️ Tu reel está listo', body: `«${clip(media[0].hook || j.title, 60)}» · tócalo para bajarlo en INKBOT`, tag: 'exito-nube', href: INKBOT + '#/nube'}]);
    } catch (e) {
      Object.assign(st, {status: 'error', err: clip(e.message, 240), errAt: Date.now(), tries: (st.tries || 0) + 1});
      log('  ☁️ ✗ ' + st.err);
      if (!dry) await push([{title: '⚠️ No se pudo armar tu reel en la nube', body: st.err + ' · En INKBOT › Reels puedes reintentar.', tag: 'exito-nube', href: INKBOT + '#/nube'}]);
    }
    await save();
  }
  return n;
}

module.exports = {runCloud, getFile, normClip, finalMp4};

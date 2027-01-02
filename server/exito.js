/* SALA DE AGENTES · «Agentes del Éxito» — el equipo de contenido que trabaja solo (GitHub Actions, cada hora).
   Lo que subes en la Sala (fotos y videos a tu carpeta de Google Drive) pasa por:
   · Kai (Estratega): decide si es Reel o publicación, escribe gancho, textos en pantalla, caption y hashtags (enfocado en tu estilo japonés)
     y le toca un lugar en tu semana (3 Reels + 2 publicaciones).
   · Rex (Editor): edita el Reel con el motor de INKBOT (Chrome invisible) o, de respaldo, con ffmpeg; recorta las fotos a 4:5.
   · Luna (Revisora): te manda aviso para que digas Sí / No o pidas cambios en la caja de IA (los cambios se rehacen aquí).
   · Max (Publicador): a su hora sube a Instagram (los Reels sin salir en tu cuadrícula si así lo pides) y deja el video listo
     para TikTok (en la Sala: botón «Abrir en TikTok»).
   · Vera (Analista): cada semana revisa vistas, alcance, guardados y compartidos; dice qué funcionó, qué no y por qué,
     y sus aprendizajes los usa Kai en lo siguiente. · Tito (Cazatendencias): novedades del tatuaje japonés.
   Documentos: users/<tú>/data/exito (lo escribe la app: material, aprobaciones, ajustes) · exito_srv (lo escribe este servidor)
   · exito/config (token de Instagram, solo servidor). Medios editados: Worker «sala-exito» (/m/…).
   Lo corre .github/workflows/exito.yml de ESTE repo (sala-de-agentes). No guarda llaves de Firebase: se identifica con el token
   firmado de GitHub y el servidor «sala-exito» hace las lecturas/escrituras. Solo necesita el secreto GROQ_KEY. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), {execFileSync} = require('child_process');
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

const WORKER = process.env.EXITO_URL || 'https://sala-exito.soobroon.workers.dev';
const GRAPH = 'https://graph.instagram.com/v25.0';
const TZ = 'America/Mexico_City';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'exito-'));
const DRY = process.argv.includes('--dry') || !!process.env.PRUEBA; // PRUEBA: arma un reel de prueba con el material del último proyecto sin guardar, publicar ni avisar
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

/* ───────── identidad SIN llaves: GitHub firma un token para esta corrida y el servidor de la Sala lo revisa ─────────
   Así este repo no guarda ninguna llave de Firebase: el servidor «sala-exito» hace las lecturas y escrituras por nosotros. */
let gh = {tok: '', exp: 0};
async function ghToken() {
  if (gh.tok && gh.exp > Date.now()) return gh.tok;
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!u || !t) throw new Error('Este trabajo solo corre en GitHub Actions (permiso id-token: write)');
  const j = await (await fetch(u + '&audience=sala-exito', {headers: {authorization: 'bearer ' + t}})).json();
  if (!j.value) throw new Error('GitHub no dio identidad'); gh = {tok: j.value, exp: Date.now() + 4 * 6e4}; return gh.tok;
}
async function W(p, opt = {}) {
  const r = await fetch(WORKER + p, Object.assign({}, opt, {headers: Object.assign({authorization: 'Bearer ' + await ghToken()}, opt.headers || {})}));
  if (!r.ok) throw new Error(`Servidor de la Sala ${p.split('/').slice(0, 3).join('/')}: ${r.status} ${clip(await r.text().catch(() => ''), 120)}`); return r;
}
async function push(msgs) {
  try { const j = await (await W('/push/send', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({msgs})})).json(); log(`aviso al celular: ${j.sent || 0} enviado(s)`); }
  catch (e) { log('aviso al celular: ' + clip(e.message, 100)); }
}

/* ───────── Drive: bajar tu material (a través del servidor de la Sala) ───────── */
async function driveGet(id, out) {
  const r = await W('/srv/drive/' + id).catch(e => { throw new Error(e.message + ' (¿la carpeta de Drive está compartida con el servidor?)'); });
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); return out;
}

/* ───────── bodega del Worker ───────── */
async function putMedia(id, file, type) { // en pedazos de 4 MB (el servidor de la Sala no recibe archivos grandes de un jalón)
  const buf = fs.readFileSync(file), C = 4 * 1024 * 1024, n = Math.max(1, Math.ceil(buf.length / C));
  for (let k = 0; k < n; k++) {
    for (let t = 0; ; t++) { try { await W(`/media/${id}?part=${k}`, {method: 'PUT', headers: {'content-type': 'application/octet-stream'}, body: buf.subarray(k * C, (k + 1) * C)}); break; } catch (e) { if (t >= 3) throw e; await sleep(2000 * (t + 1)); } }
  }
  const j = await (await W(`/media/${id}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({parts: n, size: buf.length, type})})).json();
  if (!j.url) throw new Error('Bodega sin URL'); return j.url;
}

async function subeVoz(wav, id, dir) { if (!wav) return ''; try { const f = path.join(dir, id); ff(['-i', wav, '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', f]); return DRY ? 'dry' : await putMedia(id, f, 'audio/mp4'); } catch (e) { log('  sin la versión de solo voz: ' + clip(e.message, 80)); return ''; } }

/* ───────── IA (la gratis de siempre: Groq) en JSON ───────── */
const crew = require('./crew');
let groq = null;
async function aiJSON(system, user) { groq = groq || await import('../worker/groq.mjs'); return groq.groqJSON(process.env.GROQ_KEY, system, user, {temperature: .6, max: 3000, maxWaitMs: 90e3}); }

/* ───────── semana: 3 Reels + 2 publicaciones (L Reel · M Post · Mi Reel · V Post · S Reel, 7 p. m.) ───────── */
const DEF_SLOTS = [{d: 1, k: 'reel'}, {d: 2, k: 'post'}, {d: 3, k: 'reel'}, {d: 5, k: 'post'}, {d: 6, k: 'reel'}];
function mxParts(t) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', hour12: false}).formatToParts(new Date(t)).map(x => [x.type, x.value])); return p; }
function mxTime(dateStr, hh, mm) { return Date.parse(`${dateStr}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00-06:00`); } // Ciudad de México: UTC−6 todo el año
function nextSlot(kind, taken, cfg, now = Date.now()) {
  const slots = (Array.isArray(cfg.slots) && cfg.slots.length ? cfg.slots : DEF_SLOTS), [hh, mm] = String(cfg.hour || '19:00').split(':').map(Number);
  for (const strict of [true, false]) for (let i = 0; i < 28; i++) {
    const t = now + i * 864e5, p = mxParts(t), dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), date = `${p.year}-${p.month}-${p.day}`;
    const mins = cfg._dani && cfg._dani[dow] != null ? cfg._dani[dow] : hh * 60 + (mm || 0); // Dani: mejor hora de ESE día
    for (const s of slots) { if (s.d !== dow || (strict && s.k !== kind)) continue; const at = mxTime(date, Math.floor(mins / 60), mins % 60); if (at > now + 20 * 6e4 && !taken.has(at)) return at; }
  }
  return now + 864e5;
}

/* ───────── ffmpeg ───────── */
const ff = args => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 64e6});
const probe = f => { try { return JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', f]).toString()); } catch { return {}; } };
const durOf = f => +((probe(f).format || {}).duration || 0);
/* Video para Instagram: H.264 + AAC, 1080×1920, inicio rápido, < 25 MB */
function igVideo(src, out) {
  const d = Math.max(1, durOf(src)), kbps = Math.max(1500, Math.min(6000, Math.floor((23 * 8192) / d) - 160));
  ff(['-i', src, '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-b:v', kbps + 'k', '-maxrate', Math.round(kbps * 1.4) + 'k', '-bufsize', kbps * 2 + 'k',
    '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', '-shortest', out]);
  if (!probe(out).streams || !probe(out).streams.some(s => s.codec_type === 'audio')) { // Instagram pide pista de audio: se agrega silencio
    const t = out.replace(/\.mp4$/, '-a.mp4'); ff(['-i', out, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-c:v', 'copy', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', t]); fs.renameSync(t, out);
  }
  return out;
}
/* Clips del celular → H.264 1080p (los Samsung/iPhone graban en HEVC, que el Chrome del servidor no puede leer) */
function normVideo(src, out) {
  ff(['-i', src, '-vf', "scale='if(gt(iw,ih),-2,min(1080,iw))':'if(gt(iw,ih),min(1080,ih),-2)',fps=30,format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', out]);
  return out;
}
function normPhoto(src, out) { // HEIC (iPhone y algunos Samsung) se convierte aparte: ffmpeg no siempre lo abre completo
  if (/\.hei[cf]$/i.test(src)) { try { execFileSync('heif-convert', ['-q', '92', src, out], {stdio: 'ignore'}); if (fs.existsSync(out)) return out; } catch {} }
  ff(['-i', src, '-frames:v', '1', '-q:v', '2', out]); return out;
}
function igPhoto(src, out) { ff(['-i', src, '-vf', 'scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350', '-frames:v', '1', '-q:v', '2', out]); return out; }
function thumb2(src, out) { ff(['-i', src, '-vf', 'scale=360:-2', '-frames:v', '1', '-q:v', '4', out]); return out; }
function thumb(src, out) { ff(['-ss', '1', '-i', src, '-vf', 'scale=360:-2', '-frames:v', '1', '-q:v', '4', out]); return out; }

/* Editor de respaldo (si InkBot no puede): los mejores momentos de cada clip (más movimiento), en tu orden, con el gancho arriba */
function motionWindows(f, win = 2) {
  let out = ''; try { out = execFileSync('ffmpeg', ['-hide_banner', '-i', f, '-vf', 'fps=4,scale=96:-2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-'], {stdio: ['ignore', 'ignore', 'pipe']}).toString(); } catch (e) { out = String(e.stderr || ''); }
  const vals = [...out.matchAll(/YAVG=([\d.]+)/g)].map(m => +m[1]), per = win * 4, w = [];
  for (let i = 0; i + per <= vals.length; i += per) w.push({t: i / 4, s: vals.slice(i, i + per).reduce((a, b) => a + b, 0) / per});
  return w;
}
function fallbackEdit(clips, hook, outFile, target = 30, voice) {
  const vids = clips.filter(c => /^video/.test(c.type)), parts = [], per = Math.max(2, target / Math.max(1, vids.length));
  const font = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'].find(f => fs.existsSync(f));
  vids.forEach((c, i) => {
    const w = motionWindows(c.file), d = durOf(c.file), n = Math.max(1, Math.min(3, Math.round(per / 2.5)));
    const pick = w.length ? w.slice().sort((a, b) => b.s - a.s).slice(0, n).sort((a, b) => a.t - b.t) : [{t: Math.max(0, d / 2 - 1)}];
    pick.forEach((p, k) => { const o = path.join(TMP, `fb-${i}-${k}.mp4`); const len = Math.min(per / n + .5, Math.max(1, d - p.t));
      ff(['-ss', String(p.t), '-t', String(len), '-i', c.file, '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', o]); parts.push(o); });
  });
  clips.filter(c => /^image/.test(c.type)).slice(-1).forEach((c, i) => { const o = path.join(TMP, `fb-img-${i}.mp4`); ff(['-i', c.file, '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z=\'min(zoom+0.0015,1.12)\':d=90:s=1080x1920:fps=30,format=yuv420p', '-frames:v', '90', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', o]); parts.push(o); });
  if (!parts.length) throw new Error('No hay clips de video');
  const list = path.join(TMP, 'fb-list.txt'); fs.writeFileSync(list, parts.map(p => `file '${p}'`).join('\n'));
  const raw = path.join(TMP, 'fb-raw.mp4'); ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', raw]);
  const txt = path.join(TMP, 'hook.txt'); fs.writeFileSync(txt, wrap(String(hook || '').replace(/\*/g, ''), 22));
  const end = path.join(TMP, 'end.txt'); fs.writeFileSync(end, '@v.sobrontt · Orizaba\nAgenda por DM');
  const vf = font ? `drawtext=fontfile=${font}:textfile=${txt}:fontsize=74:fontcolor=white:borderw=6:bordercolor=black:line_spacing=12:x=(w-text_w)/2:y=h*0.18:enable='lt(t,3.2)',drawtext=fontfile=${font}:textfile=${end}:fontsize=50:fontcolor=0xE8B64A:borderw=5:bordercolor=black:line_spacing=10:x=(w-text_w)/2:y=h*0.78:enable='gt(t,${Math.max(1, durOf(raw) - 3)})'` : 'null';
  if (voice && voice.file && fs.existsSync(voice.file)) ff(['-i', raw, '-i', voice.file, '-vf', vf, '-filter_complex', '[1:a]apad,volume=1.6[a]', '-map', '0:v', '-map', '[a]', '-shortest', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-c:a', 'aac', '-b:a', '128k', outFile]);
  else ff(['-i', raw, '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', outFile]);
  return outFile;
}
function wrap(t, n) { const w = t.split(/\s+/), L = []; let cur = ''; for (const x of w) { if ((cur + ' ' + x).trim().length > n) { if (cur) L.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); } if (cur) L.push(cur); return L.slice(0, 4).join('\n'); }

/* ───────── Kai · Estratega ───────── */
const KAI = `Eres Kai, director creativo de contenido viral para Víctor Sobrón (@v.sobrontt): tatuador de Orizaba, Veracruz, 10 años de experiencia, especialista en tatuaje japonés / neo-japonés (paleta carmesí, oro, jade y negro, contraste extremo).
Meta: que el video se vea COMPLETO, se comparta y se guarde, y que la gente escriba por DM para tatuarse (sobre todo japonés: koi, dragones, hannya, tigres, peonías, olas, samuráis, kitsune… sin cerrarse a otros estilos).
FÓRMULA VIRAL (obligatoria):
1) GANCHO (primeros 3-5 s): el título en pantalla y la primera frase de la voz deben atrapar desde el primer segundo y sostener la curiosidad hasta el segundo 5. Máx 8 palabras, específico de ESTE tatuaje, sin emojis ni signos raros.
2) RETENCIÓN: textos cortos que cuenten una mini-historia en orden (idea → proceso → resultado). Cada línea máx 6 palabras.
3) PAGO: el resultado final al final, nunca al inicio (salvo que pidan lo contrario).
4) LLAMADO: invitar a tatuarse («Agenda tu cita por DM», «¿El tuyo cuándo?»).
CÓMO SE ESCRIBE LA VOZ (para que suene a persona y no a robot): escribe como se HABLA, no como se escribe. Frases de 4 a 10 palabras, una idea por frase, palabras sencillas de plática («mira», «fíjate», «aquí ya», «esto lleva…»), una sola pregunta como máximo, cero palabras de comercial («increíble», «espectacular», «único», «de otro nivel», «arte en tu piel»). La voz va en el MISMO orden que se ve el video (idea/plantilla → línea → sombra/color → resultado) y dice algo que la imagen no dice sola (el reto, el detalle, el significado, el tiempo); el texto en pantalla la complementa, no la repite palabra por palabra.
NARRACIÓN (voz en off, la lee una voz mexicana): 25 a 35 palabras (el Reel ideal dura 15-25 s), primera persona como el tatuador, SIN decir su nombre (si hace falta, solo «Víctor»; NUNCA «Payi»), tono relajado y cercano de Orizaba/Veracruz pero serio, frases cortas, empieza con el gancho dicho distinto, cuenta la historia del tatuaje y TERMINA invitando a agendar por mensaje. Sin precios, sin fechas, sin direcciones.
ORTOGRAFÍA PERFECTA en español: acentos (tatuaje, diseño, también, cómo, aquí), signos de apertura ¿ ¡, mayúscula inicial, sin errores ni palabras inventadas. Revisa dos veces cada texto.
Caption: gancho + 1-2 frases de historia + llamado a la acción con PALABRA CLAVE para DM ligada al tatuaje (ej. «Escríbeme KOI por DM y te paso info 📩») + una línea de búsqueda local («📍 Tatuador en Orizaba, Veracruz») para que Instagram te muestre a quien busca tatuador en la zona. 12 a 18 hashtags mezclando grandes y de nicho (japanese tattoo, neo japanese, tatuajes México, Veracruz, Orizaba).
Audio: recomienda un tipo de audio/canción en tendencia real para poner en TikTok/Instagram al publicar (ej. phonk japonés, lo-fi japonés, «trend» que esté sonando), en 1 frase.
No menciones el nombre del tatuador en textos ni caption (basta @v.sobrontt); jamás escribas «Payi».
NUNCA pongas precios ni promesas. No inventes datos del cliente.`;
const PROOF = `Eres corrector de estilo profesional de español de México. Corrige SOLO ortografía, acentos, signos ¿¡, mayúsculas y gramática de los textos que te den, sin cambiar el sentido ni alargar. Conserva los *asteriscos* y los emojis. Responde SOLO el mismo JSON con los textos corregidos.`;
async function proofread(p) {
  try {
    const j = await aiJSON(PROOF, JSON.stringify({gancho: p.hook, lineas: p.lines, narracion: p.narration, caption: p.caption}));
    if (j && typeof j.gancho === 'string' && j.gancho.trim()) p.hook = clip(j.gancho, 90);
    if (Array.isArray(j.lineas) && j.lineas.length === p.lines.length) p.lines = j.lineas.map(x => clip(x, 60));
    if (typeof j.narracion === 'string' && j.narracion.trim().length > 20) p.narration = clip(j.narracion, 420);
    if (typeof j.caption === 'string' && j.caption.trim().length > 20) p.caption = clip(j.caption, 2000);
  } catch (e) { log('  corrector sin IA: ' + clip(e.message, 80)); }
  return p;
}
async function plan(item, ctx) {
  const vids = item.files.filter(f => /^video/.test(f.type)).length, pics = item.files.length - vids;
  const kind = item.kind || (vids ? 'reel' : 'post');
  const u = `MATERIAL: ${vids} video(s) y ${pics} foto(s), en este orden. Formato: ${kind === 'reel' ? 'REEL vertical con voz narrada y música' : pics > 1 ? 'CARRUSEL de fotos' : 'PUBLICACIÓN con foto'}.
Lo que el tatuador dice del material: ${clip(item.about || '(no explicó)', 600)}
Qué es cada archivo (todos se usan; lo que diga «resultado» o «final» va al final): ${item.files.map((f, i) => `${i + 1}. ${f.note || (/^video/.test(f.type) ? 'video' : 'foto')}`).join(' · ')}
${item.redo ? 'CAMBIOS QUE PIDIÓ EL TATUADOR A LA VERSIÓN ANTERIOR (PRIORIDAD MÁXIMA, cúmplelos todos): ' + clip(item.redo, 500) + '\nVersión anterior: ' + clip(JSON.stringify(ctx.prev || {}), 700) : ''}
${ctx.learn ? 'APRENDIZAJES DE LA ANALISTA (qué le funciona a esta cuenta): ' + clip(ctx.learn, 900) : ''}
${ctx.brain ? 'CEREBRO DE TATUAJE DEL TATUADOR (lo que aprendió de sus gustos en InkBot, Neural Brain y aquí; síguelo, sobre todo sus reglas y lo que NO le gusta): ' + clip(ctx.brain, 1800) : ''}
${ctx.stats ? 'NÚMEROS REALES DE LA CUENTA (imita lo que rindió, evita lo que no): ' + clip(ctx.stats, 700) : ''}
${ctx.critique ? 'LA JUEZA VIRAL REGRESÓ TU GUION ANTERIOR (corrígelo a fondo, gancho nuevo y específico): ' + clip(ctx.critique, 600) + '\nGuion regresado: ' + clip(JSON.stringify(ctx.rejected || {}), 500) : ''}
${ctx.trends ? 'TENDENCIAS RECIENTES: ' + clip(ctx.trends, 500) : ''}
TIPO DE GANCHO SUGERIDO esta vez (Nico, variedad): ${ctx.hookType || 'el que mejor funcione'}. Si no encaja con este material, usa otro tipo distinto a los recientes que sí enganche. La PRIMERA frase de la voz debe pegar fuerte (nada de preguntas flojas ni «hola»).
Ganchos recientes (NO repetir): ${ctx.recent.join(' | ') || '—'}
Ganchos PROHIBIDOS por gastados: «Nadie vio cómo quedó», «Nadie esperaba…», «Mira cómo quedó», «Así quedó», «Espera al final». El gancho debe nombrar algo concreto de ESTE tatuaje (la mascota, el koi, la zona, el reto, el detalle).
Responde SOLO JSON: {"gancho": "gancho en pantalla (máx 8 palabras; marca la palabra clave con *asteriscos*)", "lineas": ["3 a 5 textos cortos en pantalla, en orden de la historia"],
"narracion": "voz en off de 25 a 35 palabras que termina invitando a agendar por mensaje", "caption": "caption completo", "hashtags": ["#..."], "formato": "uno de: revelacion, narrado, antesdespues, timelapse, pov, etapas, significado, encuesta, asmr, marca, local, tendencia, mitos", "audio": "audio/canción en tendencia para ponerle al publicar", "tono": "en 3-5 palabras cómo debe sonar la voz (ej. «orgulloso y tranquilo», «intrigante, bajito al inicio»)", "tipo_gancho": "el tipo que usaste", "porque": "en 1 frase por qué este enfoque"}`;
  let j;
  try { j = await aiJSON(KAI, u); }
  catch (e) { // sin IA no se detiene el trabajo: plan sencillo con lo que tú escribiste
    log('  Kai sin IA (' + clip(e.message, 100) + '): plan sencillo');
    const base = String(item.about || '').split('\n').map(x => x.replace(/^Proyecto «[^»]*»:\s*|^Ángulo de esta pieza:\s*/, '').trim()).filter(Boolean);
    j = {gancho: 'Nadie esperaba que quedara *así*', lineas: ['La idea', 'El proceso', 'El resultado'], narracion: `Mira nada más cómo quedó este tatuaje. ${clip(base[0] || 'Un trabajo hecho con calma y a detalle', 120)}. Cada pieza la diseño a la medida. Si quieres el tuyo, mándame mensaje y agendamos tu cita aquí en Orizaba.`, caption: (base.join(' ') || 'Nuevo tatuaje') + '\n\nAgenda por DM 📩 · Orizaba, Veracruz', hashtags: ['#tattoo', '#tatuajes', '#tattooartist', '#orizaba', '#veracruz', '#tatuajesmexico', '#japanesetattoo', '#neojapanese', '#inked', '#tattoomexico'], formato: kind === 'reel' ? 'revelacion' : 'marca', audio: 'Phonk japonés o lo-fi japonés en tendencia', porque: 'Plan sencillo (la IA no respondió en ese momento)'};
  }
  const tags = (Array.isArray(j.hashtags) ? j.hashtags : String(j.hashtags || '').split(/\s+/)).map(x => String(x).trim().replace(/^#?/, '#').normalize('NFD').replace(/[̀-ͯ]/g, '')).filter(x => x.length > 2).slice(0, 18);
  const p = {kind, hook: clip(j.gancho, 90) || 'Así quedó este tatuaje', lines: (Array.isArray(j.lineas) ? j.lineas : []).map(x => clip(x, 60)).slice(0, 5), narration: clip(String(j.narracion || '').replace(/\$\s?\d[\d,.]*/g, ''), 420), caption: clip(String(j.caption || '').replace(/\$\s?\d[\d,.]*/g, ''), 2000), hashtags: tags, tpl: String(j.formato || ''), audio: clip(j.audio, 140), why: clip(j.porque, 200), hookType: ctx.hookType || clip(j.tipo_gancho, 40), tono: clip(j.tono, 60)};
  if (!/dm|mensaje|agenda|cita/i.test(p.narration)) p.narration = (p.narration + ' Si quieres el tuyo, mándame mensaje y agendamos tu cita.').trim();
  const noApodo = t => String(t || '').replace(/\bpayi\b/gi, 'Víctor');
  const q = await proofread(p); q.hook = noApodo(q.hook); q.lines = q.lines.map(noApodo); q.narration = noApodo(q.narration); q.caption = noApodo(q.caption); return q;
}
/* lo que el equipo sabe y Kai debe tomar en cuenta al escribir la historia (corto: el límite gratis de la IA es por minuto) */
function storyCtx(item, ctx, st) {
  return [item.redo ? 'CAMBIOS QUE PIDIÓ A LA VERSIÓN ANTERIOR (PRIORIDAD MÁXIMA): ' + clip(item.redo, 500) + '\nGuion anterior: ' + clip((ctx.prev || {}).narration || '', 700) : '', st.idea && /^Otra historia/.test(st.idea) ? 'ÁNGULO: ' + clip(st.idea, 400) : '',
    ctx.brain ? 'GUSTOS DEL TATUADOR (síguelos): ' + clip(ctx.brain, 900) : '', ctx.learn ? 'QUÉ LE FUNCIONA A SU CUENTA: ' + clip(ctx.learn, 400) : '', 'Ganchos recientes (no repetir): ' + (ctx.recent.join(' | ') || '—')].filter(Boolean).join('\n');
}
const inkPlan = p => ({hook: p.hook, lines: p.lines.length ? p.lines : ['Resultado final ✨'], narration: p.narration || '', question: p.tpl === 'encuesta' ? p.hook : '', seconds: 0, caption: p.caption, hashtags: p.hashtags, day: '', time: '', audioTip: p.audio, endText: 'Agenda por DM 📩', ai: true});

/* ───────── Instagram ───────── */
async function ig(cfg, pathq, method = 'GET', params) {
  const u = new URL(GRAPH + pathq); let body; if (params) { if (method === 'GET') Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v)); else body = new URLSearchParams(params); }
  const r = await fetch(u, {method, headers: {authorization: 'Bearer ' + cfg.igToken}, body}); const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Instagram: ' + ((j.error && (j.error.error_user_msg || j.error.message)) || r.status)); return j;
}
async function waitReady(cfg, id) { for (let i = 0; i < 60; i++) { const s = await ig(cfg, `/${id}?fields=status_code,status`); if (s.status_code === 'FINISHED') return; if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar el archivo: ' + (s.status || s.status_code)); await sleep(10000); } throw new Error('Instagram tardó demasiado en procesar'); }
/* Su Sí vale solo para el video que vio (okDe); si cambió después, se le vuelve a preguntar, salvo que él mismo cambiara el título. Misma regla en js/exito.js y worker/exito.mjs */
const vale = (st, d) => d.ok === true && !(d.okDe && st.media && st.media[0] && d.okDe !== st.media[0].url && !((d.redoAt || 0) > (d.okAt || 0)));
/* con la canción que él le puso en la app (dec.mus), si es para esta versión del video */
const conMusica = (st, d) => d && d.mus && d.mus.url && st.media && st.media[0] && d.mus.de === st.media[0].url ? Object.assign({}, st, {media: [Object.assign({}, st.media[0], {url: d.mus.url})].concat(st.media.slice(1))}) : st;
async function publishIG(cfg, st, app) {
  const caption = clip(st.plan.caption + '\n.\n' + st.plan.hashtags.join(' '), 2200), me = cfg.igUserId; let cid;
  if (st.plan.kind === 'reel') { const c = await ig(cfg, `/${me}/media`, 'POST', {media_type: 'REELS', video_url: st.media[0].url, caption, ...(st.media[0].cover ? {cover_url: st.media[0].cover} : st.media[0].coverAt ? {thumb_offset: String(Math.round(st.media[0].coverAt * 1000))} : {}), share_to_feed: app.cfg.reelsInFeed ? 'true' : 'false'}); cid = c.id; await waitReady(cfg, cid); }
  else if (st.media.length === 1) { const c = await ig(cfg, `/${me}/media`, 'POST', {image_url: st.media[0].url, caption}); cid = c.id; await waitReady(cfg, cid); }
  else { const kids = []; for (const m of st.media.slice(0, 10)) { const c = await ig(cfg, `/${me}/media`, 'POST', m.type === 'video' ? {media_type: 'VIDEO', video_url: m.url, is_carousel_item: 'true'} : {image_url: m.url, is_carousel_item: 'true'}); kids.push(c.id); } for (const k of kids) await waitReady(cfg, k);
    const c = await ig(cfg, `/${me}/media`, 'POST', {media_type: 'CAROUSEL', children: kids.join(','), caption}); cid = c.id; await waitReady(cfg, cid); }
  const p = await ig(cfg, `/${me}/media_publish`, 'POST', {creation_id: cid});
  const info = await ig(cfg, `/${p.id}?fields=permalink,timestamp`).catch(() => ({}));
  return {id: p.id, permalink: info.permalink || '', at: Date.now()};
}
async function insights(cfg, st) {
  const reel = st.plan.kind === 'reel', metrics = reel ? 'views,reach,likes,comments,shares,saved,total_interactions' : 'views,reach,likes,comments,shares,saved,total_interactions';
  try { const j = await ig(cfg, `/${st.ig.id}/insights`, 'GET', {metric: metrics}); const m = {}; for (const x of j.data || []) m[x.name] = (x.values && x.values[0] && x.values[0].value) || x.total_value && x.total_value.value || 0;
    if (reel) { try { const w = await ig(cfg, `/${st.ig.id}/insights`, 'GET', {metric: 'ig_reels_avg_watch_time'}); const x = (w.data || [])[0]; const v = x && ((x.values && x.values[0] && x.values[0].value) || (x.total_value && x.total_value.value)); if (v) m.avgWatch = +(v / 1000).toFixed(2); } catch {} } // segundos promedio que lo ven = retención real del gancho
    return m; }
  catch (e) { const j = await ig(cfg, `/${st.ig.id}?fields=like_count,comments_count`).catch(() => ({})); return {likes: j.like_count || 0, comments: j.comments_count || 0, err: clip(e.message, 100)}; }
}

/* ───────── Vera · Analista y Tito · Cazatendencias ───────── */
async function analyst(srv, items) {
  const pub = items.map(i => ({i, s: srv.items[i.id]})).filter(x => x.s && x.s.ig && x.s.metrics).slice(-30);
  if (pub.length < 2) return;
  const rows = pub.map(({i, s}) => ({tipo: s.plan.kind, formato: s.plan.tpl, gancho: s.plan.hook, dia: new Date(s.ig.at).toLocaleString('es-MX', {timeZone: TZ, weekday: 'long', hour: 'numeric'}), ...s.metrics}));
  const j = await aiJSON('Eres Vera, analista de redes de un tatuador (@v.sobrontt, estilo japonés, Orizaba). Eres honesta y concreta: comparas números reales, no inventas.',
    `Resultados de sus publicaciones (views = reproducciones, reach = cuentas alcanzadas, saved = guardados, shares = compartidos):\n${JSON.stringify(rows)}
Responde SOLO JSON: {"resumen": "3-4 frases: qué funcionó mejor y peor y POR QUÉ (gancho, formato, día, tipo)", "funciono": ["..."], "no_funciono": ["..."], "aprendizajes": ["4-6 reglas cortas para los próximos videos"], "siguiente": ["3 ideas concretas de contenido para la próxima semana"]}`);
  srv.report = {at: Date.now(), resumen: clip(j.resumen, 900), funciono: (j.funciono || []).slice(0, 5).map(x => clip(x, 200)), no_funciono: (j.no_funciono || []).slice(0, 5).map(x => clip(x, 200)), siguiente: (j.siguiente || []).slice(0, 4).map(x => clip(x, 200))};
  srv.learn = (j.aprendizajes || []).slice(0, 6).map(x => clip(x, 160)).join(' · ');
}
async function trends(srv) {
  const heads = [];
  for (const q of ['tatuajes tendencia', 'tattoo trends', 'tatuajes de moda', 'tatuadores México', 'tatuaje japonés']) {
    try { const x = await (await fetch('https://news.google.com/rss/search?hl=es-419&gl=MX&ceid=MX:es-419&q=' + encodeURIComponent(q))).text(); heads.push(...[...x.matchAll(/<item><title>(.*?)<\/title>/g)].slice(0, 6).map(m => m[1].replace(/<!\[CDATA\[|\]\]>/g, ''))); } catch {}
  }
  if (!heads.length) return;
  const j = await aiJSON('Eres Tito, cazatendencias del mundo del tatuaje en general (todos los estilos: fine line, blackwork, realismo, tradicional, japonés, lettering, etc.) para un tatuador de Orizaba, México, que hace de todo (su fuerte es el japonés). Solo usas los titulares dados; no inventes.',
    `Titulares recientes:\n${heads.join('\n')}\nResponde SOLO JSON: {"tendencias": ["3-5 ideas o temas aprovechables para su contenido, en una línea cada uno"]}`).catch(() => null);
  if (j && Array.isArray(j.tendencias)) srv.trends = {at: Date.now(), list: j.tendencias.slice(0, 5).map(x => clip(x, 180))};
}

/* ───────── ciclo ───────── */
const parse = d => { try { return d && d.s ? JSON.parse(d.s) : null; } catch { return null; } };

/* ───────── Proyectos: cada tatuaje/cliente/tema va en su carpeta y el Director decide qué piezas salen de ese material ───────── */
const isVid = f => /^video/.test(f.type || ''), isImg = f => /^image/.test(f.type || '');
const DIRECTOR = `Eres el Director de contenido de Víctor Sobrón (@v.sobrontt, tatuador japonés / neo-japonés de Orizaba). Te dan el material de UN proyecto
(un tatuaje, un cliente o un tema) y decides qué publicaciones sacar de él para Instagram y TikTok, sin mezclar con otros proyectos.
Reglas: un REEL necesita al menos 1 video (puede cerrar con una foto del resultado); un CARRUSEL usa 2 a 10 fotos; un POST usa 1 foto.
Saca lo más valioso sin repetir el mismo ángulo: p. ej. Reel del proceso + carrusel de detalles. Máximo 3 piezas por ronda. Usa cada archivo como mucho en 2 piezas.
Responde SOLO JSON: {"piezas": [{"tipo": "reel|carrusel|post", "archivos": [números], "idea": "ángulo de la pieza en 1 frase"}]}`;
function fallbackPieces(files) {
  const v = files.map((f, i) => [f, i]).filter(([f]) => isVid(f)).map(x => x[1]), im = files.map((f, i) => [f, i]).filter(([f]) => isImg(f)).map(x => x[1]), out = [];
  if (v.length) out.push({kind: 'reel', files: v.concat(im.slice(-1)), idea: 'El proceso hasta el resultado'});
  if (im.length >= 2) out.push({kind: 'carrusel', files: im.slice(0, 10), idea: 'Detalles del tatuaje'}); else if (im.length === 1 && !v.length) out.push({kind: 'post', files: im, idea: 'El resultado'});
  return out;
}
async function director(project, files, recentIdeas, angle) {
  if (!files.length) return [];
  /* Con poco material (lo normal: 4–5 videos y unas fotos) TODO va junto en UN reel que cuenta la historia completa, en tu orden.
     Antes se repartía en varios reels de 1 o 2 clips y ninguno decía nada. Las fotos además salen como carrusel. */
  const nv = files.filter(isVid).length, all = files.map((_, i) => i), ims = all.filter(i => isImg(files[i]));
  if (nv && nv <= 9) return [{kind: 'reel', files: all.slice(0, 16), idea: angle ? 'Otra historia con el mismo material, con un ángulo distinto a: ' + (recentIdeas.join(' | ') || 'la anterior') : ''}].concat(!angle && ims.length >= 2 ? [{kind: 'carrusel', files: ims.slice(0, 10), idea: 'Detalles del tatuaje'}] : []);
  let out = [];
  try {
    const j = await aiJSON(DIRECTOR, `PROYECTO: ${clip(project.name, 80)}\nDE QUÉ SE TRATA: ${clip(project.about || '(sin explicación)', 600)}\n${angle ? 'PIDE MÁS CONTENIDO CON ÁNGULOS NUEVOS. Ideas ya usadas: ' + recentIdeas.join(' | ') + '\n' : ''}ARCHIVOS:\n${files.map((f, i) => `${i + 1}. ${isVid(f) ? 'VIDEO' : 'FOTO'}${f.note ? ' — ' + clip(f.note, 120) : ''}`).join('\n')}`);
    for (const x of (j.piezas || []).slice(0, 3)) {
      const kind = /reel/i.test(x.tipo) ? 'reel' : /carr/i.test(x.tipo) ? 'carrusel' : 'post';
      let idx = [...new Set((x.archivos || []).map(n => (+n) - 1).filter(n => n >= 0 && n < files.length))];
      if (kind === 'reel' && !idx.some(i => isVid(files[i]))) continue;
      if (kind !== 'reel') idx = idx.filter(i => isImg(files[i])).slice(0, kind === 'post' ? 1 : 10);
      if (!idx.length || (kind === 'carrusel' && idx.length < 2)) continue;
      out.push({kind, files: idx, idea: clip(x.idea, 160)});
    }
  } catch (e) { log('Director: ' + e.message); }
  return out.length ? out : fallbackPieces(files);
}

/* Lo que pidió en «Edita y Publica» (p.pides) y todavía no se arma. Los archivos se buscan por nombre y tamaño: si alguno sigue subiendo se
   espera; a las 6 horas se arma con los que sí llegaron. */
function pedidos(pr, sp, now = Date.now()) {
  const ya = sp.pidio || [], listos = [], hechos = [];
  for (const x of (pr.pides || [])) {
    if (!x || !x.id || ya.includes(x.id) || !Array.isArray(x.ks)) continue; const fs_ = (pr.files || []).filter(f => f && f.driveId && !f.deleted && !f.ref), v = new Set(), files = fs_.filter(f => { const k = f.name + '|' + f.size; if (!x.ks.includes(k) || v.has(k)) return false; v.add(k); return x.kind === 'reel' || isImg(f); }).slice(0, x.kind === 'reel' ? 16 : 10);
    const quitados = x.ks.filter(k => (pr.files || []).some(f => f && f.deleted && f.name + '|' + f.size === k) && !v.has(k)).length; if (v.size + quitados < x.ks.length && now - x.at < 6 * 36e5) continue;
    hechos.push(x.id); if (files.length && (x.kind !== 'reel' || files.some(isVid))) listos.push({id: x.id, kind: x.kind === 'reel' ? 'reel' : 'carrusel', files});
  } return {listos, hechos};
}

async function main() {
  if (process.env.CALENDARIO) { await W('/srv/config', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({calendarId: process.env.CALENDARIO.trim()})}); log('calendario de citas guardado'); }
  const st0 = await (await W('/srv/state')).json();
  if (!st0.uid) { log('Todavía no abres Agentes del Éxito en la Sala con tu cuenta: nada que hacer'); return; }
  const app = parse(st0.docs.exito) || {}; app.items = app.items || []; app.cfg = app.cfg || {}; app.projects = app.projects || []; app.dec = app.dec || {};
  const srv = parse(st0.docs.exito_srv) || {}; srv.items = srv.items || {}; srv.proj = srv.proj || {};
  const cfg = {igToken: st0.ig.token, igUserId: st0.ig.userId, igUsername: st0.ig.username};
  const c = app.cfg;
  // ☁️ Reels en la nube (los que mandas desde el Creador de Reels de INKBOT): primero que todo, aunque el equipo esté en pausa
  try { await require('./nube').runCloud({app, srv, save: async () => { srv.at = Date.now(); if (!DRY) await W('/srv/save', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({s: JSON.stringify(srv)})}); }, subeVoz, driveGet, driveList: async id => { const r = await W('/srv/drive-list/' + id); if (!r.ok) throw new Error('Drive ' + r.status); return (await r.json()).ids || []; }, putMedia, push, tmp: TMP, log, dry: DRY}); }
  catch (e) { log('☁️ Reels en la nube: ' + clip(e.message, 160)); }
  log(`Estado: Instagram ${cfg.igToken ? '@' + cfg.igUsername + ' ✓' : 'sin conectar'} · Sofi ${c.dmOn === false ? 'apagada' : 'encendida'} · datos de depósito ${c.deposit ? '✓' : 'faltan'} · carpeta de Drive ${c.folderId ? '✓' : 'aún no'} · ${app.projects.filter(p => !p.deleted).length} proyecto(s)`);
  if (c.on === false) { log('Agentes del Éxito en pausa'); return; }
  // Neural Brain · cerebro «Tatuaje»: lo que ya aprendió de tus gustos (en InkBot y aquí) entra a todos los agentes
  const BEV = [], bev = (id, act, title, text) => BEV.push({id: ('ex_' + String(id).replace(/[^A-Za-z0-9_-]/g, '').slice(-24) + '_' + act.replace(/[^a-z]/gi, '').slice(0, 10) + '_' + Date.now().toString(36)).slice(0, 60), act, type: 'reel de Agentes del Éxito', title: clip(String(title || '').replace(/\*/g, ''), 180), text: clip(text, 900), at: Date.now()});
  let BRAIN = '';
  try { const j = await (await W('/srv/brain')).json(); if (j.ok && j.learned) { BRAIN = j.learned.text; log('Cerebro de tatuaje (Neural Brain): conectado'); } else log('Cerebro de tatuaje: ' + (j.err || 'aún sin aprendizajes')); } catch (e) { log('Cerebro de tatuaje: ' + clip(e.message, 100)); }
  const notes = [], save = async () => { srv.at = Date.now(); if (!DRY) await W('/srv/save', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({s: JSON.stringify(srv)})}); };

  // PRUEBA (no guarda ni avisa) o REHACER=historia (sí queda para revisar): la historia completa del último proyecto, con TODO su material
  if (process.env.PRUEBA || process.env.REHACER === 'historia') {
    const last = p => Math.max(0, ...(p.files || []).filter(f => !f.deleted).map(f => f.at || 0)), pr = app.projects.filter(p => p && !p.deleted && (p.files || []).some(f => !f.deleted && !f.ref && isVid(f))).sort((a, b) => last(b) - last(a))[0];
    if (process.env.PRUEBA) for (const x of Object.values(srv.items)) if (x.status === 'nuevo') x.status = 'pausa-prueba';
    if (pr) { const fs_ = pr.files.filter(f => f && f.driveId && !f.deleted && !f.ref).slice(0, 16); srv.items[(process.env.PRUEBA ? 'prueba-' : pr.id + '-') + Date.now().toString(36)] = {status: 'nuevo', created: Date.now(), projectId: pr.id, files: fs_, kind: 'reel', idea: ''};
      const sp = srv.proj[pr.id] = srv.proj[pr.id] || {used: [], ideas: [], moreDone: 0}; sp.used = [...new Set(sp.used.concat(fs_.map(f => f.driveId)))]; log(`Historia completa: ${fs_.filter(isVid).length} video(s) y ${fs_.filter(isImg).length} foto(s)`); await save(); }
  }
  // 1) material suelto de antes (sin proyecto): cada envío es una pieza
  for (const it of app.items.filter(i => i && i.id && !i.deleted)) if (!srv.items[it.id]) srv.items[it.id] = {status: 'nuevo', created: Date.now(), files: it.files, kind: it.kind || '', about: it.about || '', legacy: true};
  // 2) proyectos: el Director arma piezas con el material nuevo (o con todo, si pediste «más contenido»)
  const projects = app.projects.filter(p => p && p.id && !p.deleted);
  for (const pr of projects) {
    const sp = srv.proj[pr.id] = srv.proj[pr.id] || {used: [], ideas: [], moreDone: 0};
    if (pr.flujo === 2) { // desde InkBot («Edita y Publica»): solo se arma lo que él pidió, con lo que él eligió
      const nuevas = pedidos(pr, sp); for (const x of nuevas.listos) {
        const otras = sp.ideas.filter(Boolean).slice(-8), id = pr.id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), antes = x.kind === 'reel' && Object.values(srv.items).some(i => i.projectId === pr.id && i.kind === 'reel');
        srv.items[id] = {status: 'nuevo', created: Date.now(), projectId: pr.id, files: x.files, kind: x.kind === 'reel' ? 'reel' : 'post', carrusel: x.kind !== 'reel' && x.files.length > 1, idea: antes ? 'Otra historia con el mismo material, con un ángulo distinto a: ' + (otras.join(' | ') || 'la anterior') : x.kind === 'reel' ? '' : 'Detalles del tatuaje', pide: x.id};
        sp.used = [...new Set(sp.used.concat(x.files.map(f => f.driveId)))].slice(-500); log(`Proyecto ${pr.id.slice(-4)}: pidió ${x.kind} con ${x.files.length} archivo(s)`);
      }
      if (nuevas.hechos.length) { sp.pidio = (sp.pidio || []).concat(nuevas.hechos).slice(-60); await save(); } continue;
    }
    const files = (pr.files || []).filter(f => f && f.driveId && !f.deleted && !f.ref), fresh = files.filter(f => !sp.used.includes(f.driveId));
    const busy = Object.values(srv.items).some(x => x.projectId === pr.id && ['nuevo', 'editando'].includes(x.status));
    const more = pr.more && pr.more !== sp.moreDone;
    const settle = fresh.length && Date.now() - Math.max(pr.aboutAt || 0, ...fresh.map(f => Math.max(f.at || 0, f.noteAt || 0))) > 10 * 6e4; // espera 10 min por si sigues subiendo o escribiendo qué es cada archivo
    if (busy || !(more || settle)) continue;
    const base = more ? files : fresh;
    const pieces = await director(pr, base, sp.ideas.slice(-8), more);
    log(`Director · proyecto ${pr.id.slice(-4)}: ${pieces.map(x => x.kind).join(', ') || 'nada'}`);
    for (const pc of pieces) {
      const id = pr.id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      srv.items[id] = {status: 'nuevo', created: Date.now(), projectId: pr.id, files: pc.files.map(i => base[i]), kind: pc.kind === 'reel' ? 'reel' : 'post', carrusel: pc.kind === 'carrusel', idea: pc.idea};
      sp.ideas.push(pc.idea);
    }
    sp.used = [...new Set(sp.used.concat(base.map(f => f.driveId)))].slice(-500); if (more) sp.moreDone = pr.more; sp.ideas = sp.ideas.slice(-20);
    await save();
  }

  // Pía de emergencia: baja el video ya editado y le hace portada (para piezas viejas o si falló al editar)
  async function lateCover(st, id, opt = {}) {
    try {
      const dir = fs.mkdtempSync(path.join(TMP, 'cov-')), v = path.join(dir, 'v.mp4'), r = await fetch(st.media[0].url); if (!r.ok) throw new Error('no pude bajar el video (' + r.status + ')');
      fs.writeFileSync(v, Buffer.from(await r.arrayBuffer()));
      let pc = null; for (const force of [opt.force, 'disenada']) { try { pc = await crew.pia(Object.assign({}, opt, {video: v, hook: st.plan.hook, out: path.join(dir, 'cover.jpg'), chrome: require('./inkbot-render').CHROME, dur: durOf(v), force})); break; } catch (e) { log('  Pía: ' + clip(e.message, 100)); } }
      if (!pc) return false;
      const tag = Date.now().toString(36); st.media[0].cover = await putMedia(`${id}-c${tag}.jpg`, pc.file, 'image/jpeg'); st.media[0].coverAt = pc.at; st.media[0].coverMode = pc.mode;
      (st.plan.trail = st.plan.trail || []).push({a: 'Pía', t: pc.mode === 'foto' ? `Portada con la mejor toma (seg. ${pc.at})` : 'Portada diseñada estilo INKBOT (ninguna toma servía sola)'}); log(`  Pía hizo la portada (${pc.mode})`); bev(id, 'portada', st.plan.hook, 'Pía hizo la portada en modo ' + pc.mode); return true;
    } catch (e) { log('  Pía (portada tardía): ' + clip(e.message, 120)); return false; }
  }
  // Dani · Horarios: la mejor hora de cada día (si no fijaste una hora a mano en Ajustes)
  if (c.horaFija !== true) {
    let igHours = null;
    if (cfg.igToken && Date.now() - ((srv.dani && srv.dani.igAt) || 0) > 864e5) {
      try { const j = await ig(cfg, `/${cfg.igUserId}/insights`, 'GET', {metric: 'online_followers', period: 'lifetime'}); const v = j.data && j.data[0] && j.data[0].values; const last = v && v.filter(x => x.value && Object.keys(x.value).length).slice(-1)[0];
        if (last) { igHours = {}; for (const [h, n] of Object.entries(last.value)) { const mx = (+h + 2) % 24; igHours[mx] = n; } } } catch (e) { log('Dani: Instagram aún no da la hora de tus seguidores (' + clip(e.message, 80) + ')'); }
      srv.dani = Object.assign({}, srv.dani, {igAt: Date.now(), igHours: igHours || (srv.dani && srv.dani.igHours) || null});
    }
    const dn = crew.dani(srv, srv.dani && srv.dani.igHours); c._dani = dn.at; srv.dani = Object.assign({}, srv.dani, {hours: dn.hours, src: dn.src, at: Date.now()});
    log('Dani · horarios: ' + dn.src + ' → ' + ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'].map((d, i) => `${d} ${Math.floor(dn.at[i] / 60)}:${String(dn.at[i] % 60).padStart(2, '0')}`).join(' · '));
  }

  // 3) cada pieza: editar → revisar → programar → publicar → medir
  const decOf = id => { const it = app.items.find(i => i.id === id); return Object.assign({}, it ? {ok: it.ok, redo: it.redo, redoAt: it.redoAt, when: it.when, now: it.now, deleted: it.deleted} : {}, app.dec[id] || {}); };
  const decide = id => { const d = decOf(id); if (d.ok === true && !vale(srv.items[id], d)) d.ok = null; return d; };
  const refresca = async () => { try { const a = parse((await (await W('/srv/state')).json()).docs.exito); if (a) { app.dec = a.dec || {}; if (a.items) app.items = a.items; } } catch (e) { log('  no pude releer tus decisiones: ' + clip(e.message, 80)); return false; } return true; }; // editar tarda: antes de publicar se vuelve a ver qué decidió
  const projOf = id => projects.find(p => p.id === id);
  const ids = Object.keys(srv.items).filter(id => { const st = srv.items[id], d = decOf(id); if (d.deleted) return false; if (st.projectId && !projOf(st.projectId)) return false; if (st.legacy && !app.items.some(i => i.id === id && !i.deleted)) return false; return true; });
  ids.sort((a, b) => (srv.items[b].status === 'aprobado') - (srv.items[a].status === 'aprobado')); // lo que ya toca publicar va primero, antes de editar videos nuevos
  const taken = new Set(ids.map(id => srv.items[id].when).filter(Boolean));
  const recent = ids.map(id => srv.items[id].plan && srv.items[id].plan.hook).filter(Boolean).slice(-12);
  let rendered = 0;
  for (const id of ids) {
    const st = srv.items[id], pr = projOf(st.projectId); let d = decide(id);
    const piece = {id, files: st.files || [], kind: st.kind, about: [pr ? `Proyecto «${pr.name}»: ${pr.about || ''}${pr.narra ? ' · Lo que quiere que se cuente: ' + pr.narra : ''}` : st.about, st.idea ? 'Ángulo de esta pieza: ' + st.idea : ''].filter(Boolean).join('\n'), redo: d.redo};
    try {
      log(`  pieza ${id.slice(-6)}: ${st.status}${st.tries ? ' · intentos ' + st.tries : ''}${st.err ? ' · ' + clip(st.err, 80) : ''}`);
      if (st.status === 'publicando') { if (Date.now() - (st.pubAt || 0) < 25 * 6e4) { log('  el Vigía la está publicando'); continue; } st.status = 'aprobado'; }
      if (st.status === 'editando') { st.status = 'nuevo'; log('  la vuelta anterior se cortó a la mitad: la retomo'); } // solo corre una vuelta a la vez, así que «editando» al empezar = vuelta cortada
      if (d.capAt && d.capAt !== st.capDone && st.plan) { st.capDone = d.capAt; if (typeof d.caption === 'string' && d.caption.trim()) st.plan.caption = clip(d.caption, 2000); if (typeof d.tags === 'string') st.plan.hashtags = d.tags.split(/[\s,]+/).filter(Boolean).map(t => '#' + t.replace(/^#+/, '')).slice(0, 25); log('  usé tu caption editado'); bev(id, 'editó el texto', st.plan.hook, 'Corrigió a mano la descripción/hashtags. Quedó así: ' + clip(st.plan.caption, 500)); await save(); }
      if (d.covAt && d.covAt !== st.covDone && st.plan && st.plan.kind === 'reel' && st.media && st.media[0] && ['revisar', 'aprobado'].includes(st.status)) {
        st.covDone = d.covAt; const opt = {}, note = String(d.covNote || ''), m0 = st.media[0];
        if (d.covMode === 'otra') opt.skipAt = m0.coverAt; else if (d.covMode === 'foto' || d.covMode === 'disenada') opt.force = d.covMode;
        if (d.covTxt) opt.text = clip(d.covTxt, 80);
        if (note) { // Pía entiende lo que pides (IA gratis); si falla, reglas simples
          try { const j = await aiJSON('Eres Pía, portadista de Reels de un tatuador. Traduce lo que pide para la portada a ajustes. Responde SOLO JSON.', `Pide: «${note}». Portada actual: modo ${m0.coverMode || 'foto'}, texto «${st.plan.hook}».
JSON: {"modo": "foto" | "disenada" | "igual", "toma": "final" | "proceso" | "otra" | "igual", "texto": "nuevo texto de portada (máx 6 palabras, palabra clave entre *asteriscos*) o vacío si no pidió cambiar el texto", "letra": 0.75 | 1 | 1.2, "quitar_miralo": true | false}`);
            if (j.modo === 'foto' || j.modo === 'disenada') opt.force = j.modo; if (j.toma === 'otra') opt.skipAt = m0.coverAt; else if (j.toma === 'final' || j.toma === 'proceso') opt.part = j.toma;
            if (j.texto && !opt.text) opt.text = clip(j.texto, 80); if (+j.letra && +j.letra !== 1) opt.fontScale = Math.max(.6, Math.min(1.3, +j.letra)); if (j.quitar_miralo) opt.noTag = true; }
          catch { if (/chic|peque/i.test(note)) opt.fontScale = .75; if (/grande/i.test(note)) opt.fontScale = 1.2; if (/m[ií]ralo/i.test(note)) opt.noTag = true; if (/tatuaje|resultado|final/i.test(note)) opt.part = 'final'; if (/otra/i.test(note)) opt.skipAt = m0.coverAt; }
        }
        log(`  Pía rehace la portada: ${JSON.stringify(opt)}`);
        if (await lateCover(st, id, opt)) { bev(id, 'cambió portada', st.plan.hook, `Pidió otra portada (${d.covMode || ''} ${note}). Pía la rehizo así: ${JSON.stringify(opt)}`); notes.push({title: '🖼️ Portada nueva lista', body: `«${st.plan.hook.replace(/\*/g, '')}»: revísala en Revisar/Programado.`, tag: 'exito-cover', path: st.status === 'revisar' ? '/revisar' : '/semana'}); }
        await save();
      }
      if (d.retry && d.retry !== st.retryDone) { st.retryDone = d.retry; if (['error', 'descartado'].includes(st.status)) { st.status = 'nuevo'; st.tries = 0; st.err = ''; } }
      if (d.redo && d.redoAt && d.redoAt !== st.redoDone && ['revisar', 'aprobado', 'error'].includes(st.status)) { bev(id, 'pidió cambio', st.plan && st.plan.hook, 'Al ver el reel pidió: ' + d.redo); st.prev = st.plan; st.status = 'nuevo'; st.redoDone = d.redoAt; }
      if (process.env.REHACER === 'revisar' && st.status === 'revisar' && d.ok == null) { st.prev = st.plan; st.status = 'nuevo'; st.redoDone = d.redoAt || st.redoDone; piece.redo = piece.redo || 'Hazlo mucho más viral: gancho fuerte, voz narrada, música, usa TODOS los clips y termina con el resultado.'; log('  la rehago con el formato nuevo'); }
      if (st.status === 'nuevo' || (st.status === 'error' && (st.tries || 0) < 6 && Date.now() - (st.errAt || 0) > 20 * 6e4)) {
        if (rendered >= 3) continue; rendered++; st.status = 'editando'; st.editAt = Date.now(); await save();
        log(`Kai planea una pieza con ${piece.files.length} archivo(s)`);
        const stt = crew.stats(srv), trail = [], ctx = {brain: BRAIN, learn: srv.learn, trends: srv.trends && srv.trends.list.join(' · '), recent, prev: st.prev, stats: crew.statsText(stt)};
        ctx.hookType = crew.nico(srv); trail.push({a: 'Nico', t: 'Tipo de gancho esta vez: ' + ctx.hookType});
        const isStory = (piece.kind || (piece.files.some(isVid) ? 'reel' : 'post')) === 'reel' && piece.files.some(isVid); // Reels: el guion se escribe DESPUÉS de ver los clips
        const DIRIGE = c.editorPro !== false; // con el Editor Pro, el look, la música y la edición los decide el equipo de edición (server/pro/direccion.js)
        const oldPlan = async () => {
        let p = await plan(piece, ctx); trail.push({a: 'Kai', t: `Guion: «${p.hook.replace(/\*/g, '')}»`}, {a: 'Lía', t: 'Corrigió ortografía, acentos y signos'});
        if (d.hookTxt) { p.hook = clip(d.hookTxt, 90); trail.push({a: 'Kai', t: 'Usé tu título: «' + p.hook + '»'}); }
        if (p.kind === 'reel' && !d.hookTxt) for (let r = 0; r < 3; r++) { // Vira revisa; si no engancha, se lo regresa a Kai (máx. 2 veces)
          const v = await crew.vira(aiJSON, {item: piece, plan: p, recent, st: stt, brain: BRAIN});
          trail.push({a: 'Vira', t: `${v.score}/10 · ${v.ok ? 'pasa: engancha' : 'lo regresa: ' + v.notes.join(' ')}`}); log(`  Vira: ${v.score}/10${v.ok ? '' : ' · ' + clip(v.notes.join(' '), 140)}`);
          if (v.ok) break;
          if (r === 2) { if (v.alts && v.alts[0]) { p.hook = v.alts[0]; if (v.opener && p.narration) p.narration = v.opener + ' ' + p.narration.split(/(?<=[.!?])\s+/).slice(1).join(' '); trail.push({a: 'Vira', t: `Usé mi mejor gancho: «${p.hook.replace(/\*/g, '')}»`}); } break; }
          p = await plan(piece, Object.assign({}, ctx, {critique: [...v.notes, v.fix, v.alts && v.alts.length ? 'Ganchos que propone la jueza (úsalos o mejóralos): ' + v.alts.join(' | ') : '', v.opener ? 'Primera frase de voz sugerida: ' + v.opener : ''].filter(Boolean).join(' '), rejected: {gancho: p.hook, lineas: p.lines, narracion: p.narration}})); trail.push({a: 'Kai', t: `Nuevo guion: «${p.hook.replace(/\*/g, '')}»`});
        }
        if (p.kind === 'reel') { try { const cz = await crew.ciro(aiJSON, {item: piece, plan: p, st: stt, learn: srv.learn}); if (cz) { p.tpl = cz.tpl; p.hookMode = cz.hookMode; trail.push({a: 'Ciro', t: `Formato «${cz.tpl}»${cz.hookMode === 'teaser' ? ', abre con el resultado y rebobina' : cz.hookMode === 'order' ? ', resultado al final' : ''}: ${cz.why}`}); } } catch {}
          try { const dz = crew.dara(srv, {tpl: p.tpl, item: piece, prev: st.prev}); p.estilo = dz.libre && DIRIGE ? undefined : dz.style; p.lookPatch = dz.patch || null; if (p.estilo) trail.push({a: 'Dara', t: 'Look ' + dz.why}); } catch {}
          if (c.musica !== false) { const bt = crew.beto(srv, p.tpl, p.estilo); p.beatStyle = p.estilo || !DIRIGE ? bt.style : undefined; if (p.beatStyle) trail.push({a: 'Beto', t: bt.why}); }
        }
          return p;
        };
        let p = isStory ? {kind: 'reel', hook: d.hookTxt ? clip(d.hookTxt, 90) : '', lines: [], narration: '', caption: '', hashtags: [], tpl: 'historia', audio: '', why: '', hookType: ctx.hookType, tono: 'cercano y tranquilo, como contándole a un amigo'} : await oldPlan();
        if (isStory) { try { const dz = crew.dara(srv, {tpl: 'narrado', item: piece, prev: st.prev}); p.estilo = dz.libre && DIRIGE ? undefined : dz.style; p.lookPatch = dz.patch || null; if (p.estilo) trail.push({a: 'Dara', t: 'Look ' + dz.why}); } catch {} if (c.musica !== false) { const bt = crew.beto(srv, 'narrado', p.estilo); p.beatStyle = p.estilo || !DIRIGE ? bt.style : undefined; if (p.beatStyle) trail.push({a: 'Beto', t: bt.why}); } }
        const tago = async () => { try { p.hashtags = await crew.tago(aiJSON, {plan: p, item: piece, st: stt}); trail.push({a: 'Tago', t: p.hashtags.slice(0, 6).join(' ') + '…'}); } catch {} };
        if (!isStory) await tago();
        p.trail = trail;
        if (st.carrusel && p.kind !== 'reel') p.kind = 'post';
        const dir = fs.mkdtempSync(path.join(TMP, id.slice(0, 20) + '-'));
        const clips = []; for (const [k, f] of piece.files.entries()) { const ext = (String(f.name || '').match(/\.[a-z0-9]+$/i) || [isVid(f) ? '.mp4' : '.jpg'])[0]; clips.push(Object.assign({}, f, {k0: f.name + '|' + f.size, file: await driveGet(f.driveId, path.join(dir, k + ext))})); }
        for (const [k, cl] of clips.entries()) { // todo a formatos que cualquier editor lee
          try { if (isVid(cl)) { cl.file = normVideo(cl.file, path.join(dir, `n${k}.mp4`)); cl.type = 'video/mp4'; cl.name = `clip${k + 1}.mp4`; } else if (isImg(cl) && !/\.jpe?g$/i.test(cl.file)) { cl.file = normPhoto(cl.file, path.join(dir, `n${k}.jpg`)); cl.type = 'image/jpeg'; cl.name = `foto${k + 1}.jpg`; } }
          catch (e) { log(`  no pude leer «${clip(cl.name, 40)}»: se omite`); cl.bad = true; }
        }
        for (let k = clips.length - 1; k >= 0; k--) if (clips[k].bad) clips.splice(k, 1);
        if (!clips.length) throw new Error('No pude abrir ningún archivo de esta pieza (¿formato raro?)');
        const media = []; let engine = '';
        if (p.kind === 'reel' && !clips.some(isVid)) p.kind = 'post';
        if (p.kind === 'reel') {
          const raw = path.join(dir, 'reel-raw.mp4'), out = path.join(dir, 'reel.mp4');
          let renderInfo = null, voice = null; // voz narrada mexicana (gratis) con el tiempo de cada palabra
          if (!isStory && p.narration && c.voz !== false) { try { voice = await require('./tts').narrate(p.narration, path.join(dir, 'voz'), {voice: c.vozTipo || 'jorge', mood: p.tono || ''}); log(`  voz narrada: ${voice.engine} (${voice.words.length} palabras${voice.timing ? ', tiempos de ' + voice.timing : ''})`); p.trail.push({a: 'Voz', t: voice.engine + (voice.timing ? ' · subtítulos medidos con ' + voice.timing : '')}); } catch (e) { log('  sin voz narrada: ' + clip(e.message, 100)); } }
          try { const {renderWithInkBot} = require('./inkbot-render'); let ref = null; const rf = pr && (pr.files || []).filter(f => f && f.ref && f.driveId && !f.deleted).slice(-1)[0];
            if (rf) { try { ref = {file: normVideo(await driveGet(rf.driveId, path.join(dir, 'ref-src' + ((String(rf.name).match(/\.[a-z0-9]+$/i) || ['.mp4'])[0]))), path.join(dir, 'ref.mp4')), note: rf.note || ''}; } catch (e) { log('  no pude abrir el viral de referencia: ' + clip(e.message, 80)); } }
            const FIJO = pr && +pr.secs ? Math.max(15, Math.min(180, +pr.secs)) : 0, SECS = FIJO || (+c.reelSecs && +c.reelSecs !== 24 ? Math.max(15, Math.min(90, +c.reelSecs)) : isStory ? undefined : 50); // FIJO: los segundos que pidió en el proyecto (salen exactos). Sin nada elegido, la historia dura según cuánto material hay
            const about = String(pr ? pr.about || '' : st.about || ''), storyAbout = [about, st.idea && !/^Otra historia/.test(st.idea) ? st.idea : ''].filter(Boolean).join('\n');
            const seenKey = clips.map(x => x.driveId).join(',');
            const story = isStory ? {narra: pr && pr.narra || '', dur: FIJO, strict: (st.satur || 0) < 40, vision: st.visto && st.visto.k === seenKey ? st.visto.v : null, onVision: async v => { st.visto = {k: seenKey, v}; await save(); }, hook: d.hookTxt ? clip(d.hookTxt, 90) : '', voice: c.voz !== false, ctx: storyCtx(piece, ctx, st)} : null;
            const rehace = DIRIGE && piece.redo && st.prev && st.prev.receta ? {receta: st.prev.receta, idea: st.prev.idea, pedido: piece.redo} : DIRIGE && piece.redo ? {pedido: piece.redo} : {};
            const go = extra => renderWithInkBot(Object.assign({srv, ...rehace, editor: c.editorPro === false ? 'clasico' : 'pro', clips, plan: isStory ? null : inkPlan(p), tpl: p.tpl, about: isStory ? storyAbout : piece.about, desc: pr ? pr.name : piece.about, outFile: raw, voice, music: c.musica === false ? 'none' : 'beat', beatStyle: p.beatStyle, hookMode: isStory ? (/(empie[cz]a|abre|inicia)\S*.{0,24}(resultado|final|terminado)/i.test(piece.redo || '') ? 'teaser' : undefined) : p.hookMode, style: p.estilo, lookPatch: p.lookPatch, ref, T: SECS, story, genero: c.vozTipo === 'dalia' ? 'mujer' : 'hombre', log}, extra));
            let r; try { r = await go({}); if (isStory && (!r.plan || !r.plan.narration)) throw new Error('sin guion'); }
            catch (e) { if (!isStory) throw e; if (/IA_LIMITE/.test(e.message)) { log('  la IA gratis está saturada: ' + clip(e.message.replace(/^.*IA_LIMITE\s*/s, ''), 160)); throw new Error('IA_LIMITE'); } log('  historia: ' + clip(e.message, 140) + ' · la armo con el guion clásico'); p = Object.assign(await oldPlan(), {trail}); await tago(); try { if (c.voz !== false) voice = await require('./tts').narrate(p.narration, path.join(dir, 'voz'), {voice: c.vozTipo || 'jorge', mood: p.tono || ''}); } catch {} r = await go({story: null, plan: inkPlan(p), tpl: p.tpl, about: piece.about, voice, hookMode: p.hookMode}); }
            renderInfo = r;
            if (r.receta) { Object.assign(p, {receta: r.receta, idea: r.idea || '', estilo: r.style || p.estilo, beatStyle: r.beatStyle || p.beatStyle}); trail.push(...(r.trail || [])); if (rehace.receta) p.antes = (st.prev.antes || []).concat([{at: Date.now(), receta: st.prev.receta, gusto: Object.fromEntries(require('./pro/direccion').cambia(piece.redo).map(k => [k, -1]))}]).slice(-4); }
            if (isStory && r.plan && r.plan.scenes) {
              const na = t => String(t || '').replace(/\bpayi\b/gi, 'Víctor'), q = r.plan;
              Object.assign(p, {hook: clip(na(q.hook), 90), lines: (q.lines || []).map(na).slice(0, 8), narration: clip(na(q.narration), 1600), caption: clip(na(q.caption), 2000), hashtags: (q.hashtags || []).slice(0, 18), audio: clip(q.audioTip, 140), why: clip(q.idea, 220), hookType: q.hookType || p.hookType});
              const nClips = new Set((r.edl || []).map(x => String(x[1]))).size;
              trail.push({a: 'Kai', t: `Historia en ${q.scenes.length} escenas: ${clip(q.idea || q.hook, 200)}`}); if (q.review) trail.push({a: 'Vira', t: 'Revisó el guion: ' + clip(q.review, 180)}); trail.push({a: 'Voz', t: (r.voiceEngine || 'sin voz') + ` · ${p.narration.split(/\s+/).length} palabras`});
              log(`  historia (meta ${q.secs || '?'} s): ${q.scenes.length} escenas · ${p.narration.split(/\s+/).length} palabras · ${nClips} archivos en pantalla · visión: ${r.seenBy || 'NO (' + clip(r.visionErr, 100) + ')'}${q.review ? ' · revisión ' + clip(q.review, 5) : ''}${q.aiError ? ' · SIN IA: ' + clip(q.aiError, 100) : ''}`);
              log('  tomas: ' + (r.edl || []).map(x => `${x[0][0]}${String(x[1]).replace(/\D/g, '')}:${x[2]}s`).join(' '));
              await tago();
            }
            if (r.clone) p.trail.push({a: 'Rex', t: r.clone.err ? 'No pude copiar el ritmo del viral (' + clip(r.clone.err, 60) + ')' : `Copió el ritmo del viral de referencia (${r.clone.cuts} cortes)`}); if (r.seen) p.trail.push({a: 'Ojo', t: 'Vio tus clips' + (r.seenBy ? ' (' + r.seenBy + ')' : '') + ': ' + clip(r.seen, 220) + (r.seenWarn && r.seenWarn.length ? ' ⚠ ' + r.seenWarn.join(' · ') : '')});
            engine = (r.editor === 'pro' ? 'Editor Pro · ' : 'InkBot · ') + (r.tplName || r.tpl) + (r.styleName ? ' · ' + r.styleName : '') + (r.voice ? ' · voz' : '') + (r.audioMode === 'beat' ? ' · música' : '') + ` · ${(r.clips || []).filter(x => !x.bad).length}/${clips.length} clips`; p.tpl = r.tpl; if ((r.clips || []).some(x => x.bad)) log('  clips que InkBot no abrió: ' + r.clips.filter(x => x.bad).map(x => x.name).join(', ')); }
          catch (e) { if (e.message === 'IA_LIMITE') throw new Error('La IA gratis está saturada en este momento. Tu Reel no se perdió: se vuelve a intentar solo cada 20 minutos.'); log('  InkBot no pudo (' + clip(e.message, 120) + '): editor de respaldo'); fallbackEdit(clips, p.hook, raw, +c.reelSecs || 30, voice); engine = 'respaldo (ffmpeg)' + (voice ? ' · voz' : ''); }
          igVideo(raw, out);
          // Iris VE el reel terminado (primer segundo, limpieza, coherencia, resultado). Si no pasa, Rex lo rehace UNA vez con sus arreglos
          if (renderInfo && c.iris !== false && process.env.GROQ_KEY) {
            const revealOf = e => { let t = 0; for (const x of (e || [])) { if (x[0] === 'reveal') return t; t += +x[2] || 0; } return 0; };
            try {
              let cur = {hookMode: p.hookMode || (renderInfo.hookMode), style: p.estilo, lookPatch: p.lookPatch}, ir = await crew.iris({video: out, dur: durOf(out), reveal: revealOf(renderInfo.edl), plan: p, dir: path.join(dir, 'iris')});
              log(`  Iris: ${ir.nota}/10 (primer segundo ${ir.primer}/10)${ir.fixes.length ? ' → ' + ir.fixes.join(', ') : ''}`);
              p.trail.push({a: 'Iris', t: `Vio el reel: ${ir.nota}/10, primer segundo ${ir.primer}/10. ${ir.bien ? '✓ ' + ir.bien + '. ' : ''}${ir.problemas.length ? '✗ ' + ir.problemas.join(' · ') : ''}`});
              if ((ir.nota < 7 || ir.primer < 6 || (DIRIGE && ir.edicion < 6)) && !piece.irisRedo) {
                const fx = crew.irisPatch(ir, cur), raw2 = path.join(dir, 'reel-raw2.mp4'), out2 = path.join(dir, 'reel2.mp4');
                const r2 = await require('./inkbot-render').renderWithInkBot({srv, receta: renderInfo.receta, idea: renderInfo.idea, pedido: renderInfo.receta ? ir.problemas.concat(ir.fixes.filter(x => !/más efectos|abrir con el resultado/.test(x))).join('. ') : '', editor: c.editorPro === false ? 'clasico' : 'pro', story: renderInfo.plan && renderInfo.plan.scenes ? {plan: renderInfo.plan, vision: renderInfo.vision, voice: c.voz !== false, ctx: '', narra: pr && pr.narra || '', dur: pr && +pr.secs ? Math.max(15, Math.min(180, +pr.secs)) : 0} : null, genero: c.vozTipo === 'dalia' ? 'mujer' : 'hombre', clips, plan: inkPlan(p), tpl: p.tpl, about: piece.about, desc: pr ? pr.name : piece.about, outFile: raw2, voice, music: c.musica === false ? 'none' : 'beat', beatStyle: p.beatStyle, hookMode: isStory ? undefined : fx.hookMode, style: fx.style, lookPatch: fx.lookPatch, T: pr && +pr.secs ? Math.max(15, Math.min(180, +pr.secs)) : isStory ? undefined : Math.max(15, Math.min(90, +c.reelSecs || 50)), log});
                igVideo(raw2, out2);
                const ir2 = await crew.iris({video: out2, dur: durOf(out2), reveal: revealOf(r2.edl), plan: p, dir: path.join(dir, 'iris2')});
                log(`  Iris (2.ª versión): ${ir2.nota}/10 (primer segundo ${ir2.primer}/10)`);
                if (ir2.nota + ir2.primer * .5 > ir.nota + ir.primer * .5) { fs.copyFileSync(out2, out); renderInfo = r2; if (r2.receta) { p.receta = r2.receta; p.idea = r2.idea || p.idea; } p.hookMode = fx.hookMode; p.estilo = r2.style || fx.style; p.lookPatch = fx.lookPatch; engine = (r2.editor === 'pro' ? 'Editor Pro · ' : 'InkBot · ') + (r2.tplName || r2.tpl) + (r2.styleName ? ' · ' + r2.styleName : '') + (r2.voice ? ' · voz' : '') + ' · rehecho por Iris';
                  p.trail.push({a: 'Rex', t: `Lo rehice con lo que pidió Iris (${ir.fixes.join(', ') || 'otra apertura'}): ${ir2.nota}/10, primer segundo ${ir2.primer}/10`}); }
                else p.trail.push({a: 'Iris', t: `La 2.ª versión (${ir2.nota}/10) no superó a la primera: me quedo con la primera`});
              }
              p.iris = {nota: ir.nota, primer: ir.primer};
            } catch (e) { log('  Iris no pudo ver el reel: ' + clip(e.message, 100)); }
          }
          p.dur = +durOf(out).toFixed(1); const mel = crew.melo(out); p.trail.push({a: 'Rex', t: engine}, {a: 'Melo', t: mel.ok ? 'Voz y música al volumen de Instagram (-14 LUFS)' : '⚠ el audio salió muy bajo'}, {a: 'Remi', t: crew.remi(durOf(out), (renderInfo && renderInfo.edl) || [])});
          try { const vol = (require('child_process').spawnSync('ffmpeg', ['-i', out, '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr.match(/mean_volume: (-?[\d.]+)/) || [])[1]; log(`  Rex: ${engine} · ${Math.round(durOf(out))} s · audio ${vol != null ? vol + ' dB' : 'NO'} · ${String(p.narration || '').split(/\s+/).filter(Boolean).length} palabras`); } catch {}
          const tag = Date.now().toString(36); let cover = null, th;
          let coverAt = 0, coverMode = '';
          for (const force of [undefined, 'disenada']) { // si la primera falla, lo intenta con la portada diseñada
            try { const pc = await crew.pia({video: out, hook: p.hook, out: path.join(dir, 'cover.jpg'), chrome: require('./inkbot-render').CHROME, dur: durOf(out), force}); cover = pc.file; coverAt = pc.at; coverMode = pc.mode; th = thumb2(cover, path.join(dir, 'th.jpg'));
              p.trail.push({a: 'Pía', t: pc.mode === 'foto' ? `Portada con la mejor toma del resultado (seg. ${pc.at}, calidad ${pc.score}) y el gancho en grande` : `Ninguna toma salía bien de portada (calidad ${pc.score}): diseñé una portada estilo INKBOT con la mejor toma enmarcada y el gancho enorme`}); break; }
            catch (e) { log('  Pía: ' + clip(e.message, 100)); }
          }
          if (!th) th = thumb(out, path.join(dir, 'th.jpg'));
          const voz = await subeVoz(renderInfo && renderInfo.voz, `${id}-z${tag}.m4a`, dir); // el mismo audio sin música, por si él le pone otra canción
          media.push({type: 'video', voz, musica: renderInfo ? !!renderInfo.trae : false, url: await putMedia(`${id}-v${tag}.mp4`, out, 'video/mp4'), secs: Math.round(durOf(out)), thumb: await putMedia(`${id}-t${tag}.jpg`, th, 'image/jpeg'), cover: cover ? await putMedia(`${id}-c${tag}.jpg`, cover, 'image/jpeg') : '', coverAt, coverMode});
          p._mel = mel; p._dur = durOf(out);
        } else {
          if (pr && pr.foto && pr.foto.tipo) { try { const im = clips.filter(isImg), ed = require('./fotos').juego(im.map(x => ({file: x.file, k: x.k0 || x.name + '|' + x.size})), pr.foto, log); im.forEach((x, k) => { x.file = ed[k]; }); log('  fotos con su edición (' + pr.foto.tipo + ')'); } catch (e) { log('  fotos sin editar: ' + clip(e.message, 100)); } } // las mismas que ve en el Taller
          for (const [k, cl] of clips.entries()) {
            if (isImg(cl)) { const o = igPhoto(cl.file, path.join(dir, `p${k}.jpg`)); media.push({type: 'image', url: await putMedia(`${id}-p${k}-${Date.now().toString(36)}.jpg`, o, 'image/jpeg')}); }
            else { const o = igVideo(cl.file, path.join(dir, `v${k}.mp4`)); media.push({type: 'video', url: await putMedia(`${id}-v${k}-${Date.now().toString(36)}.mp4`, o, 'video/mp4')}); }
          }
          engine = media.length > 1 ? 'carrusel 4:5' : 'foto 4:5';
        }
        { const ol = crew.olmo({plan: p, media, dur: p._dur, melo: p._mel}); delete p._mel; delete p._dur; p.trail.push({a: 'Olmo', t: ol.text}); log('  Olmo: ' + ol.text); }
        log('  equipo: ' + p.trail.map(t => t.a).join(' › ')); // el detalle se ve en la app, no aquí (registro público)
        bev(id, 'creó', p.hook, `Agentes del Éxito armó un ${p.kind === 'reel' ? 'reel' : 'post'}: ${engine}. ${p.trail.map(t => t.a + ': ' + t.t).join(' · ')}`);
        Object.assign(st, {plan: p, beatStyle: p.beatStyle || '', media, engine, status: 'revisar', readyAt: Date.now(), err: '', tries: 0});
        if (!st.when || st.when < Date.now()) { st.when = nextSlot(p.kind, taken, c); taken.add(st.when); }
        notes.push({title: (p.kind === 'reel' ? '🎬 Tu reel está listo' : '🖼️ Tu publicación está lista') + (pr ? ' · ' + pr.name : ''), body: `${p.kind === 'reel' ? 'Reel' : media.length > 1 ? 'Carrusel' : 'Publicación'}: «${p.hook.replace(/\*/g, '')}». Dale Sí, No o pide cambios.`, tag: 'exito-rev', path: '/revisar'});
        await save(); await refresca(); d = decide(id); if (d.deleted) continue;
      }
      if (st.status === 'aprobado' && d.ok == null && (d.noAt || d.okDe)) { st.status = 'revisar'; st.pubErr = ''; st.pubTries = 0; log('  ya no está programada: regresa a Revisar'); await save(); } // la canceló o cambió el video después de su Sí
      if (st.status === 'revisar' && d.ok === true) { bev(id, 'le gustó 👍', st.plan.hook, `Aprobó este reel para publicar. Formato ${st.plan.tpl || '—'}, música ${st.beatStyle || '—'}, gancho tipo ${st.plan.hookType || '—'}. ${(st.plan.trail || []).filter(t => t.a === 'Vira' || t.a === 'Remi').map(t => t.a + ': ' + t.t).join(' · ')}`); st.status = 'aprobado'; if (!st.when || st.when < Date.now()) { st.when = nextSlot(st.plan.kind, taken, c); taken.add(st.when); } }
      if (['revisar', 'aprobado'].includes(st.status) && d.ok === false) { bev(id, 'no le gustó 👎', st.plan && st.plan.hook, `Descartó este reel. Formato ${st.plan && st.plan.tpl || '—'}, música ${st.beatStyle || '—'}, gancho tipo ${st.plan && st.plan.hookType || '—'}.`); st.status = 'descartado'; }
      if (d.when && d.when !== st.whenSet) { st.when = d.when; st.whenSet = d.when; }
      if (c._dani && ['revisar', 'aprobado'].includes(st.status) && !st.whenSet && !d.now && st.when > Date.now() + 2 * 3600e3) { // Dani ajusta la hora de ese mismo día
        const pp = mxParts(st.when), dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(pp.weekday), m = c._dani[dow], at = mxTime(`${pp.year}-${pp.month}-${pp.day}`, Math.floor(m / 60), m % 60);
        if (at !== st.when && at > Date.now() + 30 * 6e4 && !taken.has(at)) { taken.delete(st.when); log(`  Dani movió «${clip(st.plan && st.plan.hook, 30)}» a las ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`); st.when = at; taken.add(at); }
      }
      if (st.status === 'aprobado' && d.now && d.now !== st.nowDone) { st.when = Date.now(); st.nowDone = d.now; st.pubTries = 0; }
      if (st.status === 'aprobado' && st.when <= Date.now() + 5 * 6e4) {
        if ((st.pubTries || 0) >= 6 || (st.pubTries && Date.now() - (st.pubErrAt || 0) < 20 * 6e4)) continue;
        if (!cfg.igToken) { if (!st.warned) { st.warned = 1; notes.push({title: '⚠️ Falta conectar Instagram', body: 'Tienes publicaciones aprobadas. Entra a Éxito › Ajustes y conecta Instagram.'}); } continue; }
        if (st.plan.kind === 'reel' && st.media && st.media[0] && !st.media[0].cover) await lateCover(st, id); // Olmo: sin portada no sale
        { const ol = crew.olmo({plan: st.plan, media: st.media}); log('  Olmo antes de publicar: ' + ol.text); }
        if (!DRY && !await refresca()) continue; d = decide(id); if (d.deleted || d.ok !== true) { log('  la canceló: no se publica'); if (d.ok == null && (d.noAt || d.okDe)) { st.status = 'revisar'; await save(); } continue; }
        if (d.when && d.when !== st.whenSet) { st.when = d.when; st.whenSet = d.when; if (st.when > Date.now() + 5 * 6e4) { log('  la movió de fecha'); await save(); continue; } }
        log(`Max publica «${clip(st.plan.hook, 40)}»`); st.status = 'publicando'; st.pubAt = Date.now(); await save();
        if (d.mus && d.mus.de === st.media[0].url) log('  con la música que él eligió'); 
        try { st.ig = DRY ? {id: 'dry', at: Date.now()} : await publishIG(cfg, conMusica(st, d), app); }
        catch (e) { // si Instagram falla se reintenta el MISMO video: nunca se vuelve a editar lo que ya aprobó
          st.status = 'aprobado'; st.pubErr = clip(e.message, 200); st.pubErrAt = Date.now(); st.pubTries = (st.pubTries || 0) + 1; log('  ✗ no se publicó: ' + st.pubErr);
          if (st.pubTries === 1 || st.pubTries === 6) notes.push({title: '⚠️ Instagram no aceptó tu publicación', body: st.pubTries === 1 ? 'Se vuelve a intentar sola en 20 min, con el mismo video.' : 'Ya se intentó 6 veces. Entra a Programado y toca «Publicar ya».', tag: 'exito-pub', path: '/semana'}); await save(); continue;
        }
        st.status = 'publicado'; st.pubErr = ''; st.pubTries = 0; bev(id, 'publicó', st.plan.hook, 'Se publicó en Instagram.');
        notes.push({title: '✅ Publicado en Instagram', body: `«${st.plan.hook.replace(/\*/g, '')}»${st.plan.kind === 'reel' ? ' · el video para TikTok te espera en la Sala' : ''}`, tag: 'exito-pub', path: '/semana'});
        await save();
      }
      if (st.status === 'publicado' && st.plan && st.plan.kind === 'reel' && st.media && st.media[0] && !st.media[0].cover && !st.lateCoverTried && Date.now() - ((st.ig && st.ig.at) || 0) < 7 * 864e5) {
        st.lateCoverTried = 1; if (await lateCover(st, id)) { notes.push({title: '🖼️ Portada lista · ' + st.plan.hook.replace(/\*/g, ''), body: 'Este Reel salió sin portada. Pía ya te hizo una: descárgala en Éxito › Programado › Ya publicado y cámbiala en Instagram (Editar › Editar portada).', tag: 'exito-cover', path: '/semana'}); } await save();
      }
      if (st.status === 'publicado' && st.ig && st.ig.id !== 'dry' && Date.now() - st.ig.at < 30 * 864e5 && Date.now() - (st.mAt || 0) > 6 * 3600e3) { st.metrics = await insights(cfg, st); st.mAt = Date.now(); }
      if (st.metrics && !st.brainMet && st.ig && Date.now() - st.ig.at > 48 * 3600e3) { st.brainMet = 1; const m = st.metrics; bev(id, 'resultado', st.plan.hook, `A las 48 h: ${m.views || 0} reproducciones, ${m.reach || 0} cuentas, ${m.likes || 0} likes, ${m.comments || 0} comentarios, ${m.shares || 0} compartidos, ${m.saved || 0} guardados. Formato ${st.plan.tpl || '—'}, música ${st.beatStyle || '—'}, gancho tipo ${st.plan.hookType || '—'}.`); }
    } catch (e) { st.status = 'error'; st.err = clip(e.message, 300); st.errAt = Date.now(); st.tries = (st.tries || 0) + 1; const sat = /IA gratis está saturada/.test(st.err); if (sat) { st.satur = (st.satur || 0) + 1; st.tries = st.satur > 1 ? 2 : 1; } log('  ✗ ' + st.err); // saturada: se sigue intentando (el límite gratis se libera en horas) sin gastar los intentos
      if (st.tries === 1) notes.push(/saturada/.test(st.err) ? {title: '⏳ Tu Reel va a tardar un poco más', body: st.err} : {title: '⚠️ Algo falló en Agentes del Éxito', body: st.err}); }
  }
  for (const id of Object.keys(srv.items)) if (!ids.includes(id)) delete srv.items[id];
  for (const k of Object.keys(srv.proj)) if (!projects.some(p => p.id === k)) delete srv.proj[k];
  const live = ids.map(id => ({id}));
  if (Date.now() - ((srv.report && srv.report.at) || 0) > 7 * 864e5) { try { await analyst(srv, live); if (srv.report && srv.report.at > Date.now() - 6e5) bev('vera', 'informe semanal', 'Informe de Vera (analista)', srv.report.resumen + ' Aprendizajes: ' + (srv.learn || '')); } catch (e) { log('Vera: ' + e.message); } }
  if (Date.now() - ((srv.trends && srv.trends.at) || 0) > 3 * 864e5) { try { await trends(srv); } catch (e) { log('Tito: ' + e.message); } }
  srv.ig = {connected: !!cfg.igToken, username: cfg.igUsername || ''};
  if (BEV.length && !DRY) { try { const j = await (await W('/srv/brain', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({events: BEV})})).json(); log(`Cerebro de tatuaje: ${j.ok ? j.n + ' recuerdo(s) guardado(s)' : 'no se pudo (' + clip(j.err, 100) + ')'}`); } catch (e) { log('Cerebro de tatuaje: ' + clip(e.message, 100)); } }
  await save();
  if (notes.length && !DRY) await push(notes.map(n => Object.assign({tag: 'exito'}, n)));
  log(`Listo: ${projects.length} proyecto(s) · ${ids.length} pieza(s) · ${rendered} editada(s) · ${notes.length} aviso(s)`);
}

if (require.main === module) main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
module.exports = {pedidos, vale, nextSlot, DEF_SLOTS, wrap, mxParts, fallbackEdit, conMusica, igVideo, igPhoto, thumb, fallbackPieces};

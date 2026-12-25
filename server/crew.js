/* Agentes del Éxito · el equipo de video que trabaja ALREDEDOR de Kai (guion) y Rex (edición):
   Ciro · Cinematógrafo  → elige el formato y el ritmo según el material y lo que le ha funcionado a la cuenta
   Vira · Juez viral     → califica el gancho y los primeros 3-5 segundos; si no engancha, lo regresa a Kai con notas
   Tago · Hashtags       → mezcla locales (Orizaba / Veracruz), de nicho japonés y grandes; prefiere los que ya te dieron alcance
   Melo · Audio          → voz + música al nivel que pide Instagram (-14 LUFS) y revisa que el video sí suene
   Pía  · Portadista     → busca la mejor toma; si sirve, portada con esa toma, y si no, portada diseñada estilo INKBOT
   Dani · Horarios       → elige la mejor hora de cada día (tus seguidores conectados, tus resultados o lo que funciona en México)
   Olmo · Supervisor     → revisa el trabajo de todos (portada, caption, video, audio) antes de que te llegue y antes de publicar
   Stats                 → números reales de tus publicaciones para que todos aprendan (qué formato, gancho y hashtag rinden más) */
'use strict';
const fs = require('fs'), {execFileSync} = require('child_process');
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '').replace(/\s+/g, ' ').trim();

/* Formatos de INKBOT que sirven para tatuajes (con voz narrada) */
const FORMATS = {
  revelacion: 'Revelación al beat: proceso rápido y explota con el resultado (el más viral para resultados llamativos)',
  antesdespues: 'Antes y después: piel limpia/diseño → tatuaje terminado',
  etapas: 'Etapas del proceso: stencil → trazo → sombra → resultado, con etiquetas',
  dia: 'Un día en mi vida: cada clip con su hora y lo que hace el tatuador (cuando el material es de varias partes del día)',
  serie: 'Serie por partes: Parte 1, 2, 3… del mismo tatuaje para que lo sigan (cuando el tatuaje es de varias sesiones)',
  timelapse: 'Timelapse acelerado de la sesión completa',
  narrado: 'Proceso narrado, más calmado y de historia (para piezas con significado)',
  significado: 'El significado del tatuaje (ideal japonés: koi, hannya, dragón…)',
  asmr: 'Satisfactorio: tomas cerradas de la máquina y la tinta',
  pov: 'POV en texto: «POV: llegaste con una idea y te vas con esto»'
};
const BANNED_HOOKS = ['nadie vio como quedo', 'nadie esperaba', 'mira como quedo', 'asi quedo', 'el resultado', 'espera al final', 'no vas a creer'];

/* ── Stats: aprendizaje con números reales ── */
function stats(srv) {
  const pub = Object.values(srv.items || {}).filter(s => s.ig && s.metrics && s.plan);
  const v = s => +(s.metrics.views || s.metrics.reach || 0), all = pub.map(v), avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
  const by = key => { const m = {}; pub.forEach(s => { const k = key(s); if (!k) return; (Array.isArray(k) ? k : [k]).forEach(x => { m[x] = m[x] || {n: 0, v: 0}; m[x].n++; m[x].v += v(s); }); }); return Object.entries(m).map(([k, o]) => ({k, n: o.n, avg: Math.round(o.v / o.n)})).sort((a, b) => b.avg - a.avg); };
  const top = pub.slice().sort((a, b) => v(b) - v(a));
  return {n: pub.length, avg: Math.round(avg), formats: by(s => s.plan.tpl), tags: by(s => (s.plan.hashtags || []).map(t => t.toLowerCase())).filter(x => x.n >= 2),
    best: top.slice(0, 3).map(s => ({gancho: s.plan.hook, formato: s.plan.tpl, views: v(s)})), worst: top.length > 4 ? top.slice(-2).map(s => ({gancho: s.plan.hook, formato: s.plan.tpl, views: v(s)})) : []};
}
const statsText = st => !st || !st.n ? '' : `Promedio ${st.avg} reproducciones en ${st.n} publicaciones. Mejores: ${st.best.map(b => `«${b.gancho}» (${b.formato}, ${b.views})`).join('; ')}${st.worst.length ? '. Peores: ' + st.worst.map(b => `«${b.gancho}» (${b.formato}, ${b.views})`).join('; ') : ''}. Formatos por promedio: ${st.formats.slice(0, 5).map(f => `${f.k} ${f.avg} (${f.n})`).join(', ')}.`;

/* ── Ciro · Cinematógrafo ── */
async function ciro(aiJSON, {item, plan, st, learn}) {
  const j = await aiJSON(`Eres Ciro, cinematógrafo y editor de Reels virales de tatuaje. Eliges el formato de edición que mejor cuenta la historia con ESTE material y que más retiene, usando los datos reales de la cuenta cuando existan. Formatos posibles:\n${Object.entries(FORMATS).map(([k, d]) => `- ${k}: ${d}`).join('\n')}`,
    `Material en orden: ${item.files.map((f, i) => `${i + 1}. ${f.note || (/^video/.test(f.type) ? 'video' : 'foto')}`).join(' · ')}
De qué trata: ${clip(item.about, 400)}
Gancho de Kai: «${plan.hook}» · Narración: «${clip(plan.narration, 200)}»
${statsText(st) ? 'DATOS REALES: ' + statsText(st) : 'Aún no hay datos de la cuenta.'}
${learn ? 'Aprendizajes de la analista: ' + clip(learn, 500) : ''}
${item.redo ? 'El tatuador pidió: ' + clip(item.redo, 300) : ''}
Apertura: «teaser» = abre 1 segundo con el resultado y «rebobina» al inicio (engancha mucho si el resultado es espectacular); «orden» = cuenta la historia en orden y guarda el resultado para el final (mejor si el suspenso es el gancho).
Responde SOLO JSON: {"formato": "una clave de la lista", "apertura": "teaser|orden", "porque": "1 frase"}`);
  return FORMATS[j.formato] ? {tpl: j.formato, hookMode: j.apertura === 'teaser' ? 'teaser' : j.apertura === 'orden' ? 'order' : '', why: clip(j.porque, 160)} : null;
}

/* ── Vira · Juez viral (antes de editar: si el gancho no engancha, se regresa) ── */
function hardChecks(plan, recent) {
  const out = [], h = norm(String(plan.hook).replace(/\*/g, '')), words = h.split(' ').filter(Boolean).length;
  if (words > 8) out.push('El gancho tiene ' + words + ' palabras: máximo 8, que se lea en 1 segundo.');
  if (BANNED_HOOKS.some(b => h.includes(b))) out.push('El gancho es genérico y gastado («' + plan.hook.replace(/\*/g, '') + '»). Necesita algo específico de ESTE tatuaje.');
  if ((recent || []).some(r => norm(String(r).replace(/\*/g, '')) === h)) out.push('Ese gancho ya se usó antes.');
  if (/payi/i.test(JSON.stringify(plan))) out.push('Usa el apodo «Payi»: prohibido.');
  if (plan.narration && !/mensaje|dm|agenda|cita/i.test(plan.narration)) out.push('La narración no invita a agendar al final.');
  return out;
}
async function vira(aiJSON, {item, plan, recent, st, brain}) {
  const hard = hardChecks(plan, recent);
  let j = {calificacion: hard.length ? 5 : 8, problemas: [], arreglo: ''};
  try {
    j = await aiJSON(`Eres Vira, jueza de contenido viral (Reels/TikTok) muy exigente. Calificas del 1 al 10 si un Reel de tatuaje va a detener el scroll y verse completo. Criterios: 1) los primeros 3 a 5 segundos atrapan: el título se entiende de un vistazo y abre curiosidad ESPECÍFICA de este tatuaje (no frases genéricas); 2) la voz arranca fuerte, sin «hola» ni presentaciones; 3) hay mini-historia y el resultado se guarda para el final; 4) cierre que invita a agendar; 5) ortografía perfecta. Sé concreta y honesta.`,
      `Material: ${clip(item.about, 300)}
Gancho en pantalla: «${plan.hook}»
Textos: ${JSON.stringify(plan.lines)}
Voz en off: «${plan.narration}»
${statsText(st) ? 'Lo que le ha funcionado a esta cuenta: ' + statsText(st) : ''}
${brain ? 'Gustos aprendidos del tatuador (su cerebro de tatuaje; si el guion va contra esto, bájale la calificación): ' + clip(brain, 1200) : ''}
${hard.length ? 'Fallas ya detectadas: ' + hard.join(' ') : ''}
Si calificas menos de 8, escribe tú 3 ganchos alternativos de 9-10 (máx 8 palabras, específicos de este tatuaje, con curiosidad o emoción real, SIN inventar nada que no diga el material (ni estilos, ni datos del cliente); marca la palabra clave con *asteriscos*) y una primera frase de voz con impacto.
Responde SOLO JSON: {"calificacion": 1-10, "problemas": ["máx 3, cortos"], "arreglo": "instrucción concreta para que el guionista lo mejore", "ganchos": ["3 alternativas"], "arranque": "primera frase de voz con impacto"}`);
  } catch {}
  const score = Math.max(1, Math.min(10, Math.round(+j.calificacion || 6))) - (hard.length ? 2 : 0);
  const alts = (Array.isArray(j.ganchos) ? j.ganchos : []).map(x => clip(x, 80)).filter(x => x && !hardChecks({hook: x}, recent).length);
  return {alts, opener: clip(j.arranque, 200), score: Math.max(1, score), ok: score >= 8 && !hard.length, notes: [...hard, ...(Array.isArray(j.problemas) ? j.problemas : [])].slice(0, 4).map(x => clip(x, 160)), fix: clip(j.arreglo, 300)};
}

/* ── Tago · Hashtags (Instagram no deja buscar hashtags con esta conexión: usa conocimiento + tus resultados reales) ── */
const LOCAL = ['#orizaba', '#orizabaveracruz', '#veracruz', '#tatuajesorizaba', '#tattooorizaba', '#cordobaveracruz', '#tatuajesveracruz', '#pueblomagico'];
async function tago(aiJSON, {plan, item, st}) {
  const good = st && st.tags ? st.tags.slice(0, 8).map(t => `${t.k} (${t.avg})`).join(', ') : '';
  let tags = [];
  try {
    const j = await aiJSON('Eres Tago, especialista en hashtags de Instagram para tatuadores en México. Eliges 15 hashtags reales y usados (nada inventado ni rarísimo): 4 locales de la región de Orizaba/Veracruz, 6 de nicho del estilo del tatuaje (japonés, neo japonés, blackwork, etc. según el caso) y 5 grandes de tatuaje. Sin acentos, en minúsculas.',
      `Tatuaje: ${clip(item.about, 300)}\nGancho: ${plan.hook}\nLocales sugeridos: ${LOCAL.join(' ')}\n${good ? 'Hashtags que YA le dieron más alcance a esta cuenta (inclúyelos si aplican): ' + good : ''}\nResponde SOLO JSON: {"hashtags": ["#..."]}`);
    tags = Array.isArray(j.hashtags) ? j.hashtags : [];
  } catch {}
  const clean = t => '#' + String(t).trim().replace(/^#+/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_ñ]/g, '');
  const out = [...new Set([...tags, ...(plan.hashtags || [])].map(clean).filter(x => x.length > 3))];
  ['#orizaba', '#veracruz', '#tatuajesorizaba'].forEach(t => { if (!out.includes(t)) out.unshift(t); });
  return out.slice(0, 18);
}

/* ── Melo · Audio: volumen estándar de Instagram y que sí suene ── */
function melo(file) {
  const tmp = file.replace(/\.mp4$/, '-mix.mp4');
  try {
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', tmp]);
    fs.renameSync(tmp, file);
  } catch {}
  const r = require('child_process').spawnSync('ffmpeg', ['-i', file, '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr || '';
  const mean = +((r.match(/mean_volume: (-?[\d.]+)/) || [])[1]);
  return {ok: isFinite(mean) && mean > -40, mean};
}

/* ── Pía · Portadista ──
   1) Revisa ~12 cuadros del video (sobre todo el final, donde está el resultado) y califica nitidez, luz y color.
   2) Si hay una toma buena: portada FOTO (esa toma realzada + el gancho en grande).
   3) Si ninguna toma sirve (borrosa, oscura o sin color): portada DISEÑADA (fondo INKBOT negro/rojo/dorado, la mejor toma
      enmarcada como tarjeta y el gancho enorme) para que igual llame la atención en el perfil y en el feed.
   Devuelve {file, mode, at (segundo de la toma), score}. */
function frameScore(img) {
  const r = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', img, '-vf', 'scale=360:-2,blurdetect,signalstats,metadata=print', '-f', 'null', '-'], {encoding: 'utf8'}).stderr || '';
  const num = k => { const m = r.match(new RegExp('lavfi\\.' + k + '=(-?[\\d.]+)')); return m ? +m[1] : NaN; };
  const blur = num('blur'), y = num('signalstats.YAVG'), sat = num('signalstats.SATAVG'), ylo = num('signalstats.YLOW'), yhi = num('signalstats.YHIGH');
  const sharp = isFinite(blur) ? Math.max(0, 10 - blur) / 10 : .5;                     // 1 = muy nítido
  const light = isFinite(y) ? Math.max(0, 1 - Math.abs(y - 120) / 90) : .5;             // 1 = bien iluminado
  const color = isFinite(sat) ? Math.min(1, sat / 45) : .5;                             // 1 = buen color
  const contrast = isFinite(ylo) && isFinite(yhi) ? Math.min(1, (yhi - ylo) / 150) : .5; // 1 = buen contraste
  return {score: sharp * .45 + light * .25 + color * .15 + contrast * .15, sharp, light, color, contrast};
}
function bestFrame(video, dur, dir, n = 12) {
  const out = []; dur = dur || 10;
  for (let i = 0; i < n; i++) {
    const t = dur * (i < 8 ? .45 + .52 * i / 7 : .1 + .3 * (i - 8) / 3), f = `${dir}-c${i}.jpg`; // 8 del final (resultado) + 4 del proceso
    try { execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', t.toFixed(2), '-i', video, '-frames:v', '1', '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920', '-q:v', '2', f]); }
    catch { continue; }
    if (!fs.existsSync(f)) continue;
    const sc = frameScore(f); sc.score += t > dur * .6 ? .08 : 0; // el resultado pesa un poco más
    out.push(Object.assign({file: f, at: +t.toFixed(2)}, sc));
  }
  return out.sort((a, b) => b.score - a.score);
}
const coverHtml = (img, parts, mode) => mode === 'foto' ? `<html><head><link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=block" rel="stylesheet"><style>
  body{margin:0;width:1080px;height:1920px;background:#000 url(${img}) center/cover;font-family:'Bebas Neue',Impact,sans-serif;overflow:hidden}
  .g{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.8) 0%,rgba(0,0,0,.2) 40%,rgba(0,0,0,0) 58%,rgba(0,0,0,.6) 100%)}
  h1{position:absolute;left:60px;right:60px;top:400px;margin:0;color:#fff;font-size:158px;line-height:.93;text-align:center;text-transform:uppercase;letter-spacing:2px;text-shadow:0 8px 30px rgba(0,0,0,.85)}
  em{font-style:normal;color:#111;background:#E8B64A;padding:0 18px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  .h{position:absolute;bottom:560px;width:100%;text-align:center;color:#fff;font-size:58px;letter-spacing:4px;text-shadow:0 4px 18px #000}</style></head>
  <body><div class="g"></div><h1>${parts}</h1><div class="h">@v.sobrontt · Orizaba</div></body></html>`
  : `<html><head><link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=block" rel="stylesheet"><style>
  body{margin:0;width:1080px;height:1920px;overflow:hidden;font-family:'Bebas Neue',Impact,sans-serif;background:#0a0606}
  .bg{position:absolute;inset:-60px;background:url(${img}) center/cover;filter:blur(38px) brightness(.45) saturate(1.4)}
  .sun{position:absolute;left:50%;top:1040px;width:1500px;height:1500px;margin-left:-750px;margin-top:-750px;border-radius:50%;
    background:repeating-conic-gradient(rgba(200,30,40,.55) 0 7deg,rgba(0,0,0,0) 7deg 15deg);-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%)}
  .disc{position:absolute;left:50%;top:1040px;width:620px;height:620px;margin:-310px 0 0 -310px;border-radius:50%;background:radial-gradient(circle,#d4202c 0%,#8e0f17 70%);box-shadow:0 0 120px rgba(212,32,44,.6)}
  .card{position:absolute;left:200px;top:700px;width:680px;height:900px;border:14px solid #E8B64A;border-radius:22px;background:url(${img}) center/cover;transform:rotate(-3deg);box-shadow:0 30px 90px rgba(0,0,0,.85);filter:contrast(1.12) saturate(1.2)}
  h1{position:absolute;left:50px;right:50px;top:110px;margin:0;color:#fff;font-size:168px;line-height:.9;text-align:center;text-transform:uppercase;text-shadow:0 10px 30px #000,0 0 2px #000}
  em{font-style:normal;color:#111;background:#E8B64A;padding:0 18px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  .h{position:absolute;bottom:170px;width:100%;text-align:center;color:#E8B64A;font-size:66px;letter-spacing:6px;text-shadow:0 4px 18px #000}
  .tag{position:absolute;right:120px;top:1560px;background:#d4202c;color:#fff;font-size:64px;padding:6px 30px;transform:rotate(-6deg);box-shadow:0 10px 30px rgba(0,0,0,.6)}</style></head>
  <body><div class="bg"></div><div class="sun"></div><div class="disc"></div><div class="card"></div><h1>${parts}</h1><div class="tag">▶ MÍRALO</div><div class="h">@v.sobrontt · ORIZABA</div></body></html>`;
async function pia({video, hook, out, chrome, dur, force, skipAt, text, fontScale, noTag, part}) {
  const base = out.replace(/\.jpg$/, ''); let cands = bestFrame(video, dur, base);
  if (part === 'final') cands = cands.filter(c => c.at > dur * .55).concat(cands.filter(c => c.at <= dur * .55)); else if (part === 'proceso') cands = cands.filter(c => c.at <= dur * .55).concat(cands.filter(c => c.at > dur * .55));
  if (skipAt != null && cands.length > 1) cands = cands.filter(c => Math.abs(c.at - skipAt) > 1.2).concat(cands.filter(c => Math.abs(c.at - skipAt) <= 1.2)); // «otra toma»
  if (text) hook = text;
  if (!cands.length) throw new Error('no pude sacar cuadros del video');
  const best = cands[0], mode = force || (best.score >= .55 && best.sharp >= .45 && best.light >= .35 ? 'foto' : 'disenada');
  const frame = base + '-f.jpg'; // la toma realzada: un poco más de contraste, color y nitidez
  try { execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', best.file, '-vf', 'eq=contrast=1.08:saturation=1.18:brightness=0.02,unsharp=5:5:0.8', '-q:v', '2', frame]); } catch { fs.copyFileSync(best.file, frame); }
  const res = {file: out, mode, at: best.at, score: +best.score.toFixed(2)};
  if (!chrome) { fs.copyFileSync(frame, out); res.mode = 'foto-sin-texto'; return res; }
  const {chromium} = require('playwright-core'), b = await chromium.launch({executablePath: chrome, headless: true});
  try {
    const page = await b.newPage({viewport: {width: 1080, height: 1920}});
    const words = String(hook || '').replace(/\*/g, '').split(/\s+/).length;
    const parts = String(hook || '').split(/(\*[^*]+\*)/).filter(Boolean).map(p => /^\*.*\*$/.test(p) ? `<em>${p.slice(1, -1).replace(/[<>&]/g, '')}</em>` : p.replace(/[<>&]/g, '')).join('');
    const img = 'data:image/jpeg;base64,' + fs.readFileSync(frame).toString('base64');
    await page.setContent(coverHtml(img, parts, mode), {waitUntil: 'networkidle', timeout: 30e3}).catch(() => {});
    if (noTag) await page.evaluate(() => { const t = document.querySelector('.tag'); if (t) t.remove(); }).catch(() => {});
    if (fontScale && fontScale !== 1) await page.evaluate(k => { const h = document.querySelector('h1'); h.style.fontSize = Math.round(parseInt(getComputedStyle(h).fontSize) * k) + 'px'; }, fontScale).catch(() => {});
    await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
    await page.evaluate(max => { const h = document.querySelector('h1'); let f = parseInt(getComputedStyle(h).fontSize); while (h.offsetHeight > max && f > 70) { f -= 6; h.style.fontSize = f + 'px'; } }, mode === 'foto' ? 720 : 540).catch(() => {}); // el texto se ajusta a su espacio
    await page.screenshot({path: out, type: 'jpeg', quality: 90});
    return res;
  } finally { await b.close().catch(() => {}); }
}

/* ── Dani · Horarios: elige la MEJOR HORA de cada día para publicar ──
   1) Si Instagram le da a qué hora se conectan tus seguidores (online_followers), usa eso.
   2) Si ya hay 4+ publicaciones con números, aprende a qué horas te fue mejor.
   3) Si todavía no hay datos: horas que mejor funcionan en México para Reels de tatuaje (tarde-noche entre semana, mediodía en fin de semana).
   Siempre publica ~30 min ANTES del pico, para que el Reel ya esté empujándose cuando llega la gente. */
const BASE_HOURS = {0: 13, 1: 19, 2: 19, 3: 20, 4: 19, 5: 18, 6: 12}; // domingo..sábado (hora de Orizaba)
function dani(srv, igHours) {
  const hours = Object.assign({}, BASE_HOURS); let src = 'horas que mejor funcionan en México para Reels de tatuaje (todavía sin tus datos)';
  if (igHours && Object.keys(igHours).length >= 12) {
    const byH = Object.entries(igHours).map(([h, v]) => [+h, +v]).sort((a, b) => b[1] - a[1]);
    const good = byH.filter(([h]) => h >= 10 && h <= 22); const peak = (good[0] || byH[0])[0];
    for (const d of [1, 2, 3, 4, 5]) hours[d] = peak; const wk = good.filter(([h]) => h >= 11 && h <= 15)[0]; if (wk) { hours[0] = wk[0]; hours[6] = wk[0]; }
    src = `tus seguidores se conectan más a las ${peak}:00`;
  }
  const pub = Object.values(srv.items || {}).filter(s => s.ig && s.ig.at && s.metrics);
  if (pub.length >= 4) {
    const byH = {}; pub.forEach(s => { const h = +new Intl.DateTimeFormat('en-US', {timeZone: 'America/Mexico_City', hour: '2-digit', hour12: false}).format(new Date(s.ig.at)) % 24, v = +(s.metrics.views || s.metrics.reach || 0); byH[h] = byH[h] || {n: 0, v: 0}; byH[h].n++; byH[h].v += v; });
    const best = Object.entries(byH).filter(([, o]) => o.n >= 2).sort((a, b) => b[1].v / b[1].n - a[1].v / a[1].n)[0];
    if (best && (!igHours || Math.random() < .5)) { const h = +best[0]; for (const d of [1, 2, 3, 4, 5]) hours[d] = h; src += ` · y a tus Reels les fue mejor a las ${h}:00 (${Math.round(best[1].v / best[1].n)} reproducciones promedio)`; }
  }
  const at = {}; for (const d of Object.keys(hours)) { const h = hours[d]; at[d] = h * 60 - 30; } // 30 min antes del pico
  return {at, hours, src};
}

/* ── Olmo · Supervisor: revisa el trabajo de TODOS antes de que te llegue y antes de publicar ── */
function olmo({plan, media, dur, melo: mel}) {
  const bad = [], warn = [];
  if (!plan || !plan.hook) bad.push('sin gancho');
  if (/\bpayi\b/i.test([plan.hook, plan.caption, plan.narration].join(' '))) bad.push('se coló el apodo «Payi»');
  if (BANNED_HOOKS.includes(norm(plan.hook))) warn.push('gancho genérico');
  if (!plan.caption || plan.caption.length < 40) bad.push('caption vacío o muy corto');
  if (!plan.hashtags || plan.hashtags.length < 5) warn.push('pocos hashtags');
  if (!media || !media.length || !media[0].url) bad.push('falta el archivo');
  if (plan.kind === 'reel') {
    if (!media[0].cover) bad.push('falta la portada (Pía)');
    if (dur && dur < 8) bad.push(`video muy corto (${Math.round(dur)} s)`);
    if (mel && !mel.ok) warn.push('audio bajo');
  }
  return {ok: !bad.length, bad, warn, text: bad.length ? '✗ ' + bad.join(', ') + (warn.length ? ' · ⚠ ' + warn.join(', ') : '') : '✓ todo en orden' + (warn.length ? ' · ⚠ ' + warn.join(', ') : '')};
}

/* ── Nico · Variedad: rota el tipo de gancho para que no todos se sientan iguales ── */
const HOOK_TYPES = ['pregunta directa al público', 'POV («POV: …»)', 'reto o «¿te atreverías?»', 'dato curioso o significado del diseño', 'historia del cliente (por qué se lo hizo)', 'antes y después', 'detalle técnico que impresiona (horas, sesión, sombreado)', 'contraste inesperado'];
// Nico elige el tipo de gancho CON DATOS: retención real (segundos promedio que lo ven / duración) y vistas.
// 60 % usa el tipo que mejor ha retenido (sin repetir los 2 últimos), 40 % prueba uno nuevo para seguir aprendiendo.
function hookStats(srv) {
  const pub = Object.values(srv.items || {}).filter(s => s.ig && s.metrics && s.plan && s.plan.hookType && s.plan.kind === 'reel');
  const views = pub.map(s => +(s.metrics.views || s.metrics.reach || 0)), avgV = views.length ? views.reduce((a, b) => a + b, 0) / views.length : 0, by = {};
  pub.forEach(s => { const m = s.metrics, v = +(m.views || m.reach || 0), ret = m.avgWatch && s.plan.dur ? Math.min(1, m.avgWatch / s.plan.dur) : null;
    const sc = (ret != null ? ret * 2 : 0) + (avgV ? Math.log2(1 + v / avgV) : 0) + ((+m.shares || 0) * 2 + (+m.saved || 0)) / Math.max(1, v) * 40;
    (by[s.plan.hookType] = by[s.plan.hookType] || []).push(sc); });
  return Object.entries(by).map(([t, a]) => ({t, n: a.length, avg: a.reduce((x, y) => x + y, 0) / a.length}));
}
function nico(srv) {
  const used = Object.values(srv.items || {}).filter(s => s.plan && s.plan.hookType).sort((a, b) => (b.readyAt || 0) - (a.readyAt || 0)).slice(0, 5).map(s => s.plan.hookType);
  const known = hookStats(srv).filter(x => !used.slice(0, 2).includes(x.t)).sort((a, b) => b.avg - a.avg);
  if (known.length && Math.random() < .6) return known[0].t;
  const free = HOOK_TYPES.filter(t => !used.includes(t) && !known.some(k => k.t === t));
  const pool = free.length ? free : HOOK_TYPES.filter(t => !used.slice(0, 2).includes(t));
  return pool[Math.floor(Math.random() * pool.length)];
}
/* ── Remi · Ritmo y retención (revisa el video ya editado) ── */
function remi(dur, edl) {
  const out = [], cuts = (edl || []).length, avg = cuts ? dur / cuts : dur;
  out.push(`${Math.round(dur)} s`);
  out.push(dur < 12 ? '⚠ muy corto' : dur <= 30 ? 'duración ideal' : dur <= 40 ? 'un poco largo' : '⚠ largo: pedir «más corto»');
  if (cuts) out.push(`${cuts} tomas (cambio cada ${avg.toFixed(1)} s${avg > 4 ? ' ⚠ lento' : ''})`);
  return out.join(' · ');
}
/* ── Beto · Música: elige el estilo del beat INKBOT (todos libres de derechos) según el ánimo y lo que mejor te ha rendido ── */
const BEAT_STYLES = {taiko: 'Taiko japonés', phonk: 'Phonk', trap: 'Trap japonés', lofi: 'Lo-fi', drill: 'Drill oscuro', dembow: 'Dembow', epico: 'Épico cinematográfico'};
/* ── Dara · Directora de arte: elige el «look» de la edición (motor de Reels de INKBOT) ── */
const LOOKS = {viral: {name: 'Viral dinámico', music: ['phonk', 'trap']}, cine: {name: 'Cinematográfico', music: ['lofi', 'taiko']}, japones: {name: 'Japonés tradicional', music: ['taiko']},
  oscuro: {name: 'Oscuro / Phonk', music: ['phonk', 'drill']}, minimal: {name: 'Minimal elegante', music: ['lofi']}, neon: {name: 'Neón urbano', music: ['trap', 'phonk']},
  manga: {name: 'Manga / Anime', music: ['trap', 'dembow']}, lujo: {name: 'Lujo dorado', music: ['epico', 'lofi']}};
// lo que pides en la caja de cambios → cambios de look que entiende InkBot
function lookAsk(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ', o = {patch: {}};
  if (/otro estilo|otro look|cambia el (estilo|look)/.test(t)) o.style = 'otro';
  else if (/cinematogr|de cine\b|pel[ií]cula/.test(t)) o.style = 'cine';
  else if (/manga|anime|c[oó]mic/.test(t)) o.style = 'manga';
  else if (/lujo|dorado|premium|[eé]pico/.test(t)) o.style = 'lujo';
  else if (/japon[eé]s|tinta|sumi|oriental|irezumi/.test(t)) o.style = 'japones';
  else if (/oscuro|phonk|dark|siniestr/.test(t)) o.style = 'oscuro';
  else if (/minimal|elegante|sobrio|sencillo/.test(t) && !/subt[ií]tulo/.test(t)) o.style = 'minimal';
  else if (/ne[oó]n/.test(t) && !/subt[ií]tulo/.test(t)) o.style = 'neon';
  else if (/estilo viral|m[aá]s viral|m[aá]s llamativo/.test(t)) o.style = 'viral';
  if (/subt[ií]tulos? (m[aá]s )?grandes?|palabra por palabra/.test(t)) Object.assign(o.patch, {subs: 'word', subsLock: true});
  else if (/subt[ií]tulos? (con|en) (caja|fondo)|caja blanca/.test(t)) Object.assign(o.patch, {subs: 'box', subsLock: true});
  else if (/subt[ií]tulos? (m[aá]s )?(peque|discret|limpio)/.test(t)) Object.assign(o.patch, {subs: 'clean', subsLock: true});
  if (/m[aá]s efectos|m[aá]s intenso/.test(t)) Object.assign(o.patch, {fx: 'intenso', fxLock: true}); else if (/menos efectos|m[aá]s sutil|sin efectos/.test(t)) Object.assign(o.patch, {fx: 'suave', fxLock: true});
  if (/blanco y negro|sin color/.test(t)) Object.assign(o.patch, {grade: 'mono', gradeLock: true}); else if (/m[aá]s color|colores vivos/.test(t)) Object.assign(o.patch, {grade: 'punch', gradeLock: true});
  if (/sin barras/.test(t)) Object.assign(o.patch, {bars: false, barsLock: true}); else if (/barras de cine/.test(t)) Object.assign(o.patch, {bars: true, barsLock: true});
  if (/otra letra|otra fuente|otro tipo de letra/.test(t)) o.patch.restyleText = true;
  // herramientas de edición de InkBot (contador, ubicación, stickers, partículas…)
  const TOOL_RX = [['colorpop', /blanco y negro (al|en el) (inicio|principio|proceso)|de blanco y negro a color/], ['contador', /contador|reloj|cuenta (de )?las horas/], ['ubicacion', /ubicaci[oó]n|etiqueta (de|con) (mi )?ciudad/],
    ['comentario', /burbuja|respondiendo|respuesta a (un )?comentario/], ['pregunta', /sticker de pregunta|pregunta al final/], ['emojis', /emojis?/], ['rodear', /c[ií]rculo|rodea|flecha/], ['deslizador', /deslizable|desliza|comparaci[oó]n/],
    ['zoomdetalle', /zoom al detalle|acercamiento/], ['rayos', /rayos|luz detr[aá]s/], ['particulas', /p[eé]talos|sakura|chispas|part[ií]culas|polvo dorado/], ['velocidad', /l[ií]neas de velocidad/], ['latido', /latido/], ['cuenta', /cuenta regresiva/], ['titulo', /nombre del dise[nñ]o/]];
  const add = [], del = [];
  TOOL_RX.forEach(([k, rx]) => { const m = t.match(rx); if (!m) return; const pre = t.slice(Math.max(0, m.index - 22), m.index); (/(sin|quita\w*|no (pongas|uses|quiero)|elimina\w*)\s+(el |la |los |las |un |una )?$/.test(pre) ? del : add).push(k); });
  if (add.length) o.patch.toolsAdd = add; if (del.length) o.patch.toolsDel = del;
  if (/sakura|p[eé]talos/.test(t)) o.patch.particles = 'sakura'; else if (/chispas|fuego/.test(t)) o.patch.particles = 'chispas'; else if (/polvo dorado/.test(t)) o.patch.particles = 'oro';
  return o;
}
function dara(srv, {tpl, item, prev}) {
  const ask = lookAsk(item && item.redo), keys = Object.keys(LOOKS), patch = Object.keys(ask.patch).length ? ask.patch : null;
  const recent = Object.values(srv.items || {}).filter(s => s.plan && s.plan.estilo).sort((a, b) => (b.readyAt || 0) - (a.readyAt || 0)).slice(0, 2).map(s => s.plan.estilo);
  if (ask.style && ask.style !== 'otro') return {style: ask.style, patch, why: `${LOOKS[ask.style].name}: lo pediste en tus cambios`};
  if (ask.style === 'otro' || (prev && prev.estilo && !patch && item && item.redo)) { const o = keys.filter(k => k !== (prev && prev.estilo)); const k = o[Math.floor(Math.random() * o.length)]; return {style: k, patch, why: `${LOOKS[k].name}: otro look distinto al anterior`}; }
  if (prev && prev.estilo && patch) return {style: prev.estilo, patch, why: `${LOOKS[prev.estilo].name} con los ajustes que pediste`};
  const pub = Object.values(srv.items || {}).filter(s => s.ig && s.metrics && s.plan && s.plan.estilo), by = {};
  pub.forEach(s => { const v = +(s.metrics.views || s.metrics.reach || 0); by[s.plan.estilo] = by[s.plan.estilo] || {n: 0, v: 0}; by[s.plan.estilo].n++; by[s.plan.estilo].v += v; });
  const best = Object.entries(by).filter(([, o]) => o.n >= 2).sort((a, b) => b[1].v / b[1].n - a[1].v / a[1].n)[0];
  if (best && !recent.includes(best[0]) && Math.random() < .5) return {libre: true, style: best[0], patch, why: `${LOOKS[best[0]].name}: es el look que mejor te ha rendido (${Math.round(best[1].v / best[1].n)} reproducciones promedio)`};
  const calm = ['narrado', 'significado', 'asmr', 'marca', 'cuidados', 'cliente', 'local'].includes(tpl), txt = String((item && item.about) || '');
  const jp = /jap|koi|carpa|hannya|drag[oó]n|oni|samur|geisha|tigre|kitsune|f[eé]nix|peon[ií]a|sakura|cerezo|irezumi/i.test(txt);
  const w = keys.map(k => { let x = 1; if (recent.includes(k)) x *= .3; if (calm && ['cine', 'minimal', 'japones'].includes(k)) x += .6; if (!calm && ['viral', 'oscuro', 'neon'].includes(k)) x += .5; if (jp && k === 'japones') x += .9; return x; });
  let r = Math.random() * w.reduce((a, b) => a + b, 0), k = keys[0]; for (let i = 0; i < keys.length; i++) { r -= w[i]; if (r <= 0) { k = keys[i]; break; } }
  return {libre: true, style: k, patch, why: `${LOOKS[k].name}${jp && k === 'japones' ? ' (le queda al diseño japonés)' : calm ? ' (video calmado)' : ' (video con energía)'}, distinto a los últimos`};
}
function beto(srv, tpl, look) {
  if (look && LOOKS[look] && Math.random() < .75) { const m = LOOKS[look].music, s = m[Math.floor(Math.random() * m.length)]; return {style: s, why: `${BEAT_STYLES[s]}: va con el look ${LOOKS[look].name}`}; }
  const pub = Object.values(srv.items || {}).filter(s => s.ig && s.metrics && s.beatStyle), by = {};
  pub.forEach(s => { const v = +(s.metrics.views || s.metrics.reach || 0); by[s.beatStyle] = by[s.beatStyle] || {n: 0, v: 0}; by[s.beatStyle].n++; by[s.beatStyle].v += v; });
  const calm = ['narrado', 'significado', 'asmr'].includes(tpl), pool = calm ? ['lofi', 'taiko', 'lofi'] : ['phonk', 'trap', 'taiko', 'drill', 'phonk'];
  const best = Object.entries(by).filter(([k, o]) => o.n >= 2 && pool.includes(k)).sort((a, b) => b[1].v / b[1].n - a[1].v / a[1].n)[0];
  const recent = Object.values(srv.items || {}).filter(s => s.beatStyle).sort((a, b) => (b.readyAt || 0) - (a.readyAt || 0)).slice(0, 2).map(s => s.beatStyle);
  if (best && Math.random() < .5) return {style: best[0], why: `${BEAT_STYLES[best[0]]}: es el que mejor te ha rendido (${Math.round(best[1].v / best[1].n)} reproducciones promedio)`};
  const fresh = pool.filter(x => !recent.includes(x)), pick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
  return {style: pick, why: `${BEAT_STYLES[pick]}${calm ? ' (video calmado)' : ' (video con energía)'}, distinto a los últimos`};
}

/* ── Iris · Crítica que VE el Reel terminado ──
   Mira cuadros del video ya editado como si fuera alguien deslizando Instagram: el primer cuadro, el segundo 0.6, 1.5 y 3
   (los que deciden si se quedan) y el resultado. Califica de 1 a 10 y, si no pasa, pide arreglos concretos que el editor
   de InkBot entiende («abrir con el resultado», «subtítulos más grandes», «menos efectos»…). Gratis con el modelo de visión que tenga Groq hoy. */
const IRIS_FIXES = ['abrir con el resultado', 'guardar el resultado para el final', 'subtítulos más grandes', 'subtítulos más pequeños', 'subtítulos con caja', 'menos efectos', 'más efectos', 'más color', 'otro estilo', 'estilo cinematográfico', 'estilo japonés', 'estilo minimal', 'sin barras de cine', 'quita los stickers', 'sin contador', 'sin ubicación', 'sin partículas', 'otra letra'];
function irisFrames(video, dur, reveal, dir) {
  const ts = [0.04, 0.6, 1.5, 3.0, reveal > 3.5 ? Math.min(dur - .3, reveal + .8) : dur * .8].filter((t, i, a) => t < dur - .05 && a.indexOf(t) === i), out = [];
  ts.forEach((t, i) => { const f = `${dir}-iris${i}.jpg`; try { execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', t.toFixed(2), '-i', video, '-frames:v', '1', '-vf', 'scale=432:768', '-q:v', '4', f]); if (fs.existsSync(f)) out.push({t, file: f}); } catch {} });
  return out;
}
async function iris({video, dur, reveal, plan, dir, key = process.env.GROQ_KEY, round = 0}) {
  if (!key) throw new Error('sin GROQ_KEY');
  const fr = irisFrames(video, dur, reveal || 0, dir); if (fr.length < 3) throw new Error('no pude sacar cuadros del reel');
  let medio = ''; if (dur > 14) try { const ts = [.18, .34, .5, .66].map(k => dur * k).concat([dur - .9]), fs5 = ts.map((t, i) => { const f = `${dir}-medio${i}.jpg`; execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', t.toFixed(2), '-i', video, '-frames:v', '1', '-vf', 'scale=324:576', '-q:v', '5', f]); return f; }); medio = dir + '-medio.jpg'; execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...fs5.flatMap(f => ['-i', f]), '-filter_complex', fs5.map((_, i) => `[${i}:v]`).join('') + 'hstack=inputs=5', '-frames:v', '1', '-q:v', '5', medio]); } catch { medio = ''; }
  const prompt = `Eres Iris, editora y crítica de Reels virales de tatuaje (la cuenta es de un tatuador japonés/neo-japonés de Orizaba). Te paso una tira con ${fr.length} cuadros del Reel YA EDITADO, de izquierda a derecha: ${fr.map((f, i) => `cuadro ${i + 1} = segundo ${f.t.toFixed(1)}`).join(', ')}${reveal ? ` (el resultado entra en el segundo ${reveal.toFixed(1)})` : ''}. Dura ${Math.round(dur)} s.
Gancho escrito: «${String(plan.hook || '').replace(/\*/g, '')}». Voz: «${String(plan.narration || '').slice(0, 300)}».
Juzga como alguien que desliza Instagram con el pulgar:
1) PRIMER SEGUNDO (lo más importante): ¿en el primer cuadro ya se entiende qué es y dan ganas de quedarse? ¿El tatuaje o la aguja se ven claro, o es una imagen vacía/borrosa/oscura? ¿El texto se lee de un vistazo?
2) LIMPIEZA: ¿hay demasiadas cosas encima (stickers, textos, partículas) o los textos tapan el tatuaje?
3) COHERENCIA: ¿el texto en pantalla tiene que ver con lo que se ve?
4) RESULTADO: ¿el tatuaje terminado se luce (nítido, buena luz, sin cosas encima)?
5) Se ve PROFESIONAL y bonito, no amateur ni saturado.
${require('./pro/oficio').IRIS}${medio ? ' La SEGUNDA imagen son 5 cuadros repartidos por el resto del video: úsala para juzgar variedad, composición y cierre.' : ''}
No inventes lo que no se ve. Sé exigente: 8 o más solo si de verdad pararías a verlo.
Responde SOLO JSON: {"nota": 1-10, "primer_segundo": 1-10, "bien": "lo mejor en 1 frase", "edicion": 1-10, "problemas": ["máx 3, concretos: qué parte y por qué"], "arreglos": [elige de 0 a 3 EXACTAMENTE de esta lista: ${IRIS_FIXES.map(x => '«' + x + '»').join(', ')}]}`;
  const sheet = dir + '-iris-hoja.jpg'; // los cuadros en una sola tira: el modelo gratis acepta pocas imágenes por minuto
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...fr.flatMap(f => ['-i', f.file]), '-filter_complex', fr.map((_, i) => `[${i}:v]`).join('') + `hstack=inputs=${fr.length}`, '-frames:v', '1', '-q:v', '4', sheet]);
  const {groqSee} = await import('../worker/groq.mjs');
  const {data: d, model} = await groqSee(key, prompt, [sheet, medio].filter(Boolean).map(f => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64')), {max: 900});
  const fixes = (Array.isArray(d.arreglos) ? d.arreglos : []).map(x => String(x).replace(/[«»"]/g, '').trim().toLowerCase()).filter(x => IRIS_FIXES.includes(x)).slice(0, 3);
  return {edicion: Math.max(1, Math.min(10, +d.edicion || +d.nota || 5)), nota: Math.max(1, Math.min(10, +d.nota || 5)), primer: Math.max(1, Math.min(10, +d.primer_segundo || +d.nota || 5)), bien: String(d.bien || '').slice(0, 160), problemas: (Array.isArray(d.problemas) ? d.problemas : []).map(x => String(x).slice(0, 140)).slice(0, 3), fixes, model};
}
// los arreglos de Iris → opciones del editor (modo de apertura + cambios de look que entiende lookAsk)
function irisPatch(res, cur) {
  const f = res.fixes || [], o = {hookMode: cur.hookMode, style: cur.style, lookPatch: Object.assign({}, cur.lookPatch || {})};
  if (f.includes('abrir con el resultado')) o.hookMode = 'teaser'; else if (f.includes('guardar el resultado para el final')) o.hookMode = 'order';
  else if (res.primer < 6) o.hookMode = cur.hookMode === 'teaser' ? 'order' : 'teaser'; // primer segundo flojo: prueba la otra apertura
  const txt = f.filter(x => !/resultado/.test(x)).map(x => x.replace('quita los stickers', 'quita los stickers menos cosas encima').replace('sin partículas', 'sin partículas')).join('. ');
  const ask = lookAsk(txt);
  if (ask.style === 'otro') { const ks = Object.keys(LOOKS).filter(k => k !== cur.style); o.style = ks[Math.floor(Math.random() * ks.length)]; } else if (ask.style) o.style = ask.style;
  Object.assign(o.lookPatch, ask.patch);
  if (/sin part/.test(txt)) o.lookPatch.toolsDel = (o.lookPatch.toolsDel || []).concat(['particulas']);
  if (/quita los stickers/.test(txt)) o.lookPatch.toolsDel = (o.lookPatch.toolsDel || []).concat(['comentario', 'pregunta', 'titulo', 'parte', 'ubicacion', 'rodear', 'emojis', 'contador']);
  if (!Object.keys(o.lookPatch).length) o.lookPatch = null;
  return o;
}

module.exports = {iris, irisPatch, IRIS_FIXES, hookStats, dani, olmo, bestFrame, frameScore, BASE_HOURS, beto, dara, lookAsk, LOOKS, BEAT_STYLES, nico, remi, HOOK_TYPES, ciro, vira, hardChecks, tago, melo, pia, stats, statsText, FORMATS, BANNED_HOOKS, LOCAL};

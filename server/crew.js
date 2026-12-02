/* Agentes del Éxito · el equipo de video que trabaja ALREDEDOR de Kai (guion) y Rex (edición):
   Ciro · Cinematógrafo  → elige el formato y el ritmo según el material y lo que le ha funcionado a la cuenta
   Vira · Juez viral     → califica el gancho y los primeros 3-5 segundos; si no engancha, lo regresa a Kai con notas
   Tago · Hashtags       → mezcla locales (Orizaba / Veracruz), de nicho japonés y grandes; prefiere los que ya te dieron alcance
   Melo · Audio          → voz + música al nivel que pide Instagram (-14 LUFS) y revisa que el video sí suene
   Pía  · Portadista     → arma la portada del Reel con la mejor toma del resultado y el gancho en grande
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

/* ── Pía · Portadista: mejor toma del resultado + gancho grande (Chrome con la tipografía Bebas) ── */
async function pia({video, hook, out, chrome, dur}) {
  const frame = out.replace(/\.jpg$/, '-f.jpg'), start = Math.max(0, dur * .58);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(start), '-t', String(Math.max(1, dur * .3)), '-i', video, '-vf', 'thumbnail=90,scale=1080:1920', '-frames:v', '1', '-q:v', '2', frame]);
  if (!chrome) { fs.copyFileSync(frame, out); return out; }
  const {chromium} = require('playwright-core'), b = await chromium.launch({executablePath: chrome, headless: true});
  try {
    const page = await b.newPage({viewport: {width: 1080, height: 1920}});
    const parts = String(hook || '').split(/(\*[^*]+\*)/).filter(Boolean).map(p => /^\*.*\*$/.test(p) ? `<em>${p.slice(1, -1)}</em>` : p.replace(/[<>&]/g, ''));
    const img = 'data:image/jpeg;base64,' + fs.readFileSync(frame).toString('base64');
    await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=block" rel="stylesheet"><style>
      body{margin:0;width:1080px;height:1920px;background:#000 url(${img}) center/cover;font-family:'Bebas Neue',Impact,sans-serif;overflow:hidden}
      .g{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.78) 0%,rgba(0,0,0,.15) 42%,rgba(0,0,0,0) 60%,rgba(0,0,0,.55) 100%)}
      h1{position:absolute;left:70px;right:70px;top:430px;margin:0;color:#fff;font-size:150px;line-height:.95;text-align:center;text-transform:uppercase;letter-spacing:2px;text-shadow:0 8px 30px rgba(0,0,0,.8)}
      em{font-style:normal;color:#111;background:#E8B64A;padding:0 18px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
      .h{position:absolute;bottom:560px;width:100%;text-align:center;color:#fff;font-size:58px;letter-spacing:4px;text-shadow:0 4px 18px #000}</style></head>
      <body><div class="g"></div><h1>${parts.join('')}</h1><div class="h">@v.sobrontt · Orizaba</div></body></html>`, {waitUntil: 'networkidle', timeout: 30e3}).catch(() => {});
    await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
    await page.screenshot({path: out, type: 'jpeg', quality: 90});
    return out;
  } finally { await b.close().catch(() => {}); }
}

/* ── Nico · Variedad: rota el tipo de gancho para que no todos se sientan iguales ── */
const HOOK_TYPES = ['pregunta directa al público', 'POV («POV: …»)', 'reto o «¿te atreverías?»', 'dato curioso o significado del diseño', 'historia del cliente (por qué se lo hizo)', 'antes y después', 'detalle técnico que impresiona (horas, sesión, sombreado)', 'contraste inesperado'];
function nico(srv) {
  const used = Object.values(srv.items || {}).filter(s => s.plan && s.plan.hookType).sort((a, b) => (b.readyAt || 0) - (a.readyAt || 0)).slice(0, 5).map(s => s.plan.hookType);
  const free = HOOK_TYPES.filter(t => !used.includes(t));
  return (free.length ? free : HOOK_TYPES)[Math.floor(Math.random() * (free.length || HOOK_TYPES.length))];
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
const BEAT_STYLES = {taiko: 'Taiko japonés', phonk: 'Phonk', trap: 'Trap japonés', lofi: 'Lo-fi', drill: 'Drill oscuro'};
function beto(srv, tpl) {
  const pub = Object.values(srv.items || {}).filter(s => s.ig && s.metrics && s.beatStyle), by = {};
  pub.forEach(s => { const v = +(s.metrics.views || s.metrics.reach || 0); by[s.beatStyle] = by[s.beatStyle] || {n: 0, v: 0}; by[s.beatStyle].n++; by[s.beatStyle].v += v; });
  const calm = ['narrado', 'significado', 'asmr'].includes(tpl), pool = calm ? ['lofi', 'taiko', 'lofi'] : ['phonk', 'trap', 'taiko', 'drill', 'phonk'];
  const best = Object.entries(by).filter(([k, o]) => o.n >= 2 && pool.includes(k)).sort((a, b) => b[1].v / b[1].n - a[1].v / a[1].n)[0];
  const recent = Object.values(srv.items || {}).filter(s => s.beatStyle).sort((a, b) => (b.readyAt || 0) - (a.readyAt || 0)).slice(0, 2).map(s => s.beatStyle);
  if (best && Math.random() < .5) return {style: best[0], why: `${BEAT_STYLES[best[0]]}: es el que mejor te ha rendido (${Math.round(best[1].v / best[1].n)} reproducciones promedio)`};
  const fresh = pool.filter(x => !recent.includes(x)), pick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
  return {style: pick, why: `${BEAT_STYLES[pick]}${calm ? ' (video calmado)' : ' (video con energía)'}, distinto a los últimos`};
}
module.exports = {beto, BEAT_STYLES, nico, remi, HOOK_TYPES, ciro, vira, hardChecks, tago, melo, pia, stats, statsText, FORMATS, BANNED_HOOKS, LOCAL};

/* Editor Pro · DIRECCIÓN: Ciro (idea), Remi (cortes, cámara y ritmo) y Dara (composición y texto) deciden la edición toma por toma.
   InkBot llama dos veces: «concepto» antes de armar los cortes y «montaje» cuando ya existen. Las reglas de oficio también viven en código (revisa):
   si la IA se equivoca, se corrige; si no contesta, el reel sale con la receta y las mismas reglas. */
'use strict';
const B = require('./banco'), O = require('./oficio');
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), clip = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
/* nombre para la IA → transición del editor */
const CORTES = {corte: '', punch: 'punch', fundido: 'dissolve', humo: 'blurdis', luz: 'leak', tinta: 'ink', brocha: 'brush', barrido: 'whip', empuje: 'slideL', sube: 'slideU', panel: 'panel', persiana: 'blinds', acercamiento: 'zoom', giro: 'spin', iris: 'iris', sacudida: 'shake', falla: 'glitch', destello: 'flash', mosaico: 'pixel'};
const AL_REVES = Object.fromEntries(Object.entries(CORTES).map(([k, v]) => [v, k]));
const FAMILIA = {seco: ['corte', 'punch', 'empuje'], tinta: ['tinta', 'corte', 'fundido'], brocha: ['brocha', 'corte', 'sube'], barrido: ['barrido', 'empuje', 'corte'], humo: ['humo', 'luz', 'corte'], paneles: ['panel', 'persiana', 'corte'], golpe: ['sacudida', 'falla', 'corte'], optico: ['acercamiento', 'iris', 'giro', 'corte']};
const FUERTE = {seco: 'destello', tinta: 'tinta', brocha: 'brocha', barrido: 'barrido', humo: 'luz', paneles: 'panel', golpe: 'destello', optico: 'iris'};
const CAMARAS = ['empujon', 'acerca', 'lenta', 'descubre', 'panea', 'sube', 'mano', 'fija', 'gira'], ALTERNA = {empujon: ['empujon', 'fija', 'descubre'], lenta: ['lenta', 'fija', 'acerca'], descubre: ['descubre', 'acerca', 'lenta'], panea: ['panea', 'lenta', 'sube'], mano: ['mano', 'empujon', 'mano'], fija: ['fija', 'lenta', 'fija'], gira: ['gira', 'acerca', 'lenta']};
const SERENAS = ['lenta', 'fija', 'descubre', 'panea'];
const RITMO = {respira: ['rapido', 'rapido', 'lento'], acelera: null, golpes: ['rapido', 'rapido', 'normal'], contemplativo: ['lento', 'normal'], contraste: ['rapido', 'lento']};
const EDIT = {respira: {cuts: 0}, acelera: {cuts: 0, ramp: 1}, golpes: {cuts: 1, speed: .5}, contemplativo: {cuts: -1.5, speed: -.5}, contraste: {cuts: .5, ramp: 1}};
const VACIO = /incre[ií]ble|[uú]nic[oa]|[eé]pic[oa]|\barte\b|m[aá]gic|perfect|brutal|impresionante|\d+\s*(horas?|hrs?|sesi)/i;

/* de qué parte de la edición habla una petición, aunque no haya IA */
const PIDE = [['cambios', /transici|efecto|cortes? con/], ['camara', /c[aá]mara|movimiento|zoom|acercam|quiet/], ['gancho', /t[ií]tulo|gancho|letra (del|de) (inicio|principio)/], ['rotulo', /r[oó]tulo|etiqueta|textos?\b/], ['montajes', /composici|pantalla (partida|dividida)|lupa|marco|cuadr[ií]cula/], ['ritmo', /ritmo|r[aá]pid|lent|din[aá]mic|aburrid|pausad/], ['cierre', /cierre|final\b|[uú]ltim|logo/], ['musica', /m[uú]sica|canci[oó]n|beat/], ['look', /estilo|look|parece plantilla|todo igual/], ['apertura', /inicio|principio|abre|abrir|primer segundo/]];
/* ¿pidió efectos a propósito? («ponle más efectos», «con transiciones de tinta»). «Sin» o «menos» no cuentan */
const quiereEfectos = t => /(m[aá]s|ponle|pon|agr[eé]ga\w*|quiero|con)\s+(\S+\s+){0,2}(efectos?|animaci|transici|composici)/i.test(String(t || '')) && !/(sin|menos|quita\w*|no quiero|demasiad\w*|much\w*|tant\w*)\s+(\S+\s+){0,2}(efectos?|animaci|transici|composici)/i.test(String(t || ''));
const cambia = t => PIDE.filter(([, rx]) => rx.test(String(t || '').toLowerCase())).map(x => x[0]);

/* ── 1) CONCEPTO ──────────────────────────────────────────────────────── */
/* d: {desc, about, gancho, T, voz, clips:[{n,tipo,dur,tag,que}], escenas:[{voz,fin}], fijo:{look,musica,apertura}, hist, notas, receta, semilla, pedido} */
async function concepto(d, {ia, srv, log = () => {}, rnd = Math.random, now = Date.now()} = {}) {
  const H = B.historial(srv, d.hist, now), G = B.gustos(H, now), S = B.sabe(G), texto = [d.desc, d.about, d.gancho].join(' '), fijo = B.limpia(d.fijo), C = d.clips || [];
  const mat = {clips: C.filter(c => c.tipo === 'video').length, fotos: C.filter(c => c.tipo === 'foto').length, antes: C.some(c => /antes|diseno|plantilla/.test(c.tag)) || C.length >= 3, sinFinal: C.length < 2};
  const calmado = /significad|homenaje|recuerdo|memoria|abuel|mam[aá]|pap[aá]|hij[oa]|falleci/i.test(texto);
  const animado = fijo.efectos === 'animado' || quiereEfectos(d.pedido) || !!(d.receta && d.receta.efectos === 'animado' && !/menos|sin|quita|limpi/i.test(d.pedido || '')), limpio = !animado, mala = (p, k) => limpio && (B.LIMPIO[p] || {})[k] === 0;
  if (d.receta) { // rehacer: se conserva la edición y cambia solo lo que pidió (él o Iris)
    const base = B.receta({H, G, rnd, fijo, texto, calmado, limpio, material: mat}), antes = Object.assign({}, base, B.limpia(d.receta)); antes.efectos = limpio ? 'limpio' : 'animado'; if (limpio) { antes.montajes = []; for (const p in B.LIMPIO) if (mala(p, antes[p]) && !fijo[p]) antes[p] = base[p]; } let r = Object.assign({}, antes, fijo), idea = clip(d.idea, 200), conIA = false; const pide = cambia(d.pedido);
    if (d.pedido) { const nuevo = B.receta({H: [{r: antes}].concat(H), G, rnd, fijo, texto, calmado, limpio, evita: [antes, antes], material: mat}); for (const p of pide) if (!fijo[p]) r[p] = nuevo[p]; }
    if (d.pedido && ia) try {
      const j = await ia(O.CIRO, `Este video ya está editado y hay que corregirlo.\nEDICIÓN ACTUAL: ${B.dice(antes)}${idea ? '\nIDEA: ' + idea : ''}\nLO QUE PIDEN CAMBIAR: ${clip(d.pedido, 400)}\nOPCIONES: ${B.PARTES.map(p => p + ': ' + Object.keys(B.BANCO[p]).join(', ')).join(' | ')}\nCambia SOLO las partes que tienen que ver con lo que piden; lo demás no lo menciones.\nJSON: {"cambios_receta": {"parte": "opción nueva"}, "idea": "la misma o ajustada"}`, {max: 500, temperature: .4});
      const c = B.limpia(j.cambios_receta); if (Object.keys(c).length <= 6) { for (const p in c) if (p === 'efectos' || mala(p, c[p]) || limpio && p === 'montajes') delete c[p]; Object.assign(r, c, fijo); conIA = true; } if (j.idea) idea = clip(j.idea, 200);
    } catch (e) { log('  Ciro sin IA (' + clip(e.message, 80) + '): cambio lo que alcancé a entender'); }
    return {receta: r, idea, por: 'Conservé la edición y cambié lo que pediste.', ia: conIA, sabe: S, cambio: B.PARTES.filter(p => JSON.stringify(antes[p]) !== JSON.stringify(r[p]))};
  }
  const ops = []; for (let i = 0; i < 3; i++) ops.push(B.receta({H: ops.map(r => ({r})).concat(H), G, rnd, fijo, texto, calmado, limpio, evita: ops, material: mat}));
  let r = ops[0], idea = '', por = '', conIA = false; const Z = d.pedido ? {} : B.descansan(H, G); if (limpio) for (const p of ['rotulo', 'cambios', 'camara', 'ritmo', 'cierre']) delete Z[p]; const no = (p, k) => !fijo[p] && (mala(p, k) || (Z[p] || []).includes(k) || calmado && (B.SERENO[p] || {})[k] === 0); // lo muy visto descansa: ni se le ofrece
  if (ia) try {
    const menu = B.PARTES.filter(p => !['musica', 'efectos'].includes(p) && !(limpio && ['montajes', 'apertura', 'cierre'].includes(p))).map(p => `${p}: ${Object.entries(B.BANCO[p]).filter(([k]) => !no(p, k)).map(([k, v]) => k + ' (' + v + ')').join('; ')}`).join('\n');
    const j = await ia(O.CIRO, `TATUAJE: ${clip(d.desc, 160)}\n${d.about ? 'LO QUE CUENTA EL TATUADOR: ' + clip(d.about, 420) + '\n' : ''}TÍTULO: «${clip(d.gancho, 90)}» · dura ${Math.round(d.T)} s${d.voz ? ' · con voz' : ' · sin voz'}
MATERIAL: ${C.map(c => `${c.n}. ${c.tipo}${c.dur ? ' ' + Math.round(c.dur) + 's' : ''}${c.que ? ' — ' + clip(c.que, 70) : ''}`).join(' | ')}
${(d.escenas || []).length ? 'HISTORIA: ' + d.escenas.map((e, i) => `${i + 1}) ${clip(e.voz, 90)}`).join(' ') + '\n' : ''}${S.texto ? 'GUSTOS COMPROBADOS DEL TATUADOR: ' + S.texto + '\n' : ''}${d.notas ? 'REGLAS QUE ÉL DIO: ' + clip(d.notas, 300) + '\n' : ''}${d.pedido ? 'AHORA PIDIÓ (manda sobre todo): ' + clip(d.pedido, 240) + '\n' : ''}${H.length ? 'LO MÁS RECIENTE (no lo repitas): ' + H.slice(0, 3).map(h => B.dice(h.r)).join(' /// ') + '\n' : ''}${Object.keys(fijo).length ? 'YA DECIDIDO, no se cambia: ' + B.dice(fijo) + '\n' : ''}
CAJA DE HERRAMIENTAS
${menu}
TRES PUNTOS DE PARTIDA de tu equipo: ${ops.map((o, i) => `[${i + 1}] ${B.dice(o)}`).join('  ')}
Parte del que mejor sirva a ESTA historia y cambia lo que haga falta.
JSON: {"idea": "la idea visual en 1 frase concreta de este video", "partida": 1, "look": "", "apertura": "", "gancho": "", "rotulo": "", "cambios": "", "camara": "", "ritmo": "",${limpio ? '' : ' "montajes": ["2 o 3"], "cierre": "",'} "por": "por qué esta y no otra, 1 frase"}`, {max: 1300, temperature: .85});
    r = Object.assign({}, ops[cl((+j.partida || 1) - 1, 0, 2)], B.limpia(j), {efectos: ops[0].efectos}, limpio ? {montajes: ops[0].montajes, apertura: ops[0].apertura, cierre: ops[0].cierre} : {}, fijo); idea = clip(j.idea, 200); por = clip(j.por, 200); conIA = true;
    for (const p of [...new Set(Object.keys(Z).concat('apertura', limpio ? Object.keys(B.LIMPIO).filter(p => p !== 'musica') : []))]) if (no(p, r[p])) r[p] = ops.map(o => o[p]).find(k => !no(p, k)) || Object.keys(B.BANCO[p]).find(k => !no(p, k)) || r[p];
    if (!fijo.musica) r.musica = B.receta({H, G, rnd, texto, calmado, limpio, fijo: Object.assign({}, r, {musica: ''})}).musica; // la música va con el look que quedó
    // la IA tiende a lo mismo: si calcó el último reel en casi todo, se cambian las partes repetidas
    if (H[0] && !limpio) { const igual = B.PARTES.filter(p => p !== 'montajes' && !fijo[p] && H[0].r[p] === r[p]); if (igual.length > 3) for (const p of igual.slice(3)) r[p] = ops.map(o => o[p]).find(v => v !== H[0].r[p]) || r[p]; }
    if (!limpio && r.montajes.length < 2) r.montajes = [...new Set(r.montajes.concat(ops[0].montajes))].slice(0, 2);
  } catch (e) { log('  Ciro sin IA (' + clip(e.message, 90) + '): usa el banco de ideas'); }
  if (!mat.antes) r.montajes = r.montajes.filter(m => m !== 'comparar'); if (mat.clips < 3) r.montajes = r.montajes.filter(m => !['pasos', 'mosaico'].includes(m));
  return {receta: r, idea, por, ia: conIA, sabe: S};
}
/* ritmo de cada escena (InkBot decide con esto cuántas tomas y a qué velocidad) */
function ritmos(escenas, k, efectos) { if (efectos === 'limpio') return escenas.map(e => e.fin ? 'lento' : 'normal'); const n = escenas.length, p = RITMO[k]; return escenas.map((e, i) => e.fin ? 'lento' : i === 0 ? 'normal' : p ? p[(i - 1) % p.length] : i / n < .4 ? 'normal' : 'rapido'); }

/* un rótulo solo sirve si nombra algo que se está diciendo en esa parte; si no, queda el del guion */
const raiz = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9ñ]{3,}/g) || [];
const pega = (t, voz) => { const V = raiz(voz).map(w => w.slice(0, 5)); return !V.length || raiz(t).some(w => w.length > 3 && V.includes(w.slice(0, 5))); };

/* ── 2) MONTAJE ───────────────────────────────────────────────────────── */
/* cambios que se dirigen: todos menos el rebobinado */
const tomas = edl => edl.shots.map((s, i) => ({i, s, p: edl.shots[i - 1]})).filter(x => x.i && !x.p.teaser);
const mismaEscena = x => x.s.scene != null ? x.s.scene === x.p.scene : x.s.file === x.p.file;
async function montaje(edl, r, d, {ia, log = () => {}, rnd = Math.random} = {}) {
  if (edl.exact) return {tomas: [], escenas: [], receta: r, ia: false};
  const Q = tomas(edl), S = edl.scenes || [], limpio = r.efectos === 'limpio', que = s => clip(s.que || s.tag || '', 46), pide = {}, esc = {}; let n = 0;
  if (ia) {
    try {
      const j = await ia(O.REMI, `IDEA DE CIRO: ${d.idea || 'que se luzca el tatuaje'}. Ritmo: ${r.ritmo} (${B.BANCO.ritmo[r.ritmo]}). Cámara base: ${r.camara}. ${limpio ? 'EDICIÓN LIMPIA: «corte» en casi todo; «fundido» solo cuando cambia el momento de la historia (2 como mucho) y en la entrada del resultado.' : `Familia de transiciones: ${r.cambios} → usa sobre todo ${FAMILIA[r.cambios].join(', ')}.`}
${d.notas ? 'REGLAS DEL TATUADOR: ' + clip(d.notas, 220) + '\n' : ''}TOMAS (n | seg | escena | qué se ve | qué se dice)
${edl.shots.map((s, i) => `${i} | ${(+s.outDur).toFixed(1)}s | ${s.role === 'reveal' ? 'RESULTADO' : s.teaser ? 'vistazo' : 'e' + (s.scene != null ? s.scene + 1 : '-')} | ${que(s)} | ${s.scene != null && S[s.scene] && (!i || edl.shots[i - 1].scene !== s.scene) ? '«' + clip(S[s.scene].voz, 64) + '»' : ''}`).join('\n')}
TRANSICIONES: ${limpio ? 'corte, fundido' : Object.keys(CORTES).join(', ')}. CÁMARA: ${(limpio ? SERENAS : CAMARAS).join(', ')}.
"entra" es cómo entra esa toma desde la anterior (la 0 no lleva).
JSON: {"tomas": [{"n": 0, "entra": "corte", "camara": "empujon"}, … una por cada toma]}`, {max: 1700, temperature: .55});
      for (const t of [].concat(j.tomas || [])) { const i = +t.n, e = String(t.entra || '').toLowerCase(), c = String(t.camara || '').toLowerCase(); if (!edl.shots[i]) continue; pide[i] = {tr: CORTES[e] != null ? CORTES[e] : null, cam: CAMARAS.includes(c) ? c : null}; n++; }
    } catch (e) { log('  Remi sin IA (' + clip(e.message, 90) + '): corta con las reglas del oficio'); }
    if (S.length > 3 && !limpio) try { // en edición limpia todo va a pantalla completa y los pocos rótulos salen del guion
      const j = await ia(O.DARA, `IDEA DE CIRO: ${d.idea || 'que se luzca el tatuaje'}. Composiciones que propone: ${r.montajes.join(', ')}. Título del video: «${clip(d.gancho, 80)}».
ESCENAS (n | seg | tomas | qué se ve | voz)
${S.map((s, i) => { const T = edl.shots.filter(x => x.scene === i); return `${i + 1} | ${T.reduce((a, x) => a + x.outDur, 0).toFixed(1)}s | ${T.length} | ${[...new Set(T.map(que).filter(Boolean))].slice(0, 2).join('; ')}${s.fin ? ' (RESULTADO)' : ''} | «${clip(s.voz, 110)}»`; }).join('\n')}
COMPOSICIONES: ${Object.entries(B.BANCO.montajes).map(([k, v]) => k + ' (' + v + ')').join('; ')}. "" = pantalla completa.
JSON: {"escenas": [{"n": 1, "montaje": "", "texto": ""}, … una por escena]}`, {max: 1100, temperature: .6});
      for (const e of [].concat(j.escenas || [])) { const i = +e.n - 1; if (!S[i]) continue; const m = String(e.montaje || '').toLowerCase(), t = clip(String(e.texto || '').replace(/[¡!«»"]|\p{Extended_Pictographic}/gu, ''), 30); esc[i] = {montaje: B.BANCO.montajes[m] ? m : '', texto: e.texto == null ? null : t && t.split(' ').length <= 4 && !VACIO.test(t) ? (pega(t, S[i].voz) ? t : S[i].texto || '') : ''}; n++; }
    } catch (e) { log('  Dara sin IA (' + clip(e.message, 90) + '): compone con la receta'); }
  }
  return Object.assign(revisa(edl, r, pide, esc, rnd), {receta: r, ia: n > 0});
}
/* ── EDICIÓN LIMPIA: cortes directos, dos fundidos como mucho, cámara tranquila y el resultado sin nada encima ── */
function revisaLimpio(edl, r, pide) {
  const Q = tomas(edl), S = edl.scenes || [], N = edl.shots.length, rueda = ['lenta', 'fija', 'descubre', 'lenta', 'panea']; let k = 0;
  const cams = edl.shots.map((s, i) => { const c = (pide[i] || {}).cam; if (s.role === 'reveal') return i % 2 ? 'descubre' : 'lenta'; const q = SERENAS.includes(c) ? c : rueda[k++ % rueda.length]; return s.outDur < 2 && q !== 'fija' ? 'lenta' : q; });
  cams.forEach((c, i) => { if (i > 1 && c === cams[i - 1] && c === cams[i - 2]) cams[i] = c === 'lenta' ? 'fija' : 'lenta'; }); if (N > 2) { cams[N - 1] = 'descubre'; if (cams[N - 2] === 'descubre') cams[N - 2] = 'lenta'; }
  let f = 0, ult = -9; const out = {};
  Q.forEach(x => { const mia = mismaEscena(x), otro = x.s.file !== x.p.file, pidio = ['dissolve', 'blurdis'].includes((pide[x.i] || {}).tr); let t = '';
    if (x.s.role === 'reveal') t = 'dissolve'; else if (!mia && otro && f < 2 && x.i - ult > 2 && (pidio || x.i > 3)) { t = 'dissolve'; f++; ult = x.i; } out[x.i] = t; });
  let hay = 0; return {tomas: edl.shots.map((s, i) => ({i, tr: out[i], cam: cams[i]})), escenas: S.map((s, i) => { const t = i && !s.fin && s.texto && hay < 2 ? s.texto : ''; if (t) hay++; return {i, montaje: '', texto: t}; })};
}
/* ── reglas del oficio, siempre ── */
function revisa(edl, r, pide, esc, rnd = Math.random) {
  if (r.efectos === 'limpio') return revisaLimpio(edl, r, pide);
  const Q = tomas(edl), fam = FAMILIA[r.cambios] || FAMILIA.seco, alt = ALTERNA[r.camara] || ALTERNA.lenta, out = {}, S = edl.scenes || []; let k = 0;
  // cámara: nunca tres iguales seguidas; el resultado lento y cierra abriendo
  const cams = edl.shots.map((s, i) => { let c = (pide[i] || {}).cam || (s.role === 'reveal' ? ['lenta', 'panea', 'descubre'][i % 3] : alt[k++ % alt.length]); if (s.teaser) c = 'empujon'; if (s.role === 'reveal' && ['empujon', 'mano', 'gira'].includes(c)) c = 'lenta'; if (s.outDur < .9 && ['panea', 'sube'].includes(c)) c = 'empujon'; return c; });
  cams.forEach((c, i) => { if (i > 1 && c === cams[i - 1] && c === cams[i - 2]) cams[i] = edl.shots[i].role === 'reveal' ? (c === 'lenta' ? 'descubre' : 'lenta') : alt.find(x => x !== c) || 'lenta'; }); if (cams.length > 2) cams[cams.length - 1] = 'descubre';
  // cortes: dentro de una escena van secos; entre escenas, transición con medida
  let f = 0, ult = null; const primero = Q.find(x => x.s.role === 'reveal' && x.p.role !== 'reveal');
  const T = Q.map(x => { let t = (pide[x.i] || {}).tr; const mia = mismaEscena(x);
    if (x === primero) { if (t == null || ['', 'punch', 'dissolve', 'slideL'].includes(t)) t = CORTES[FUERTE[r.cambios]]; }
    else if (mia || x.s.role === 'reveal') { if (t == null || !['', 'punch', 'dissolve', 'blurdis'].includes(t)) t = x.s.jump ? 'punch' : x.s.role === 'reveal' ? 'dissolve' : ''; if (x.s.jump && t === '') t = 'punch'; }
    else if (t == null) t = CORTES[fam[f++ % fam.length]];
    if (t && t === ult && t !== 'punch' && x !== primero) t = CORTES[fam.find(n => CORTES[n] !== ult && CORTES[n])] || ''; if (t && t === ult && t !== 'punch' && x !== primero) t = ''; ult = t; return {x, t, mia}; });
  const cambian = T.filter(q => !q.mia && q.x !== primero && q.x.s.role !== 'reveal'), tope = Math.max(1, Math.round(cambian.length * (r.cambios === 'seco' ? .25 : r.ritmo === 'golpes' ? .6 : .5))); const con = cambian.filter(q => q.t);
  while (con.length > tope) con.splice(Math.max(0, con.length - 2), 1)[0].t = ''; // máximo la mitad de los cambios con efecto
  T.forEach((q, i) => { const p = T[i - 1]; if (p && q.t && q.t !== 'punch' && q.t === p.t && p.x.i === q.x.i - 1) (q.x === primero ? p : q).t = ''; }); // nunca dos iguales pegadas
  T.forEach(q => { out[q.x.i] = q.t; });
  // composiciones: máx. 3, nunca seguidas, ni al inicio ni al final; si faltan, las de la receta donde ayudan
  const M = require('./montaje'), d2 = Object.assign({}, edl, {scenes: S.map((s, i) => Object.assign({}, s, {montaje: (esc[i] || {}).montaje || ''})), receta: r}), E = M.elige(d2), mon = {}; E.forEach(e => { if (e.scene != null) mon[e.scene] = e.m || ''; });
  // rótulos: de 2 a 4 en todo el video
  const hablo = Object.values(esc).some(e => e.texto), con2 = S.map((s, i) => ({i, t: (esc[i] || {}).texto != null ? esc[i].texto : hablo ? '' : s.texto || ''})).map(x => x.i === 0 ? {i: 0, t: ''} : x); let hay = con2.filter(x => x.t); while (hay.length > 4) { const q = hay.splice(hay.length % 2 ? 1 : hay.length - 2, 1)[0]; q.t = ''; }
  return {tomas: edl.shots.map((s, i) => ({i, tr: out[i] == null ? undefined : out[i], cam: cams[i]})), escenas: S.map((s, i) => ({i, montaje: mon[i] || '', texto: con2[i].t}))};
}
/* bitácora corta para «Cómo lo hizo el equipo» */
function resumen(c, m, edl) {
  const t = m.tomas.filter(x => x.tr && x.tr !== 'punch').map(x => AL_REVES[x.tr] || x.tr), sec = m.tomas.filter(x => x.tr === '').length, mo = m.escenas.map(e => e.montaje).filter(Boolean);
  return [{a: 'Ciro', t: (c.idea ? 'Idea: ' + c.idea + (c.por ? ' ' + c.por : '') : 'Idea del banco: ' + B.dice(c.receta)) + (c.sabe && c.sabe.texto ? ' · Tomé en cuenta lo que te gusta.' : '')},
    {a: 'Remi', t: `${edl.shots.length} tomas, ${sec} cortes secos${t.length ? ' y transiciones en lo importante: ' + [...new Set(t)].join(', ') : ''}. Ritmo ${c.receta.ritmo}, cámara ${c.receta.camara}.`},
    {a: 'Dara', t: `${mo.length ? 'Composiciones: ' + mo.join(', ') : 'Todo a pantalla completa'}. Título «${c.receta.gancho}», rótulos «${c.receta.rotulo}», cierre «${c.receta.cierre}».`}];
}
module.exports = {quiereEfectos, cambia, concepto, montaje, revisa, ritmos, resumen, CORTES, CAMARAS, FAMILIA, EDIT};

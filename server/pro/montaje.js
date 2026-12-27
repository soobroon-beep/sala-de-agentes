/* Editor Pro · MONTAJE: decide cómo se ve cada parte del reel. Toma la línea de tiempo de InkBot (cortes, voz y textos ya medidos)
   y la convierte en bloques: toma completa o una composición (dúo, lupa, marco, pasos). La IA las pide en el guion; si no pidió, se eligen aquí con reglas. */
'use strict';
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const rng = s => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const MIN = {duo: 2.4, lupa: 2.2, marco: 2, pasos: 2.6, triptico: 2.2, ventana: 2, comparar: 2.4, mosaico: 2.4}, MAXIMO = 3;

/* tomas seguidas de la misma escena (o del mismo archivo si el reel no es historia) */
function escenas(d) {
  const E = []; d.shots.forEach((s, i) => { const k = s.scene != null ? 'e' + s.scene : 'f' + s.file, l = E[E.length - 1]; if (l && l.k === k && !s.teaser && !l.teaser && l.role === s.role) { l.idx.push(i); l.b = s.outEnd; } else E.push({k, scene: s.scene, idx: [i], a: s.outStart, b: s.outEnd, role: s.role, teaser: !!s.teaser}); });
  return E;
}
function cabe(d, e, m) {
  const T = e.b - e.a, S = e.idx.map(i => d.shots[i]); if (e.teaser || T < MIN[m] || e.idx.includes(0)) return false;
  if (m === 'pasos') return e.role !== 'reveal' && pasosDe(d, e.b).length >= 3;
  const ult = e.idx.includes(d.shots.length - 1), vid = S.some(s => s.kind === 'video');
  if (m === 'duo') return e.role !== 'reveal' && (new Set(S.map(s => s.file)).size > 1 || vid);
  if (m === 'triptico') return e.role !== 'reveal' && vid;
  if (m === 'mosaico') return e.role !== 'reveal' && detallesDe(d, e).length >= 4;
  if (m === 'comparar') return e.role === 'reveal' && !ult && !!antesDe(d, S[0]);
  return ['lupa', 'marco', 'ventana'].includes(m) && !ult;
}
/* cómo estaba antes: la primera toma que no es el resultado (mejor si la IA vio que es el «antes», el diseño o el stencil) */
function antesDe(d, s0) { const P = d.shots.filter(s => !s.teaser && s.role !== 'reveal' && s.file !== s0.file && s.still == null); return P.find(s => s.tag === 'antes') || P.find(s => /diseno|plantilla/.test(s.tag || '')) || P.find(s => s.role === 'process' && s.outStart < d.T * .5) || (P.length && P[0].outStart < d.T * .5 ? P[0] : null); }
/* cuatro momentos distintos para la cuadrícula */
function detallesDe(d, e) { const v = [], hasta = e.b; d.shots.forEach(s => { if (!s.teaser && s.role !== 'reveal' && s.still == null && s.outStart < hasta && v.length < 24) v.push(s); }); const f = [...new Set(v.map(s => s.file))].map(x => v.filter(s => s.file === x)), o = []; for (let i = 0; o.length < 4 && i < 4; i++) f.forEach(l => { if (l[i] && o.length < 4) o.push(l[i]); }); return o; }
/* un cuadro por etapa del proceso, en orden, con el nombre que ya tenía en pantalla */
const NOMBRE = {antes: 'Antes', diseno: 'Diseño', plantilla: 'Stencil', linea: 'Línea', sombra: 'Sombra', color: 'Color', detalle: 'Detalles'};
const ETAPA = /^(antes|dise[ñn]o|stencil|plantilla|l[ií]neas?|sombras?|color(es)?|relleno|detalles?|trazo)$/i;
function pasosDe(d, hasta) {
  const v = [], ya = new Set(); d.shots.forEach(s => { if (s.teaser || s.role !== 'process' || s.outStart >= hasta || ya.has(s.file) || s.still != null) return; ya.add(s.file); const et = d.overlays.find(o => o.type === 'label' && o.from >= s.outStart - .3 && o.from < s.outEnd && ETAPA.test(String(o.text).trim())); v.push({s, nombre: NOMBRE[s.tag] || (et && et.text) || ''}); });
  while (v.length > 4) v.splice(v.findIndex(x => !x.nombre) >= 0 ? v.findIndex(x => !x.nombre) : 1, 1); return v;
}
function elige(d) {
  const E = escenas(d); E.forEach(e => { e.m = ''; }); if ((d.receta || {}).efectos === 'limpio' || d.exact || d.shots.some(s => s.exact) || (d.overlays || []).some(o => o.type === 'split')) return E;
  const pon = (e, m) => { const i = E.indexOf(e); if (i < 0 || e.m || E.filter(x => x.m).length >= MAXIMO || E.filter(x => x.m === m).length >= (m === 'marco' ? 2 : 1) || (E[i - 1] || {}).m || (E[i + 1] || {}).m || !cabe(d, e, m)) return false; e.m = m; return true; };
  E.forEach(e => { const s = (d.scenes || [])[e.scene]; if (s && s.montaje) pon(e, s.montaje); }); // lo que pidió la IA
  const pro = E.filter(e => e.role === 'process'), rev = E.filter(e => e.role === 'reveal'), r = rng(d.seed || 7), min = d.T > 24 ? 2 : 1, R = (d.receta || {}).montajes || [], hay = () => E.filter(e => e.m).length;
  const donde = m => { // dónde ayuda cada una
    if (m === 'pasos') return pon(pro[pro.length - 1] || {}, 'pasos'); if (m === 'comparar') return rev.slice(0, 2).some(e => pon(e, 'comparar'));
    const reto = pro.filter(e => ((d.scenes || [])[e.scene] || {}).efecto === 'golpe'), i0 = Math.floor(r() * Math.max(1, pro.length)), giran = pro.slice(i0).concat(pro.slice(0, i0));
    if (m === 'lupa') return reto.concat(rev.slice(1), giran).some(e => pon(e, m)); if (m === 'marco') return pro.filter(e => e.idx.every(i => d.shots[i].kind === 'image' || /antes|diseno/.test(d.shots[i].tag || ''))).concat(pro.slice(0, 2)).some(e => pon(e, m));
    return giran.some(e => pon(e, m));
  };
  if (hay() < min && R.length) for (const m of R) if (hay() < min) donde(m); // las de la receta
  if (hay() < min && !R.length) for (const m of d.T > 24 ? ['pasos', r() < .6 ? 'lupa' : 'duo', 'marco', 'duo'] : ['lupa', 'duo']) if (hay() < min) donde(m); // sin director: pocas y donde ayudan
  return E;
}
/* bloques en pantalla con su entrada: {a, b, tr, ent (antes del corte), sal (después del corte), tomas…} */
function bloques(d) {
  const B = []; elige(d).forEach(e => {
    const S = e.idx.map(i => d.shots[i]);
    if (e.m) B.push(Object.assign({m: e.m, a: e.a, b: e.b, S, role: e.role, scene: e.scene}, trans(S[0])));
    else S.forEach(s => B.push(Object.assign({m: 'toma', a: s.outStart, b: s.outEnd, S: [s], role: s.role, scene: s.scene, teaser: !!s.teaser}, trans(s))));
  });
  B.forEach((b, i) => { const p = B[i - 1]; if (p && ['dissolve', 'zoom', 'spin'].includes(b.tr) && (b.m !== 'toma' || p.m !== 'toma')) b.tr = 'slideU'; }); // una composición no se funde: se empuja
  B.forEach((b, i) => { b.i = i; if (i === 0) { b.tr = ''; b.tin = b.tout = 0; } }); B.forEach((b, i) => { b.post = B[i + 1] ? B[i + 1].tin : 0; });
  return B;
}
function trans(s) { let tr = s.tr || ''; if (tr === 'punch') return {tr, tin: .02, tout: 0}; return {tr, tin: tr ? cl(s.trIn || .3, .1, 1) : 0, tout: tr ? cl(s.trOut || 0, 0, .4) : 0, flash: !!s.flash}; }
module.exports = {antesDe, detallesDe, escenas, elige, bloques, pasosDe, cabe, rng, MIN, MAXIMO};

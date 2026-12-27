/* Editor Pro · BANCO DE IDEAS: todo lo que el equipo puede hacer DE VERDAD con el editor, y lo que ha aprendido de sus gustos.
   Una «receta» junta una opción de cada cosa (look, apertura, título, rótulos, cambios, cámara, ritmo, composiciones y cierre): hay millones
   de combinaciones y ninguna es de adorno, cada opción cambia lo que se ve. Los gustos pesan, lo reciente se evita y siempre se prueba algo nuevo. */
'use strict';
const BANCO = {
  look: {
    viral: 'textos gordos, caja dorada, energía de TikTok', cine: 'barras de cine, letra elegante, color de película, calma', japones: 'tinta sumi-e, brochazo rojo, sello 彫; para piezas japonesas', oscuro: 'contraste duro, rojo, falla de señal, phonk',
    minimal: 'letra fina, mucho aire, el tatuaje manda', neon: 'textos que brillan en jade, vida de noche', manga: 'marcador, líneas de velocidad, puntos de cómic', lujo: 'letra romana dorada, para piezas grandes'
  },
  apertura: {resultado: 'enseña 1 segundo del resultado y rebobina (si el final es espectacular)', proceso: 'abre con el momento más fuerte del trabajo y guarda el resultado', golpe: 'entra con golpe de cámara y destello directo a la acción'},
  gancho: {
    cartel: 'título grande arriba, renglones que llenan el ancho', cinta: 'cada renglón en una tira de papel inclinada', mascara: 'pantalla negra y el video se ve DENTRO de las letras; luego se abre', editorial: 'como revista: la palabra clave gigante y lo demás chiquito, a la izquierda',
    cine: 'título chico y espaciado con líneas finas, como película', apilado: 'una palabra por renglón ocupando toda la pantalla, y se encoge'
  },
  rotulo: {subrayado: 'palabra grande con raya que se dibuja', cinta: 'tira de papel inclinada', placa: 'placa oscura con filo de color', lateral: 'texto vertical en la orilla', fondo: 'palabra enorme solo contorno que cruza la pantalla', capitulo: 'número grande de capítulo y nombre'},
  cambios: {
    seco: 'cortes secos casi siempre, un solo efecto en lo importante', tinta: 'manchas de tinta', brocha: 'brochazos de pintura', barrido: 'barridos rápidos de cámara', humo: 'humo y luz, suave', paneles: 'paneles de color y persianas', golpe: 'sacudida, falla y destello', optico: 'acercamientos, giros e iris'
  },
  camara: {empujon: 'empuja rápido y se asienta', lenta: 'se acerca sin que se note', descubre: 'empieza cerca y abre', panea: 'recorre el tatuaje de lado o de arriba abajo', mano: 'cámara en mano, viva', fija: 'quieta; el movimiento es de la aguja', gira: 'giro muy leve'},
  ritmo: {respira: 'dos rápidas y una larga', acelera: 'empieza tranquilo y aprieta hasta el resultado', golpes: 'corto y marcado', contemplativo: 'tomas largas, que se disfrute', contraste: 'alterna muy rápido y muy lento'},
  montajes: {
    duo: 'dos tomas a la vez, arriba y abajo: cerca y lejos', lupa: 'lupa que agranda el detalle del que se habla', marco: 'foto impresa sobre fondo difuminado: pasado o diseño', pasos: 'franjas con cada etapa: resumen antes del resultado',
    triptico: 'tres tiras verticales del mismo trabajo', ventana: 'ventana panorámica con aire alrededor', comparar: 'antes y ahora partidos, la línea se mueve', mosaico: 'cuatro detalles en cuadrícula'
  },
  cierre: {marco: 'el tatuaje se vuelve cuadro y abajo tu logo', sello: 'pantalla completa y tu logo cae como sello', mancha: 'una mancha de color sube y ahí queda cómo agendar', tarjeta: 'el video sube y aparece una tarjeta de papel con tus datos'},
  efectos: {limpio: 'edición limpia: tomas largas a pantalla completa, cortes directos y el tatuaje siempre visible (lo normal)', animado: 'con transiciones, composiciones y movimiento (solo si él lo pide)'},
  musica: {taiko: 'tambores japoneses', phonk: 'phonk', trap: 'trap japonés', lofi: 'lo-fi', drill: 'drill oscuro', dembow: 'dembow', epico: 'épico de cine'}
};
const PARTES = Object.keys(BANCO), NOMBRES = {look: 'estilo', apertura: 'apertura', gancho: 'título', rotulo: 'rótulos', cambios: 'transiciones', camara: 'cámara', ritmo: 'ritmo', montajes: 'composición', cierre: 'cierre', efectos: 'efectos', musica: 'música'};
/* qué le queda bien a cada look (sube la probabilidad, no obliga) */
const AFIN = {
  viral: {gancho: ['cartel', 'cinta', 'apilado'], cambios: ['barrido', 'paneles', 'golpe', 'seco'], camara: ['empujon', 'mano'], ritmo: ['golpes', 'acelera', 'respira'], musica: ['phonk', 'trap'], cierre: ['tarjeta', 'sello']},
  cine: {gancho: ['cine', 'mascara', 'editorial'], cambios: ['humo', 'seco', 'optico'], camara: ['lenta', 'descubre', 'panea'], ritmo: ['contemplativo', 'respira', 'acelera'], musica: ['lofi', 'epico', 'taiko'], cierre: ['marco', 'sello']},
  japones: {gancho: ['cartel', 'editorial', 'mascara'], cambios: ['tinta', 'brocha', 'seco'], camara: ['lenta', 'panea', 'empujon'], ritmo: ['respira', 'acelera', 'contraste'], musica: ['taiko', 'epico'], cierre: ['mancha', 'marco', 'sello']},
  oscuro: {gancho: ['apilado', 'mascara', 'cartel'], cambios: ['golpe', 'seco', 'barrido'], camara: ['mano', 'empujon', 'gira'], ritmo: ['contraste', 'golpes'], musica: ['phonk', 'drill'], cierre: ['sello', 'mancha']},
  minimal: {gancho: ['cine', 'editorial'], cambios: ['seco', 'humo', 'paneles'], camara: ['fija', 'lenta', 'descubre'], ritmo: ['contemplativo', 'respira'], musica: ['lofi'], cierre: ['marco', 'tarjeta']},
  neon: {gancho: ['cartel', 'apilado', 'mascara'], cambios: ['optico', 'barrido', 'golpe'], camara: ['mano', 'gira', 'empujon'], ritmo: ['golpes', 'contraste'], musica: ['trap', 'phonk'], cierre: ['sello', 'mancha']},
  manga: {gancho: ['cinta', 'apilado', 'cartel'], cambios: ['paneles', 'golpe', 'barrido', 'brocha'], camara: ['empujon', 'gira'], ritmo: ['golpes', 'contraste', 'acelera'], musica: ['trap', 'dembow'], cierre: ['tarjeta', 'mancha']},
  lujo: {gancho: ['cine', 'editorial', 'mascara'], cambios: ['humo', 'optico', 'seco'], camara: ['lenta', 'descubre', 'panea'], ritmo: ['contemplativo', 'respira'], musica: ['epico', 'lofi'], cierre: ['marco', 'sello']}
};
const JAPON = /jap|koi|carpa|hannya|drag[oó]n|oni\b|samur|geisha|tigre|kitsune|f[eé]nix|peon[ií]a|sakura|cerezo|kanji|katana|irezumi|daruma|neko/i;
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), azar = s => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const cuantas = () => { const n = BANCO.montajes ? Object.keys(BANCO.montajes).length : 0; return PARTES.filter(p => p !== 'montajes').reduce((a, p) => a * Object.keys(BANCO[p]).length, 1) * (n * (n - 1) / 2); };
const lista = v => Array.isArray(v) ? v : v ? [v] : [];
/* solo opciones que existen: lo que la IA invente se ignora */
function limpia(r) { const o = {}; if (!r) return o; for (const p of PARTES) { const v = lista(r[p]).map(x => String(x).toLowerCase().trim()).filter(x => BANCO[p][x]); if (p === 'montajes') { if (v.length) o.montajes = [...new Set(v)].slice(0, 3); } else if (v[0]) o[p] = v[0]; } return o; }

/* ── GUSTOS: historial de reels con su receta → cuánto le gusta cada opción ──
   nota: 🔥 2 · 👍 1 · 👎 −1 (o Sí/No en el Taller) · «gusto» dice qué parte falló · vistas reales comparadas con el promedio de su cuenta.
   Lo viejo pesa menos (la mitad cada 45 días) y una sola opinión no manda: hace falta que se repita. */
function historial(srv, hist, now = Date.now()) {
  const H = []; const pub = Object.values(srv && srv.items || {}).filter(s => s.metrics && s.plan).map(s => +(s.metrics.views || s.metrics.reach || 0)), prom = pub.length > 2 ? pub.reduce((a, b) => a + b, 0) / pub.length : 0;
  for (const s of Object.values(srv && srv.items || {})) { const p = s.plan, r = p && p.receta; if (!r) continue; const v = s.metrics ? +(s.metrics.views || s.metrics.reach || 0) : 0; H.push({at: s.readyAt || s.created || now, r, nota: (s.status === 'descartado' ? -1.2 : ['aprobado', 'publicado'].includes(s.status) ? 1 : 0) + (prom && v ? cl(Math.log2(Math.max(.1, v / prom)), -1.5, 1.5) : 0), gusto: p.gusto || {}}); for (const q of p.antes || []) if (q && q.receta) H.push({at: q.at || now, r: q.receta, nota: -.3, gusto: q.gusto || {}}); }
  const F = [].concat(hist || []).filter(x => x && x.receta), vs = F.map(x => +x.views || 0).filter(Boolean), pf = vs.length > 2 ? vs.reduce((a, b) => a + b, 0) / vs.length : 0;
  for (const x of F) H.push({at: x.date || now, r: x.receta, nota: (+x.rating || 0) + (pf && x.views ? cl(Math.log2(Math.max(.1, x.views / pf)), -1.5, 1.5) : 0) + (x.skip ? cl((55 - x.skip) / 25, -1, 1) : 0), gusto: x.gusto || {}});
  return H.sort((a, b) => b.at - a.at).slice(0, 80);
}
function gustos(H, now = Date.now()) {
  const G = {}; for (const p of PARTES) G[p] = {};
  for (const h of H) { const viejo = Math.pow(.5, (now - h.at) / (45 * 864e5)), culpa = Object.keys(h.gusto || {}).filter(k => h.gusto[k] < 0);
    for (const p of PARTES) for (const v of lista(h.r[p])) { if (!BANCO[p][v]) continue; const g = G[p][v] = G[p][v] || {s: 0, n: 0}, propio = (h.gusto || {})[p]; // si dijo qué parte falló, lo demás casi no paga
      const nota = propio != null ? propio * 1.6 : culpa.length && h.nota < 0 ? h.nota * .15 : h.nota; if (!nota) continue; g.s += nota * viejo; g.n += viejo; } }
  return G;
}
const gusto = (G, p, v) => { const g = (G[p] || {})[v]; return g ? g.s / (g.n + 1.5) : 0; }; // de −2 a 2; con pocas opiniones se queda cerca de 0
const reciente = (H, p, v) => { const i = H.slice(0, 5).findIndex(h => lista(h.r[p]).includes(v)); return i < 0 ? 1 : [.12, .3, .5, .7, .85][i]; };
/* opciones que hoy descansan: la del último reel y la que salió 2 veces en los últimos 4 (si le encanta, solo descansa un reel) */
function descansan(H, G) {
  const D = {}; for (const p of ['look', 'gancho', 'rotulo', 'cambios', 'camara', 'ritmo', 'cierre']) { const U = H.slice(0, 4).map(h => lista(h.r[p])[0]).filter(Boolean), max = Object.keys(BANCO[p]).length - 3;
    D[p] = [...new Set(U)].filter((v, i) => i === 0 && v === U[0] || U.filter(x => x === v).length > 1 && gusto(G, p, v) < .6).slice(0, Math.max(1, max)); }
  return D;
}
/* un homenaje o un recuerdo no lleva música ni efectos agresivos */
const SERENO = {look: {viral: 0, neon: 0, manga: 0, oscuro: .5}, apertura: {golpe: 0}, gancho: {cinta: 0, apilado: .4}, rotulo: {cinta: 0}, musica: {phonk: 0, drill: 0, trap: 0, dembow: 0}, cambios: {golpe: 0}, ritmo: {golpes: 0}, camara: {mano: .3}};
/* EDICIÓN LIMPIA (lo normal desde dic 2026): él pidió que se aprecie el tatuaje y se vea profesional. Un 0 = no se usa salvo que él lo pida */
const LIMPIO = {look: {manga: 0, neon: 0, oscuro: 0}, apertura: {resultado: 0, golpe: 0}, gancho: {mascara: 0, apilado: 0, cinta: 0}, rotulo: {fondo: 0, lateral: 0, cinta: 0, capitulo: 0}, cambios: {tinta: 0, brocha: 0, barrido: 0, paneles: 0, golpe: 0, optico: 0},
  camara: {empujon: 0, mano: 0, gira: 0}, ritmo: {golpes: 0, contraste: 0, acelera: 0}, cierre: {sello: 0, mancha: 0, tarjeta: 0}, musica: {phonk: .4, drill: .3}};
const junta = (a, b) => { if (!a || !b) return a || b || null; const o = Object.assign({}, a); for (const k in b) o[k] = o[k] == null ? b[k] : o[k] * b[k]; return o; };
/* lo que ya sabe el equipo, en palabras */
function sabe(G) {
  const si = [], no = []; for (const p of PARTES) for (const v of Object.keys(G[p])) { const x = gusto(G, p, v); if (x > .45) si.push([x, `${NOMBRES[p]} «${v}»`]); else if (x < -.35) no.push([x, `${NOMBRES[p]} «${v}»`]); }
  const t = (L, s) => L.sort((a, b) => s * (b[0] - a[0])).slice(0, 7).map(x => x[1]).join(', '); return {si: t(si, 1), no: t(no, -1), texto: [si.length ? 'LE GUSTA: ' + t(si, 1) : '', no.length ? 'NO LE GUSTA: ' + t(no, -1) : ''].filter(Boolean).join('. ')};
}
/* ── una receta: pesa afinidad con el look, gustos, material y qué tan reciente es ── */
function receta({H = [], G = gustos(H), rnd = Math.random, fijo = {}, texto = '', calmado = false, evita = [], material = {}, limpio = false} = {}) {
  const R = {efectos: BANCO.efectos[fijo.efectos] ? fijo.efectos : limpio ? 'limpio' : 'animado'}, Z = p => limpio ? LIMPIO[p] : null, jp = JAPON.test(texto), saca = (p, extra) => { const ks = Object.keys(BANCO[p]).filter(k => !((extra || {})[k] === 0)), w = ks.map(k => {
    let x = 1; const a = p !== 'look' && AFIN[R.look] && AFIN[R.look][p]; if (a) x *= a.includes(k) ? 3 : .55; x *= Math.pow(2.1, gusto(G, p, k)); x *= reciente(H, p, k); if (evita.some(e => lista(e[p]).includes(k))) x *= .15; if ((extra || {})[k] != null) x *= extra[k]; return Math.max(1e-4, x); });
    let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < ks.length; i++) { r -= w[i]; if (r <= 0) return ks[i]; } return ks[0]; };
  R.look = BANCO.look[fijo.look] ? fijo.look : saca('look', Object.assign({manga: .7}, jp ? {japones: 2.4} : {japones: .8}, calmado ? {cine: 1.6, minimal: 1.5, lujo: 1.3, oscuro: .5, viral: 0, neon: 0, manga: 0} : {}, limpio ? LIMPIO.look : {}));
  for (const p of PARTES) { if (R[p] || p === 'montajes') continue; R[p] = BANCO[p][fijo[p]] ? fijo[p] : saca(p, junta(p === 'apertura' && material.sinFinal ? Object.assign({resultado: 0}, calmado ? {golpe: 0} : {}) : calmado ? SERENO[p] : null, Z(p))); }
  if (limpio) { R.montajes = lista(fijo.montajes).filter(k => BANCO.montajes[k]); return R; } // pantalla completa siempre
  const ex = {pasos: material.clips >= 3 ? 1.1 : 0, comparar: material.antes ? 1.5 : 0, marco: material.fotos ? 1.2 : .5, mosaico: material.clips >= 3 ? .9 : 0}, m = new Set(lista(fijo.montajes).filter(k => BANCO.montajes[k])); for (let i = 0; i < 12 && m.size < 2; i++) m.add(saca('montajes', ex)); R.montajes = [...m];
  return R;
}
const dice = r => PARTES.filter(p => r[p]).map(p => `${NOMBRES[p]}: ${lista(r[p]).join(' y ')}`).join(' · ');
module.exports = {BANCO, PARTES, NOMBRES, AFIN, JAPON, limpia, historial, gustos, gusto, sabe, descansan, SERENO, LIMPIO, receta, dice, cuantas, azar, lista};

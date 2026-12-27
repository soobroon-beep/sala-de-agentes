/* Editor Pro · ESCENA: arma la página que HyperFrames filma cuadro por cuadro (HTML + animaciones con GSAP).
   Entra la línea de tiempo de InkBot; salen {html, tomas} — tomas es la lista de lo que ffmpeg debe cortar antes. */
'use strict';
const M = require('./montaje'), T = require('./letra'), {esc} = T;
const W = 1080, H = 1920, cl = (x, a, b) => Math.max(a, Math.min(b, x)), n = x => +(+x).toFixed(3);
const ORO = '#E8B64A', PAPEL = '#F6EBD6';

/* Cada look: letra de títulos, tinta, cómo se marca la palabra importante y qué máscara usa al cambiar de escena */
const LOOK = {
  viral: {tit: 'anton', sub: 'mont8', tinta: ORO, marca: 'caja', mancha: 'mosaico', borde: '#E8B64A'},
  cine: {tit: 'serif', sub: 'montl', tinta: '#EBCF9A', marca: 'color', mancha: 'humo', borde: '#0c0a08', suave: 1},
  japones: {tit: 'bebas', sub: 'mont8', tinta: '#C8102E', marca: 'pincel', mancha: 'tinta', borde: '#0d0b0b'},
  oscuro: {tit: 'anton', sub: 'mont8', tinta: '#FF2A2A', marca: 'color', mancha: 'mosaico', borde: '#FF2A2A'},
  minimal: {tit: 'montl', sub: 'montl', tinta: ORO, marca: 'raya', mancha: 'humo', borde: '#ffffff', suave: 1},
  neon: {tit: 'anton', sub: 'mont8', tinta: '#3BE3A6', marca: 'neon', mancha: 'humo', borde: '#3BE3A6'},
  manga: {tit: 'marker', sub: 'mont8', tinta: '#FFE14D', marca: 'color', mancha: 'brocha', borde: '#111111'},
  lujo: {tit: 'serif', sub: 'montl', tinta: '#F0C869', marca: 'color', mancha: 'humo', borde: '#E8B64A', suave: 1}
};

/* edición limpia: sin golpes, destellos, pulsos ni ruido, y con los colores reales del tatuaje */
const aseo = d => Object.assign({}, d, {impacts: [], beats: [], downs: [], heart: null, speedAt: null, grade: ['base', 'calido', 'suave'].includes(d.grade) ? d.grade : 'base', shots: d.shots.map(s => Object.assign({}, s, {flash: false, hit: false, punch: false})),
  sty: Object.assign({}, d.sty, {leaks: 0, scan: 0, halftone: false, bars: false, beatZoom: 0, beatFlash: 0, hanko: false, grain: .02, k: .6})});
function arma(d, dims) { // dims: {archivo: {w, h, dur}} tamaño real de cada archivo
  const limpio = (d.receta || {}).efectos === 'limpio'; if (limpio) d = aseo(d);
  const sty = d.sty || {}, L = LOOK[sty.key] || LOOK.viral, K = cl(sty.k || 1, .5, 1.5), exact = !!d.exact, r = M.rng((d.seed || 1) + 5), FPS = d.fps || 30, fin = d.T;
  const tit = T.F[(sty.hook || {}).font] ? sty.hook.font : L.tit, body = T.F[(sty.text || {}).font] ? sty.text.font : L.sub, acc = sty.accent && sty.accent !== '#ffffff' ? sty.accent : L.tinta;
  const B = M.bloques(d), OPS = [], CAPAS = [], TX = [], tomas = [], medios = [];
  const ft = (s, a, b, t, dur, ease) => OPS.push([s, a, Object.assign({}, b, {duration: n(Math.max(.01, dur)), ease: ease || 'power2.out'}), n(Math.max(0, t))]);
  const set = (s, v, t) => OPS.push([s, null, v, n(Math.max(0, t))]);
  const vive = (s, a, b) => { if (a > .001) set(s, {visibility: 'visible'}, a); if (b < fin - .001) set(s, {visibility: 'hidden'}, b); };
  const oculto = a => a > .001 ? 'visibility:hidden;' : '';
  let id = 0, idm = 0; const nid = p => p + (++id), mid = p => p + (++idm); // los archivos llevan su propia cuenta
  const dim = f => dims[f] || {w: 1080, h: 1920, dur: 0};
  const vista = f => { const x = dim(f); return x.w / x.h; };

  /* ── imagen en movimiento: mismo encuadre que calcula InkBot (centro + acercamiento) ── */
  function foto(s, a, b, box, extra) {
    if (s.cam) { const i0 = nid('cf'), zb = Math.min(s.zoomA || 1, s.zoomB || 1); camara('#' + i0, s.cam, a, b - a, box); return `<div id="${i0}" class="cam">${foto(Object.assign({}, s, {cam: '', zoomA: zb, zoomB: zb * 1.004}), a, b, box, extra)}</div>`; }
    const g = dim(s.file), i = mid('f'), f = `m/${i}.jpg`, bw = box.w, bh = box.h, base = Math.max(bw / g.w, bh / g.h), zmax = Math.max(s.zoomA || 1, s.zoomB || 1), dw = g.w * base, dh = g.h * base;
    tomas.push({tipo: 'foto', id: i, file: s.file, t: s.still, out: f, w: Math.min(2600, dw * zmax * 1.02), grade: d.grade, bn: bnDe(s)});
    const pos = z => { const w = dw * z, h = dh * z; return {x: n(cl(bw / 2 - cl(s.cx == null ? .5 : s.cx, .2, .8) * w, bw - w, 0)), y: n(cl(bh / 2 - cl(s.cy == null ? .5 : s.cy, .2, .8) * h, bh - h, 0)), scale: n(z)}; };
    ft('#' + i, pos(s.zoomA || 1), pos(s.zoomB || 1.06), a, b - a, 'sine.inOut');
    const p = pos(s.zoomA || 1); return `<img id="${i}" src="${f}" style="position:absolute;left:0;top:0;width:${n(dw)}px;height:${n(dh)}px;transform-origin:0 0;transform:translate(${p.x}px,${p.y}px) scale(${p.scale})${extra || ''}">`;
  }
  const bnDe = s => !!(d.colorPop && s.role !== 'reveal' && !s.teaser);
  /* ── video: la toma ya viene encuadrada al acercamiento menor; aquí solo se mueve la cámara ── */
  function video(s, a, b, box, o = {}) {
    const g = dim(s.file), i = mid('v'), z0 = s.zoomA || 1, z1 = s.zoomB || 1.05, zm = Math.min(z0, z1) * (o.z || 1), over = o.fijo ? 1 : Math.min(1.08, Math.max(1, zm)), pre = o.pre || 0, post = o.post || 0, D = b - a;
    let ss = Object.assign({}, s, {outDur: s.outDur || D}); const queda = (g.dur || s.dur || 99) - s.srcStart - .05;
    if (D > s.outDur + .05) { const vel = Math.min(s.speed || 1, Math.max(.5, queda / D)); ss = {srcStart: s.srcStart, speed: Math.min(1.25, vel), outDur: D}; } // la toma dura más de lo planeado: corre pareja
    const ow = Math.round(box.w * over), oh = Math.round(box.h * over), f = `m/${i}.mp4`;
    tomas.push({tipo: 'video', id: i, file: s.file, out: f, start: s.srcStart, D, pre, post, s: ss, z: Math.max(1, zm / over), cx: s.cx == null ? .5 : s.cx, cy: s.cy == null ? .5 : s.cy, ow, oh, track: o.fijo ? null : s.track, fps: FPS, grade: d.grade, bn: bnDe(s), stab: d.stab === 'si' || (d.stab !== 'no' && s.shaky), blur: o.blur || 0});
    const m = Math.min(z0, z1), st = o.quieto ? 1 : 1; if (s.cam && !o.fijo) camara('#c' + i, s.cam, a - pre, D + pre + post, box); else if (!o.quieto) ft('#c' + i, {scale: n(z0 / m * st)}, {scale: n(z1 / m * st)}, a - pre, D + pre + post, 'sine.inOut');
    return `<div id="c${i}" class="cam"><video id="${i}" muted playsinline src="${f}" data-start="${n(a - pre)}" data-duration="${n(D + pre + post)}" data-media-start="0" data-track-index="${1 + (idm % 40)}" style="left:${n((box.w - ow) / 2)}px;top:${n((box.h - oh) / 2)}px;width:${ow}px;height:${oh}px"></video></div>`;
  }
  const fondo = s => { const i = mid('b'), g = dim(s.file); tomas.push({tipo: 'foto', id: i, file: s.file, t: s.kind === 'video' ? cl(s.srcStart + (s.outDur || 1) * (s.speed || 1) * .5, 0, Math.max(0, (g.dur || 1) - .1)) : s.still, out: `m/${i}.jpg`, crop: true, ow: 270, oh: 480, z: 1.15, cx: .5, cy: .5, blur: 9, grade: d.grade, bn: bnDe(s)}); return `<img class="fondo" src="m/${i}.jpg">`; };
  const pieza = (s, a, b, box, o) => s.kind === 'video' ? video(s, a, b, box, o) : foto(s, a - ((o || {}).pre || 0), b + ((o || {}).post || 0), box);
  const TODO = {w: W, h: H};
  /* ── cámara: movimientos que pide Remi. Todo se mueve sobre una toma ya encuadrada, con margen para que nunca se vea la orilla ── */
  let lado = 1;
  function camara(sel, cam, a, D, box, fuerza = limpio ? .5 : 1) {
    const mx = box.w, my = box.h, z = v => ({scale: n(v)}); lado = -lado;
    if (cam === 'empujon') { const q = Math.min(.55, D * .4); ft(sel, z(1), z(1 + .09 * fuerza), a, q, 'expo.out'); ft(sel, z(1 + .09 * fuerza), z(1 + .125 * fuerza), a + q, D - q, 'none'); }
    else if (cam === 'acerca') ft(sel, z(1), z(1 + .15 * fuerza), a, D, 'power1.in');
    else if (cam === 'descubre') ft(sel, z(1 + .2 * fuerza), z(1), a, D, 'power2.out');
    else if (cam === 'panea') { const x = mx * .042 * fuerza * lado; ft(sel, {scale: 1.1, x: n(-x)}, {scale: 1.1, x: n(x)}, a, D, 'sine.inOut'); }
    else if (cam === 'sube') { const y = my * .042 * fuerza * lado; ft(sel, {scale: 1.1, y: n(y)}, {scale: 1.1, y: n(-y)}, a, D, 'sine.inOut'); }
    else if (cam === 'gira') ft(sel, {scale: 1.09, rotation: n(-1.5 * lado)}, {scale: 1.12, rotation: n(1.5 * lado)}, a, D, 'sine.inOut');
    else if (cam === 'mano') { const N = Math.max(2, Math.round(D / .42)), q = D / N; let p = {scale: 1.06, x: 0, y: 0, rotation: 0}; for (let k = 0; k < N; k++) { const h = {scale: n(1.06 + r() * .012), x: n((r() - .5) * 26), y: n((r() - .5) * 26), rotation: n((r() - .5) * .8)}; ft(sel, p, h, a + k * q, q, 'sine.inOut'); p = h; } }
    else if (cam === 'fija') ft(sel, z(1), z(1.012), a, D, 'none');
    else ft(sel, z(1), z(1 + .07 * fuerza), a, D, 'sine.inOut'); // lenta
  }

  /* ── bloques ── */
  B.forEach((b, i) => {
    const sel = '#s' + i, a = b.a - b.tout, z = b.b + b.post, s0 = b.S[0], o = {pre: b.tout, post: b.post}; let h = '';
    if (b.m === 'toma') {
      const ar = vista(s0.file);
      if (ar > 1.05 && !exact) { // toma horizontal: completa al centro sobre su propia versión difuminada (no se corta el tatuaje)
        const zz = 1.22, bw = W, bh = Math.round(Math.min(H * .62, W / ar * zz * 1.12)); h = fondo(s0) + `<div class="ventana" style="left:0;top:${Math.round((H - bh) / 2 - 40)}px;width:${bw}px;height:${bh}px">${pieza(s0, b.a, b.b, {w: bw, h: bh}, o)}</div>`;
      } else h = pieza(s0, b.a, b.b, TODO, o);
    } else if (b.m === 'duo') { // dos tomas a la vez: arriba la principal, abajo otra (o la misma, de cerca)
      const hh = H / 2 - 5, otra = b.S.find(s => s.file !== s0.file) || Object.assign({}, b.S[1] || s0, {srcStart: s0.srcStart, speed: s0.speed, ramp: null, zoomA: 1.9, zoomB: 2.05});
      h = fondo(s0) + `<div id="d${i}a" class="mitad" style="top:0">${pieza(Object.assign({}, s0, {zoomA: 1.02, zoomB: 1.08}), b.a, b.b, {w: W, h: hh}, o)}</div><div id="d${i}b" class="mitad" style="top:${H / 2 + 5}px">${pieza(otra, b.a, b.b, {w: W, h: hh}, o)}</div><div id="d${i}l" class="junta" style="background:${acc}"></div>`;
      ft(`#d${i}a`, {xPercent: -100}, {xPercent: 0}, b.a - b.tout, .55, 'expo.out'); ft(`#d${i}b`, {xPercent: 100}, {xPercent: 0}, b.a - b.tout + .08, .55, 'expo.out'); ft(`#d${i}l`, {scaleX: 0}, {scaleX: 1}, b.a + .25, .5, 'expo.out');
    } else if (b.m === 'lupa') { // la toma de fondo baja su luz y una lupa agranda el punto del que se habla
      const R = 660, y = 460, det = Object.assign({}, s0, {zoomA: 2.3, zoomB: 2.55}), l0 = b.a + b.tin + .15, l1 = b.b - .28;
      h = pieza(s0, b.a, b.b, TODO, o) + `<div id="pn${i}" class="penumbra"></div><div id="l${i}" class="lupa" style="left:${(W - R) / 2}px;top:${y}px;width:${R}px;height:${R}px;border-color:${acc}">${pieza(det, b.a, b.b, {w: R, h: R}, Object.assign({}, o, {fijo: true}))}</div><svg id="o${i}" class="aro" style="left:${(W - R) / 2 - 40}px;top:${y - 40}px" width="${R + 80}" height="${R + 80}" viewBox="0 0 740 740"><path d="M372 20C190 14 30 150 22 366c-8 214 146 352 344 354 206 2 350-150 352-346C720 170 566 16 330 34" pathLength="1" fill="none" stroke="${acc === '#C8102E' ? PAPEL : '#fff'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`;
      ft(`#pn${i}`, {opacity: 0}, {opacity: .52}, l0, .4); ft(`#l${i}`, {scale: 0, rotation: -8}, {scale: 1, rotation: 0}, l0, .55, 'back.out(1.5)'); ft(`#o${i} path`, {strokeDashoffset: 1}, {strokeDashoffset: 0}, l0 + .3, .7, 'power2.inOut');
      ft(`#l${i}`, {scale: 1}, {scale: 0}, l1, .26, 'back.in(1.4)'); ft(`#pn${i}`, {opacity: .52}, {opacity: 0}, l1, .28); ft(`#o${i}`, {opacity: 1}, {opacity: 0}, l1, .14);
    } else if (b.m === 'marco') { // foto impresa sobre su fondo difuminado; si hay más tomas, se van encimando
      const mw = 850, mh = 1130; h = fondo(s0) + '<div class="penumbra" style="opacity:.25"></div>';
      b.S.slice(0, 3).forEach((s, q) => { const t0 = q ? s.outStart - .12 : b.a - b.tout, giro = [-2.6, 2.2, -1.2][q], ix = `k${i}x${q}`; h += `<div id="${ix}" class="impresa" style="left:${(W - mw - 52) / 2 + (q - .5) * 10}px;top:${322 + q * 14}px;${oculto(t0)}"><div class="mitad" style="position:relative;width:${mw}px;height:${mh}px">${pieza(s, q ? s.outStart - .12 : b.a, b.b, {w: mw, h: mh}, {pre: q ? 0 : b.tout, post: b.post})}</div></div>`;
        if (t0 > .001) { set('#' + ix, {visibility: 'visible'}, t0); set('#' + ix, {visibility: 'hidden'}, z + .02); } ft('#' + ix, {y: -340, rotation: giro * 4, scale: 1.22, opacity: 0}, {y: 0, rotation: giro, scale: 1, opacity: 1}, t0, .5, 'power3.out'); ft('#' + ix, {rotation: giro}, {rotation: giro * .35}, t0 + .5, Math.max(.3, b.b + b.post - t0 - .5), 'none'); });
    } else if (b.m === 'triptico') { // tres tiras verticales del mismo trabajo, en momentos distintos
      const g = 8, bw = Math.floor((W - g * 2) / 3), otras = b.S.filter(s => s.kind === 'video'), T3 = [0, 1, 2].map(q => { const s = otras[q % otras.length] || s0, g0 = dim(s.file); return Object.assign({}, s, {cam: '', ramp: null, zoomA: 1.06 + q * .12, zoomB: 1.16 + q * .12, cx: [.34, .5, .66][q], srcStart: cl((s.srcStart || 0) + (otras.length > q ? 0 : q * .9), 0, Math.max(0, (g0.dur || 9) - (b.b - b.a) - .3)), speed: Math.min(1.2, s.speed || 1)}); });
      h = fondo(s0) + '<div class="penumbra" style="opacity:.4"></div>'; T3.forEach((s, q) => { const ix = `v${i}x${q}`, t0 = b.a - b.tout + q * .12; h += `<div id="${ix}" class="mitad" style="left:${q * (bw + g)}px;top:0;width:${bw}px;height:${H}px;${oculto(t0)}">${pieza(s, b.a, b.b, {w: bw, h: H}, o)}</div>`; if (t0 > .001) { set('#' + ix, {visibility: 'visible'}, t0); set('#' + ix, {visibility: 'hidden'}, z + .02); } ft('#' + ix, {yPercent: q % 2 ? -100 : 100}, {yPercent: 0}, t0, .55, 'expo.out'); });
    } else if (b.m === 'ventana') { // ventana panorámica con aire
      const wh = 760, wt = 440; h = fondo(s0) + `<div class="penumbra" style="opacity:.45"></div><div id="w${i}v" class="ventana" style="left:0;top:${wt}px;width:${W}px;height:${wh}px">${b.S.map(s => { const t0 = s === s0 ? b.a : s.outStart, ix = `w${i}x${Math.round(t0 * 10)}`; if (s !== s0) { set('#' + ix, {visibility: 'visible'}, t0); set('#' + ix, {visibility: 'hidden'}, z + .02); } return `<div id="${ix}" class="cam" style="${s === s0 ? '' : 'visibility:hidden'}">${pieza(s, t0, s === b.S[b.S.length - 1] ? b.b : s.outEnd, {w: W, h: wh}, {pre: s === s0 ? b.tout : 0, post: s === b.S[b.S.length - 1] ? b.post : 0})}</div>`; }).join('')}</div><div id="w${i}a" class="filo" style="top:${wt - 26}px;background:${acc}"></div><div id="w${i}b" class="filo" style="top:${wt + wh + 22}px;background:${acc}"></div>`;
      ft(`#w${i}v`, {clipPath: 'inset(50% 0% 50% 0%)'}, {clipPath: 'inset(0% 0% 0% 0%)'}, b.a - b.tout + .05, .6, 'expo.inOut'); ft(`#w${i}a`, {scaleX: 0}, {scaleX: 1}, b.a + .25, .6, 'expo.out'); ft(`#w${i}b`, {scaleX: 0}, {scaleX: 1}, b.a + .35, .6, 'expo.out');
    } else if (b.m === 'comparar') { // antes y ahora: la línea se mueve y descubre el resultado
      const an = M.antesDe(d, s0), A0 = Object.assign({}, an, {role: 'reveal', cam: '', ramp: null, zoomA: 1.04, zoomB: 1.08, speed: .8}), t0 = b.a + Math.max(.45, b.tin), D = Math.min(1.5, (b.b - b.a) * .45);
      h = pieza(Object.assign({}, s0, {zoomA: 1.02, zoomB: 1.07}), b.a, b.b, TODO, o) + `<div id="n${i}a" class="cam">${pieza(A0, b.a, b.b, TODO, o)}</div><div id="n${i}l" class="hilo"></div><span id="n${i}t" class="et" style="left:44px;background:rgba(0,0,0,.72)">ANTES</span><span id="n${i}u" class="et" style="right:44px;background:${acc};color:${acc === '#C8102E' ? '#fff' : '#111'}">AHORA</span>`;
      ft(`#n${i}a`, {clipPath: 'inset(0% 0% 0% 0%)'}, {clipPath: 'inset(0% 50% 0% 0%)'}, t0, D * .55, 'expo.inOut'); ft(`#n${i}l`, {x: W}, {x: W / 2}, t0, D * .55, 'expo.inOut'); ft(`#n${i}a`, {clipPath: 'inset(0% 50% 0% 0%)'}, {clipPath: 'inset(0% 100% 0% 0%)'}, t0 + D * .55 + .5, D * .55, 'expo.inOut'); ft(`#n${i}l`, {x: W / 2}, {x: -20}, t0 + D * .55 + .5, D * .55, 'expo.inOut');
      ft(`#n${i}u`, {opacity: 0}, {opacity: 1}, t0 + D * .3, .25); ft(`#n${i}t`, {opacity: 1}, {opacity: 0}, t0 + D * .55 + .6, .25);
    } else if (b.m === 'mosaico') { // cuatro detalles que van llenando la cuadrícula
      const g = 10, bw = (W - g) / 2, bh = (H - g) / 2, D4 = M.detallesDe(d, b), cada = Math.min(.32, (b.b - b.a) * .4 / 4); h = fondo(s0) + '<div class="penumbra" style="opacity:.4"></div>';
      D4.forEach((s, q) => { const ix = `h${i}x${q}`, t0 = b.a - b.tout + [0, 3, 1, 2][q] * cada; h += `<div id="${ix}" class="mitad" style="left:${(q % 2) * (bw + g)}px;top:${Math.floor(q / 2) * (bh + g)}px;width:${bw}px;height:${bh}px;${oculto(t0)}">${pieza(Object.assign({}, s, {cam: '', ramp: null, zoomA: 1.25 + (q % 2) * .25, zoomB: 1.38 + (q % 2) * .25, speed: Math.min(1.2, s.speed || 1)}), b.a, b.b, {w: bw, h: bh}, o)}</div>`; if (t0 > .001) { set('#' + ix, {visibility: 'visible'}, t0); set('#' + ix, {visibility: 'hidden'}, z + .02); } ft('#' + ix, {scale: .4, opacity: 0}, {scale: 1, opacity: 1}, t0, .42, 'back.out(1.4)'); });
    } else if (b.m === 'pasos') { // resumen: una franja por etapa
      h = fondo(s0) + '<div class="penumbra" style="opacity:.35"></div>'; const P = M.pasosDe(d, b.b), g = 10, bh = Math.floor((H - g * (P.length - 1)) / P.length), cada = Math.min(.42, (b.b - b.a) * .5 / P.length);
      P.forEach((p, q) => { const t0 = b.a - b.tout + q * cada, y = q * (bh + g), ix = `q${i}x${q}`; const s = Object.assign({}, p.s, {zoomA: 1.12, zoomB: 1.2, ramp: null, speed: Math.min(1.4, p.s.speed || 1)});
        h += `<div id="${ix}" class="mitad" style="top:${y}px;height:${bh}px;${oculto(t0)}">${pieza(s, b.a, b.b, {w: W, h: bh}, o)}<div class="velo"></div>${p.nombre ? `<span class="paso" id="${ix}n" style="${T.css(tit)}color:#fff${q ? '' : ';top:130px'}">${esc(p.nombre)}</span>` : ''}</div>`;
        if (t0 > .001) { set('#' + ix, {visibility: 'visible'}, t0); set('#' + ix, {visibility: 'hidden'}, z + .02); } ft('#' + ix, {xPercent: q % 2 ? 100 : -100}, {xPercent: 0}, t0, .45, 'expo.out'); if (p.nombre) ft(`#${ix}n`, {x: q % 2 ? 160 : -160, opacity: 0}, {x: 0, opacity: 1}, t0 + .12, .5, 'expo.out'); });
    }
    if (d.zoomDetail && b.role === 'reveal' && b.m === 'toma' && d.zoomDetail.a >= b.a && d.zoomDetail.a < b.b - 1) { const q = Math.min(b.b, d.zoomDetail.b); ft(`#m${i}`, {scale: 1}, {scale: 1.2}, d.zoomDetail.a, (q - d.zoomDetail.a) * .4, 'power2.inOut'); ft(`#m${i}`, {scale: 1.2}, {scale: 1}, q - .5, .5, 'power2.inOut'); }
    const orilla = ['ink', 'pixel', 'brush'].includes(b.tr) && !exact ? `<div id="r${i}" class="sh" style="z-index:${i * 2 + 1};${oculto(a)}background:${b.tr === 'brush' ? acc : L.borde}"></div>` : '';
    CAPAS.push(`${orilla}<div id="s${i}" class="sh" style="z-index:${i * 2 + 2};${oculto(a)}"><div id="m${i}" class="cam">${h}</div></div>`);
    vive(sel, a, Math.min(fin, z + .02)); if (orilla) vive('#r' + i, a, b.a + b.tin + .05);
    if (i) cambio(b, B[i - 1], i);
    if ((b.flash || b.tr === 'flash') && !exact && !['ink', 'leak', 'blurdis'].includes(b.tr)) TX.push(luz(b.a, b.flash ? .75 : .6, .38));
  });

  /* ── cambios de escena: B entra sobre A, las dos en movimiento ── */
  function cambio(b, p, i) {
    const A = '#s' + (i - 1), N = '#s' + i, t0 = b.a - b.tout, D = b.tout + b.tin, c = b.a, tr = b.tr, sale = Math.max(.12, b.tin);
    if (!tr || tr === 'flash') return;
    if (tr === 'punch') return ft(N, {scale: 1.07}, {scale: 1}, c, .28, 'power3.out'); // salto dentro del mismo clip: golpecito de acercamiento
    const mancha = (nombre, s, t, dur) => { set(s, {webkitMaskImage: `url(r/${nombre}.webp)`, webkitMaskSize: '100% 2000%', webkitMaskPosition: '0% 0%'}, t0 - .002); ft(s, {webkitMaskPosition: '0% 0%'}, {webkitMaskPosition: '0% 100%'}, t, dur, 'steps(19)'); set(s, {webkitMaskImage: 'none'}, t + dur + .001); };
    if (tr === 'ink' || tr === 'pixel') { const m = L.mancha === 'tinta' || tr === 'ink' ? (r() < .5 ? 'tinta1' : 'tinta2') : 'mosaico'; mancha(m, '#r' + i, t0, D * .82); mancha(m, N, t0 + D * .1, D * .9); ft(N, {scale: 1.1}, {scale: 1}, t0, D + .35, 'power2.out'); }
    else if (tr === 'brush') { mancha('brocha', '#r' + i, t0, D * .86); mancha('brocha', N, t0 + D * .14, D * .86); ft(N, {scale: 1.08}, {scale: 1}, t0, D + .3, 'power2.out'); }
    else if (tr === 'blinds') { mancha('persiana', N, t0, D); ft(N, {scale: 1.12}, {scale: 1}, t0, D + .25, 'power2.out'); }
    else if (tr === 'panel') { const q = nid('pl'); TX.push(`<div id="${q}" class="sh" style="visibility:hidden;background:${acc}"></div>`); set('#' + q, {visibility: 'visible'}, t0); ft('#' + q, {xPercent: -101}, {xPercent: 0}, t0, D * .48, 'power3.in'); ft('#' + q, {xPercent: 0}, {xPercent: 101}, t0 + D * .52, D * .48, 'power3.out'); set('#' + q, {visibility: 'hidden'}, t0 + D); set(N, {opacity: 0}, t0 - .001); set(N, {opacity: 1}, t0 + D * .5); }
    else if (tr === 'dissolve') { if (limpio) ft(N, {opacity: 0}, {opacity: 1}, t0, D, 'sine.inOut'); else if (L.mancha === 'brocha') mancha('brocha', N, t0, D); else if (sty.key !== 'minimal') { mancha('humo', N, t0, D); ft(N, {scale: 1.05}, {scale: 1}, t0, D + .3); } else { ft(N, {opacity: 0}, {opacity: 1}, t0, D, 'sine.inOut'); ft(N, {scale: 1.05}, {scale: 1}, t0, D + .3); } }
    else if (tr === 'blurdis' || tr === 'leak') { mancha('humo', N, t0, D); ft(N, {filter: 'blur(16px)'}, {filter: 'blur(0px)'}, t0, D * .9); set(N, {filter: 'none'}, t0 + D * .9 + .01); if (tr === 'leak') TX.push(fuga(t0, D + .5)); }
    else if (tr === 'zoom') { ft(A, {scale: 1, filter: 'blur(0px)'}, {scale: 1.7, filter: 'blur(12px)'}, t0, D, 'power2.in'); ft(N, {opacity: 0, scale: .72}, {opacity: 1, scale: 1}, c - .04, sale + .12, 'expo.out'); }
    else if (tr === 'whip' || tr === 'slideL' || tr === 'stretch') { const e = tr === 'slideL' ? 'expo.out' : 'power3.inOut'; ft(A, {xPercent: 0}, {xPercent: tr === 'slideL' ? -34 : -100}, t0, D, e); ft(N, {xPercent: 100}, {xPercent: 0}, t0, D, e); set(A, {filter: 'url(#mov)'}, t0 + .01); set(N, {filter: 'url(#mov)'}, t0 + .01); ft('#movb', {attr: {stdDeviation: '46 0'}}, {attr: {stdDeviation: '0 0'}}, t0, D, 'power2.in'); set(N, {filter: 'none'}, t0 + D + .01); }
    else if (tr === 'slideU') { ft(A, {yPercent: 0}, {yPercent: -30}, t0, D, 'expo.out'); ft(N, {yPercent: 100}, {yPercent: 0}, t0, D, 'expo.out'); }
    else if (tr === 'spin') { ft(A, {rotation: 0, scale: 1, filter: 'blur(0px)'}, {rotation: -24, scale: 1.7, filter: 'blur(10px)'}, t0, Math.max(.1, b.tout) + .06, 'power2.in'); ft(N, {opacity: 0}, {opacity: 1}, c - .03, .05, 'none'); ft(N, {rotation: 20, scale: 1.6}, {rotation: 0, scale: 1}, c - .03, sale + .2, 'expo.out'); }
    else if (tr === 'iris') { ft(N, {clipPath: 'circle(0% at 50% 47%)'}, {clipPath: 'circle(76% at 50% 47%)'}, t0, D, 'power2.inOut'); set(N, {clipPath: 'none'}, t0 + D + .01); }
    else if (tr === 'shake') { ft(N, {scale: 1.16, x: -26, rotation: -1.6}, {scale: 1.1, x: 20, rotation: 1.2}, c, .09, 'none'); ft(N, {x: 20, rotation: 1.2, scale: 1.1}, {x: -10, rotation: -.5, scale: 1.05}, c + .09, .09, 'none'); ft(N, {x: -10, rotation: -.5, scale: 1.05}, {x: 0, rotation: 0, scale: 1}, c + .18, .16); }
    else if (tr === 'glitch') { falla(N, c, .24); }
    else if (tr === 'rewind') rebobina(c, b.tin, p);
  }
  function luz(t, a, dur) { const i = nid('w'); ft('#' + i, {opacity: a}, {opacity: 0}, t, dur, 'power2.out'); set('#' + i, {visibility: 'visible'}, t); set('#' + i, {visibility: 'hidden'}, t + dur); return `<div id="${i}" class="sh" style="visibility:hidden;background:#FFF6E6"></div>`; }
  function fuga(t, dur) { const i = nid('g'); set('#' + i, {visibility: 'visible'}, t); ft('#' + i, {xPercent: -70, opacity: 0}, {xPercent: 0, opacity: .85}, t, dur * .45, 'sine.out'); ft('#' + i, {xPercent: 0, opacity: .85}, {xPercent: 60, opacity: 0}, t + dur * .45, dur * .55, 'sine.in'); set('#' + i, {visibility: 'hidden'}, t + dur); return `<div id="${i}" class="fuga" style="visibility:hidden"></div>`; }
  function falla(s, t, dur) { const P = [[-34, 'inset(12% 0 61% 0)'], [28, 'inset(54% 0 9% 0)'], [-16, 'inset(0 0 34% 0)'], [10, 'inset(20% 0 0 0)']], q = dur / 4; set(s, {filter: 'url(#rgb)'}, t); P.forEach((x, i) => set(s, {x: x[0], clipPath: x[1]}, t + i * q)); set(s, {x: 0, clipPath: 'none', filter: 'none'}, t + dur); }
  /* rebobinar de verdad: pasan hacia atrás cuadros del proceso, con líneas de cinta */
  function rebobina(c, dur, p) {
    const F = d.shots.filter(s => !s.teaser && s.outStart >= c - .01 && s.role !== 'reveal'), nn = Math.min(6, F.length); if (!nn) return; const i = nid('z'), q = dur / nn; let h = '';
    for (let k = 0; k < nn; k++) { const s = F[Math.round((nn - 1 - k) / Math.max(1, nn - 1) * (F.length - 1))], j = mid('y'), g = dim(s.file); tomas.push({tipo: 'foto', id: j, file: s.file, t: s.kind === 'video' ? cl(s.srcStart + .4, 0, Math.max(0, (g.dur || 1) - .1)) : s.still, out: `m/${j}.jpg`, crop: true, ow: 540, oh: 960, z: 1.05, cx: .5, cy: .5, grade: d.grade, bn: bnDe(s)}); h += `<img id="${j}" src="m/${j}.jpg" class="sh" style="width:100%;height:100%;visibility:hidden">`; set('#' + j, {visibility: 'visible'}, c + k * q); ft('#' + j, {yPercent: -9, scale: 1.16}, {yPercent: 6, scale: 1.16}, c + k * q, q, 'none'); set('#' + j, {visibility: 'hidden'}, c + (k + 1) * q); }
    TX.push(`<div id="${i}" class="sh" style="visibility:hidden;overflow:hidden">${h}<div class="cinta" id="${i}c"></div><svg class="sh" style="left:430px;top:850px;width:220px;height:140px" viewBox="0 0 220 140"><path d="M104 10v120L6 70zM212 10v120L114 70z" fill="#fff" opacity=".92"/></svg></div>`); set('#' + i, {visibility: 'visible'}, c); ft(`#${i}c`, {backgroundPositionY: '0px'}, {backgroundPositionY: '900px'}, c, dur, 'none'); set('#' + i, {visibility: 'hidden'}, c + dur);
  }

  /* ── golpes de cámara y pulso de la música ── */
  if (!exact) {
    if ((d.receta || {}).apertura === 'golpe') TX.push(luz(.05, .4, .3));
    ((d.receta || {}).apertura === 'golpe' ? [{t: .03, a: .8}].concat(d.impacts || []) : d.impacts || []).forEach(m => { const k = (m.a || 1) * Math.min(1.1, K), P = [[1, 26, -18, .7], [.62, -20, 14, -.5], [.36, 12, -9, .3], [.18, -6, 4, -.1], [0, 0, 0, 0]]; P.forEach((x, i) => { const q = P[i - 1] || [0, 0, 0, 0], v = y => ({scale: n(1 + .06 * y[0] * k), x: n(y[1] * k), y: n(y[2] * k), rotation: n(y[3] * k)}); ft('#golpe', v(q), v(x), m.t + i * .07, .07, 'none'); }); });
    const bz = (sty.beatZoom || 0) * K, R = d.reveal || 0; if (bz > 0) { let u = -1; (d.beats || []).filter(t => t < R || t > R + 1.2).forEach(t => { if (t - u < .3) return; u = t; ft('#pulso', {scale: n(1 + bz)}, {scale: 1}, t, .28, 'power2.out'); }); }
    if (d.heart) d.heart.forEach(t => ft('#pulso', {scale: 1.07}, {scale: 1}, t, .26, 'power2.out'));
    if (sty.beatFlash) { let u = -9; (d.downs || []).forEach(t => { if (t - u < 1.9) return; u = t; TX.push(luz(t, sty.beatFlash * K, .16)); }); }
  }
  const txt = require('./textos').textos({limpio, d, L, rec: d.receta || {}, tit, body, acc, r, K, sty, exact, fin, ft, set, vive, oculto, nid, n, dim, tomas, foto, B, falla, W, H, ORO, PAPEL});

  /* ── ambiente ── */
  const AMB = []; const bur = (t, dur) => AMB.push(fuga(t, dur));
  if (!exact) {
    const R = d.reveal || 0; if (R > 0 && !limpio) { const i = nid('x'); set('#' + i, {visibility: 'visible'}, R + .3); ft('#' + i, {xPercent: -160}, {xPercent: 260}, R + .3, 1.15, 'power1.inOut'); set('#' + i, {visibility: 'hidden'}, R + 1.5); AMB.push(`<div id="${i}" class="brillo" style="visibility:hidden"></div>`); }
    if (sty.leaks) { bur(.1, 3.2); if (R > 6) bur(R - .1, 3.4); for (let t = 9; t < fin - 6; t += 11 + r() * 5) if (Math.abs(t - R) > 5) bur(t, 4); }
    if (d.rays && R) { const i = nid('ry'); AMB.push(`<div id="${i}" class="rayos" style="visibility:hidden"></div>`); set('#' + i, {visibility: 'visible'}, R); ft('#' + i, {opacity: 0, rotation: 0}, {opacity: .5, rotation: 12}, R, 1, 'none'); ft('#' + i, {opacity: .5, rotation: 12}, {opacity: 0, rotation: 44}, R + 1, 3, 'none'); set('#' + i, {visibility: 'hidden'}, R + 4.05); }
    if (d.particles) AMB.push(particulas());
    if (d.speedAt) { let u = -9; d.speedAt.forEach(t => { if (t - u < 1.2) return; u = t; AMB.push(lineas(t)); }); }
  }
  function lineas(t) { const i = nid('ln'); let p = ''; for (let k = 0; k < 46; k++) { const g = k / 46 * 6.283 + r() * .1, R0 = 560 + r() * 260, w = .008 + r() * .018, c = (a, R) => `${n(W / 2 + Math.cos(a) * R)} ${n(H * .47 + Math.sin(a) * R * 1.35)}`; p += `M${c(g, R0)}L${c(g - w, 1500)}L${c(g + w, 1500)}Z`; } set('#' + i, {visibility: 'visible'}, t); ft('#' + i, {opacity: .85, scale: 1.25}, {opacity: 0, scale: 1}, t, .45, 'power1.in'); set('#' + i, {visibility: 'hidden'}, t + .46); return `<svg id="${i}" class="sh" style="visibility:hidden" viewBox="0 0 ${W} ${H}"><path d="${p}" fill="#fff"/></svg>`; }
  function particulas() {
    const sak = d.particles === 'sakura', oro = d.particles === 'oro', N = sak ? 16 : 26; let h = '';
    for (let k = 0; k < N; k++) { const i = nid('pt'), z = .5 + r(), x = r() * W, vueltas = Math.max(1, Math.round(fin / ((sak ? 8 : 5) + r() * 4))), dur = fin / vueltas, s = Math.round((sak ? 34 : oro ? 9 : 7) * z);
      h += sak ? `<svg id="${i}" style="position:absolute;left:0;top:0;width:${s}px;height:${s}px;opacity:.9" viewBox="0 0 40 40"><path d="M20 2c9 8 15 17 11 27-2 6-7 8-11 9-4-1-9-3-11-9C5 19 11 10 20 2z" fill="#F7B9C6"/><path d="M20 8v26" stroke="#E58BA0" stroke-width="1.4"/></svg>` : `<i id="${i}" style="position:absolute;left:0;top:0;width:${s}px;height:${s}px;border-radius:50%;background:${oro ? '#F4D583' : '#FF8A3C'};box-shadow:0 0 ${s * 2}px ${oro ? '#E8B64A' : '#FF5A1F'}"></i>`;
      const fase = r(), y0 = sak ? -80 : H + 40; // cada una va en su propio momento: nunca en fila
      for (let v = 0; (v - fase) * dur < fin - .05; v++) { const a = Math.max(0, (v - fase) * dur), b = Math.min(fin, (v + 1 - fase) * dur), p0 = v ? 0 : fase, p1 = (b - (v - fase) * dur) / dur, y1 = sak ? H + 80 : H * (.1 + r() * .5), x1 = x + (r() - .3) * 380, g0 = r() * 360, g1 = 360 + r() * 500, en = p => ({x: n(x + (x1 - x) * p), y: n(y0 + (y1 - y0) * p), rotation: n(g0 + (g1 - g0) * p), opacity: n(sak ? .85 : 1 - p)}); if (b - a > .05) ft('#' + i, en(p0), en(p1), a, b - a, 'none'); } }
    return `<div class="sh">${h}</div>`;
  }
  // el final se funde con el primer cuadro: el reel se repite sin que se note
  let lazo = ''; if (d.loop && fin > 6 && !exact) { const s = d.shots[0], g = dim(s.file); tomas.push({tipo: 'foto', id: 'lazo', file: s.file, t: s.kind === 'video' ? cl(s.srcStart, 0, Math.max(0, g.dur - .1)) : s.still, out: 'm/lazo.jpg', crop: true, ow: W, oh: H, z: Math.max(1, s.zoomA || 1), cx: s.cx == null ? .5 : s.cx, cy: s.cy == null ? .5 : s.cy, grade: d.grade, bn: bnDe(s)}); lazo = '<img id="lazo" class="sh" style="width:100%;height:100%;opacity:0" src="m/lazo.jpg">'; ft('#lazo', {opacity: 0}, {opacity: 1}, fin - .36, .36, 'sine.inOut'); }
  let telon = ''; if (!exact && (d.overlays || []).some(o => o.type === 'end')) telon = fondo(d.shots[d.shots.length - 1]) + '<div class="penumbra" style="opacity:.58"></div>';
  const gr = Math.min(.13, (sty.grain || .05) * 1.05), NG = Math.ceil(fin / .1); if (!exact) OPS.push(['#grano', {backgroundPosition: '0px 0px'}, {backgroundPosition: `${NG * 137}px ${NG * 91}px`, duration: n(NG * .1), ease: `steps(${NG})`}, 0]);
  const bars = sty.bars && !exact ? '<div id="b1" class="barra" style="top:0"></div><div id="b2" class="barra" style="bottom:0"></div>' : ''; if (bars) { ft('#b1', {yPercent: -100}, {yPercent: 0}, 0, .7, 'power3.out'); ft('#b2', {yPercent: 100}, {yPercent: 0}, 0, .7, 'power3.out'); }
  const fuentes = Object.entries(T.F).map(([k, f]) => `@font-face{font-family:'${f.fam}';font-weight:${f.peso};src:url(r/${k}.woff2) format('woff2')}`).join('') + "@font-face{font-family:'Sello';src:url(r/sello.woff2) format('woff2')}";
  OPS.sort((a, b) => a[3] - b[3]);
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reel</title><script src="r/gsap.min.js"></script><style>${fuentes}
*{box-sizing:border-box;margin:0;padding:0}html,body{width:${W}px;height:${H}px;background:#050505;overflow:hidden}#cuadro,#golpe,#pulso,#textos{isolation:isolate}#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#050505;color:#fff}
.sh,.cam,.penumbra{position:absolute;left:0;top:0;width:100%;height:100%}.sh{overflow:hidden}svg.sh{overflow:visible}.sh img.sh,.fondo{object-fit:cover}.cam{transform-origin:50% 50%}.cam>video{position:absolute;display:block;object-fit:fill}
.fondo{position:absolute;left:-4%;top:-4%;width:108%;height:108%}.ventana{position:absolute;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.55)}.mitad{position:absolute;left:0;width:${W}px;height:${H / 2 - 5}px;overflow:hidden}.junta{position:absolute;left:0;top:${H / 2 - 5}px;width:100%;height:10px;transform-origin:0 50%}
.penumbra{background:#050404;opacity:0}.filo{position:absolute;left:0;width:100%;height:4px;transform-origin:0 50%}.hilo{position:absolute;left:-5px;top:0;width:10px;height:100%;background:#fff;box-shadow:0 0 30px rgba(0,0,0,.6)}.et{position:absolute;top:1400px;padding:12px 28px;font:400 56px/1.1 Anton}.lupa{position:absolute;border-radius:50%;overflow:hidden;border:9px solid;box-shadow:0 30px 100px rgba(0,0,0,.65)}.aro{position:absolute;overflow:visible}.impresa{position:absolute;padding:26px 26px 92px;background:#F7F2E8;box-shadow:0 40px 110px rgba(0,0,0,.6),0 4px 14px rgba(0,0,0,.4)}
.velo{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,0) 62%)}.paso{position:absolute;left:56px;top:34px;font-size:104px;line-height:1;text-shadow:0 6px 30px rgba(0,0,0,.6)}
.fuga{position:absolute;left:-20%;top:-10%;width:140%;height:120%;mix-blend-mode:screen;background:radial-gradient(42% 60% at 30% 40%,rgba(255,150,60,.55),rgba(255,90,40,.16) 55%,transparent 75%),radial-gradient(26% 80% at 62% 60%,rgba(255,214,150,.42),transparent 70%)}
.brillo{position:absolute;left:0;top:-20%;width:340px;height:140%;transform:rotate(16deg);mix-blend-mode:screen;background:linear-gradient(90deg,transparent,rgba(255,244,220,.5),transparent)}.rayos{position:absolute;left:${W / 2 - 1500}px;top:${H * .45 - 1500}px;width:3000px;height:3000px;mix-blend-mode:screen;background:repeating-conic-gradient(rgba(255,226,160,.34) 0deg 5deg,transparent 9deg 17deg);-webkit-mask-image:radial-gradient(circle,transparent 12%,#000 26%,transparent 52%)}
.cinta{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.55) 0 3px,transparent 3px 58px,rgba(120,200,255,.35) 58px 62px,transparent 62px 170px),repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 2px,transparent 2px 6px)}
#vin{position:absolute;inset:0;background:radial-gradient(78% 62% at 50% 46%,transparent 55%,rgba(0,0,0,${limpio ? .18 : .42}) 100%),linear-gradient(0deg,rgba(0,0,0,${limpio ? .22 : .34}),transparent 38%)}#grano{position:absolute;inset:0;background:url(r/grano.png);opacity:${n(gr)}}.barra{position:absolute;left:0;width:100%;height:170px;background:#000}#tinte{position:absolute;inset:0}
.trama{position:absolute;inset:0;mix-blend-mode:multiply;opacity:.2;background:radial-gradient(circle,#000 28%,transparent 30%) 0 0/13px 13px}.vhs{position:absolute;inset:0;opacity:${n((sty.scan || 0) * .8)};background:repeating-linear-gradient(0deg,rgba(0,0,0,.6) 0 2px,transparent 2px 5px)}
${txt.css}</style></head><body><div id="root" data-composition-id="root" data-width="${W}" data-height="${H}" data-start="0" data-duration="${n(fin)}">
<svg width="0" height="0" style="position:absolute"><defs><filter id="mov" x="-20%" y="0" width="140%" height="100%"><feGaussianBlur id="movb" stdDeviation="0 0"/></filter><filter id="rgb" x="-5%" y="0" width="110%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="R"/><feOffset in="R" dx="-16" result="R1"/><feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="C"/><feOffset in="C" dx="16" result="C1"/><feBlend in="R1" in2="C1" mode="screen"/></filter></defs></svg>
${telon}<div id="cuadro" class="cam"><div id="golpe" class="cam" style="overflow:hidden"><div id="pulso" class="cam">${CAPAS.join('\n')}</div></div></div>
${exact ? '' : `<div id="vin"></div>${sty.halftone ? '<div class="trama"></div>' : ''}${sty.scan ? '<div class="vhs"></div>' : ''}`}${AMB.join('')}${TX.join('')}${txt.bajo}${exact ? '' : '<div id="grano"></div>'}${bars}
<div id="textos" class="sh">${txt.html}</div>${lazo}${d.audio ? `<audio id="audio" src="m/audio.wav" data-start="0" data-duration="${n(fin)}" data-volume="1" data-track-index="60"></audio>` : ''}</div>
<script>(function(){var tl=gsap.timeline({paused:true}),O=${JSON.stringify(OPS).replace(/</g, '\\u003c')};var V={};O.forEach(function(o){if(o[1]){var k,f={},n=0;if(o[0]!=='#pulso')for(k in o[1])if(!V[o[0]+k]){f[k]=o[1][k];n=1}if(n)gsap.set(o[0],f);for(k in o[1])V[o[0]+k]=1;o[2].immediateRender=false;tl.fromTo(o[0],o[1],o[2],o[3])}else {tl.set(o[0],o[2],o[3]);for(var q in o[2])V[o[0]+q]=1}});tl.set({}, {}, ${n(fin)});window.__timelines=window.__timelines||{};window.__timelines.root=tl;})();</script></body></html>`;
  return {html, tomas, bloques: B.map(b => ({m: b.m, a: b.a, b: b.b, tr: b.tr}))};
}
module.exports = {arma, LOOK};

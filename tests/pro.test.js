/* Editor Pro (HyperFrames): composición, tiempos y que nunca se rompa la escena */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const M = require('../server/pro/montaje'), {arma, LOOK} = require('../server/pro/escena'), T = require('../server/pro/tomas'), L = require('../server/pro/letra');
const base = () => {
  const s = (file, a, b, o) => Object.assign({kind: /jpg/.test(file) ? 'image' : 'video', file, w: 1080, h: 1920, fps: 30, dur: 12, outStart: a, outEnd: b, outDur: b - a, srcStart: 1, speed: 1, cx: .5, cy: .5, zoomA: 1.02, zoomB: 1.1, role: 'process'}, o);
  return {v: 1, T: 30, fps: 30, seed: 3, reveal: 20, loop: true, stab: 'auto', grade: 'base', title: '', logo: 'x', cfg: {handle: '@prueba', marca: true}, sty: {key: 'viral', k: 1, accent: '#E8B64A', hook: {font: 'anton', anim: 'pop'}, text: {font: 'mont8'}, grain: .05, beatZoom: .02}, beats: [1, 1.6, 2.2], downs: [1], impacts: [{t: 20, a: 1}],
    scenes: [{}, {}, {efecto: 'golpe'}, {}, {}, {fin: true}],
    shots: [s('a.mp4', 0, 4, {role: 'hook', scene: 0}), s('a.mp4', 4, 8, {scene: 1, tr: 'whip', trIn: .15, trOut: .15}), s('b.mp4', 8, 12, {scene: 2, tr: 'ink', trIn: .6, trOut: 0}), s('c.mp4', 12, 16, {scene: 3, tr: 'dissolve', trIn: .3}), s('d.mp4', 16, 20, {scene: 4, tr: 'zoom', trIn: .17, trOut: .17, ramp: [0, .3, .4, 1]}), s('f.jpg', 20, 30, {role: 'reveal', scene: 5, tr: 'flash', trIn: .3, flash: true})],
    overlays: [{type: 'hook', text: 'Una *prueba* con <b>', from: 0, to: 3, y: .2}, {type: 'subs', mode: 'karaoke', groups: [[{w: 'hola', a: .4, b: .8}, {w: 'tatuaje', a: .8, b: 1.3, key: true}], [{w: 'nuevo', a: 1.2, b: 2}]]}, {type: 'label', text: 'Línea', from: 8.2, to: 11, keep: true, of: 0}, {type: 'cta', text: 'Escríbeme 📩', from: 27.5, to: 30}, {type: 'end', from: 27.5, to: 30}, {type: 'mark', from: 0, to: 30}]};
};
const dims = Object.fromEntries(['a.mp4', 'b.mp4', 'c.mp4', 'd.mp4', 'f.jpg'].map(f => [f, {w: 1080, h: 1920, dur: 12}]));
const ops = h => JSON.parse(h.match(/,O=(\[.*?\]);var V=\{\}/s)[1]);
test('los 8 looks arman la escena sin huecos ni valores rotos', () => {
  for (const k of Object.keys(LOOK)) for (const mode of ['karaoke', 'word', 'box', 'clean', 'neon']) {
    const d = base(); d.sty.key = k; d.sty.hook.font = LOOK[k].tit; d.overlays[1].mode = mode; const E = arma(d, dims);
    assert.ok(!/NaN|undefined|Infinity/.test(E.html), k + ' ' + mode); assert.ok(E.html.includes('data-duration="30"') && !E.html.includes('con <b>'));
    const ids = [...E.html.matchAll(/ id="([^"]+)"/g)].map(x => x[1]); assert.strictEqual(new Set(ids).size, ids.length, 'ids repetidos en ' + k);
    for (const o of ops(E.html)) { const id = o[0].match(/^#([\w]+)/); assert.ok(id && ids.includes(id[1]), 'anima algo que no existe: ' + o[0]); assert.ok(o[3] >= 0 && o[3] <= 30.01, o[0] + ' ' + o[3]); }
    for (const t of E.tomas) assert.ok(E.html.includes(t.out), t.out);
  }
});
test('todos los stickers caben en la escena', () => {
  const d = base(); d.particles = 'sakura'; d.rays = true; d.speedAt = [.02, 20]; d.zoomDetail = {a: 21, b: 24}; d.sty.scan = .2; d.sty.halftone = true; d.sty.leaks = .4; d.sty.bars = true; d.sty.hanko = true; d.colorPop = true;
  d.overlays.push({type: 'loc', text: 'Orizaba', sub: 'x', from: 4, to: 6}, {type: 'comment', text: '¿?', from: 0, to: 3}, {type: 'question', text: '¿?', from: 21, to: 25}, {type: 'circle', from: 21, to: 24}, {type: 'countdown', from: 18.5, to: 20}, {type: 'part', text: 'PARTE 1', from: 1, to: 27}, {type: 'counter', hours: 3, a: 3, b: 20, from: 3, to: 21}, {type: 'slider', src: {file: 'a.mp4', t: 1}, from: 20, to: 22.3}, {type: 'title', text: 'Dragón', sub: 'x', from: 21, to: 24}, {type: 'big', text: '¿A o *B*?', from: 21, to: 24}, {type: 'pill', text: 'algo largo que ocupa más de un renglón', from: 5, to: 7}, {type: 'progress', from: 0, to: 30}, {type: 'logo', from: 1, to: 30}, {type: 'ablabel', text: 'A', from: 1, to: 2}, {type: 'split', srcA: {file: 'a.mp4', t: 1}, srcB: {file: 'f.jpg', t: null}, q: '¿A o B?', from: 4, to: 6});
  const E = arma(d, dims); assert.ok(!/NaN|undefined/.test(E.html));
});
const B = require('../server/pro/banco'), D = require('../server/pro/direccion');
const grande = () => { const d = base(); d.shots[0].tag = 'antes'; d.shots.splice(5, 1, Object.assign({}, d.shots[5], {outEnd: 25, outDur: 5}), Object.assign({}, d.shots[5], {outStart: 25, outDur: 5, scene: 6, tr: 'dissolve', flash: false})); d.scenes = [{voz: 'a'}, {voz: 'b', texto: 'Uno'}, {voz: 'c', efecto: 'golpe', texto: 'Dos'}, {voz: 'd', texto: 'Tres'}, {voz: 'e', texto: 'Cuatro'}, {voz: 'f', fin: true, texto: 'Cinco'}, {voz: 'g', fin: true, texto: 'Seis'}]; return d; };
test('cada opción del banco existe en el editor y arma una escena sana', () => {
  for (const p of B.PARTES) for (const v of Object.keys(B.BANCO[p])) {
    const d = grande(); d.receta = B.receta({rnd: B.azar(v.length + p.length)}); d.receta[p] = p === 'montajes' ? [v] : v; d.sty.key = d.receta.look; d.sty.hook.font = LOOK[d.receta.look].tit; d.overlays[2].from = 8.2; if (p === 'montajes') d.scenes.forEach((s, i) => { s.montaje = i === 3 || i === 5 ? v : ''; });
    d.shots.forEach((s, i) => { s.cam = D.CAMARAS[i % D.CAMARAS.length]; }); const E = arma(d, dims); if (p === 'montajes') assert.ok(E.bloques.some(b => b.m === v), v);
    assert.ok(!/NaN|undefined|Infinity/.test(E.html), p + ' ' + v); const ids = [...E.html.matchAll(/ id="([^"]+)"/g)].map(x => x[1]); assert.strictEqual(new Set(ids).size, ids.length, p + ' ' + v);
    for (const o of ops(E.html)) { const id = o[0].match(/^#([\w]+)/); assert.ok(id && ids.includes(id[1]), `${p} ${v} anima ${o[0]}`); assert.ok(o[3] >= 0 && o[3] <= 30.01); }
  }
  for (const [k, t] of Object.entries(D.CORTES)) { const d = grande(); d.shots[2].tr = t; assert.ok(!/NaN|undefined/.test(arma(d, dims).html), k); }
});
test('las reglas del oficio corrigen a la IA', () => {
  for (let n = 0; n < 60; n++) {
    const e = grande(), r = B.receta({rnd: B.azar(n + 1)}), loca = {}, esc = {}; e.shots.forEach((s, i) => { loca[i] = {tr: 'whip', cam: 'empujon'}; }); e.scenes.forEach((s, i) => { esc[i] = {montaje: 'duo', texto: 'Texto ' + i}; });
    const m = D.revisa(e, r, n % 2 ? loca : {}, n % 2 ? esc : {}, B.azar(n)), T = m.tomas; assert.strictEqual(T.length, e.shots.length); assert.strictEqual(T[T.length - 1].cam, 'descubre');
    T.forEach((t, i) => { if (i > 1) assert.ok(!(t.cam === T[i - 1].cam && t.cam === T[i - 2].cam), 'tres cámaras iguales'); if (i > 1 && t.tr && t.tr !== 'punch') assert.notStrictEqual(t.tr, T[i - 1].tr); });
    const mo = m.escenas.map(x => x.montaje); assert.ok(mo.filter(Boolean).length <= 3 && !mo[0] && !mo[mo.length - 1]); assert.ok(m.escenas.filter(x => x.texto).length <= 4 && !m.escenas[0].texto); assert.ok(T[5].tr, 'el resultado entra con algo');
  }
});
test('Ciro, Remi y Dara: usa lo que dice la IA, ignora inventos y sin IA también sale', async () => {
  const d = {desc: 'dragón', about: '', gancho: 'Un *dragón* que no cabía', T: 30, voz: true, clips: [{n: 1, tipo: 'video', dur: 9, tag: 'antes', que: ''}, {n: 2, tipo: 'video', dur: 9, tag: '', que: ''}, {n: 3, tipo: 'video', dur: 9, tag: '', que: ''}, {n: 4, tipo: 'foto', dur: 0, tag: '', que: ''}], escenas: [], fijo: {look: 'cine', efectos: 'animado'}, hist: []};
  const ia = async (sis, u) => /CIRO, director/.test(sis) ? {idea: 'Todo pegado a la aguja', partida: 2, look: 'neon', gancho: 'mascara', cambios: 'inventado', montajes: ['lupa', 'holograma']} : /REMI/.test(sis) ? {tomas: [{n: 2, entra: 'humo', camara: 'panea'}, {n: 99, entra: 'x'}]} : {escenas: [{n: 3, montaje: 'lupa', texto: 'Tinta vieja'}, {n: 4, montaje: '', texto: '¡5 horas increíbles!'}]};
  const c = await D.concepto(d, {ia, srv: {items: {}}, rnd: B.azar(3)}); assert.strictEqual(c.receta.look, 'cine'); assert.strictEqual(c.receta.gancho, 'mascara'); assert.ok(B.BANCO.cambios[c.receta.cambios]); assert.ok(c.receta.montajes.includes('lupa') && c.receta.montajes.every(m => B.BANCO.montajes[m]));
  const m = await D.montaje(grande(), c.receta, Object.assign({idea: c.idea}, d), {ia, rnd: B.azar(4)}); assert.strictEqual(m.tomas[2].cam, 'panea'); assert.strictEqual(m.escenas[2].texto, 'Tinta vieja'); assert.strictEqual(m.escenas[3].texto, ''); assert.strictEqual(m.escenas[2].montaje, 'lupa');
  const roto = async () => { throw new Error('sin cupo'); }, c2 = await D.concepto(d, {ia: roto, srv: null, rnd: B.azar(5)}), m2 = await D.montaje(grande(), c2.receta, d, {ia: roto}); assert.ok(c2.receta.gancho && m2.tomas.length); D.resumen(c2, m2, grande()).forEach(x => assert.ok(x.t.length > 10));
});
test('aprende: lo que no le gusta sale menos, lo que le gusta más, y no se repite', () => {
  const now = Date.now(), H = []; for (let i = 0; i < 5; i++) H.push({date: now - (i + 6) * 864e5, receta: {look: 'cine', cambios: 'golpe'}, rating: -1, gusto: {cambios: -1}}, {date: now - (i + 6) * 864e5, receta: {look: 'lujo', cambios: 'brocha'}, rating: 2});
  const h = B.historial(null, H, now), G = B.gustos(h, now), c = {}, rnd = B.azar(9); assert.ok(B.gusto(G, 'cambios', 'brocha') > .5 && B.gusto(G, 'cambios', 'golpe') < -.5); assert.ok(B.gusto(G, 'look', 'cine') > -.3, 'culpa solo a lo que él dijo');
  for (let i = 0; i < 1500; i++) { const x = B.receta({G, rnd}).cambios; c[x] = (c[x] || 0) + 1; } assert.ok(c.brocha > (c.golpe || 0) * 2); assert.match(B.sabe(G).texto, /LE GUSTA.*brocha.*NO LE GUSTA.*golpe/s);
  const S = new Set(); let R = []; for (let i = 0; i < 40; i++) { const x = B.receta({H: R, rnd, material: {clips: 4, fotos: 1}}); S.add(JSON.stringify(x)); if (R[0]) assert.ok(B.PARTES.filter(p => p !== 'montajes' && x[p] === R[0].r[p]).length <= 6); R.unshift({at: now, r: x, nota: 0, gusto: {}}); } assert.ok(S.size === 40); assert.ok(B.cuantas() > 1e6);
});
test('composiciones: pocas, nunca seguidas, nunca en el gancho ni en el final', () => {
  const d = base(); d.scenes.forEach(s => { s.montaje = 'duo'; }); const m = M.elige(d).map(e => e.m); assert.strictEqual(m[0], ''); assert.strictEqual(m[m.length - 1], ''); assert.ok(m.filter(Boolean).length <= M.MAXIMO); m.forEach((x, i) => assert.ok(!(x && m[i + 1])));
  const e = base(); e.exact = true; assert.ok(M.elige(e).every(x => !x.m)); // viral clonado: sus cortes tal cual
  const g = base(); assert.ok(M.elige(g).some(x => x.m)); // si la IA no pidió nada, elige el editor
});
test('los bloques cubren todo el reel, en orden', () => { const d = base(), B = M.bloques(d); assert.strictEqual(B[0].a, 0); assert.strictEqual(B[B.length - 1].b, 30); B.forEach((b, i) => { if (i) assert.strictEqual(b.a, B[i - 1].b); }); });
test('la rampa de velocidad cae en el segundo exacto', () => {
  const s = {speed: 1.5, outDur: 2, ramp: [0, .5, .6, 1]}, k = T.nudos(s, 2, .2, .3), ev = t => { const e = T.setpts(k, .5).expr.replace('/TB', '').replace(/clip\(T-([\d.-]+),0,([\d.]+)\)/g, (_, a, b) => `Math.max(0,Math.min(${b},${t}-(${a})))`); return eval(e); };
  k.forEach(([src, out]) => assert.ok(Math.abs(ev(src + .5) - (out - k[0][1])) < .01, `${src} → ${ev(src + .5)} ≠ ${out - k[0][1]}`));
});
test('los títulos nunca se salen del ancho', () => { for (const f of Object.keys(L.F)) for (const t of ['Sí', 'Este dragón estaba hecho para otra persona', 'Otorrinolaringológicamente *imposible*']) { const F = L.acomoda(L.palabras(t, f), f, {w: 900, max: 200, min: 40, lineas: 3}); F.L.forEach(l => assert.ok(L.ancho(l.map(x => x.w).join(' '), f, F.px) <= 905, f + ' ' + t)); } });
test('lo muy visto descansa y un homenaje no lleva música agresiva', async () => {
  const D = require('../server/pro/direccion'), B = require('../server/pro/banco'), terca = async () => ({idea: 'x', partida: 1, look: 'cine', gancho: 'editorial', cambios: 'tinta', rotulo: 'subrayado', cierre: 'mancha', montajes: ['lupa', 'marco']}), hist = [], C = [1, 2, 3, 4].map(n => ({n, tipo: 'video', dur: 9, tag: ''}));
  for (let i = 0; i < 6; i++) { const c = await D.concepto({desc: 'Retrato de su abuela, homenaje', gancho: 'Lo que cantaba', T: 40, clips: C, escenas: [], hist}, {ia: terca, rnd: B.azar(i + 1)}); assert.ok(!['phonk', 'drill', 'trap', 'dembow'].includes(c.receta.musica), c.receta.musica); for (const p in B.SERENO) assert.notStrictEqual((B.SERENO[p] || {})[c.receta[p]], 0, p + ' ' + c.receta[p]); if (hist[0]) for (const p of ['look', 'gancho']) assert.notStrictEqual(c.receta[p], hist[0].receta[p], p); hist.unshift({date: Date.now() - (9 - i) * 1e4, receta: c.receta}); }
  const f = await D.concepto({desc: 'x', gancho: 'y', T: 40, clips: C, escenas: [], hist, fijo: {look: hist[0].receta.look, musica: 'phonk'}}, {ia: terca}); assert.strictEqual(f.receta.look, hist[0].receta.look); assert.strictEqual(f.receta.musica, 'phonk');
});
test('los rótulos dicen lo mismo que la voz', async () => {
  const D = require('../server/pro/direccion'), B = require('../server/pro/banco'), e = base(); e.scenes = [{voz: 'Hola'}, {voz: 'Aquí todavía es una idea', texto: 'Diseño'}, {voz: 'Primero va la línea despacio', texto: 'Línea'}, {voz: 'La sombra tarda', texto: 'Sombra'}, {voz: 'El color'}, {voz: 'Fin', fin: true}];
  const ia = async sis => /REMI/.test(sis) ? {tomas: []} : {escenas: [{n: 2, texto: 'Tinta'}, {n: 3, texto: 'Detalle'}, {n: 4, texto: 'Sombra lenta'}, {n: 5, texto: 'Sorpresa'}]};
  const m = await D.montaje(e, B.receta({rnd: B.azar(2)}), {desc: 'x', gancho: 'y', T: 30, clips: []}, {ia, rnd: B.azar(1)}); assert.deepStrictEqual(m.escenas.map(x => x.texto), ['', 'Diseño', 'Línea', 'Sombra lenta', '', '']);
});
test('los rótulos nunca se enciman entre ellos ni con el título o la ciudad', () => {
  const {sinChoques} = require('../server/pro/textos'), R = sinChoques([{type: 'hook', from: 0, to: 3}, {type: 'loc', from: 3.1, to: 6}, {type: 'label', text: 'Diseño', from: 3.5, to: 6.4}, {type: 'label', text: 'Línea', from: 7, to: 10}, {type: 'label', text: 'Color', from: 12, to: 15}, {type: 'label', text: 'Sombra y color', from: 12, to: 15}, {type: 'label', text: 'Detalle', from: 14, to: 17}, {type: 'subs', groups: []}]);
  const arriba = R.filter(o => o.type !== 'subs').sort((a, b) => a.from - b.from); for (let i = 1; i < arriba.length; i++) assert.ok(arriba[i].from >= arriba[i - 1].to, arriba[i].text); assert.deepStrictEqual(R.filter(o => o.type === 'label').map(o => o.text), ['Línea', 'Color', 'Detalle']); assert.ok(R.some(o => o.type === 'subs'));
});

test('edición limpia: lo normal es que el tatuaje se vea, sin efectos ni resultado antes de tiempo', async () => {
  const terca = async sis => /CIRO/.test(sis) ? {idea: 'x', partida: 1, look: 'oscuro', gancho: 'mascara', apertura: 'resultado', cambios: 'golpe', cierre: 'sello', montajes: ['mosaico', 'lupa'], camara: 'mano'} : {tomas: [0, 1, 2, 3, 4, 5, 6].map(n => ({n, entra: 'falla', camara: 'mano'}))};
  const d = {desc: 'perrito', about: 'Lo tatué en una expo', gancho: 'x', T: 30, clips: [{n: 1, tipo: 'video', dur: 9, tag: ''}], escenas: [], hist: []};
  for (let n = 1; n < 30; n++) {
    const c = await D.concepto(d, {ia: n % 2 ? terca : null, rnd: B.azar(n)}); assert.strictEqual(c.receta.efectos, 'limpio'); assert.strictEqual(c.receta.apertura, 'proceso'); assert.deepStrictEqual(c.receta.montajes, []); for (const p in B.LIMPIO) assert.notStrictEqual(B.LIMPIO[p][c.receta[p]], 0, p + ' ' + c.receta[p]);
    const e = grande(); e.receta = c.receta; const m = await D.montaje(e, c.receta, d, {ia: n % 2 ? terca : null, rnd: B.azar(n)}); m.tomas.forEach(t => assert.ok([undefined, '', 'dissolve'].includes(t.tr), t.tr)); assert.ok(m.escenas.every(x => !x.montaje) && m.escenas.filter(x => x.texto).length <= 2 && !m.escenas[5].texto && !m.escenas[6].texto); assert.ok(D.resumen(c, m, e).length);
    e.shots.forEach((s, i) => { s.cam = m.tomas[i].cam; s.tr = m.tomas[i].tr || ''; }); e.sty.scan = .2; e.sty.leaks = .5; e.sty.bars = true; const E = arma(e, dims); assert.ok(!/NaN|undefined/.test(E.html)); assert.ok(E.bloques.every(b => b.m === 'toma')); assert.ok(!/class="(fuga|vhs|barra|brillo)"/.test(E.html)); assert.ok(!ops(E.html).some(o => o[0] === '#golpe' && o[2].rotation), 'sin sacudidas');
  }
  const r0 = {look: 'oscuro', cambios: 'golpe', cierre: 'sello', gancho: 'cartel', montajes: ['pasos']}, v = await D.concepto(Object.assign({}, d, {receta: r0, pedido: 'muchos efectos, no se aprecia el tatuaje'}), {ia: null, rnd: B.azar(4)}); assert.strictEqual(v.receta.efectos, 'limpio'); assert.deepStrictEqual(v.receta.montajes, []); assert.notStrictEqual(v.receta.cierre, 'sello');
  assert.ok(D.quiereEfectos('ponle más efectos') && !D.quiereEfectos('tiene muchos efectos') && !D.quiereEfectos('menos transiciones') && !D.quiereEfectos('sin efectos'));
  assert.strictEqual((await D.concepto(Object.assign({}, d, {pedido: 'ponle más efectos'}), {ia: null, rnd: B.azar(2)})).receta.efectos, 'animado');
});
test('el estabilizador trabaja sobre una copia (ffmpeg 8 rompía la imagen)', () => assert.match(fs.readFileSync(path.join(__dirname, '../server/pro/tomas.js'), 'utf8'), /'copy', `vidstabtransform/));

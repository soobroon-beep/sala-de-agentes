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

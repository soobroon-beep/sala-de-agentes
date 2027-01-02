/* Fotos editadas del Taller: misma edición para todas, fiel al tatuaje, sin reflejos, y el destello solo en el fondo */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), M = require('../js/fotos-motor.js'), F = require('../server/fotos.js');
const W = 360, H = 480, PIEL = [203, 158, 126], ROJO = [190, 30, 45], VERDE = [40, 120, 85], NEGRO = [38, 36, 40];
/* brazo de prueba: piel con textura, líneas negras, una flor roja, una hoja verde, irritación alrededor, reflejos y fondo azul */
function brazo({luz = 1, brillos = false} = {}) {
  const d = new Uint8ClampedArray(W * H * 4), az = (x, y) => { const z = Math.sin(x * 12.9 + y * 78.2) * 43758.5; return z - Math.floor(z); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = x > 80 && x < 280 ? PIEL.map(v => v * (.93 + .09 * az(x, y)) * (1 - Math.abs(x - 180) / 900)) : [70, 90, 140]; const r1 = Math.hypot(x - 150, y - 200), r2 = Math.hypot(x - 215, y - 290);
    if (x > 80 && x < 280) { if (r1 > 38 && r1 < 60) c = [c[0] * 1.03, c[1] * .86, c[2] * .86]; if (r1 < 34) c = ROJO; if (r2 < 26) c = VERDE; if (Math.abs(r1 - 36) < 3 || Math.abs(r2 - 28) < 3 || (Math.abs(x - 180) < 3 && y > 330 && y < 430)) c = NEGRO; if (brillos && Math.hypot(x - 240, y - 110) < 5) c = [252, 252, 255]; }
    const q = (y * W + x) * 4; for (let k = 0; k < 3; k++) d[q + k] = Math.min(255, 255 * Math.pow(Math.pow(c[k] / 255, 2.2) * luz, 1 / 2.2)); d[q + 3] = 255;
  } return d;
}
const edita = (d, med, tipo, sem = 0) => { const D = M.mide(M.reduce(d, W, H)), R = M.receta(med || M.resume([D]), {tipo}), m = M.margen(W, H), P = M.prepara(D, R, sem), a = new Uint8ClampedArray(d.length), b = new Uint8ClampedArray(d.length); for (let y = 0; y < H; y += 100) { const ya = Math.max(0, y - m), yb = Math.min(H, y + 100 + m), y1 = Math.min(H, y + 100), [s, c] = M.franja(d.subarray(ya * W * 4, yb * W * 4), W, H, ya, y, y1, R, P); a.set(s, y * W * 4); b.set(c, y * W * 4); } return {a, b, D, R}; };
const px = (d, x, y, r = 3) => { const s = [0, 0, 0]; let n = 0; for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) { for (let k = 0; k < 3; k++) s[k] += d[(j * W + i) * 4 + k]; n++; } return s.map(v => v / n); };
const hsv = ([r, g, b]) => { const M_ = Math.max(r, g, b), m = Math.min(r, g, b), c = M_ - m; return {h: !c ? 0 : (M_ === r ? 60 * ((g - b) / c) + 360 : M_ === g ? 60 * ((b - r) / c) + 120 : 60 * ((r - g) / c) + 240) % 360, s: M_ ? c / M_ : 0, v: M_ / 255}; }, dh = (a, b) => Math.abs(((a - b + 540) % 360) - 180), gris = c => .3 * c[0] + .59 * c[1] + .11 * c[2];

test('fiel al tatuaje: las líneas no se mueven, los colores conservan su tono y salen más vivos', () => {
  const d = brazo(), {a} = edita(d, null, 'color'); let iguales = 0, n = 0;
  for (let y = 325; y < 440; y++) for (let x = 90; x < 270; x++) { const A = gris(px(d, x, y, 0)) < 95, B = gris(px(a, x, y, 0)) < 95; if (A || B) { n++; if (A === B) iguales++; } } assert.ok(iguales / n > .98, 'líneas ' + iguales / n);
  for (const [x, y, c] of [[150, 200, ROJO], [215, 290, VERDE]]) { const o = hsv(c), e = hsv(px(a, x, y)); assert.ok(dh(o.h, e.h) < 9, `tono ${o.h} → ${e.h}`); assert.ok(e.s >= o.s * .98, `color ${o.s} → ${e.s}`); }
  assert.ok(gris(px(a, 180, 380, 1)) < gris(NEGRO) + 2); // negros iguales o más profundos
});
test('misma edición aunque una foto haya salido más clara o más oscura', () => {
  const js = [1, 1.3, .72].map(luz => brazo({luz})), med = M.resume(js.map(d => M.mide(M.reduce(d, W, H)))), t = js.map(d => gris(px(edita(d, med, 'color').a, 220, 400, 8))), o = js.map(d => gris(px(d, 220, 400, 8)));
  assert.ok(Math.max(...t) - Math.min(...t) < (Math.max(...o) - Math.min(...o)) * .75, `${o} → ${t}`);
});
test('baja el enrojecimiento de la piel y quita los reflejos', () => {
  const d = brazo({brillos: true}), {a} = edita(d, null, 'negro'), rojo = c => c[0] / (c[1] + 1), dif = z => rojo(px(z, 150, 250, 2)) - rojo(px(z, 250, 400, 2)); assert.ok(dif(a) < dif(d) * .75, `rojo ${dif(d)} → ${dif(a)}`);
  const alto = z => gris(px(z, 240, 110, 2)) - gris(px(z, 240, 140, 4)); assert.ok(alto(a) < alto(d) * .35, `reflejo ${alto(d)} → ${alto(a)}`);
});
test('el destello va solo en el fondo: con y sin luz, el tatuaje es idéntico', () => {
  const {a, b} = edita(brazo(), null, 'negro'); let fondo = 0; for (let y = 110; y < 440; y += 3) for (let x = 105; x < 255; x += 3) for (let k = 0; k < 3; k++) assert.ok(Math.abs(a[(y * W + x) * 4 + k] - b[(y * W + x) * 4 + k]) <= 2, `se ve sobre el tatuaje en ${x},${y}`);
  for (let y = 5; y < H; y += 5) for (const x of [6, W - 6]) fondo = Math.max(fondo, b[(y * W + x) * 4] - a[(y * W + x) * 4]); assert.ok(fondo > 25, 'sin destello: ' + fondo);
});
test('editar por franjas da lo mismo que de una vez, y una foto sin piel no truena', () => {
  const d = brazo(), D = M.mide(M.reduce(d, W, H)), R = M.receta(M.resume([D]), {tipo: 'color'}), P = M.prepara(D, R, 0), [todo] = M.franja(d, W, H, 0, 0, H, R, P), {a} = edita(d, null, 'color'); for (let i = 0; i < a.length; i += 997) assert.ok(Math.abs(a[i] - todo[i]) <= 1);
  const g = new Uint8ClampedArray(W * H * 4).fill(128), e = edita(g, null, 'negro'); assert.ok(e.a.every(v => Number.isFinite(v)));
});
test('el servidor respeta con luz / sin luz de cada foto, igual que la app', () => {
  assert.equal(F.conLuz({tipo: 'negro'}, 'x|1'), true); assert.equal(F.conLuz({tipo: 'color'}, 'x|1'), false); assert.equal(F.conLuz({tipo: 'negro', luz: false}, 'x|1'), false); assert.equal(F.conLuz({tipo: 'negro', luces: {'x|1': 0}}, 'x|1'), false); assert.equal(F.conLuz({tipo: 'color', luz: false, luces: {'x|1': 1}}, 'x|1'), true);
  const t = fs.readFileSync(path.join(__dirname, '../js/exito.js'), 'utf8'); assert.ok(t.includes("t.luces && t.luces[k] != null ? !!t.luces[k] : t.luz == null ? t.tipo === 'negro' : !!t.luz")); assert.equal(+t.match(/const FV = (\d+)/)[1], M.VER);
});
test('/foto/ solo entrega imágenes y solo a su dueño', async () => {
  const {fotoBaja} = await import('../worker/exito.mjs'), env = {FB_SA: JSON.stringify({client_email: 'a@b', private_key: 'x', private_key_id: 'y'})}, req = new Request('https://x/foto/abcdefghijk', {headers: {authorization: 'Bearer t'}}), dueño = async () => ({uid: 'u'}), otro = async () => ({uid: 'z'}), conf = async () => ({uid: 'u'}), tok = async () => 'T', trae = tipo => async () => new Response('bytes', {headers: {'content-type': tipo}});
  assert.equal((await fotoBaja(req, env, 'abcdefghijk', dueño, conf, tok, trae('image/jpeg'))).status, 200); assert.equal((await fotoBaja(req, env, 'abcdefghijk', otro, conf, tok, trae('image/jpeg'))).status, 401); assert.equal((await fotoBaja(req, env, 'abcdefghijk', dueño, conf, tok, trae('video/mp4'))).status, 415); assert.equal((await fotoBaja(req, env, '../x', dueño, conf, tok, trae('image/jpeg'))).status, 400);
});

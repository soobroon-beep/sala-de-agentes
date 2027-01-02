/* TALLER DE ÉXITO · motor de edición de FOTOS de tatuajes.
   Solo ajustes fotográficos sobre los píxeles originales (luz, contraste, color, nitidez y viñeta). Sin IA generativa: no dibuja,
   no borra, no rellena ni mueve nada del tatuaje ni del cuerpo. Única luz añadida: el destello rojo cálido del FONDO, que él pidió;
   cada foto sale en dos versiones, con y sin él, y él elige en cada una.
   Todas las fotos de un tatuaje usan la MISMA receta (se calcula con todas juntas), y cada una se empareja poquito en luz y tono.
   El mismo archivo corre como Worker en el celular y con Node en el servidor (server/fotos.js, para el carrusel).
     mide(chica)            → datos de una foto (piel, luz, tinta, mapas)
     resume([datos])        → lo que tienen en común (se guarda en el proyecto: las fotos que agregue después salen con la misma edición)
     receta(resumen, op)    → los ajustes del juego · op: {tipo: 'color'|'negro', fuerza: .7|1|1.3}
     prepara(chica, datos, receta, semilla) → mapas suaves de esta foto · franja(...) → edita un tramo de píxeles a tamaño real */
(function (raiz) {
  'use strict';
  const LADO = 720, VER = 1; // tamaño al que se mide (px del lado largo) · versión: si cambia el aspecto, súbela y las fotos se vuelven a editar
  const lim = (x, a, b) => x < a ? a : x > b ? b : x, sub = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const raizc = (x, y) => Math.sqrt(x * x + y * y); // Math.hypot es muy lento
  const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
  const P7 = new Float32Array(2401); for (let i = 0; i < 2401; i++) P7[i] = Math.pow(i / 2000, .7); const p7 = x => P7[(x * 2000 + .5) | 0]; // x^0.7 para x de 0 a 1.2
  const NG = 16384, GAM = new Float32Array(NG + 2); for (let i = 0; i < NG + 2; i++) { const c = i / NG; GAM[i] = 255 * (c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055); }
  const gam = v => { if (v <= 0) return 0; if (v >= 1) return 255; const x = v * NG, i = x | 0; return GAM[i] + (GAM[i + 1] - GAM[i]) * (x - i); };
  function aLab(r, g, b, o, i) { // sRGB 0-255 → OKLab (cambia la intensidad de un color sin moverle el tono)
    const R = LIN[r], G = LIN[g], B = LIN[b], l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
    o[i] = .2104542553 * l + .793617785 * m - .0040720468 * s; o[i + 1] = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s; o[i + 2] = .0259040371 * l + .7827717662 * m - .808675766 * s;
  }

  /* ── mapas chicos ── */
  function caja(src, w, h, r) { // promedio de ventana (2r+1), con bordes correctos
    r = Math.max(1, Math.round(r)); const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { const f = y * w; let s = 0, n = 0; for (let x = 0; x <= Math.min(r, w - 1); x++) { s += src[f + x]; n++; } for (let x = 0; x < w; x++) { t[f + x] = s / n; if (x + r + 1 < w) { s += src[f + x + r + 1]; n++; } if (x - r >= 0) { s -= src[f + x - r]; n--; } } }
    for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y <= Math.min(r, h - 1); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < h; y++) { o[y * w + x] = s / n; if (y + r + 1 < h) { s += t[(y + r + 1) * w + x]; n++; } if (y - r >= 0) { s -= t[(y - r) * w + x]; n--; } } }
    return o;
  }
  const suave = (s, w, h, r) => caja(caja(caja(s, w, h, r), w, h, r), w, h, r);
  /* filtro guiado: separa la luz general del detalle sin halos en los bordes. Regresa los coeficientes para aplicarlos a tamaño real */
  function guiado(I, p, w, h, r, eps) {
    const n = w * h, mI = caja(I, w, h, r), mp = I === p ? mI : caja(p, w, h, r), II = new Float32Array(n), Ip = new Float32Array(n);
    for (let i = 0; i < n; i++) { II[i] = I[i] * I[i]; Ip[i] = I[i] * p[i]; } const cII = caja(II, w, h, r), cIp = I === p ? cII : caja(Ip, w, h, r), a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) { a[i] = (cIp[i] - mI[i] * mp[i]) / (cII[i] - mI[i] * mI[i] + eps); b[i] = mp[i] - a[i] * mI[i]; }
    return {a: caja(a, w, h, r), b: caja(b, w, h, r)};
  }
  function extremo(src, w, h, r, max) { // dilatar / encoger una máscara (por ejes)
    const t = new Float32Array(w * h), o = new Float32Array(w * h), m = max ? Math.max : Math.min, paso = (A, B, n, k, s, q) => { for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { let v = A[j * q + i * s]; for (let d = 1; d <= r; d++) { if (i - d >= 0) v = m(v, A[j * q + (i - d) * s]); if (i + d < n) v = m(v, A[j * q + (i + d) * s]); } B[j * q + i * s] = v; } };
    paso(src, t, w, h, 1, w); paso(t, o, h, w, w, 1); return o;
  }
  /* reduce el original a LADO promediando (así la medida no depende del celular) */
  function reduce(d, W, H) {
    const e = Math.min(1, LADO / Math.max(W, H)), w = Math.max(8, Math.round(W * e)), h = Math.max(8, Math.round(H * e)), o = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) { const y0 = Math.floor(y * H / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * H / h)); for (let x = 0; x < w; x++) { const x0 = Math.floor(x * W / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * W / w)); let r = 0, g = 0, b = 0, n = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = (j * W + i) * 4; r += d[q]; g += d[q + 1]; b += d[q + 2]; n++; } const q = (y * w + x) * 4; o[q] = r / n; o[q + 1] = g / n; o[q + 2] = b / n; o[q + 3] = 255; } }
    return {d: o, w, h};
  }
  const pct = (v, q) => v.length ? v[Math.min(v.length - 1, Math.floor(q * v.length))] : 0;

  /* ¿qué tanto se parece a la piel de ESTA foto? (1 = piel, 0 = otra cosa). En sombra la piel pierde color: la referencia la sigue */
  function esPiel(L, a, b, P) {
    const g = p7(lim(L / P.L, .25, 1.15)), ar = P.a * g, br = P.b * g, c = raizc(ar, br) || 1e-3, ux = ar / c, uy = br / c, da = a - ar, db = b - br, s = da * ux + db * uy, t = -da * uy + db * ux;
    return Math.exp(-.5 * (s * s / (.032 * .032) + t * t / (.02 * .02))) * sub(.2, .42, L);
  }

  function mide(c) {
    const {d, w, h} = c, n = w * h, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), t = [0, 0, 0];
    for (let i = 0; i < n; i++) { aLab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], t, 0); L[i] = t[0]; A[i] = t[1]; B[i] = t[2]; }
    /* tono de piel: lo más repetido entre los colores que pueden ser piel, con más peso al centro */
    const K = 40, bin = .006, hist = new Float32Array(K * K), cen = i => { const x = (i % w) / w - .5, y = ((i / w) | 0) / h - .5; return Math.exp(-(x * x + y * y) / .12); };
    const cand = i => { const C = Math.hypot(A[i], B[i]), H = Math.atan2(B[i], A[i]) * 57.3; return L[i] > .36 && L[i] < .95 && C > .014 && C < .17 && H > 5 && H < 112 ? Math.exp(-.5 * ((H - 58) * (H - 58) / 900 + (C - .07) * (C - .07) / .0018)) * cen(i) * sub(.36, .6, L[i]) : 0; };
    for (let i = 0; i < n; i++) { const q = cand(i); if (q > 0) { const x = Math.round(A[i] / bin) + 4, y = Math.round(B[i] / bin); if (x >= 0 && x < K && y >= 0 && y < K) hist[y * K + x] += q; } }
    const hs = caja(hist, K, K, 1); let m = 0; for (let i = 1; i < K * K; i++) if (hs[i] > hs[m]) m = i;
    let pa = (m % K - 4) * bin, pb = ((m / K) | 0) * bin, pl = .7, masa = 0;
    for (let v = 0; v < 4; v++) { let sa = 0, sb = 0, sl = 0, sq = 0; for (let i = 0; i < n; i++) { const q = cand(i); if (q > 0) { const x = A[i] - pa, y = B[i] - pb, k = q * Math.exp(-(x * x + y * y) / .0009); sa += k * A[i]; sb += k * B[i]; sl += k * L[i]; sq += k; } } if (sq < 1e-3) break; pa = sa / sq; pb = sb / sq; pl = sl / sq; masa = sq / n; }
    const P = masa > .002 ? {a: pa, b: pb, L: pl} : {a: .036, b: .058, L: .7};
    /* cuerpo (piel + tatuaje) contra fondo: la piel se cierra para que el tatuaje quede adentro y se ajusta a los bordes reales */
    const piel = new Float32Array(n), bin1 = new Float32Array(n); for (let i = 0; i < n; i++) piel[i] = esPiel(L[i], A[i], B[i], P);
    const den = caja(piel, w, h, Math.max(w, h) * .012); for (let i = 0; i < n; i++) bin1[i] = den[i] > .3 ? 1 : 0;
    const r = Math.round(Math.max(w, h) * .045); const seg = soloGrande(llena(bin1, w, h), w, h); let cu = cierra(bin1, w, h, r); cu = soloGrande(llena(cu, w, h), w, h);
    let area = 0; for (let i = 0; i < n; i++) area += cu[i]; area /= n; const hay = area > .07;
    if (!hay) for (let i = 0; i < n; i++) cu[i] = sub(.25, .6, cen(i));
    const S = hay ? borde(cu, seg, L, A, B, w, h) : caja(cu, w, h, 3), amp = hay ? caja(llena(cierra(bin1, w, h, r * 2.2), w, h), w, h, Math.max(w, h) * .012) : cu;
    for (let i = 0; i < n; i++) S[i] = Math.max(S[i], amp[i] * (1 - sub(.3, .48, L[i]))); // lo oscuro rodeado de piel es tinta, nunca fondo
    /* tinta: lo que dentro del cuerpo no es piel. Su centro manda la luz */
    const tin = new Float32Array(n); let sx = 0, sy = 0, st = 0, sc = 0, scn = 0; const lp = [], lt = [];
    for (let i = 0; i < n; i++) { if (S[i] < .5) continue; const C = Math.hypot(A[i], B[i]); lt.push(L[i]); if (piel[i] > .55) lp.push(L[i]); const k = (1 - piel[i]) * S[i]; tin[i] = k; const q = k * cen(i); sx += q * (i % w); sy += q * ((i / w) | 0); st += q; if (k > .7 && C > Math.hypot(P.a, P.b) + .03) { sc += C; scn++; } }
    lp.sort((a, b) => a - b); lt.sort((a, b) => a - b); const fx = st > 1 ? sx / st / w : .5, fy = st > 1 ? sy / st / h : .5; let vx = 0, vy = 0; for (let i = 0; i < n; i++) if (tin[i]) { const q = tin[i] * cen(i); vx += q * ((i % w) / w - fx) ** 2; vy += q * (((i / w) | 0) / h - fy) ** 2; }
    return {w, h, P, hay, area, pielL: lp.length > 40 ? pct(lp, .5) : pct(lt, .6), neg: pct(lt, .006), osc: pct(lt, .06), blan: pct(lt, .995), color: scn > n * .002 ? sc / scn : 0, colorN: scn / n, foco: {x: lim(fx, .2, .8), y: lim(fy, .2, .8), rx: lim(Math.sqrt(vx / (st || 1)) * 2.1, .24, .6), ry: lim(Math.sqrt(vy / (st || 1)) * 2.1, .24, .6)}, m: {L, A, B, S, piel, amp}};
  }
  function cierra(m, w, h, r) { // cierra huecos con forma redonda (distancia en dos pasadas), sin esquinas cuadradas
    const dist = x => { const d = new Float32Array(w * h).fill(1e6), D = 1.4142; for (let i = 0; i < d.length; i++) if (x[i] > .5) d[i] = 0;
      for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = y * w + X; let v = d[i]; if (X) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (X) v = Math.min(v, d[i - w - 1] + D); if (X < w - 1) v = Math.min(v, d[i - w + 1] + D); } d[i] = v; }
      for (let y = h - 1; y >= 0; y--) for (let X = w - 1; X >= 0; X--) { const i = y * w + X; let v = d[i]; if (X < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (X < w - 1) v = Math.min(v, d[i + w + 1] + D); if (X) v = Math.min(v, d[i + w - 1] + D); } d[i] = v; } return d; };
    const a = dist(m), fu = a.map(v => v > r ? 1 : 0), b = dist(fu); return b.map(v => v > r ? 1 : 0);
  }
  /* orilla exacta del cuerpo: cada pixel cercano al borde se compara con la piel y con el fondo que tiene a un lado */
  function borde(cu, seg, L, A, B, w, h) { // cu: el cuerpo ya cerrado · seg: lo que seguro es piel (o está rodeado de piel)
    const n = w * h, G = Math.max(w, h), no = cu.map(v => 1 - v), den = extremo(seg, w, h, Math.round(G * .008), false), fue = extremo(no, w, h, Math.round(G * .008), false), R = G * .05, o = new Float32Array(n), T = [[L, .8], [A, 2.4], [B, 2.4]];
    const pd = caja(den, w, h, R), pf = caja(fue, w, h, R), mul = (x, k) => { const z = new Float32Array(n); for (let i = 0; i < n; i++) z[i] = x[i] * k[i]; return caja(z, w, h, R); }, D = T.map(([x]) => mul(x, den)), F = T.map(([x]) => mul(x, fue));
    for (let i = 0; i < n; i++) {
      if (den[i] > .5) { o[i] = 1; continue; } if (pd[i] < .004 || pf[i] < .004) { o[i] = cu[i]; continue; }
      if (fue[i] > .5 && pd[i] < .02) continue; let dd = 0, df = 0; T.forEach(([x, k], j) => { dd += (k * (x[i] - D[j][i] / pd[i])) ** 2; df += (k * (x[i] - F[j][i] / pf[i])) ** 2; });
      o[i] = sub(.3, .7, (df + 4e-4) / (dd + df + 8e-4) * .68 + cu[i] * .32) * (fue[i] > .5 ? .0 : 1);
    }
    return caja(caja(o, w, h, 1), w, h, 1);
  }
  function llena(m, w, h) { // rellena huecos encerrados (un tatuaje grande rodeado de piel)
    const v = new Uint8Array(w * h), q = []; const mete = i => { if (!v[i] && m[i] < .5) { v[i] = 1; q.push(i); } };
    for (let x = 0; x < w; x++) { mete(x); mete((h - 1) * w + x); } for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); }
    while (q.length) { const i = q.pop(), x = i % w; if (x) mete(i - 1); if (x < w - 1) mete(i + 1); if (i >= w) mete(i - w); if (i < (h - 1) * w) mete(i + w); }
    const o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = v[i] ? 0 : 1; return o;
  }
  function soloGrande(m, w, h) { // quita manchitas del fondo que parecían piel
    const v = new Int32Array(w * h), T = [0]; let k = 0;
    for (let s = 0; s < m.length; s++) if (m[s] > .5 && !v[s]) { k++; let n = 0; const q = [s]; v[s] = k; while (q.length) { const i = q.pop(), x = i % w; n++; const f = j => { if (m[j] > .5 && !v[j]) { v[j] = k; q.push(j); } }; if (x) f(i - 1); if (x < w - 1) f(i + 1); if (i >= w) f(i - w); if (i < (h - 1) * w) f(i + w); } T.push(n); }
    const may = Math.max(...T), o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = v[i] && T[v[i]] > may * .12 ? 1 : 0; return o;
  }

  /* ── la receta: una sola para todo el juego de fotos ── */
  function resume(ds) {
    const med = f => { const v = ds.map(f).sort((a, b) => a - b); return v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; };
    const conC = ds.filter(d => d.color), z = x => +x.toFixed(4);
    return {a: z(med(d => d.P.a)), b: z(med(d => d.P.b)), L: z(med(d => d.P.L)), pielL: z(med(d => d.pielL)), neg: z(med(d => d.neg)), osc: z(med(d => d.osc)), blan: z(med(d => d.blan)), color: z(conC.length ? conC.map(d => d.color).reduce((a, b) => a + b) / conC.length : .12)};
  }
  function receta(q0, op) {
    op = op || {}; const color = op.tipo !== 'negro', F = op.fuerza || 1, P = {a: q0.a, b: q0.b, L: q0.L}, pielL = q0.pielL, C = Math.hypot(P.a, P.b), H = Math.atan2(P.b, P.a) * 57.3, cm = q0.color;
    /* tono de piel natural: se acerca (nunca llega del todo) a una piel cálida; corrige la luz fría o verdosa sin cambiar a la persona */
    const Ht = lim(H, 50, 62), Ct = lim(C, .066, .088), ta = Ct * Math.cos(Ht / 57.3), tb = Ct * Math.sin(Ht / 57.3); let wa = (ta - P.a) * .6, wb = (tb - P.b) * .6; const q = Math.hypot(wa, wb), tope = .024; if (q > tope) { wa *= tope / q; wb *= tope / q; }
    return {v: VER, tipo: color ? 'color' : 'negro', F, P, pielL, wa, wb,
      negro: Math.min(q0.neg, .3), blanco: lim(q0.blan, .86, 1), luzPiel: color ? .675 : .68, // claridad a la que se lleva la piel
      contraste: (color ? .34 : .37) * F * lim(.55 + (q0.osc - .14) * 2.6, .55, 1.15), claridad: (color ? .54 : .66) * F, nitidez: (color ? .55 : .7) * F,
      // hasta 42 % más color: menos si el pigmento ya venía intenso
      sat: 1 + (color ? lim(.42 * (1.35 - cm / .2), .16, .42) : .1) * Math.min(1.15, F), rojo: color ? .62 : .88, rojoC: color ? [.032, .07] : [.06, .11], fondo: .5 * Math.min(1.2, F), volumen: .13 * Math.min(1.2, F), parejo: .32, brillo: .9, vineta: .2 * Math.min(1.2, F), foco: .075 * F};
  }

  /* ── mapas de una foto, listos para leerse a tamaño real ── */
  function prepara(D, R, sem) {
    const {w, h, P, m} = D, n = w * h, G = Math.max(w, h), {L, A, B} = m, base = guiado(L, L, w, h, G * .03, .006), S = new Float32Array(m.S), amp = new Float32Array(m.amp);
    /* tatuaje a color que llena el brazo: un pigmento intenso pegado a la piel y hacia el centro es tinta, no fondo */
    if (R.tipo === 'color') { const cer = caja(m.S, w, h, G * .11), v = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i % w) / w - .5, y = ((i / w) | 0) / h - .5; v[i] = sub(.055, .1, Math.hypot(A[i], B[i])) * sub(.06, .22, cer[i]) * sub(.3, .55, Math.exp(-(x * x + y * y) / .12)); }
      const c = caja(extremo(extremo(v, w, h, Math.round(G * .018), true), w, h, Math.round(G * .018), false), w, h, 1); for (let i = 0; i < n; i++) { S[i] = Math.max(S[i], c[i]); amp[i] = Math.max(amp[i], c[i]); } }
    /* enrojecimiento: exceso de rojo en la piel, suave y extendido. Las tintas rojas y rosas (color fuerte o con borde definido) no cuentan */
    const e = new Float32Array(n), k = new Float32Array(n), Cp = Math.hypot(P.a, P.b);
    for (let i = 0; i < n; i++) { const g = p7(lim(L[i] / P.L, .3, 1.15)), ex = A[i] - P.a * g, C = Math.hypot(A[i], B[i]), q = S[i] * sub(.4, .55, L[i]) * (1 - sub(Cp + R.rojoC[0], Cp + R.rojoC[1], C)) * sub(-.02, .012, B[i]); k[i] = q; e[i] = q * lim(ex - .003, 0, .07); }
    const ek = suave(e, w, h, G * .012), kk = suave(k, w, h, G * .012), rojo = new Float32Array(n); for (let i = 0; i < n; i++) rojo[i] = ek[i] / (kk[i] + .08);
    /* reflejos: puntos y manchas chicas de luz blanca ENCIMA de la piel. Se comparan solo con la PIEL que los rodea: cuentan si son claramente
       más claros, perdieron el color de piel y no tienen otro color (un ojo verde o un blanco de tinta no es reflejo). Lo que está rodeado de
       tinta no se toca, y las zonas grandes con luz se quedan: son la forma del cuerpo */
    const q1 = new Float32Array(n), z = new Float32Array(n), ux = P.a / (Cp + 1e-4), uy = P.b / (Cp + 1e-4); let cf, mL, mA, mB;
    const prom = rr => { cf = caja(caja(q1, w, h, rr), w, h, rr); [mL, mA, mB] = [L, A, B].map(x => { for (let i = 0; i < n; i++) z[i] = x[i] * q1[i]; const o = caja(caja(z, w, h, rr), w, h, rr), y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = o[i] / (cf[i] + 1e-5); return y; }); };
    for (let i = 0; i < n; i++) q1[i] = m.piel[i] * m.piel[i] * S[i]; prom(G * .05); const an = mL; prom(G * .017); // an: la piel de la zona, más amplia for (let i = 0; i < n; i++) q1[i] *= 1 - .97 * sub(.008, .035, L[i] - mL[i]); prom(G * .017);
    const bri = new Float32Array(n), otro = new Float32Array(n); for (let i = 0; i < n; i++) otro[i] = sub(-.05, -.11, L[i] - mL[i]) * S[i] + sub(.03, .05, Math.abs(B[i] * ux - A[i] * uy)) * S[i]; const tin = caja(caja(otro, w, h, G * .008), w, h, G * .008);
    for (let i = 0; i < n; i++) { bri[i] = R.brillo * sub(.12, .38, cf[i]) * (1 - sub(.05, .17, tin[i])) * (1 - sub(.03, .075, an[i] - mL[i])); cf[i] = sub(.15, .5, cf[i]); }
    bri.set(caja(caja(bri, w, h, 2), w, h, 2));
    /* luz: más en el tatuaje, menos en el fondo y las orillas; la orilla del brazo se apaga un poco y da volumen */
    const luz = new Float32Array(n), glo = new Float32Array(n), f = D.foco, vol = suave(S, w, h, G * .03), ss = caja(extremo(S, w, h, 2, false), w, h, 1); // la orilla se apaga hacia adentro: así no queda un halo claro alrededor
    for (let i = 0; i < n; i++) { const x = (i % w) / w, y = ((i / w) | 0) / h, r2 = ((x - f.x) / f.rx) ** 2 + ((y - f.y) / f.ry) ** 2, c = Math.exp(-r2 * .7), dx = (x - lim(f.x, .35, .65)) * (w / G), dy = (y - lim(f.y, .35, .65)) * (h / G), v = sub(.3, .78, Math.hypot(dx, dy) * 1.25); luz[i] = (1 + R.foco * c * ss[i]) * (1 - R.volumen * ss[i] * (1 - sub(.55, .97, vol[i]))) * (1 - R.fondo * (1 - ss[i]) * (1 - .65 * c)) * (1 - R.vineta * v); glo[i] = (1 - ss[i]) * (1 - amp[i]) * (1 - sub(.25, .8, c)); }
    let gl = null; { // destello rojo cálido: en la orilla con más fondo libre; entre fotos parecidas cambia de lugar
      const pts = [[1, .2], [0, .2], [1, .5], [0, .5], [1, .82], [0, .82], [.78, 0], [.22, 0]], rr = .2; let mej = null;
      pts.forEach(([px, py], j) => { let s = 0, t = 0; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const d2 = ((x / w - px) * w / G) ** 2 + ((y / h - py) * h / G) ** 2; if (d2 < rr * rr) { const i = y * w + x; s += glo[i] * (1.1 - .7 * L[i]); t++; } } const v = s / (t || 1) + (((j * 7 + (sem | 0) * 3) % 8) / 8) * .22; if (!mej || v > mej.v) mej = {v, libre: s / (t || 1), px, py}; });
      gl = mej; const fz = .42 * sub(.12, .6, mej.libre) * Math.min(1.15, R.F); for (let i = 0; i < n; i++) { const dx = ((i % w) / w - mej.px) * w / G, dy = (((i / w) | 0) / h - mej.py) * h / G, r2 = dx * dx + dy * dy; glo[i] *= fz * (Math.exp(-r2 / .006) * .7 + Math.exp(-r2 / .034) * .42); } glo.set(caja(glo, w, h, 2));
    }
    const par = lim((R.pielL - D.pielL) * .6, -.05, .05); // empareja esta foto con las demás
    return {w, h, P, mL, mA, mB, bri, cf, ba: base.a, bb: base.b, rojo, luz, glo, S: ss, gl, par, pa: lim((R.P.a - P.a) * .6, -.012, .012), pb: lim((R.P.b - P.b) * .6, -.012, .012)};
  }

  /* ── la edición a tamaño real, por franjas ──
     src: RGBA de las filas y0-m … y1+m (m = margen leído arriba y abajo) · regresa [sin destello, con destello] de y0…y1 */
  function franja(src, W, H, ya, y0, y1, R, M) {
    const filas = src.length / (W * 4), {w, h} = M, out = new Uint8ClampedArray(W * (y1 - y0) * 4), con = new Uint8ClampedArray(out.length), N = W * filas, L = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N), t = [0, 0, 0];
    for (let i = 0, q = 0; i < N; i++, q += 4) { aLab(src[q], src[q + 1], src[q + 2], t, 0); L[i] = t[0]; A[i] = t[1]; B[i] = t[2]; }
    const r = Math.max(1, Math.round(Math.max(W, H) / 2600)), Lb = caja(L, W, filas, r); // detalle fino: líneas y poros
    const P = M.P, Cp = raizc(P.a, P.b), bp = R.negro * .68, wp = Math.max(R.blanco, .9), esc = .985 / (wp - bp), tono = v => lim((v - bp) * esc, 0, 1.1);
    /* claridad de la piel después de los niveles → exponente para llevarla a su lugar, sin pasarse */
    const pm = tono(R.pielL + .0), ex = lim(Math.log(R.luzPiel) / Math.log(lim(pm, .2, .97)), .82, 1.3), piv = R.luzPiel - .06, HO = .76;
    const curva = v => { let x = Math.pow(tono(v), ex); x += R.contraste * (x - piv) * x * lim(1 - x, 0, 1) * (x < piv ? 2.1 : 1.3); return x > HO ? HO + (1 - Math.exp(-(x - HO) / .2)) * .17 : x; };
    const CUR = new Float32Array(1025); for (let i = 0; i <= 1024; i++) CUR[i] = curva(i / 1024 * 1.05); const cur = v => { const x = lim(v / 1.05, 0, .9999) * 1024, i = x | 0; return CUR[i] + (CUR[i + 1] - CUR[i]) * (x - i); };
    /* los mapas chicos se leen por renglón: primero se mezclan de arriba a abajo una vez y luego solo de lado, que es mucho más rápido */
    const sx = w / W, sy = h / H, MM = new Map(['S', 'ba', 'bb', 'mL', 'mA', 'mB', 'bri', 'cf', 'rojo', 'luz', 'glo'].map(k => [M[k], new Float32Array(w)]));
    const m_S = MM.get(M.S), m_ba = MM.get(M.ba), m_bb = MM.get(M.bb), m_mL = MM.get(M.mL), m_mA = MM.get(M.mA), m_mB = MM.get(M.mB), m_bri = MM.get(M.bri), m_cf = MM.get(M.cf), m_rojo = MM.get(M.rojo), m_luz = MM.get(M.luz), m_glo = MM.get(M.glo);
    for (let y = y0; y < y1; y++) {
      const my = lim((y + .5) * sy - .5, 0, h - 1.001), j = my | 0, fy = my - j, f0 = j * w, f1 = Math.min(h - 1, j + 1) * w; for (const [T, q] of MM) for (let i = 0; i < w; i++) q[i] = T[f0 + i] * (1 - fy) + T[f1 + i] * fy;
      for (let x = 0; x < W; x++) {
        const mx = lim((x + .5) * sx - .5, 0, w - 1.001), i = mx | 0, fx = mx - i, i1 = Math.min(w - 1, i + 1), gx = 1 - fx;
        const n = (y - ya) * W + x; let l = L[n], a = A[n], b = B[n];
        const S = (m_S[i] * gx + m_S[i1] * fx), piel = esPiel(l, a, b, P) * S, tinta = (1 - piel) * S, C0 = raizc(a, b);
        /* quita el reflejo: resta la luz que sobra y le regresa el color que tiene alrededor */
        const ml = (m_mL[i] * gx + m_mL[i1] * fx), ma = (m_mA[i] * gx + m_mA[i1] * fx), mb = (m_mB[i] * gx + m_mB[i1] * fx), kb = (m_bri[i] * gx + m_bri[i1] * fx); let bri = 0;
        if (kb > .01 && l > ml + .012) { const cx = P.a / (Cp + 1e-4), cy = P.b / (Cp + 1e-4), ft = (ma - a) * cx + (mb - b) * cy, ex = l - ml; bri = kb * sub(.02, .07, ex) * sub(.002, .014, ft) * (1 - sub(.02, .036, Math.abs(b * cx - a * cy))); l -= bri * (ex - .012); a += (ma - a) * bri * .9; b += (mb - b) * bri * .9; }
        /* luz: la base lleva la curva; el detalle se suma aparte y más en la tinta que en la piel (la piel conserva su textura, sin exagerarla) */
        let bs = (m_ba[i] * gx + m_ba[i1] * fx) * l + (m_bb[i] * gx + m_bb[i1] * fx); const det = l - bs; bs += M.par * S;
        const kd = 1 + R.claridad * (.25 + .75 * tinta) * (.35 + .65 * S) * (det > 0 ? .55 : 1); let fino = (L[n] - Lb[n]) * (1 - .8 * bri); fino = Math.sign(fino) * Math.max(0, Math.abs(fino) - .004); // sin subir el ruido
        const bc = cur(bs), pen = lim((cur(bs + .02) - cur(bs - .02)) / .04, .6, 1.5); let v = bc + det * kd * pen + lim(fino * R.nitidez * (.3 + .7 * tinta) * (.25 + .75 * S), -.06, .06);
        /* brillos de la luz sobre la piel y la tinta fresca: se bajan y recuperan un poco de su color */
        { const k = tinta * sub(.1, .19, C0) * .75; if (l > v) v += (l - v) * k; } // un pigmento intenso no se oscurece: perdería color
        const br = sub(.8, .95, v) * S; if (br > 0) { v -= br * (v - .8) * .5; const g = br * .4 * (1 - sub(.03, .09, Math.abs(C0 - Cp))); a += (P.a - a) * g; b += (P.b - b) * g; }
        { const k = R.parejo * piel * (1 - bri) * (m_cf[i] * gx + m_cf[i1] * fx); a += (ma - a) * k; b += (mb - b) * k; } // tono de piel más parejo (solo el color: los poros y el vello se quedan)
        /* negros: la tinta oscura baja un poco más y pierde el tinte azul o verde */
        const os = tinta * (1 - sub(.28, .58, l)) * (1 - sub(.05, .1, C0)); v -= os * .035 * R.F * sub(.08, .3, v); a *= 1 - .45 * os; b *= 1 - .45 * os;
        /* color */
        const re = (m_rojo[i] * gx + m_rojo[i1] * fx), kr = S * (1 - sub(Cp + R.rojoC[0], Cp + R.rojoC[1] + .01, C0)) * sub(.34, .5, l) * sub(-.025, .01, b); const g9 = p7(lim(l / P.L, .3, 1.15)), er = Math.min(Math.max(0, a - P.a * g9), re * (R.tipo === 'negro' ? 2.4 : 1.3) + .002) * kr; a -= er * R.rojo; v += er * .25;
        const wg = sub(.1, .6, l) * (.35 + .65 * S); a += (R.wa + M.pa) * wg; b += (R.wb + M.pb) * wg;
        let C = raizc(a, b); const vivo = tinta * sub(.022, .06, C0), ks = 1 + (R.sat - 1) * vivo * (1 - .5 * sub(.17, .27, C)) + (R.sat - 1) * .12 * piel; let kf = 1 - .3 * (1 - S); // fondo con menos color: no compite
        a *= ks * kf; b *= ks * kf; C = raizc(a, b);
        v = lim(v * (m_luz[i] * gx + m_luz[i1] * fx), .0, 1.0);
        /* de regreso a sRGB; si un color no cabe, se le baja intensidad (nunca cambia de tono ni se quema) */
        let R_, G_, B_, it = 0; for (;;) { const e1 = v + .3963377774 * a + .2158037573 * b, e2 = v - .1055613458 * a - .0638541728 * b, e3 = v - .0894841775 * a - 1.291485548 * b, p = e1 * e1 * e1, m = e2 * e2 * e2, s = e3 * e3 * e3; R_ = 4.0767416621 * p - 3.3077115913 * m + .2309699292 * s; G_ = -1.2684380046 * p + 2.6097574011 * m - .3413193965 * s; B_ = -.0041960863 * p - .7034186147 * m + 1.707614701 * s; if (it++ > 9 || (R_ < 1.004 && G_ < 1.004 && B_ < 1.004 && R_ > -.004 && G_ > -.004 && B_ > -.004)) break; a *= .965; b *= .965; }
        const o = ((y - y0) * W + x) * 4, z = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, di = z - Math.floor(z) - .5; out[o] = gam(R_) + di; out[o + 1] = gam(G_) + di; out[o + 2] = gam(B_) + di; out[o + 3] = 255; // «di»: evita escalones en los degradados oscuros
        const gl = (m_glo[i] * gx + m_glo[i1] * fx); if (gl > .001) { const q = gl * (.3 + 1.1 * Math.min(1, v)); R_ = 1 - (1 - lim(R_, 0, 1)) * (1 - q); G_ = 1 - (1 - lim(G_, 0, 1)) * (1 - q * .13); B_ = 1 - (1 - lim(B_, 0, 1)) * (1 - q * .035); con[o] = gam(R_) + di; con[o + 1] = gam(G_) + di; con[o + 2] = gam(B_) + di; } else { con[o] = out[o]; con[o + 1] = out[o + 1]; con[o + 2] = out[o + 2]; } con[o + 3] = 255; // luz sumada, como un foco de verdad
      }
    }
    return [out, con];
  }
  const API = {VER, LADO, reduce, mide, resume, receta, prepara, franja, margen: (W, H) => Math.max(1, Math.round(Math.max(W, H) / 2600)) + 1};
  const sinMapas = d => { const o = Object.assign({}, d); delete o.m; return o; };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ── En el celular: Worker ──
     {op: 'mide', id, blob} → {datos, chica}  ·  {op: 'resume', id, ds} → {med}  ·  {op: 'edita', id, blob, med, o, sem} → avances {p} y al final
     {full, fullL: JPG sRGB a resolución original sin y con destello · ver, verL, antes: 1400 px para verla en grande · g, gL, ga: miniaturas} */
  async function abre(blob) { try { return await createImageBitmap(blob, {imageOrientation: 'from-image'}); } catch (e) { throw new Error('FORMATO'); } }
  function chica(bm) { const e = Math.min(1, LADO * 2 / Math.max(bm.width, bm.height)), c = new OffscreenCanvas(Math.round(bm.width * e), Math.round(bm.height * e)), x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, c.width, c.height); return reduce(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); }
  const mini = async (src, lado, q) => { const e = Math.min(1, lado / Math.max(src.width, src.height)), c = new OffscreenCanvas(Math.round(src.width * e), Math.round(src.height * e)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c.convertToBlob({type: 'image/jpeg', quality: q}); };
  raiz.onmessage = async ev => {
    const {op, id, blob, med, o, sem} = ev.data; let bm = null;
    try {
      if (op === 'resume') return raiz.postMessage({id, med: resume(ev.data.ds)});
      bm = await abre(blob); const D = mide(chica(bm)); if (op === 'mide') { const ga = await mini(bm, 560, .82); delete D.m; return raiz.postMessage({id, datos: D, ga}); }
      const R = receta(med, o), W = bm.width, H = bm.height, M = prepara(D, R, sem), m = API.margen(W, H), T = Math.max(64, Math.min(512, Math.round(1.5e6 / W))), tira = new OffscreenCanvas(W, T + m * 2), tx = tira.getContext('2d', {willReadFrequently: true}), sal = new OffscreenCanvas(W, H), ox = sal.getContext('2d'), sal2 = new OffscreenCanvas(W, H), ox2 = sal2.getContext('2d');
      for (let y = 0; y < H; y += T) { const ya = Math.max(0, y - m), yb = Math.min(H, y + T + m), y1 = Math.min(H, y + T); tx.drawImage(bm, 0, ya, W, yb - ya, 0, 0, W, yb - ya); const [f1, f2] = franja(tx.getImageData(0, 0, W, yb - ya).data, W, H, ya, y, y1, R, M); ox.putImageData(new ImageData(f1, W, y1 - y), 0, y); ox2.putImageData(new ImageData(f2, W, y1 - y), 0, y); raiz.postMessage({id, p: y1 / H * .94}); }
      const antes = await mini(bm, 1400, .86), ga = await mini(bm, 560, .82); bm.close(); bm = null; const jpg = c => c.convertToBlob({type: 'image/jpeg', quality: .95}), full = await jpg(sal), fullL = await jpg(sal2), ver = await mini(sal, 1400, .9), verL = await mini(sal2, 1400, .9), g = await mini(sal, 560, .84), gL = await mini(sal2, 560, .84);
      raiz.postMessage({id, full, fullL, ver, verL, antes, g, gL, ga, W, H});
    } catch (e) { raiz.postMessage({id, error: String(e && e.message || e)}); } finally { if (bm) bm.close(); }
  };
})(typeof self !== 'undefined' ? self : this);

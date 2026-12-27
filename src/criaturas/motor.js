/* Motor de las criaturas: el dibujo original de Víctor puesto sobre un volumen 3D (igual que Zelda), en WebGL2 y sin librerías.
   Un solo contexto dibuja a todas las visibles en un mosaico y copia cada cuadro a su lugar en la página. */
import MALLAS from './mallas.json';
export const IDS = Object.keys(MALLAS);
const lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), N = 48;

const VS = `#version 300 es
in vec2 p; in vec3 nz; in vec4 b, f; uniform vec4 P0, P1, ang, pose, giro3, quad; uniform vec3 hop; uniform float t, zc, cara, fuerza; out vec2 u; out vec3 n, n0; out vec2 q0;
vec2 rot(vec2 q, vec2 c, float a){ float s = sin(a), k = cos(a); q -= c; return c + vec2(k*q.x - s*q.y, s*q.x + k*q.y); }
void main(){ vec3 q; q0 = p;
  if (cara > .5) { q = vec3(quad.xy + p*quad.zw, zc); u = p*vec2(.5,-.5) + .5; n0 = vec3(0.,0.,1.); }
  else { q = vec3(p, nz.z); u = p*vec2(.5,-.5) + .5; n0 = vec3(nz.xy, sqrt(max(.04, 1. - dot(nz.xy, nz.xy))));
    q.xy = rot(q.xy, P0.xy, ang.x*b.x); q.xy = rot(q.xy, P0.zw, ang.y*b.y); q.xy = rot(q.xy, P1.xy, ang.z*b.z); q.xy = rot(q.xy, P1.zw, ang.w*b.w);
    float fa = f.y*31.; q.xy += f.x*vec2(cos(t*.9 + fa)*.012, sin(t*1.5 + fa)*.03)*(1. + fuerza*.8); q.z += f.x*.12;
    q.x += f.z*(sin(t*4.6 + p.y*8. + p.x*5.)*.024 + sin(t*7.9 + p.y*15.)*.008)*(1. + fuerza*.5); q.y += f.z*(sin(t*5.7 + p.x*9.)*.018 + .008); }
  float zz = q.z - giro3.w; float cy = cos(giro3.x), sy = sin(giro3.x), cx = cos(giro3.y), sx = sin(giro3.y);
  vec3 r = vec3(cy*q.x + sy*zz, q.y, cy*zz - sy*q.x); r = vec3(r.x, cx*r.y - sx*r.z, sx*r.y + cx*r.z);
  vec3 m = vec3(cy*n0.x + sy*n0.z, n0.y, cy*n0.z - sy*n0.x); n = vec3(m.x, cx*m.y - sx*m.z, sx*m.y + cx*m.z);
  r.xy = rot(r.xy, vec2(0., hop.z), giro3.z); r.xy = vec2(r.x*pose.x, hop.z + (r.y - hop.z)*pose.y) + hop.xy; float s = 5./(5. - r.z); gl_Position = vec4(r.xy*s*pose.z, -r.z*.2, 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 u, q0; in vec3 n, n0; out vec4 o; uniform sampler2D T; uniform vec4 uv, R[3]; uniform vec3 ra; uniform float t, cara, alfa, luz, lod;
const vec3 L = vec3(-.42,.62,.66), H = vec3(-.23,.34,.912); const float K = ${(640 / 768).toFixed(6)};
vec4 ve(vec2 w){ return texture(T, vec2(w.x, w.y*K), lod); }
void main(){
  if (cara > .5) { o = texture(T, uv.xy + u*uv.zw, lod)*alfa; o.rgb *= 1. + luz*.25; o.rgb = min(o.rgb, vec3(1.)); return; }
  vec4 c = ve(u);
  for (int i = 0; i < 3; i++) if (R[i].z > 0.) { vec2 d = q0 - R[i].xy; float r = length(d)/R[i].z; if (r < 1.) { float a = ra[i], s = sin(a), k = cos(a); vec2 e = R[i].xy + vec2(k*d.x - s*d.y, s*d.x + k*d.y); c = mix(c, ve(e*vec2(.5,-.5) + .5), smoothstep(1., R[i].w, r)); } }
  if (c.a < .004) discard;
  vec3 a = normalize(n), b = normalize(n0); float d = clamp(1. + .42*(dot(a,L) - dot(b,L)), .6, 1.35), sp = pow(max(dot(a,H),0.), 34.) - pow(max(dot(b,H),0.), 34.);
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), em = smoothstep(.5, .95, mx)*smoothstep(.22, .6, (mx - mn)/max(mx, .01));
  float ba = fract(t*.11)*7. - 1.6, br = exp(-pow((q0.x*.86 - q0.y*.5 - ba)/.13, 2.))*smoothstep(.75, 1., c.a);
  vec3 g = c.rgb*d + max(sp, -.12)*.32*c.a + br*.13*(.35 + mx)*c.a; g += c.rgb*em*(.10*sin(t*2.1) + .05 + luz*(.22 + .16*sin(t*7.)));
  o = vec4(min(g, vec3(max(c.a, mx))), c.a); }`;
const Q = ['p', 'nz', 'b', 'f'], UN = ['P0', 'P1', 'ang', 'pose', 'giro3', 'quad', 'hop', 't', 'zc', 'cara', 'fuerza', 'T', 'uv', 'R', 'ra', 'alfa', 'luz', 'lod'];

export function motor(size, base) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const gl = cv.getContext('webgl2', {alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: 'low-power'}); if (!gl) throw new Error('sin WebGL2');
  const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'sombreador'); gl.attachShader(pr, x); }
  Q.forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); gl.useProgram(pr); const U = {}; for (const u of UN) U[u] = gl.getUniformLocation(pr, u); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
  const buf = (d, t) => { gl.bindBuffer(t || gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(t || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }, atr = (i, n, d) => { buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
  const I = new Uint16Array((N - 1) * (N - 1) * 6); let k = 0; for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const a = y * N + x; I.set([a, a + N, a + 1, a + 1, a + N, a + N + 1], k); k += 6; }
  const cuadro = gl.createVertexArray(); gl.bindVertexArray(cuadro); atr(0, 2, new Float32Array([-1, 1, 1, 1, -1, -1, 1, -1])); for (const i of [1, 2, 3]) gl.disableVertexAttribArray(i);
  /* baja el dibujo y arma la malla de una criatura */
  async function crear(tipo) {
    const d = MALLAS[tipo], r = await fetch(`${base}criaturas/${tipo}.webp?v=1`); if (!r.ok) throw new Error('dibujo ' + r.status); const img = await createImageBitmap(await r.blob(), {premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none'});
    const s = atob(d.v), C = 8, z = new Float32Array(N * N), P = new Float32Array(N * N * 2), NZ = new Float32Array(N * N * 3), B = new Float32Array(N * N * 4), F = new Float32Array(N * N * 4), h = 2 / (N - 1), v = (i, c) => s.charCodeAt(i * C + c) / 255;
    for (let i = 0; i < N * N; i++) { z[i] = v(i, 0) * d.z; P[i * 2] = (i % N) * h - 1; P[i * 2 + 1] = 1 - ((i / N) | 0) * h; for (let j = 0; j < 4; j++) B[i * 4 + j] = v(i, 1 + j); for (let j = 0; j < 3; j++) F[i * 4 + j] = v(i, 5 + j); }
    const at = (x, y) => z[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = (at(x - 1, y) - at(x + 1, y)) / (2 * h), b = (at(x, y + 1) - at(x, y - 1)) / (2 * h), l = Math.hypot(a, b, 1); NZ[i * 3] = a / l; NZ[i * 3 + 1] = b / l; NZ[i * 3 + 2] = z[i]; }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); atr(0, 2, P); atr(1, 3, NZ); atr(2, 4, B); atr(3, 4, F); buf(I, gl.ELEMENT_ARRAY_BUFFER);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (img.close) img.close();
    const alto = (x, y) => { const fx = clamp((x + 1) / h, 0, N - 1.01), fy = clamp((1 - y) / h, 0, N - 1.01), a = fx | 0, b = fy | 0; return lerp(lerp(at(a, b), at(a + 1, b), fx - a), lerp(at(a, b + 1), at(a + 1, b + 1), fx - a), fy - b); };
    const zm = Math.max(...z), partes = d.partes.map((p, i) => ({...p, z: alto(p.x, p.y) + .015, ojo: p.n === 'abierto' || p.n === 'feliz'})), R = new Float32Array(12); d.gira.forEach((g, i) => { R.set([g[0], g[1], g[2], tipo === 'capsula' ? .93 : .74], i * 4); });
    return {tipo, d, va, tx, partes, R, zc: zm * .45, feliz0: tipo === 'orbita' || tipo === 'mercurio'};
  }
  /* dibuja una criatura con su pose en el recuadro x,y,s (y desde arriba) */
  function pinta(m, st, x, y, s) {
    const t = st.t, w = st.w, d = m.d, suelo = d.piso, jy = st.jy, sq = 1 + (jy > 0 ? 0 : jy * .5), base = suelo ? -.86 : 0;
    gl.viewport(x, size - y - s, s, s); gl.scissor(x, size - y - s, s, s); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, m.tx); gl.uniform1f(U.lod, -.5); gl.uniform1f(U.t, t);
    const saluda = w.happy * (.5 + .5 * Math.sin(t * 9)), res = Math.sin(t * 1.6), hab = w.talk * Math.sin(t * 5.2), b1 = Math.sin(t * 1.6 + .6) * .055 + w.think * Math.sin(t * 3) * .05, H = tipo => { const [p0, p1, p2, p3] = d.p; return [p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]]; }, h = H();
    let a; const L = -(.05 + b1 + saluda * .30 + hab * .09) + w.sad * .06, Rr = .05 + Math.sin(t * 1.6 + 1.1) * .055 + saluda * .30 - hab * .09 - w.sad * .06; // brazo izquierdo gira hacia afuera con ángulo negativo
    const ant = Math.sin(t * 2.7) * .05 + st.vx * .5, ola = st.ola || 0, fl = st.flota || 0, vaiven = ola * Math.sin(t * 10); // «hola» con un brazo (celular)
    switch (m.tipo) { case 'rover': a = [ant * .8, Math.sin(t * .8) * .10 + st.lx * -.12, 0, 0]; break; case 'satelite': a = [ant * 1.6, 0, 0, 0]; break; case 'brote': a = [Math.sin(t * 1.9) * .07 - w.happy * .12 + w.sad * .2 - st.lx * .06, -Math.sin(t * 1.9 + .5) * .07 + w.happy * .12 - w.sad * .2 - st.lx * .06, 0, 0]; break; default: a = [L, Rr + (ola * .40 + vaiven * .17) * (OLA[m.tipo] || .9), ant - saluda * .1, ant * .9 + saluda * .1]; }
    if (ola > .01) { if (m.tipo === 'brote') { a[0] -= ola * .10 + vaiven * .07; a[1] += ola * .10 + vaiven * .07; } else if (m.tipo === 'rover' || m.tipo === 'satelite') a[0] += vaiven * .16; }
    gl.uniform4f(U.P0, h[0], h[1], h[2], h[3]); gl.uniform4f(U.P1, h[4], h[5], h[6], h[7]); gl.uniform4f(U.ang, a[0], a[1], a[2], a[3]); gl.uniform1f(U.fuerza, w.happy + w.think * .6);
    gl.uniform4f(U.pose, 2 - sq, sq * (1 + res * .008), .96, 0); gl.uniform4f(U.giro3, st.lx * .24 + st.giro + Math.sin(t * .7) * .035, -st.ly * .17 + w.sad * .14, Math.sin(t * 1.1) * .02 - st.lx * .035 + w.think * .045 * Math.sin(t * 3) + w.talk * .025 * Math.sin(t * 6) + ola * .05 + vaiven * .03 + fl * Math.sin(t * .9) * .035, m.zc);
    gl.uniform3f(U.hop, w.think * Math.sin(t * 2.2) * .008 + (suelo ? 0 : fl * Math.sin(t * .62) * .014), suelo ? 0 : res * .018 - w.sad * .025 + fl * Math.sin(t * 1.15) * .032, base);
    gl.uniform1f(U.luz, Math.max(w.happy * .5, w.think * .7, w.talk * .45)); gl.uniform4fv(U.R, m.R); st.rueda = (st.rueda || 0) + st.dt * (1 + w.think * 3 + w.talk * 1.5 + w.happy * 2); const g = d.gira, tau = Math.PI * 2; gl.uniform3f(U.ra, g[0] ? g[0][3] * st.rueda * tau : 0, g[1] ? g[1][3] * st.rueda * tau : 0, g[2] ? g[2][3] * st.rueda * tau : 0);
    gl.uniform1f(U.cara, 0); gl.uniform1f(U.alfa, 1); gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
    if (!m.partes.length) return; gl.bindVertexArray(cuadro); gl.vertexAttrib4f(2, 0, 0, 0, 0); gl.vertexAttrib4f(3, 0, 0, 0, 0); gl.uniform1f(U.cara, 1); gl.disable(gl.DEPTH_TEST);
    const contento = w.happy > .5 || ola > .4 || m.feliz0 && w.think < .3 && w.sad < .3 && w.talk < .3 && st.sonrie, tk = w.talk * Math.max(0, .5 + .5 * Math.sin(t * 13) * Math.sin(t * 5.3 + 1)); let guiño = 0;
    for (const p of m.partes) { let ex = 1, ey = 1, al = 1, dx = st.lx * (m.tipo === 'brote' ? .004 : .017), dy = st.ly * .015;
      if (p.ojo) { guiño++; const fz = contento || m.tipo === 'nebulosa' && guiño > 2 && w.think < .3 && w.sad < .3 && w.talk < .3 && st.sonrie; /* Nébula guiña, como en su dibujo */ if ((p.n === 'feliz') !== fz) continue; ey = Math.max(.07, 1 - st.blink * (fz ? .25 : 1)); if (w.think > .4 && !fz) ey *= .9; }
      else if (p.n === 'boca') { al = 1 - clamp(tk * 3, 0, 1); dx *= .7; dy *= .7; if (w.sad > .5) ey = -1; else ex = ey = 1 + w.happy * .12; if (al <= 0) continue; } else { al = clamp(tk * 3, 0, 1); if (al <= 0) continue; ey = .35 + tk * .75; dx *= .7; dy *= .7; }
      gl.uniform4f(U.quad, p.x + dx, p.y + dy, p.r * ex, p.r * ey); gl.uniform1f(U.zc, p.z); gl.uniform4f(U.uv, p.uv[0], p.uv[1], p.uv[2], p.uv[3]); gl.uniform1f(U.alfa, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.enable(gl.DEPTH_TEST);
  }
  return {cv, gl, crear, pinta, limpia() { gl.viewport(0, 0, size, size); gl.scissor(0, 0, size, size); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }, suelta() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }};
}
const OLA = {mercurio: .3, asteroide: .5, agujero: .4, saturno: .7}; // cuánto levanta el brazo cada quien sin deformarse ni salirse de su cuadro
export function estado(st, now) { // cada quien con su ritmo
  if (st.w) return st; Object.assign(st, {w: {talk: 0, happy: 0, think: 0, sad: 0}, t: rnd(0, 60), lx: 0, ly: 0, tx: 0, ty: 0, blink: 0, nb: now + rnd(600, 4000), ns: now + rnd(300, 2500), giro: 0, jy: 0, vx: 0, desp: 0, dt: .016, last: now, sonrie: true, talk: 0, happy: 0, think: 0});
  return st;
}
export function avanza(st, now, mood, mira, hover) {
  const dt = Math.min(.1, (now - st.last) / 1000); st.last = now; st.dt = dt; st.t += dt; const w = st.w, k = 1 - Math.exp(-dt * 7), sj = st.salto ? (now - st.salto) / 900 : 2, feliz = sj < 1.6 || hover;
  w.talk = lerp(w.talk, mood === 'talk' ? 1 : 0, k); w.think = lerp(w.think, mood === 'think' ? 1 : 0, k); w.happy = lerp(w.happy, mood === 'happy' || feliz ? 1 : 0, k * 1.4); w.sad = lerp(w.sad, mood === 'sad' && !feliz ? 1 : 0, k); const hj = st.hola ? (now - st.hola) / 1900 : 2; st.ola = lerp(st.ola || 0, hj < 1 ? 1 : 0, k); if (hj < 1) mira = [0, .1]; else if (st.ve && now < st.ve[1]) mira = [st.ve[0], .05]; st.talk = w.talk; st.think = w.think; st.happy = w.happy;
  if (sj < 1) { const p = sj; st.jy = p < .14 ? -Math.sin(p / .14 * Math.PI) * .2 : p < .8 ? Math.sin((p - .14) / .66 * Math.PI) : -Math.sin((p - .8) / .2 * Math.PI) * .16; st.giro = Math.sin(p * Math.PI * 4) * (1 - p) * .42; } else { st.jy = 0; st.giro = 0; }
  if (now > st.nb) { const p = (now - st.nb) / 170; st.blink = p >= 1 ? 0 : Math.sin(p * Math.PI); if (p >= 1) st.nb = now + (Math.random() < .2 ? 120 : rnd(1800, 5200)); } if (w.sad > .3) st.blink = Math.max(st.blink, .35 * w.sad);
  if (mira) { st.tx = mira[0]; st.ty = mira[1]; st.ns = now + 900; } else if (now > st.ns) { if (mood === 'think') { st.tx = rnd(-.8, .8); st.ty = rnd(.1, .8); st.ns = now + rnd(400, 1100); } else { st.tx = Math.random() < .45 ? 0 : rnd(-.75, .75); st.ty = Math.random() < .45 ? 0 : rnd(-.4, .5); st.ns = now + rnd(900, 3200); st.sonrie = Math.random() < .55; } }
  const kl = 1 - Math.exp(-dt * 9), ax = st.lx; st.lx = lerp(st.lx, st.tx, kl); st.vx = lerp(st.vx, clamp((st.lx - ax) / Math.max(dt, .01) * .12, -.3, .3), k); st.ly = lerp(st.ly, st.ty, kl); st.desp = lerp(st.desp, feliz || mood !== 'idle' ? 1 : 0, k);
}
export function start({live, off, base}) {
  const movil = matchMedia('(pointer: coarse)').matches, dpr = Math.min(movil ? 2 : 2, devicePixelRatio || 1), A = 1024, r = motor(A, base), modelos = new Map(), cola = new Set(); let creando = false, fps = movil ? 30 : 40, tope = movil ? 20 : 24, ult = 0, cuesta = 0, lentos = 0, turno = 0, raf = 0, px = -1, py = -1, pt = -1e9, muerto = false, calma = 0; const fijo = !!window.NOVA_SIN_TOPE; // solo para pruebas
  if (!movil) { /* solo con mouse te siguen con la mirada; en el celular flotan y saludan solos (js/fluidez.js) */ addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; pt = performance.now(); }, {passive: true}); addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; pt = performance.now(); }, {passive: true}); document.addEventListener('pointerleave', () => { pt = -1e9; }); }
  const apagar = () => { if (muerto) return; muerto = true; cancelAnimationFrame(raf); off(); try { r.suelta(); } catch (e) {} };
  r.cv.addEventListener('webglcontextlost', apagar);
  async function crea(tipo) { creando = true; try { modelos.set(tipo, await r.crear(tipo)); } catch (e) { console.warn('criatura', tipo, e); modelos.set(tipo, null); } setTimeout(() => { creando = false; calma = performance.now() + 700; }, movil ? 40 : 10); }
  function cuadro(now) {
    raf = requestAnimationFrame(cuadro); if (muerto || now - ult < 1000 / fps - 3 || !live.size) return; if (window.NovaFluidez && window.NovaFluidez.quieto) { ult = now; calma = now + 400; return; } // js/fluidez.js: el dedo está deslizando
    const gap = now - ult; ult = now; const t0 = performance.now(), W = innerWidth, H = innerHeight, L = [];
    for (const b of live) { if (!b.isConnected) { live.delete(b); continue; } const q = b.getBoundingClientRect(); if (q.width < 8 || q.bottom < -10 || q.top > H + 10 || q.right < 0 || q.left > W) continue; const m = modelos.get(b.tipo); if (m === undefined) { cola.add(b.tipo); continue; } if (m) L.push({b, m, q, s: clamp(Math.round(q.width * dpr * (b.tam < 60 ? 1.22 : 1)), 48, 512)}); }
    if (!creando && cola.size) { const t = cola.values().next().value; cola.delete(t); if (!modelos.has(t)) crea(t); }
    if (!L.length) return; L.sort((a, b) => b.s - a.s); let S = L; if (L.length > tope) { const g = L.slice(0, tope >> 1), c = L.slice(tope >> 1), n = tope - g.length; S = g; for (let i = 0; i < n; i++) S.push(c[(turno + i) % c.length]); turno = (turno + n) % c.length; }
    let i = 0; while (i < S.length) { let x = 0, y = 0, h = 0; const lote = []; r.limpia();
      for (; i < S.length; i++) { const o = S[i], s = o.s; if (x + s > A) { x = 0; y += h; h = 0; } if (y + s > A) break; o.x = x; o.y = y; x += s; h = Math.max(h, s); const st = estado(o.b.st, now); st.flota = movil ? 1 : 0; const cx = o.q.left + o.q.width / 2, cy = o.q.top + o.q.height / 2, dx = px - cx, dy = py - cy, D = Math.hypot(dx, dy); const activo = now - pt < 2600 && D < 620, k = Math.max(90, o.q.width * 1.1);
        avanza(st, now, o.b.mood, activo ? [clamp(dx / k, -1, 1), clamp(-dy / k, -1, 1)] : null, activo && D < o.q.width * .5); r.pinta(o.m, st, o.x, o.y, s); lote.push(o); }
      for (const o of lote) { const c = o.b.lienzo(o.s), g = c.getContext('2d'), sy = Math.max(0, o.b.st.jy); /* el salto mueve el lienzo para que nunca se corte */ c.style.transform = sy > .002 ? `translateY(${(-sy * 16).toFixed(1)}%)${o.b.tam < 60 ? ' scale(1.22)' : ''}` : ''; g.clearRect(0, 0, o.s, o.s); g.drawImage(r.cv, o.x, o.y, o.s, o.s, 0, 0, o.s, o.s); if (!o.b.classList.contains('vivo')) o.b.classList.add('vivo'); } if (!lote.length) break; }
    /* se adapta al equipo: si va lento baja cuadros y cantidad; si ni así puede, deja los retratos fijos */
    cuesta = lerp(cuesta || 16, Math.max(performance.now() - t0, gap - 1000 / fps), .06); if (creando || now < calma || cola.size) { cuesta = 16; return; } if (!fijo && cuesta > (movil ? 30 : 45)) { cuesta = 20; lentos++; if (fps > 20) fps = 20; else if (tope > 4) tope = Math.max(4, tope >> 1); else if (lentos > 9) apagar(); }
  }
  raf = requestAnimationFrame(cuadro); return {modelos, r};
}

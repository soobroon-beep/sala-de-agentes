/* Piezas para armar las criaturas en 3D: superficies, visores con cara animada, brazos, aros, fuego y vidrio. Todo por código, sin modelos externos. */
import * as T from 'three';
import {ConvexHull} from 'three/examples/jsm/math/ConvexHull.js';
export {T};
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const time = {value: 0};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function rng(seed) { let s = seed; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; }

/* ───── luz de estudio (reflejos) ───── */
export function studio(renderer) {
  const s = new T.Scene(), box = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color('#39425f');
  box('#ffffff', 9, -4, 5, 4, 4, 2.4); box('#cfe0ff', 4, 5, 3, 3, 1.4, 5); box('#ffffff', 5, 0, 7, -1, 6, 3); box('#b38cff', 4, 6, 0, -4, 3, 6); box('#5ce0ff', 3.4, -6, -1, -3, 3, 6); box('#33406a', 1.6, 0, -6, 2, 10, 6); box('#8fa3d8', .8, 0, 0, 9, 8, 6);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

/* ───── materiales ───── */
const RIM = `float rimF = pow(1. - saturate(abs(dot(normalize(vViewPosition), normal))), uRimP); totalEmissiveRadiance += uRim * rimF;`;
export function mat(color, o = {}) {
  const {rim, rimP = 3, glass, ...r} = o;
  const m = new T.MeshPhysicalMaterial(Object.assign({color, roughness: .42, metalness: .05, clearcoat: .5, clearcoatRoughness: .3}, r));
  if (rim) {
    m.userData.u = {uRim: {value: new T.Color(rim)}, uRimP: {value: rimP}};
    m.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData.u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimP;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + RIM + (glass ? `diffuseColor.a = mix(${glass.toFixed(2)}, 1., rimF * .9);` : '')); };
    m.customProgramCacheKey = () => 'rim' + (glass || 0);
  }
  if (glass) { m.transparent = true; m.opacity = glass; m.depthWrite = false; }
  return m;
}
export const glass = (color, a = .35, rim = color, o = {}) => mat(color, Object.assign({roughness: .08, clearcoat: 1, clearcoatRoughness: .04, glass: a, rim, rimP: 2, envMapIntensity: .45, emissive: color, emissiveIntensity: .12}, o));
export const glow = (c, i = 1.6) => new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(i), toneMapped: false});
export const metal = (c, o) => mat(c, Object.assign({metalness: .95, roughness: .28, clearcoat: .3}, o));
export const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); if (p) p.add(k); return k; };
export const group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };

/* resplandor suave detrás o alrededor */
let haloTex;
export function halo(p, color, size, x = 0, y = 0, z = 0, op = .5) {
  if (!haloTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.42)'); r.addColorStop(.7, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); haloTex = new T.CanvasTexture(c); }
  const s = new T.Sprite(new T.SpriteMaterial({map: haloTex, color, transparent: true, opacity: op, depthWrite: false, toneMapped: false})); s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); return s;
}

/* ───── superficies: cuerpo de revolución r(y) o función z(x,y) ───── */
export const sphereS = (R, sy = 1) => ({r: y => R * Math.sqrt(Math.max(0, 1 - (y / (R * sy)) ** 2)), y0: -R * sy, y1: R * sy});
export const capsuleS = (R, h) => ({r: y => { const a = Math.max(0, Math.abs(y) - h); return a >= R ? 0 : Math.sqrt(R * R - a * a); }, y0: -R - h, y1: R + h});
export const eggS = (R, H, k = .22) => ({r: y => { const t = clamp(y / H, -1, 1); return R * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - k * t); }, y0: -H, y1: H});
export function lathe(S, n = 64, m = 48, y0 = S.y0, y1 = S.y1) { // u = vuelta (0.5 = frente), v = altura
  const pts = []; for (let i = 0; i <= m; i++) { const a = -Math.cos(i / m * Math.PI); const y = y0 + (y1 - y0) * (a + 1) / 2; pts.push(new T.Vector2(Math.max(1e-4, S.r(y)), y)); }
  const g = new T.LatheGeometry(pts, n, Math.PI, Math.PI * 2), uv = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, (ps.getY(i) - y0) / (y1 - y0)); return g;
}
export const zOf = S => S.z || ((x, y) => { const r = S.r(y); return Math.sqrt(Math.max(0, r * r - x * x)); });

const outline = (t, pw) => { const c = Math.cos(t), s = Math.sin(t); if (!Array.isArray(pw)) return [Math.sign(c) * Math.abs(c) ** (2 / pw), Math.sign(s) * Math.abs(s) ** (2 / pw)];
  for (let i = 0; i < pw.length; i++) { const [ax, ay] = pw[i], [bx, by] = pw[(i + 1) % pw.length], ex = bx - ax, ey = by - ay, d = c * ey - s * ex; if (Math.abs(d) < 1e-6) continue; const k = (ax * ey - ay * ex) / d, u = Math.abs(ex) > Math.abs(ey) ? (c * k - ax) / ex : (s * k - ay) / ey; if (k > 0 && u >= -1e-4 && u <= 1.0001) return [c * k, s * k]; } return [c, s]; };
/* parche superelíptico pegado al frente del cuerpo (visor, panel, emblema). uv en -1..1 */
export function patch(S, cx, cy, w, h, pw = 2.6, lift = .02, dome = 0) {
  const z = zOf(S), N = 20, M = 56, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const r = i / N, t = j / M * Math.PI * 2, [ou, ov] = outline(t, pw), u = ou * r, v = ov * r, x = cx + u * w, y = cy + v * h; pos.push(x, y, z(x, y) + lift + dome * (1 - r * r)); uv.push(u, v); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function frame(S, cx, cy, w, h, pw, t, lift = .02, flat = 1) {
  const z = zOf(S), pts = []; for (let j = 0; j < 72; j++) { const [ou, ov] = outline(j / 72 * Math.PI * 2, pw), x = cx + ou * w, y = cy + ov * h; pts.push(V(x, y, z(x, y) + lift)); }
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts, true, 'centripetal'), 144, t, flat < 1 ? 5 : 10, true);
}

/* ───── la cara: ojos de luz que miran, parpadean, sonríen y hablan (se dibuja en el propio visor) ───── */
const FACE = `
uniform float uT,uBlink,uHappy,uTalk,uSad,uShow,uGap,uEye,uMouth,uDot; uniform vec2 uLook; uniform vec3 uEyeC; uniform vec2 uOff; uniform float uAsp;
float sEl(vec2 p, vec2 r){ float k = length(p/r); return (k-1.)*min(r.x,r.y); }
float arcD(vec2 p, float r, float w, float a){ float t = atan(p.x,p.y); float d = abs(length(p)-r)-w; float e = abs(t)-a; return max(d, e*r); }
vec4 faceF(vec2 uv){ vec2 p = vec2(uv.x*uAsp, uv.y) - uOff - uLook*vec2(.16,.13); float aa = max(fwidth(p.x),.004)*1.2; float m = 0., g = 0.;
  for(int i=0;i<2;i++){ float s = i==0?-1.:1.; vec2 q = p - vec2(s*uGap + uLook.x*.03*s, .1); q.x *= 1. + .10*s*uLook.x;
    float op = max(.06, 1.-uBlink); float dO = sEl(q, vec2(.15,.235*op)*uEye); float dH = arcD(q+vec2(0.,.09*uEye), .17*uEye, .042*uEye, 1.25);
    float d = mix(dO, dH, step(.5,uHappy)); m = max(m, 1.-smoothstep(-aa,aa,d)); g = max(g, exp(-max(d,0.)*9.)); }
  vec2 b = p - vec2(uLook.x*.03, -.24); float dM; if(uTalk>.02){ dM = sEl(b+vec2(0.,.02), vec2(.10,.025+.10*uTalk)); } else { vec2 c = uSad>.5 ? vec2(b.x,b.y+.12) : vec2(b.x,-(b.y-.06)); dM = arcD(c, .115, .026, 1.12); }
  float mm = (1.-smoothstep(-aa,aa,dM))*uMouth; float led = mix(1., .72+.28*smoothstep(.25,.6, sin(uv.x*uAsp*95.)*.5+.5)*smoothstep(.2,.6, sin(uv.y*95.)*.5+.5), uDot);
  return vec4(uEyeC*(max(m*led,mm*.95)*1.5) + uEyeC*max(g, exp(-max(dM,0.)*14.)*.6*uMouth)*.22, max(m,mm))*uShow; }`;
export function faceU(eye, o = {}) { return {uT: time, uBlink: {value: 0}, uHappy: {value: 0}, uTalk: {value: 0}, uSad: {value: 0}, uShow: {value: 1}, uGap: {value: o.gap || .42}, uEye: {value: (o.eye || 1) * 1.22}, uMouth: {value: o.mouth == null ? 1 : o.mouth}, uDot: {value: o.dot == null ? .8 : o.dot}, uLook: {value: new T.Vector2()}, uEyeC: {value: new T.Color(eye)}, uOff: {value: new T.Vector2(o.ox || 0, o.oy || 0)}, uAsp: {value: o.asp || 1.35}}; }
export function faceMat(base, eye, o = {}) {
  const u = faceU(eye, o), m = new T.MeshPhysicalMaterial(Object.assign({color: base, roughness: .12, metalness: .1, clearcoat: 1, clearcoatRoughness: .05}, o.m || {}));
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;\n' + (o.extra || '') + FACE).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec4 fc = faceF(vF); totalEmissiveRadiance += fc.rgb; ${o.back || `totalEmissiveRadiance += diffuseColor.rgb * .35 * (1.-dot(vF,vF)*.6);`} ${o.clear ? `diffuseColor.a = clamp(fc.a + ${o.clear.toFixed(2)}, 0., 1.);` : ''}`); };
  m.customProgramCacheKey = () => 'face' + (o.key || '') + (o.clear || 0); if (o.clear) { m.transparent = true; m.depthWrite = false; } return {m, u};
}

/* ───── texturas dibujadas ───── */
export function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; return t; }

/* poliedro de caras planas (asteroide, cristal): intersección de planos. Devuelve geometría con el id de cada cara */
export function poly(n, R, seed, jit = .25, sy = 1) {
  const r = rng(seed), N = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996 + (r() - .5) * jit * 2, q = Math.sqrt(1 - y * y); N.push({n: V(Math.cos(a) * q, y + (r() - .5) * jit * .5, Math.sin(a) * q).normalize(), d: R * (1 + (r() - .5) * .07)}); }
  const H = new ConvexHull().setFromPoints(N.map(k => k.n.clone().divideScalar(k.d))), idx = new Map(H.vertices.map((v, i) => [v.point, i])), dual = N.map(k => k.n.clone().divideScalar(k.d)), find = q => dual.findIndex(d => d.distanceToSquared(q) < 1e-12), F = N.map(() => []);
  for (const f of H.faces) { const v = f.normal.clone().divideScalar(f.normal.dot(f.edge.head().point)); let e = f.edge; do { const k = find(e.head().point); if (k >= 0) F[k].push(v); e = e.next; } while (e !== f.edge); }
  const P = [], C = [], E = []; N.forEach((k, i) => { const L = F[i]; if (L.length < 3) return; const c = V(); L.forEach(v => c.add(v)); c.divideScalar(L.length); const a = V(k.n.y, k.n.z, k.n.x).cross(k.n).normalize(), b = k.n.clone().cross(a); L.sort((p, q) => Math.atan2(p.clone().sub(c).dot(b), p.clone().sub(c).dot(a)) - Math.atan2(q.clone().sub(c).dot(b), q.clone().sub(c).dot(a)));
    for (let j = 0; j < L.length; j++) { const p = L[j], q = L[(j + 1) % L.length], h = V().crossVectors(p.clone().sub(c), q.clone().sub(c)).length() / Math.max(.01, p.distanceTo(q)); P.push(c.x, c.y * sy, c.z, p.x, p.y * sy, p.z, q.x, q.y * sy, q.z); C.push(i, i, i); E.push(h, 0, 0); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('cell', new T.Float32BufferAttribute(C, 1)); g.setAttribute('edge', new T.Float32BufferAttribute(E, 1)); g.computeVertexNormals(); return {g, N};
}
export function pick(g, keep) { // solo las caras que cumplan
  const p = g.attributes.position, id = g.attributes.cell, P = [], v = V(); for (let i = 0; i < p.count; i += 3) if (keep(id.getX(i))) for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, i + j); P.push(v.x, v.y, v.z); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.computeVertexNormals(); return o;
}

/* ───── formas orgánicas (gelatina, metal líquido, nebulosa): campo de distancia → malla suave ───── */
export const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); };
export const dSph = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const dEll = (x, y, z, cx, cy, cz, rx, ry, rz) => { const k = Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz); return (k - 1) * Math.min(rx, ry, rz); };
export const dCap = (x, y, z, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); };
export function blob(f, B, n = 52) { // «surface nets»
  const [x0, y0, z0, x1, y1, z1] = B, s = Math.max(x1 - x0, y1 - y0, z1 - z0) / n, nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, D = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[I(i, j, k)] = f(x0 + i * s, y0 + j * s, z0 + k * s);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], F = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const d = []; let m = 0; for (let c = 0; c < 8; c++) { const v = D[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; d.push(v); if (v < 0) m |= 1 << c; } if (!m || m === 255) continue; let X = 0, Y = 0, Z = 0, q = 0;
    for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) { const t = d[a] / (d[a] - d[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; q++; }
    id[I(i, j, k)] = P.length / 3; P.push(x0 + (i + X / q) * s, y0 + (j + Y / q) * s, z0 + (k + Z / q) * s); }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? F.push(a, b, c, a, c, d) : F.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[I(i, j, k)] < 0;
    if (a !== D[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], a);
    if (a !== D[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], a);
    if (a !== D[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], a); }
  const g = new T.BufferGeometry(), N = [], e = s * .5; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], n = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); N.push(n.x, n.y, n.z); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(F); return g;
}
export const surfOf = (f, zMax) => ({z: (x, y) => { let z = zMax; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < .002) break; z -= Math.max(.004, d * .7); if (z < -.5) return 0; } return z; }});

/* tubo que se adelgaza a lo largo de una curva */
export function taper(pts, r0, r1, seg = 28, rad = 12, bulge = 0, flat = 1) {
  const c = new T.CatmullRomCurve3(pts.map(p => V(...p))), g = new T.TubeGeometry(c, seg, 1, rad, false), p = g.attributes.position, uv = g.attributes.uv, v = V(), q = V();
  for (let i = 0; i <= seg; i++) { const t = i / seg, r = Math.max(.002, r0 + (r1 - r0) * t + bulge * Math.sin(t * Math.PI)); c.getPointAt(t, q); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(q).multiplyScalar(r); v.z *= flat; v.add(q); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}

/* fuego / propulsores */
export function flameMat(a, b, o = {}) {
  return new T.ShaderMaterial({transparent: true, depthWrite: false, side: o.side || T.FrontSide, toneMapped: false, uniforms: {uT: time, a: {value: new T.Color(a)}, b: {value: new T.Color(b)}, k: {value: o.k == null ? 1 : o.k}, w: {value: o.wob == null ? .06 : o.wob}, ph: {value: o.ph || 0}},
    vertexShader: `uniform float uT,w,ph; varying vec2 vU; varying float vN; void main(){ vU=uv; vec3 p=position; float s=uv.UAX; p.x += sin(uT*9.+ph+s*7.)*w*s; p.z += cos(uT*8.+ph+s*6.)*w*s*.5; vec4 m=modelViewMatrix*vec4(p,1.); vN=abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }`.replace('UAX', o.axis || 'y'),
    fragmentShader: `uniform vec3 a,b; uniform float k; varying vec2 vU; varying float vN; void main(){ float s=vU.UAX; vec3 c=mix(a*1.25,b,smoothstep(0.,.75,s)); c=mix(b,c,smoothstep(.0,.75,vN)); gl_FragColor=vec4(c,(1.-smoothstep(.45,1.,s)*k)*mix(.55,1.,vN));\n#include <colorspace_fragment>\n }`.replace('UAX', o.axis || 'y')});
}
export function jet(p, r, len, a, b, x = 0, y = 0, z = 0) { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new T.Vector2(r * (1 - t) ** .8 * (1 + .7 * Math.sin(t * 2.6)) + .001, -len * t)); } return mesh(new T.LatheGeometry(pts, 20), flameMat(a, b, {wob: .03, ph: x * 5}), p, x, y, z); }

/* aro plano tipo Saturno */
export function ring(R, w, h, seg = 96) { const s = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; s.push(new T.Vector2(R + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .5 * w, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .8 * h)); } return new T.LatheGeometry(s, seg); }

/* brazo flotante: hombro → antebrazo → mano con dedos. Cuelga hacia -y */
export function arm(p, side, o) {
  const g = group(p, side * o.x, o.y, o.z || 0), k = o.s || 1; g.scale.setScalar(k);
  if (o.joint) mesh(new T.SphereGeometry(.1, 18, 14), o.joint, g);
  if (o.shoulder) { const s = mesh(new T.SphereGeometry(.17, 22, 18), o.shoulder, g, side * .02, .02); s.scale.set(1, .95, .95); }
  if (o.upper) mesh(new T.CapsuleGeometry(.065, .12, 6, 14), o.upper, g, side * .04, -.13).rotation.z = side * .25;
  const f = group(g, side * .09, -.27); f.rotation.z = side * .12;
  mesh(taper([[0, .13, 0], [0, .02, 0], [0, -.16, 0], [0, -.2, 0]], .1, .13, 16, 18, .045), o.m, f); mesh(new T.SphereGeometry(.1, 18, 12), o.m, f, 0, .13).scale.y = .6;
  if (o.lamp) { const l = mesh(new T.SphereGeometry(.055, 16, 12), o.lamp, f, side * .06, -.03, .135); l.scale.set(.85, 1.25, .4); }
  const h = group(f, 0, -.27); if (o.jet) { mesh(new T.CylinderGeometry(.12, .1, .07, 20), o.cuff || o.joint, h, 0, .05); g.jet = jet(h, .085, .26, o.jet[0], o.jet[1], 0, .02); g.fore = f; g.hand = h; return g; }
  mesh(new T.CylinderGeometry(.095, .095, .05, 20), o.cuff || o.joint || o.m, h, 0, .055); const hm = o.hand || o.m;
  mesh(new T.SphereGeometry(.105, 18, 14), hm, h, 0, -.03).scale.set(1, .95, .72);
  for (let i = 0; i < 3; i++) { const a = (i - 1) * .5, q = group(h, (i - 1) * .06, -.09, .02); q.rotation.z = a * .5; q.rotation.x = .35; mesh(new T.CapsuleGeometry(.032, .06, 4, 10), hm, q, 0, -.03); const q2 = group(q, 0, -.075); q2.rotation.x = -.7; mesh(new T.CapsuleGeometry(.029, .03, 4, 10), hm, q2, 0, -.02); }
  const th = group(h, -side * .09, -.03, .05); th.rotation.z = -side * .7; mesh(new T.CapsuleGeometry(.032, .05, 4, 10), hm, th, 0, -.03);
  g.fore = f; g.hand = h; return g;
}
/* oreja / tapa lateral */
export function ear(p, side, x, y, m, lamp, r = .2, z = 0) { const g = group(p, side * x, y, z); g.rotation.z = side * -Math.PI / 2; mesh(new T.CylinderGeometry(r * .86, r, .12, 32), m, g); mesh(new T.TorusGeometry(r * .86, .025, 10, 32), m, g, 0, .06).rotation.x = Math.PI / 2; if (lamp) mesh(new T.CylinderGeometry(r * .55, r * .55, .02, 28), lamp, g, 0, .075); return g; }
export function antenna(p, x, y, z, len, tilt, m, ball, r = .1, fwd = 0) { const g = group(p, x, y, z); g.rotation.set(fwd, 0, tilt); mesh(new T.CylinderGeometry(.075, .11, .09, 20), m, g, 0, .03); mesh(new T.CylinderGeometry(.022, .03, len, 12), m, g, 0, len / 2); g.ball = mesh(new T.SphereGeometry(r, 22, 18), ball, g, 0, len + r * .7); return g; }
export function star4(R, r, d) { const s = new T.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .03, bevelSegments: 2}).center(); }
export function gear(R, n, d, hole = .4) { const s = new T.Shape(), N = n * 4; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, q = i % 4 < 2 ? R : R * .78; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } const h = new T.Path(); h.absarc(0, 0, R * hole, 0, Math.PI * 2, true); s.holes.push(h); return new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1}).center(); }

/* galaxia pintada por código (visible en cualquier malla con uv o por posición) */
export const NOISE = `float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return n3(p)*.55+n3(p*2.1+3.)*.28+n3(p*4.3+7.)*.17; }
float stars(vec3 p,float d){ vec3 q=p*d; vec3 i=floor(q),f=fract(q)-.5; float h=h3(i+3.7); return h>.86? smoothstep(.22,.0,length(f-(vec3(h3(i+1.3),h3(i+5.1),h3(i+9.2))-.5)*.5))*(.4+.6*fract(h*57.)) : 0.; }`;
export function nebMat(o) { // piel de nebulosa: color por posición, estrellas y borde de luz
  const u = {uT: time, c1: {value: new T.Color(o.c1)}, c2: {value: new T.Color(o.c2)}, c3: {value: new T.Color(o.c3)}, rm: {value: new T.Color(o.rim)}, wb: {value: o.wob || 0}};
  const m = new T.MeshPhysicalMaterial(Object.assign({color: '#ffffff', roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .08}, o.m || {}));
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uT,wb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; transformed += objectNormal*wb*(sin(uT*2.1+position.y*4.+position.x*2.)+sin(uT*1.6+position.x*5.-position.z*3.))*.5; transformed.x += wb*1.6*sin(uT*1.7+position.y*2.4)*smoothstep(-.6,-1.4,position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uT; uniform vec3 c1,c2,c3,rm;\n' + NOISE).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float nb=fb(vP*${(o.freq || 1.5).toFixed(2)}+vec3(0.,uT*.05,0.)), fl=fb(vP*${((o.freq || 1.5) * 1.9).toFixed(2)}+9.-vec3(uT*.04)); vec3 nc=mix(c1,c2,smoothstep(.35,.65,nb${o.grad || ''})); float hot=pow(smoothstep(.42,.8,fl),1.5); nc=mix(nc,c3,hot*${(o.hot == null ? .8 : o.hot).toFixed(2)});
      float st=stars(vP+.013*uT*0.,9.)+stars(vP+4.,15.)*.7; float rf=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),${(o.rimP || 2.2).toFixed(1)});
      diffuseColor.rgb=nc*.55; totalEmissiveRadiance += nc*${(o.lit || .5).toFixed(2)} + hot*c3*.35 + vec3(1.,.95,1.)*st*1.1*(.7+.3*sin(uT*2.+vP.x*20.)) + rm*rf; ${o.a ? `diffuseColor.a=mix(${o.a.toFixed(2)},1.,max(rf,hot*.4));` : ''}`); };
  m.customProgramCacheKey = () => 'neb' + JSON.stringify([o.freq, o.grad, o.hot, o.rimP, o.lit, o.a]); if (o.a) { m.transparent = true; m.depthWrite = o.dw !== false; } m.userData.u = u; return m;
}
export function spiralMat(o) { // galaxia espiral / disco del agujero negro
  return new T.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, uniforms: {uT: time, c1: {value: new T.Color(o.c1)}, c2: {value: new T.Color(o.c2)}, core: {value: new T.Color(o.core)}, bg: {value: new T.Color(o.bg || '#000')}, hole: {value: o.hole || 0}, look: {value: new T.Vector2()}, sp: {value: o.sp || .5}, bl: {value: 0}, asp: {value: o.asp || 1}},
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + `uniform float uT,hole,sp,bl,asp; uniform vec2 look; uniform vec3 c1,c2,core,bg; varying vec2 vU;
      void main(){ vec2 p=vU*vec2(asp,1.)-look*.22; float r=length(p); float a=atan(p.y,p.x); vec3 c; float al;
      if(hole>0.){ float R=hole*(1.-bl*.55); float sw=a+3.2/(r+.25)-uT*sp; float s=n3(vec3(cos(sw)*2.2,sin(sw)*2.2,r*9.))*.6+n3(vec3(cos(sw)*5.,sin(sw)*5.,r*16.+3.))*.5; float band=smoothstep(R*.92,R*1.18,r); float fall=smoothstep(1.05,R,r);
        c=mix(bg,mix(c1,c2,smoothstep(.35,.75,s)),smoothstep(.28,.75,s)*band); c+=core*pow(max(0.,1.-abs(r-R*1.12)/(.16)),3.)*1.1; c+=c2*pow(s,3.)*fall*.9*band; c+=vec3(1.)*stars(vec3(vU*2.,1.),7.)*.6*band; c*=smoothstep(R*.86,R*1.06,r); al=1.; }
      else { float sw=a*2.+log(r+.06)*4.2-uT*sp; float arm=pow(.5+.5*sin(sw),2.6); float s=n3(vec3(p*7.,uT*.1)); float d=exp(-r*2.1); vec3 ac=mix(c1,c2,smoothstep(.15,.75,r+s*.25)); c=ac*arm*(.45+s)*2.3*smoothstep(1.05,.2,r)+core*exp(-r*r*34.)*1.6+ac*d*.4+vec3(1.)*stars(vec3(p*2.4,2.),6.)*.9; al=${o.solid ? '1.' : 'clamp(max(max(c.r,c.g),c.b)*1.15,0.,1.)*smoothstep(1.,.7,length(vU))'}; ${o.solid ? 'c+=bg;' : ''} }
      gl_FragColor=vec4(c,al); #include <colorspace_fragment>
      }`.replace(' #include', '\n#include')});
}

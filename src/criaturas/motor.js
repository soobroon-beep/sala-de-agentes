/* Motor: un solo WebGL dibuja a todas las criaturas visibles en un mosaico y copia cada cuadro a su lugar en la página. */
import {T, studio, time} from './kit.js';
import {M} from './modelos.js';
const lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function crear(renderer, env, tipo) {
  const sc = new T.Scene(); sc.environment = env; sc.environmentIntensity = .75;
  const k = new T.DirectionalLight('#fff4e6', 2.2); k.position.set(-3, 5, 5); const r = new T.DirectionalLight('#8f9dff', 1.6); r.position.set(4, 1, -4); sc.add(k, r, new T.HemisphereLight('#cfdcff', '#2a2440', .5));
  const cam = new T.PerspectiveCamera(24, 1, .1, 40); cam.position.set(0, .35, 8.4); cam.lookAt(0, 0, 0);
  const m = M[tipo](), piv = new T.Group(), esc = new T.Group(); m.g.updateMatrix(); esc.scale.setScalar(m.k || 1); esc.add(m.g); piv.add(esc); piv.position.y = m.dy || 0; sc.add(piv);
  const fondos = []; m.g.traverse(o => { if (o.isSprite && o.scale.x >= 2) fondos.push([o.material, o.material.opacity]); });
  return {sc, cam, m, piv, pose(st, t) { for (const [f, op] of fondos) f.opacity = op * Math.max(0, Math.cos(st.giro));
    const f = m.face, w = st.w;
    f.uLook.value.set(st.lx, st.ly); f.uBlink.value = st.blink; f.uHappy.value = w.happy > .5 || (tipo === 'orbita' || tipo === 'mercurio') && w.think < .3 && w.sad < .3 && w.talk < .3 && st.sonrie ? 1 : 0;
    f.uTalk.value = w.talk * Math.max(0, .5 + .5 * Math.sin(t * 13) * Math.sin(t * 5.3 + 1)); f.uSad.value = w.sad > .5 ? 1 : 0; if (m.wake) f.uShow.value = st.desp;
    time.value = t; m.anim(t, st, w); const jy = st.jy, s = 1 + (jy > 0 ? 0 : jy * .5);
    piv.position.y = (m.dy || 0) + (m.ground ? 0 : Math.sin(t * 1.6) * .055) - w.sad * .06; piv.position.x = w.think * Math.sin(t * 2.2) * .02;
    piv.rotation.set(-st.ly * .2 + w.sad * .16, -.15 + st.lx * .5 + st.giro, Math.sin(t * 1.1) * .025 - st.lx * .04 + w.think * .05 * Math.sin(t * 3)); piv.scale.set(2 - s, s, 2 - s);
    if (m.head) { m.head.rotation.y = st.lx * .28; m.head.rotation.x = -st.ly * .16; m.head.rotation.z = w.think * .1 * Math.sin(t * 1.3) + w.talk * .05 * Math.sin(t * 6); }
  }};
}
export function estado(st, now) { // cada quien con su ritmo
  if (st.w) return st; Object.assign(st, {w: {talk: 0, happy: 0, think: 0, sad: 0}, t: rnd(0, 60), lx: 0, ly: 0, tx: 0, ty: 0, blink: 0, nb: now + rnd(600, 4000), ns: now + rnd(300, 2500), giro: 0, jy: 0, desp: 0, dt: .016, last: now, sonrie: true, talk: 0, happy: 0, think: 0});
  return st;
}
export function avanza(st, now, mood, mira, hover) {
  const dt = Math.min(.1, (now - st.last) / 1000); st.last = now; st.dt = dt; st.t += dt; const w = st.w, k = 1 - Math.exp(-dt * 7), sj = st.salto ? (now - st.salto) / 900 : 2, feliz = sj < 1.6 || hover;
  w.talk = lerp(w.talk, mood === 'talk' ? 1 : 0, k); w.think = lerp(w.think, mood === 'think' ? 1 : 0, k); w.happy = lerp(w.happy, mood === 'happy' || feliz ? 1 : 0, k * 1.4); w.sad = lerp(w.sad, mood === 'sad' && !feliz ? 1 : 0, k); st.talk = w.talk; st.think = w.think; st.happy = w.happy;
  if (sj < 1) { const p = sj; st.jy = p < .14 ? -Math.sin(p / .14 * Math.PI) * .2 : p < .8 ? Math.sin((p - .14) / .66 * Math.PI) : -Math.sin((p - .8) / .2 * Math.PI) * .16; const q = clamp((p - .14) / .66, 0, 1); st.giro = (q * q * (3 - 2 * q)) * Math.PI * 2; } else { st.jy = 0; st.giro = 0; }
  if (now > st.nb) { const p = (now - st.nb) / 170; st.blink = p >= 1 ? 0 : Math.sin(p * Math.PI); if (p >= 1) st.nb = now + (Math.random() < .2 ? 120 : rnd(1800, 5200)); } if (w.sad > .3) st.blink = Math.max(st.blink, .35 * w.sad);
  if (mira) { st.tx = mira[0]; st.ty = mira[1]; st.ns = now + 900; } else if (now > st.ns) { if (mood === 'think') { st.tx = rnd(-.8, .8); st.ty = rnd(.1, .8); st.ns = now + rnd(400, 1100); } else { st.tx = Math.random() < .45 ? 0 : rnd(-.75, .75); st.ty = Math.random() < .45 ? 0 : rnd(-.4, .5); st.ns = now + rnd(900, 3200); st.sonrie = Math.random() < .55; } }
  const kl = 1 - Math.exp(-dt * 9); st.lx = lerp(st.lx, st.tx, kl); st.ly = lerp(st.ly, st.ty, kl); st.desp = lerp(st.desp, feliz || mood !== 'idle' ? 1 : 0, k);
}
export function motor(size, alpha = true) {
  const r = new T.WebGLRenderer({antialias: true, alpha, powerPreference: 'low-power', preserveDrawingBuffer: false}); r.setPixelRatio(1); r.setSize(size, size, false); r.toneMapping = T.NeutralToneMapping; r.setClearColor(0, 0); r.debug.checkShaderErrors = false; return r;
}
export function start({live, off}) {
  const movil = matchMedia('(pointer: coarse)').matches, dpr = Math.min(movil ? 2 : 2, devicePixelRatio || 1), A = 1024, r = motor(A), env = studio(r), modelos = new Map(), cola = new Set(); let creando = false, fps = movil ? 30 : 40, tope = movil ? 12 : 24, ult = 0, cuesta = 0, lentos = 0, turno = 0, raf = 0, px = -1, py = -1, pt = -1e9, muerto = false, calma = 0; const fijo = !!window.NOVA_SIN_TOPE; // solo para pruebas
  r.setScissorTest(true); r.autoClear = true;
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; pt = performance.now(); }, {passive: true}); addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; pt = performance.now(); }, {passive: true}); document.addEventListener('pointerleave', () => { pt = -1e9; });
  const apagar = () => { if (muerto) return; muerto = true; cancelAnimationFrame(raf); off(); try { r.dispose(); r.forceContextLoss(); } catch (e) {} };
  r.domElement.addEventListener('webglcontextlost', apagar);
  async function crea(tipo) { creando = true; try { const m = crear(r, env, tipo); try { await r.compileAsync(m.sc, m.cam); } catch (e) {} modelos.set(tipo, m); } catch (e) { console.warn('criatura', tipo, e); modelos.set(tipo, null); } setTimeout(() => { creando = false; calma = performance.now() + 700; }, movil ? 120 : 30); }
  function cuadro(now) {
    raf = requestAnimationFrame(cuadro); if (muerto || now - ult < 1000 / fps - 3 || !live.size) return; if (window.NovaFluidez && window.NovaFluidez.quieto) { ult = now; calma = now + 400; return; } // js/fluidez.js: el dedo está deslizando
    const gap = now - ult; ult = now; const t0 = performance.now(), W = innerWidth, H = innerHeight, L = [];
    for (const b of live) { if (!b.isConnected) { live.delete(b); continue; } const q = b.getBoundingClientRect(); if (q.width < 8 || q.bottom < -10 || q.top > H + 10 || q.right < 0 || q.left > W) continue; const m = modelos.get(b.tipo); if (m === undefined) { cola.add(b.tipo); continue; } if (m) L.push({b, m, q, s: clamp(Math.round(q.width * dpr * (b.tam < 60 ? 1.22 : 1)), 48, 420)}); }
    if (!creando && cola.size) { const t = cola.values().next().value; cola.delete(t); if (!modelos.has(t)) crea(t); }
    if (!L.length) return; L.sort((a, b) => b.s - a.s); let S = L; if (L.length > tope) { const g = L.slice(0, tope >> 1), c = L.slice(tope >> 1), n = tope - g.length; S = g; for (let i = 0; i < n; i++) S.push(c[(turno + i) % c.length]); turno = (turno + n) % c.length; }
    let i = 0; while (i < S.length) { let x = 0, y = 0, h = 0; const lote = []; r.setViewport(0, 0, A, A); r.setScissor(0, 0, A, A); r.clear(); r.autoClear = false;
      for (; i < S.length; i++) { const o = S[i], s = o.s; if (x + s > A) { x = 0; y += h; h = 0; } if (y + s > A) break; o.x = x; o.y = y; x += s; h = Math.max(h, s); const st = estado(o.b.st, now), cx = o.q.left + o.q.width / 2, cy = o.q.top + o.q.height / 2, dx = px - cx, dy = py - cy, D = Math.hypot(dx, dy); const activo = now - pt < 2600 && D < 620, k = Math.max(90, o.q.width * 1.1);
        avanza(st, now, o.b.mood, activo ? [clamp(dx / k, -1, 1), clamp(-dy / k, -1, 1)] : null, activo && !movil && D < o.q.width * .5); o.m.pose(st, st.t); r.setViewport(o.x, A - o.y - s, s, s); r.setScissor(o.x, A - o.y - s, s, s); r.render(o.m.sc, o.m.cam); lote.push(o); }
      r.autoClear = true; for (const o of lote) { const c = o.b.lienzo(o.s), g = c.getContext('2d'), sy = Math.max(0, o.b.st.jy); /* el salto mueve el lienzo para que nunca se corte */ c.style.transform = sy > .002 ? `translateY(${(-sy * 16).toFixed(1)}%)${o.b.tam < 60 ? ' scale(1.22)' : ''}` : ''; g.clearRect(0, 0, o.s, o.s); g.drawImage(r.domElement, o.x, o.y, o.s, o.s, 0, 0, o.s, o.s); if (!o.b.classList.contains('vivo')) o.b.classList.add('vivo'); } if (!lote.length) break; }
    /* se adapta al equipo: si va lento baja cuadros y cantidad; si ni así puede, deja los retratos fijos */
    cuesta = lerp(cuesta || 16, Math.max(performance.now() - t0, gap - 1000 / fps), .06); if (creando || now < calma || cola.size) { cuesta = 16; return; } if (!fijo && cuesta > (movil ? 30 : 45)) { cuesta = 20; lentos++; if (fps > 20) fps = 20; else if (tope > 4) tope = Math.max(4, tope >> 1); else if (lentos > 9) apagar(); }
  }
  raf = requestAnimationFrame(cuadro); return {modelos, r};
}

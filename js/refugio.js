/* NOVA AGENTS · «El refugio»: el lugar donde viven y trabajan los agentes. Cabaña de cristal con aurora, chimenea, sillón, escritorios y pizarrón.
   · El cuarto es un render 3D (src/refugio/) en dos formas: ancha (PC) y alta (celular). Las criaturas son las de siempre (<nova-bot>): aquí solo se mueven de lugar.
   · Caminan por el piso de verdad (esquivan muebles y pasan por detrás de ellos), trabajan en su lugar y le LLEVAN la carpeta al que sigue.
   · Lo que hacen viene de los eventos reales de la sala (misma interfaz que SalaScene.Scene: on, reset, destroy) o de la última vuelta del servidor (ronda). Sin trabajo, descansan: no se inventa actividad.
   · Fluido: todo lo que se mueve es transform u opacity; la página solo calcula la ruta al empezar a caminar. */
(function () {
  'use strict';
  const BASE = ((document.currentScript && document.currentScript.src) || '').replace(/js\/refugio\.js.*$/, ''), V = '?v=1', RM = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])), zz = ms => new Promise(r => setTimeout(r, ms)), az = (a, b) => a + Math.random() * (b - a), di = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const limpio = t => String(t || '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim(), corta = (t, n) => t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t;
  const HACE = {market: 'Lee el mercado', backtest: 'Prueba la idea', bots: 'Revisa tus bots', web: 'Busca en internet', novahub: 'Lee Nova Hub', agenda: 'Lee tu agenda', github: 'Revisa GitHub', sentinel: 'Revisa servidores', security: 'Busca riesgos', retest: 'Vuelve a probar'};
  const haceTxt = t => HACE[t] || (/^inspect_/.test(t || '') ? 'Abre la app y la prueba' : ((window.SalaOpciones || {}).FUENTES || {})[t] ? 'Lee ' + window.SalaOpciones.FUENTES[t].n.toLowerCase() : 'Usa su herramienta');

  /* ───────── plano del cuarto (medidas del render: refugio/plano.json) ───────── */
  let PLANO = null; const pidePlano = () => PLANO || (PLANO = fetch(BASE + 'refugio/plano.json' + V).then(r => r.json()));
  const rot = (r, x, y) => { const a = r * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  function mapa(F) {
    const p = F.pos, alta = F.forma === 'alta', [cx, cy, mk] = p.mesas, [hx, hy] = p.chim, [sx, sy] = p.sofa, [bx, by] = p.baja, [rx, ry] = p.red, [zx, zy, zr, zw] = p.piz, ks = alta ? .84 : 1, kc = alta ? .86 : 1, fr = rot(zr, 0, -1), ta = rot(zr, 1, 0), [lx, ly] = p.pl;
    /* dónde se puede pisar */
    const lim = alta ? [-5.1, 5.0, -8.6, cy - 1.95] : [-8.9, 9.0, -7.3, cy - 1.95];
    const choca = (x, y) => x < lim[0] || x > lim[1] || y < lim[2] || y > lim[3] || Math.hypot(x - hx, y - hy) < 2.1 * kc
      || (() => { const r = Math.hypot(x - sx, y - sy) / ks, a = (Math.atan2(y - sy, x - sx) * 180 / Math.PI + 360) % 360; return r > 1.5 && r < 3.6 && (a < 232 || a > 352); })()
      || Math.hypot(x - sx - .2 * ks, y - sy + .55 * ks) < 1.12 * ks
      || (() => { const [u, v] = rot(-zr, x - zx, y - zy); return Math.abs(u) < zw / 2 + .5 && v > -.95; })()
      || (Math.abs(x - bx) < (alta ? 1.85 : 2.3) && Math.abs(y - by) < .8) || Math.hypot(x - lx, y - ly) < (alta ? 1 : 1.25) || (x < p.libro[0] + 1.1 && Math.abs(y - p.libro[1]) < 1.9) || (x < p.lamp[0] + .55 && Math.abs(y - p.lamp[1]) < .6);
    /* los lugares: g = para qué sirve · d = a dónde llega quien trae la carpeta */
    const L = [], pon = (g, x, y, o) => L.push(Object.assign({g, x, y}, o));
    [1, 2, 0, 3].forEach(i => { const x = F.puestos[i][0] + (alta ? i === 3 ? -.15 : .5 : .74), y = cy - (alta ? 2.4 : 2.6); pon('mesa', x, y, {luz: i, d: [x + (i ? -1.3 : 1.3), y - .45]}); });
    for (const k of (alta ? [-1.15, .75] : [-1.5, .55])) pon('pizarron', zx + fr[0] * 1.7 + ta[0] * k, zy + fr[1] * 1.7 + ta[1] * k, {d: [zx + fr[0] * 1.7 + ta[0] * k - 1.5, zy + fr[1] * 1.7 + ta[1] * k - .5]});
    F.asientos.forEach(q => pon('sillon', q[0], q[1], {z: q[2], baja: [sx + 2.75 * ks, sy - 1.15 * ks], d: [sx + 4.1 * ks, sy - 1.3 * ks]}));
    pon('fuego', hx + 2.9 * kc, hy - 1.3 * kc, {d: [hx + 4.4 * kc, hy - 1.4 * kc]}); pon('libros', bx - (alta ? .5 : .7), by + 1.25, {d: [bx - (alta ? 2 : 2.3), by + 1.35]});
    pon('tapete', rx - (alta ? .95 : 1.1), ry + (alta ? .2 : .5), {d: [rx - 2.4, ry + .5]}); if (!alta) pon('tapete', rx - 2.9, ry - .5, {d: [rx - 4.3, ry - .3]});
    for (const q of (alta ? [[.9, 2.2], [2.2, -1.2], [.9, -3.6], [-1.9, -7.9], [.1, .4], [-3.4, -5.6]] : [[1.2, .6], [3.3, -2], [.6, -3.4], [-1.9, -6.6], [-.5, 2.1], [4.6, -.6]])) pon('centro', q[0], q[1], {d: [q[0] + (q[0] > 1 ? -1.5 : 1.5), q[1] - .1]});
    return {lim, choca, L, frente: alta ? [-.2, -6.6] : [0, -5.9]};
  }
  /* ruta por el piso: cuadrícula con A* y luego se estira en línea recta donde se puede */
  function ruta(M, a, b) {
    const C = .3, [x0, x1, y0, y1] = M.lim, nx = Math.round((x1 - x0) / C) + 1, ny = Math.round((y1 - y0) / C) + 1; if (!M.g) { M.g = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) M.g[j * nx + i] = M.choca(x0 + i * C, y0 + j * C) ? 1 : 0; }
    const g = M.g, cel = p => { let bi = -1, bd = 1e9; const ci = Math.round((p.x - x0) / C), cj = Math.round((p.y - y0) / C); for (let r = 0; r < 14 && bi < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) if (i >= 0 && j >= 0 && i < nx && j < ny && !g[j * nx + i]) { const d = Math.hypot(i - ci, j - cj); if (d < bd) { bd = d; bi = j * nx + i; } } return bi; };
    const s = cel(a), t = cel(b); if (s < 0 || t < 0) return [a, b]; const G = new Float32Array(nx * ny).fill(1e9), D = new Int32Array(nx * ny).fill(-1), ab = [[0, s]], ti = t % nx, tj = t / nx | 0; G[s] = 0;
    while (ab.length) { let k = 0; for (let i = 1; i < ab.length; i++) if (ab[i][0] < ab[k][0]) k = i; const [, n] = ab.splice(k, 1)[0]; if (n === t) break; const i = n % nx, j = n / nx | 0;
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const q = i + u, w = j + v; if (q < 0 || w < 0 || q >= nx || w >= ny) continue; const m = w * nx + q; if (g[m] || (u && v && (g[j * nx + q] || g[w * nx + i]))) continue; const c = G[n] + (u && v ? 1.414 : 1); if (c < G[m] - .001) { G[m] = c; D[m] = n; ab.push([c + Math.hypot(q - ti, w - tj), m]); } } }
    let P = []; for (let n = t; n >= 0; n = D[n]) P.push({x: x0 + (n % nx) * C, y: y0 + (n / nx | 0) * C}); P.reverse(); if (P.length < 2) return [a, b]; if (di(a, P[0]) > .02) P.unshift(a); if (di(b, P[P.length - 1]) > .02) P.push(b);
    const libre = (p, q) => { const n = Math.ceil(di(p, q) / .15); for (let i = 1; i < n; i++) if (M.choca(p.x + (q.x - p.x) * i / n, p.y + (q.y - p.y) * i / n)) return false; return true; };
    const R = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !libre(P[i], P[j])) j--; R.push(P[j]); i = j; }
    /* esquinas redondeadas */
    const S = [R[0]]; for (let k = 1; k < R.length - 1; k++) { const p = R[k - 1], q = R[k], r = R[k + 1]; let C_ = [q]; for (const m of [.9, .5, .25]) { const d1 = Math.min(m, di(p, q) / 2), d2 = Math.min(m, di(q, r) / 2), e = {x: q.x + (p.x - q.x) * d1 / di(p, q), y: q.y + (p.y - q.y) * d1 / di(p, q)}, f = {x: q.x + (r.x - q.x) * d2 / di(q, r), y: q.y + (r.y - q.y) * d2 / di(q, r)}, B = [0, .25, .5, .75, 1].map(t => ({x: (1 - t) ** 2 * e.x + 2 * t * (1 - t) * q.x + t * t * f.x, y: (1 - t) ** 2 * e.y + 2 * t * (1 - t) * q.y + t * t * f.y})); if (B.every((b, n) => !M.choca(b.x, b.y) && (!n || libre(B[n - 1], b)))) { C_ = B; break; } } S.push(...C_); } S.push(R[R.length - 1]); return S;
  }

  /* quién va en qué lugar, según lo que hace */
  const GUSTA = [[/revis|juez|jueza|superv|cr[ií]tic|correct|variedad|estrateg|planea|calendario/i, ['pizarron', 'tapete', 'centro']], [/mensaj|comunidad|recepcion|sentimiento|tendencia/i, ['sillon', 'fuego', 'centro']], [/guion|redact|escrib|noticias|investiga|hashtag|ortograf/i, ['libros', 'tapete', 'mesa']], [/guardia|vig[ií]a|segur/i, ['fuego', 'centro']]];
  function reparte(M, ag, flow) {
    const libres = M.L.slice(), de = new Map(), toma = (a, gs) => { for (const g of gs) { const i = libres.findIndex(l => l.g === g); if (i >= 0) { de.set(a.id, libres.splice(i, 1)[0]); return true; } } return false; };
    const pend = []; for (const a of ag) { const r = GUSTA.find(x => x[0].test((a.role || '') + ' ' + (a.output === 'verdict' ? 'revisor' : ''))); if (!r || !toma(a, r[1].slice(0, 1))) pend.push(a); }
    const van = ['mesa', 'tapete', 'mesa', 'centro', 'mesa', 'libros', 'mesa']; pend.forEach((a, i) => toma(a, [van[i % 7], 'centro', 'mesa', 'tapete', 'libros', 'fuego', 'sillon', 'pizarron']) || de.set(a.id, M.L[M.L.length - 1])); return {de, libres};
  }

  /* ───────── el refugio ───────── */
  /* o: {what(a), datos(a), ficha(a), sub, titulo} */
  function Scene(host, room, o) {
    o = o || {}; const NB = window.NovaBots, AG = room.flow.map(id => room.agents.find(a => a.id === id)).filter(Boolean), N = new Map(), vivo = {ok: true}; let M = null, F = null, W = 0, H = 0, TAM = 0, sel = null, modo = 'calma', ronda = null, ultimo = 0, turno = 0;
    host.classList.add('rf'); host.innerHTML = `<div class="rf-mundo"><div class="rf-fuera"><i class="rf-cielo"></i><i class="rf-au a2"></i><i class="rf-au a1"></i><i class="rf-monte"></i><i class="rf-nieve n1"></i><i class="rf-nieve n2"></i></div><img class="rf-cuarto" alt="" draggable="false"><div class="rf-luces"></div><img class="rf-brasa" alt=""><img class="rf-fuego" alt=""><svg class="rf-camino" aria-hidden="true"></svg><div class="rf-piso"></div></div>
      <div class="rf-top"><span class="rf-est"><i></i><b>Listos</b><span>${esc(o.sub || 'Esperando tu pedido')}</span></span><button type="button" class="rf-gr" aria-label="Ver en grande" title="Ver en grande"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg></button></div>
      <div class="rf-dice" hidden></div><form class="rf-pide" hidden><span class="rf-pa"></span><input name="t" autocomplete="off" maxlength="600" enterkeyhint="send"><button type="button" class="rf-fi" hidden>Ver ficha</button><button class="rf-va" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></form><p class="rf-tip">Toca a un agente para hablarle</p>`;
    const $ = s => host.querySelector(s), mundo = $('.rf-mundo'), piso = $('.rf-piso'), luces = $('.rf-luces'), cam = $('.rf-camino'), est = $('.rf-est'), form = $('.rf-pide'), dice = $('.rf-dice'), tip = $('.rf-tip');
    const estado = (k, a, b) => { est.className = 'rf-est ' + (k || ''); if (a != null) est.querySelector('b').textContent = a; if (b != null) est.querySelector('span').textContent = b; };

    /* de metros en el piso a pixeles en pantalla */
    const py = (x, y, z) => { const P = F.P, v = [x, y, z || 0, 1], q = [0, 1, 3].map(r => P[r][0] * v[0] + P[r][1] * v[1] + P[r][2] * v[2] + P[r][3]); return {x: (q[0] / q[2] + 1) / 2 * W, y: (1 - q[1] / q[2]) / 2 * H, k: F.w0 / q[2]}; };
    const tf = p => { const q = py(p.x, p.y, p.z); return `translate3d(${(q.x - TAM / 2).toFixed(1)}px,${(q.y - TAM).toFixed(1)}px,0) scale(${q.k.toFixed(3)})`; }, zi = y => Math.round(5000 - y * 100);

    AG.forEach((a, i) => {
      const el = document.createElement('div'); el.className = 'rf-ag'; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', `${a.name}, ${a.role || ''}. Hablarle`); el.style.setProperty('--c', a.color || a.c || '#8fa4ff'); el.dataset.id = a.id;
      el.innerHTML = `<i class="rf-som"></i><i class="rf-aro"></i><div class="rf-cu"><div class="rf-in"><img class="rf-obj" alt="" hidden></div></div><span class="rf-ch"><b><i></i>${esc(a.name)}</b><em hidden></em></span>`; piso.appendChild(el);
      N.set(a.id, {a, el, i, obj: el.querySelector('.rf-obj'), em: el.querySelector('em'), p: null, casa: null, hist: []});
    });
    const pinta = n => { n.el.style.transform = tf(n.p); n.el.style.zIndex = zi(n.p.y); };
    const obj = (n, k) => { n.k = k; n.obj.hidden = !k; if (k) { n.obj.src = `${BASE}refugio/${k}.webp${V}`; n.obj.className = 'rf-obj o-' + k; } };
    const pon = (n, cls, txt) => { n.el.classList.toggle('va', cls === 'va'); n.el.classList.toggle('mal', cls === 'mal'); n.el.classList.toggle('bien', cls === 'bien'); n.em.hidden = !txt; n.em.textContent = txt || ''; }, animo = (n, m, ms) => { clearTimeout(n.mt); if (n.bot) n.bot.mood = m; if (ms && n.bot) n.mt = setTimeout(() => { n.bot.mood = n.tra ? 'think' : 'idle'; }, ms); };
    const luz = (n, on) => { if (n.casa && n.casa.luz != null) { const l = luces.children[n.casa.luz]; if (l) l.classList.toggle('on', on && di(n.p, n.casa) < .6); } };

    function mide() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h || !PL) return; const f = PL[w / h < .95 ? 'alta' : 'ancha'], cambia = F !== f;
      if (cambia) { F = f; if (!f.M) { f.M = mapa(f); f.w0 = f.P[3][3]; } M = f.M; arma(); }
      /* cubre todo el cuadro sin cortar la zona donde viven */
      /* en pantallas muy altas no se corta a los lados: el cuarto va arriba y abajo queda lugar para platicar */ const k = Math.min(Math.max(w / F.an, h / F.al), F.forma === 'alta' ? w * 1.16 / F.an : 9); W = F.an * k; H = F.al * k; host.classList.toggle('rf-corto', H < h - 2); const fx = Math.max(0, Math.min(1, F.foco[0])), fy = F.foco[1];
      mundo.style.width = W + 'px'; mundo.style.height = H + 'px'; mundo.style.transform = `translate3d(${(-(W - w) * fx).toFixed(1)}px,${H < h ? 0 : (-(H - h) * fy).toFixed(1)}px,0)`; const q = py(0, 0, 0), q1 = py(1, 0, 0), t = Math.round((q1.x - q.x) * F.talla * (AG.length > 9 ? .88 : AG.length < 8 && F.forma === 'alta' ? 1.12 : 1)); TAM = t; piso.style.setProperty('--t', t + 'px'); host.classList.toggle('rf-alta', F.forma === 'alta'); host.classList.toggle('rf-chico', t < 92); cam.setAttribute('viewBox', `0 0 ${W} ${H}`);
      for (const n of N.values()) { if (!n.bot) { n.el.querySelector('.rf-in').insertAdjacentHTML('afterbegin', NB.html(n.a.icon, 'var(--t)', {k: 'rf-' + room.id + '-' + n.a.id})); n.bot = n.el.querySelector('nova-bot'); } if (n.an) n.an.cancel(); pinta(n); }
      pintaMuebles();
    }
    function arma() {
      const d = `${BASE}refugio/${F.forma}`; $('.rf-cuarto').src = `${d}.webp${V}`; host.style.setProperty('--rf-b', `url("${BASE}refugio/")`); $('.rf-monte').style.backgroundImage = `url("${BASE}refugio/monte.webp${V}")`; $('.rf-cielo').style.backgroundImage = `url("${BASE}refugio/cielo.webp${V}")`; $('.a1').style.backgroundImage = `url("${BASE}refugio/aurora1.webp${V}")`; $('.a2').style.backgroundImage = `url("${BASE}refugio/aurora2.webp${V}")`;
      luces.innerHTML = F.luces.map((q, i) => `<img alt="" src="${d}-luz${i}.webp${V}" style="left:${q[0]}%;top:${q[1]}%;width:${q[2]}%">`).join(''); const b = $('.rf-brasa'), fu = $('.rf-fuego'); b.src = `${d}-brasa.webp${V}`; b.style.cssText = `left:${F.brasa[0]}%;top:${F.brasa[1]}%;width:${F.brasa[2]}%`; fu.src = `${BASE}refugio/${RM.matches ? 'fuego-quieto' : 'fuego'}.webp${V}`; fu.style.cssText = `left:${F.fuego[0]}%;top:${F.fuego[1]}%;width:${F.fuego[2]}%`;
      const {de, libres} = reparte(M, AG, room.flow); M.libres = libres; for (const n of N.values()) { n.casa = de.get(n.a.id); n.p = {x: n.casa.x, y: n.casa.y, z: n.casa.z || 0}; n.an = null; n.sube = !!n.casa.z; n.lug = n.casa; }
      piso.querySelectorAll('.rf-mu').forEach(x => x.remove()); for (const m of F.muebles) { const i = new Image(); i.alt = ''; i.draggable = false; i.className = 'rf-mu m-' + m.n; i.src = `${d}-${m.n}.webp${V}`; i.style.zIndex = zi(m.y); i._m = m; piso.appendChild(i); }
    }
    const pintaMuebles = () => piso.querySelectorAll('.rf-mu').forEach(i => { const q = i._m.r; i.style.left = q[0] + '%'; i.style.top = q[1] + '%'; i.style.width = q[2] + '%'; });

    /* ── caminar ── */
    const caminan = new Set(); let tic = 0; const tica = () => { for (const n of caminan) { const c = n.an && n.an.currentTime; if (c == null) continue; const t = Math.min(1, c / n.dur), s = n.seg; let i = 0; while (i < s.length - 2 && s[i + 1].t < t) i++; const a = s[i], b = s[i + 1], u = (t - a.t) / Math.max(1e-4, b.t - a.t); n.p = {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u}; n.el.style.zIndex = zi(n.p.y); } if (!caminan.size) { clearInterval(tic); tic = 0; } };
    function anda(n, q, vel) {
      if (!vivo.ok || !F) return Promise.resolve(); const id = n.id = (n.id || 0) + 1; if (n.an) { tica(); n.an.cancel(); n.an = null; } luz(n, false);
      let P = []; const a = {x: n.p.x, y: n.p.y}, b = {x: q.x != null ? q.x : q[0], y: q.y != null ? q.y : q[1]}; if (di(a, b) < .12 && Math.abs((n.p.z || 0) - (q.z || 0)) < .05) { pinta(n); return Promise.resolve(); }
      /* del sillón se baja primero, y para sentarse se sube al final */
      if (n.p.z > .2 && n.lug && n.lug.baja) P.push({x: a.x, y: a.y, z: n.p.z}); const ini = n.p.z > .2 && n.lug && n.lug.baja ? {x: n.lug.baja[0], y: n.lug.baja[1]} : a, fin = q.z && q.baja ? {x: q.baja[0], y: q.baja[1]} : b; for (const s of ruta(M, ini, fin)) P.push({x: s.x, y: s.y, z: 0}); if (q.z) P.push({x: b.x, y: b.y, z: q.z}); n.lug = q.g ? q : null;
      let L = 0; const D = [0]; for (let i = 1; i < P.length; i++) { L += Math.hypot(P[i].x - P[i - 1].x, (P[i].y - P[i - 1].y) * .8) + Math.abs(P[i].z - P[i - 1].z); D.push(L); } if (L < .05) return Promise.resolve();
      if (RM.matches || document.hidden) { n.p = Object.assign({}, P[P.length - 1]); pinta(n); return Promise.resolve(); }
      const dur = n.dur = Math.max(520, L / (vel || 2.5) * 1000 + 260), S = n.seg = []; for (let i = 1; i < P.length; i++) { const m = Math.max(1, Math.ceil((D[i] - D[i - 1]) / .4)), salto = Math.abs(P[i].z - P[i - 1].z) > .2; for (let j = i === 1 ? 0 : 1; j <= (salto ? 6 : m); j++) { const u = j / (salto ? 6 : m); S.push({x: P[i - 1].x + (P[i].x - P[i - 1].x) * u, y: P[i - 1].y + (P[i].y - P[i - 1].y) * u, z: P[i - 1].z + (P[i].z - P[i - 1].z) * u + (salto ? Math.sin(u * Math.PI) * .55 : 0), d: D[i - 1] + (D[i] - D[i - 1]) * u}); } }
      /* arranca y frena suave */
      const e0 = Math.min(.8, L / 2), T = L + 2 * e0; for (const s of S) s.t = (s.d < e0 ? 2 * Math.sqrt(s.d * e0) : s.d > L - e0 ? T - 2 * Math.sqrt(Math.max(0, L - s.d) * e0) : s.d + e0) / T;
      for (let i = 1; i < S.length; i++) if (S[i].t <= S[i - 1].t) S[i].t = Math.min(1, S[i - 1].t + 1e-4); S[0].t = 0; S[S.length - 1].t = 1;
      n.el.classList.add('anda'); const gira = (i, k) => { if (n.id === id) n.el.style.setProperty('--la', k.toFixed(2)); }; let pv = 9; S.forEach((s, i) => { if (!i) return; const a = py(S[i - 1].x, S[i - 1].y), b = py(s.x, s.y), k = Math.max(-1, Math.min(1, (b.x - a.x) / (Math.hypot(b.x - a.x, b.y - a.y) || 1))); if (Math.abs(k - pv) > .35) { pv = k; setTimeout(gira, S[i - 1].t * dur, i, k); if (n.bot && n.bot.ve) setTimeout(() => n.id === id && n.bot.ve(k * .9, 1500), S[i - 1].t * dur); } });
      const fin_ = P[P.length - 1]; n.an = n.el.animate(S.map(s => ({transform: tf(s), offset: s.t})), {duration: dur, fill: 'forwards'}); caminan.add(n); if (!tic) tic = setInterval(tica, 90); const an = n.an;
      return an.finished.then(() => { if (n.id !== id) return; n.p = Object.assign({}, fin_, {z: fin_.z || 0}); pinta(n); an.cancel(); n.an = null; }, () => {}).then(() => { if (n.id === id) { caminan.delete(n); n.el.classList.remove('anda'); n.el.style.setProperty('--la', 0); if (n === sel) asoma(n); } });
    }
    const aCasa = n => anda(n, n.casa).then(() => { if (di(n.p, n.casa) < .4) luz(n, !!n.tra); });

    /* ── trabajar, hablar y pasar la carpeta ── */
    const suelta = n => { n.ocio = false; if (n.lugar) { M.libres.push(n.lugar); n.lugar = null; } }; let turnoDe = [];
    function trabaja(n, txt) { n.tra = true; suelta(n); obj(n, 'laptop'); pon(n, 'va', txt || 'Trabajando'); animo(n, 'think'); return aCasa(n).then(() => luz(n, true)); }
    function descansa(n) { n.tra = false; luz(n, false); obj(n, ''); pon(n, '', ''); animo(n, 'idle'); }
    function globo(n, t, ms) {
      for (const m of N.values()) if (m.gl && m !== n) { m.gl.remove(); m.gl = null; } if (n.gl) n.gl.remove(); t = corta(limpio(t), F && F.forma === 'alta' ? 84 : 120); if (!t) return; const g = document.createElement('div'); g.className = 'rf-gl'; g.textContent = t; n.el.appendChild(g); n.gl = g; /* que no se salga del cuadro */
      const a = g.getBoundingClientRect(), b = host.getBoundingClientRect(), x = a.left < b.left + 8 ? b.left + 8 - a.left : a.right > b.right - 8 ? b.right - 8 - a.right : 0; g.style.setProperty('--gx', x.toFixed(0) + 'px'); if (a.top < b.top + 54) g.classList.add('abajo'); setTimeout(() => { if (n.gl === g) n.gl = null; g.remove(); }, ms || 4600);
    }
    async function lleva(a, b) { // a le lleva la carpeta a b y se la da en la mano
      a.tra = false; suelta(b); luz(a, false); obj(a, 'carpeta'); pon(a, 'va', 'Se la lleva a ' + b.a.name); animo(a, 'idle'); const dest = b.casa; if (b.p.z > .2) anda(b, {x: dest.d[0] - 1.2, y: dest.d[1] + .1}); else if (di(b.p, b.casa) > .5) aCasa(b); await anda(a, dest.d, 2.7); if (!vivo.ok) return; await zz(120); const q = a.obj.getBoundingClientRect(), t = b.el.getBoundingClientRect(), m = mundo.getBoundingClientRect();
      if (a.bot && a.bot.ve) { const s = t.left > q.left ? .9 : -.9; a.bot.ve(s, 1600); b.bot.ve(-s, 1600); } animo(a, 'talk', 1100);
      if (!RM.matches && q.width) { const v = a.obj.cloneNode(); v.className = 'rf-vuela'; v.style.width = q.width + 'px'; piso.appendChild(v); obj(a, ''); const x0 = q.left - m.left, y0 = q.top - m.top, x1 = t.left + t.width * .5 - m.left - q.width / 2, y1 = t.top + t.height * .62 - m.top; await v.animate([{transform: `translate3d(${x0}px,${y0}px,0)`}, {transform: `translate3d(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 12}px,0) rotate(${x1 > x0 ? 5 : -5}deg)`}, {transform: `translate3d(${x1}px,${y1}px,0)`}], {duration: 620, easing: 'cubic-bezier(.45,.05,.3,1)'}).finished.catch(() => {}); v.remove(); } else obj(a, '');
      obj(b, 'carpeta'); pon(a, '', ''); pon(b, 'bien', 'Recibió el trabajo'); animo(b, 'happy', 1300); await zz(650);
    }
    async function entrega(a) { a.tra = false; luz(a, false); obj(a, 'carpeta'); pon(a, 'va', 'Te trae el resultado'); animo(a, 'idle'); await anda(a, M.frente, 2.7); animo(a, 'happy', 2600); pon(a, 'bien', 'Aquí está'); await zz(1500); }
    const libreYa = () => modo === 'calma' && vivo.ok && F && !document.hidden && !(window.NovaFluidez || {}).quieto && !RM.matches;

    /* ── vida propia cuando no hay trabajo: uno a la vez se da una vuelta ── */
    async function vida() {
      while (vivo.ok) {
        await zz(az(3200, 6200)); if (!libreYa() || !enVista) continue; const L = [...N.values()].filter(n => !n.an && !n.hab && !n.tra && n !== sel && !turnoDe.includes(n.a.id)), n = L[Math.random() * L.length | 0]; if (!n) continue;
        if (n.ocio) { suelta(n); obj(n, ''); aCasa(n); continue; }
        const op = M.libres.filter(l => /sillon|fuego|libros|tapete|centro/.test(l.g)); if (!op.length) { const m = L.find(x => x !== n && !x.ocio && x.casa.g !== 'sillon'); if (m) { n.ocio = true; anda(n, {x: m.casa.d[0], y: m.casa.d[1]}).then(() => { if (!n.ocio) return; if (n.bot && n.bot.saluda) n.bot.saluda(); if (m.bot && m.bot.ve) m.bot.ve(n.p.x < m.p.x ? -.85 : .85); }); } continue; }
        const l = op.sort((a, b) => (/centro/.test(a.g) ? 1 : 0) - (/centro/.test(b.g) ? 1 : 0))[Math.random() * Math.min(4, op.length) | 0]; M.libres.splice(M.libres.indexOf(l), 1); n.lugar = l; n.ocio = true; anda(n, l).then(() => { if (n.ocio && !n.tra) { if (/sillon|fuego/.test(l.g)) obj(n, 'taza'); animo(n, 'happy', 1400); } });
      }
    }
    /* ── la última vuelta del servidor, contada con ellos: [{de, a, txt}] ── */
    async function cuenta(R) { ronda = R; const yo = R; regresa(); while (vivo.ok && ronda === yo) { for (const p of R.pasos) { if (!vivo.ok || ronda !== yo) return; while ((document.hidden || !enVista || (window.NovaFluidez || {}).quieto) && vivo.ok && ronda === yo) await zz(400); const a = N.get(p.de), b = N.get(p.a); if (!a) continue; turnoDe = [p.de, p.a]; trabaja(a, p.txt); await zz(RM.matches ? 6000 : 3400); if (ronda !== yo) return; if (p.mal) { pon(a, 'mal', p.txt); obj(a, ''); animo(a, 'sad', 2200); await zz(1600); } if (b && !p.mal) { await lleva(a, b); if (ronda !== yo) return; aCasa(a); await zz(500); } else if (!p.mal) { pon(a, 'bien', p.fin || 'Listo'); animo(a, 'happy', 1500); await zz(900); } descansa2(a); } turnoDe = []; await zz(1500); for (const n of N.values()) if (!n.hab && !n.ocio) descansa(n); ronda = {pausa: 1}; const pz = ronda; await zz(R.espera || 26000); if (ronda !== pz) return; ronda = R; regresa(); } }
    const descansa2 = n => { n.tra = false; luz(n, false); if (n.k !== 'carpeta') obj(n, ''); pon(n, '', ''); };
    const regresa = () => { turnoDe = []; for (const n of N.values()) { suelta(n); if (!n.hab) { descansa(n); if (F && di(n.p, n.casa) > .3) aCasa(n); } } };

    /* ── eventos reales de la sala ── */
    let cola = Promise.resolve(), enCola = 0; const nm = id => (N.get(id) || {a: {}}).a.name || '';
    function on(e) { if (e.type === 'note' || e.type === 'tool' && e.state !== 'run') { nota(e); return Promise.resolve(); } enCola++; cola = cola.then(() => vivo.ok ? listo.then(() => haz(e)) : null).catch(x => console.warn('refugio', x)).then(() => { enCola--; }); return cola; }
    function nota(e) { const n = N.get(e.agent); if (!n || !F) return; if (e.type === 'tool') { if (e.state === 'ok' && e.text) globo(n, e.text, 3400); return; } if (e.to && e.state === undefined) pon(n, 'bien', 'Terminó su parte'); else globo(n, e.text, 4000); }
    async function haz(e) {
      const n = N.get(e.agent), prisa = enCola > 7;
      if (e.type === 'start') { modo = 'trabajo'; ronda = null; regresa(); estado('run', 'En vivo', 'El equipo está trabajando'); }
      else if (e.type === 'round') estado('run', 'Ronda ' + e.round, 'Regresa a ' + nm(e.to));
      else if (e.type === 'tool' || e.type === 'think') { if (!n) return; modo = 'trabajo'; const t = e.type === 'tool' ? haceTxt(e.tool) : 'Pensando'; trabaja(n, t); estado('run', null, n.a.name + ': ' + t.toLowerCase()); await zz(prisa ? 60 : 700); }
      else if (e.type === 'msg') {
        if (!n) return; modo = 'trabajo'; const b = N.get(e.to); animo(n, 'talk', 3600); pon(n, e.verdict === 'cambios' ? 'mal' : 'bien', e.verdict === 'aprobado' ? 'Aprobó' : e.verdict === 'cambios' ? 'Pide cambios' : 'Terminó su parte'); globo(n, e.text, 4200); estado('run', null, n.a.name + (e.to === 'user' ? ' te entrega el resultado' : ' le lleva el trabajo a ' + nm(e.to))); if (prisa) { descansa2(n); if (b) obj(b, 'carpeta'); return; } await zz(1300);
        if (b && b !== n) { await lleva(n, b); if (e.verdict === 'cambios') animo(b, 'sad', 2200); aCasa(n); } else if (e.to === 'user') { await entrega(n); obj(n, ''); aCasa(n); }
      }
      else if (e.type === 'done') { const win = ['propuesta', 'informe', 'liga'].includes(e.outcome); modo = 'calma'; estado(win ? 'win' : 'lose', win ? 'Listo' : e.outcome === 'cancelado' ? 'Detenido' : 'Sin aprobar', e.outcome === 'propuesta' ? 'Propuesta lista' : e.outcome === 'informe' ? 'Resultado entregado' : e.outcome === 'cancelado' ? 'Sesión detenida' : 'El equipo no aprobó'); for (const m of N.values()) { descansa(m); if (e.outcome !== 'cancelado') animo(m, win ? 'happy' : 'sad', 2600); aCasa(m); } }
      else if (e.type === 'error' && n) { pon(n, 'mal', 'No respondió'); obj(n, ''); animo(n, 'sad', 4000); }
    }
    function reset() { modo = 'calma'; ronda = null; regresa(); estado('', 'Listos', o.sub || 'Esperando tu pedido'); }

    /* ── tocar y hablarles ── */
    function elige(n) {
      if (sel) sel.el.classList.remove('sel'); mundo.style.translate = ''; sel = n; cam.innerHTML = ''; tip.hidden = true; form.hidden = !n; if (!n) { dice.hidden = true; return; } n.el.classList.add('sel'); if (n.bot) { n.bot.saluda(); n.bot.salta(); } form.style.setProperty('--c', n.a.color || n.a.c); form.querySelector('.rf-pa').innerHTML = NB.html(n.a.icon, 44, {still: true}); const i = form.t; i.placeholder = `Pídele algo a ${n.a.name}…`; i.setAttribute('aria-label', 'Escríbele a ' + n.a.name); form.querySelector('.rf-fi').hidden = !o.ficha; pintaDice(n); asoma(n); if (!matchMedia('(pointer: coarse)').matches) i.focus({preventScroll: true});
    }
    /* que la plática no tape a quien le hablas */
    function asoma(n) {
      const a = n.el.getBoundingClientRect(), h = host.getBoundingClientRect(), cx = (a.left + a.right) / 2 - h.left;
      if (F.forma !== 'alta') { const w = form.offsetWidth / 2 + 16; host.style.setProperty('--lado', (Math.abs(cx - h.width / 2) > w + a.width / 2 ? h.width / 2 : cx > h.width / 2 ? Math.max(w, cx - a.width / 2 - w - 8) : Math.min(h.width - w, cx + a.width / 2 + w + 8)).toFixed(0) + 'px'); return; } // en PC la plática se hace a un lado
      host.style.removeProperty('--lado'); const ya = parseFloat((mundo.style.translate || '0 0').split(' ')[1]) || 0; if (mundo.getAnimations().length) return; mundo.style.translate = `0 ${Math.min(0, Math.round(dice.getBoundingClientRect().top - 14 - (a.bottom - ya)))}px`; // en el celular sube el cuarto
    }
    function pintaDice(n) { const h = n.hist.slice(-2); dice.hidden = false; dice.style.setProperty('--c', n.a.color || n.a.c); dice.innerHTML = `<button type="button" class="rf-x" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><b>${esc(n.a.name)}<small>${esc(n.a.role || '')}</small></b>${h.length ? h.map(m => `<p class="${m.role === 'user' ? 'tu' : ''}">${esc(m.content).replace(/\n+/g, '<br>')}</p>`).join('') : `<p>${esc((o.datos && o.datos(n.a)) || (o.what ? o.what(n.a) : n.a.what) || '')}</p>`}${n.hab ? '<p class="rf-pt"><i></i><i></i><i></i></p>' : ''}`; dice.scrollTop = 9e9; }
    async function pregunta(n, t) {
      if (n.hab) return; n.hab = true; n.hist.push({role: 'user', content: t}); pintaDice(n); n.tra = true; obj(n, 'laptop'); pon(n, 'va', 'Te contesta'); animo(n, 'think'); let r;
      const real = (o.datos && o.datos(n.a)) || '', sis = `Eres ${n.a.name}, ${n.a.role || 'agente'} del equipo «${room.name}» en Nova Agents, la app personal de Víctor. Tu trabajo: ${(o.what ? o.what(n.a) : n.a.what) || n.a.role}. Tus compañeros: ${AG.filter(a => a !== n.a).map(a => `${a.name} (${a.role})`).join(', ')}. ${real ? 'Lo que sabes de tu última vuelta: ' + real + '. ' : ''}Contesta en español, natural y breve (máximo 4 frases), sin listas ni asteriscos. Aquí solo platicas: no puedes ejecutar, publicar, mandar ni cambiar nada desde este chat; si te piden una acción, dilo claro y explica cómo lo harías o qué necesitas. Nunca inventes datos, cifras ni resultados: si no lo sabes, dilo.`;
      try { r = limpio((await window.SalaAI.chat([{role: 'system', content: sis}].concat(n.hist.slice(-7)), {agent: n.a})).text); } catch (e) { r = ''; }
      if (!vivo.ok) return; n.hab = false; n.hist.push({role: 'assistant', content: r || 'Ahorita no pude contestarte: la IA gratis está ocupada. Intenta otra vez en un minuto.'}); descansa(n); animo(n, r ? 'talk' : 'sad', 3800); if (sel === n) { pintaDice(n); asoma(n); } else globo(n, r, 6000);
    }
    form.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const t = form.t.value.trim(); if (!t || !sel) return; form.t.value = ''; pregunta(sel, t); });
    form.querySelector('.rf-fi').onclick = () => sel && o.ficha && o.ficha(sel.a); dice.addEventListener('click', e => { if (e.target.closest('.rf-x')) elige(null); });
    $('.rf-gr').onclick = () => { const g = host.classList.toggle('rf-full'); document.documentElement.classList.toggle('rf-abierto', g); $('.rf-gr').setAttribute('aria-label', g ? 'Cerrar vista grande' : 'Ver en grande'); requestAnimationFrame(mide); };
    const tecla = e => { if (e.key === 'Escape') { if (sel) elige(null); else if (host.classList.contains('rf-full')) $('.rf-gr').click(); } }; addEventListener('keydown', tecla);
    piso.addEventListener('keydown', e => { const a = e.target.closest('.rf-ag'); if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); elige(N.get(a.dataset.id)); } });
    /* de pixeles en pantalla al piso (z = 0) */
    const alPiso = (cx, cy) => { const m = mundo.getBoundingClientRect(), X = (cx - m.left) / m.width * 2 - 1, Y = 1 - (cy - m.top) / m.height * 2, P = F.P, a = P[0][0] - X * P[3][0], b = P[0][1] - X * P[3][1], c = X * P[3][3] - P[0][3], d = P[1][0] - Y * P[3][0], e = P[1][1] - Y * P[3][1], f = Y * P[3][3] - P[1][3], D = a * e - b * d; return {x: (c * e - b * f) / D, y: (a * f - c * d) / D}; };
    mundo.addEventListener('click', e => {
      if (!F) return; const a = e.target.closest('.rf-ag'); if (a) { const n = N.get(a.dataset.id); return elige(n === sel && !matchMedia('(pointer: coarse)').matches ? null : n); }
      const q = alPiso(e.clientX, e.clientY), g = F.gato, m = mundo.getBoundingClientRect(), gx = (e.clientX - m.left) / m.width * 100, gy = (e.clientY - m.top) / m.height * 100, den = r => r && gx > r[0] && gx < r[0] + r[2] && gy > r[1] && gy < r[1] + r[3];
      if (den(g)) { const i = piso.querySelector('.m-gato'); if (i) { i.classList.remove('ronronea'); void i.offsetWidth; i.classList.add('ronronea'); } return; }
      if (den(F.boca)) { const b = $('.rf-brasa'); b.classList.remove('aviva'); void b.offsetWidth; b.classList.add('aviva'); return; }
      if (!sel || sel.tra || q.y > M.lim[3] + .6) return; const M_ = M; let b = q; if (M_.choca(q.x, q.y)) { const as = M_.L.filter(l => l.g === 'sillon' && !ocupado(l, sel)), c = as.sort((x, y) => di(x, q) - di(y, q))[0]; if (c && di(c, q) < 2.2) b = c; else { const r = ruta(M_, sel.p, q); b = r[r.length - 2] || null; if (!b || M_.choca(b.x, b.y)) return; } }
      suelta(sel); sel.ocio = true; obj(sel, ''); flechas(sel, b); anda(sel, b).then(() => { cam.innerHTML = ''; if (sel && b.g === 'sillon') obj(sel, 'taza'); });
    });
    const ocupado = (l, yo) => [...N.values()].some(n => n !== yo && di(n.p, l) < .6);
    function flechas(n, b) { const P = ruta(M, n.p.z > .2 && n.lug && n.lug.baja ? {x: n.lug.baja[0], y: n.lug.baja[1]} : n.p, b.baja ? {x: b.baja[0], y: b.baja[1]} : b), o_ = []; let r = .9; for (let i = 1; i < P.length; i++) { const L = di(P[i - 1], P[i]); while (r < L) { const u = r / L, x = P[i - 1].x + (P[i].x - P[i - 1].x) * u, y = P[i - 1].y + (P[i].y - P[i - 1].y) * u, dx = (P[i].x - P[i - 1].x) / L, dy = (P[i].y - P[i - 1].y) / L, pt = (f, s) => { const q = py(x + dx * f - dy * s, y + dy * f + dx * s, .03); return q.x.toFixed(1) + ',' + q.y.toFixed(1); }; o_.push(`<polyline points="${pt(-.13, .17)} ${pt(.1, 0)} ${pt(-.13, -.17)}" style="--d:${o_.length * 45}ms"/>`); r += .62; } r -= L; } cam.style.setProperty('--c', n.a.color || n.a.c); cam.innerHTML = o_.join(''); }

    /* ── arranque ── */
    let PL = null, enVista = true; const ro = new ResizeObserver(() => mide()); const io = new IntersectionObserver(es => { enVista = es[0].isIntersecting; host.classList.toggle('rf-lejos', !enVista); }); io.observe(host);
    const listo = pidePlano().then(p => { PL = p; mide(); ro.observe(host); host.classList.add('rf-ya'); vida(); }).catch(e => { console.warn('El refugio no cargó', e); });
    setTimeout(() => { tip.classList.add('se'); }, 9000);
    return {on, reset, estado, cuenta: R => listo.then(() => { if (modo === 'calma') cuenta(R); }), calla: () => { ronda = null; regresa(); }, listo, nodos: N, get plano() { return M; }, elige: id => elige(N.get(id) || null),
      destroy() { vivo.ok = false; ronda = null; ro.disconnect(); io.disconnect(); clearInterval(tic); removeEventListener('keydown', tecla); document.documentElement.classList.remove('rf-abierto'); host.classList.remove('rf', 'rf-full', 'rf-ya'); host.innerHTML = ''; }};
  }
  window.SalaRefugio = {Scene, mapa, ruta, reparte};
})();

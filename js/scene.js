/* NOVA AGENTS · el escenario de la sala: cada agente es una criatura en 3D con su nombre, lo que hace y en qué va.
   Cuando una le pasa el trabajo a otra viaja una luz por la línea; la que recibe se enciende y se pone a pensar; la que habla mueve la boca y las manos.
   Respeta «reducir movimiento» del sistema. */
(function () {
  'use strict';
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const NS = 'http://www.w3.org/2000/svg', TOOL_TXT = {market: 'Leyendo el mercado', backtest: 'Corriendo backtest', bots: 'Revisando tus bots', web: 'Buscando en internet', novahub: 'Leyendo Nova Hub', agenda: 'Leyendo tu agenda', github: 'Revisando GitHub'};

  /* ───────── Cielo de fondo (estrellas lentas) ───────── */
  function sky(cv) {
    const g = cv.getContext('2d'); let W = 0, H = 0, st = [], raf = 0;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * d; H = cv.height = innerHeight * d; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
      st = Array.from({length: Math.round(innerWidth * innerHeight / 5200)}, () => ({x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.1 + .25) * d, a: Math.random(), s: Math.random() * .004 + .001, v: Math.random() * .05 * d})); };
    const draw = () => { g.clearRect(0, 0, W, H); for (const s of st) { s.a += s.s; s.y -= s.v; if (s.y < 0) s.y = H; const o = .25 + Math.abs(Math.sin(s.a)) * .6; g.fillStyle = `rgba(210,220,255,${o})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill(); } if (!RM()) raf = requestAnimationFrame(draw); };
    size(); draw(); addEventListener('resize', () => { cancelAnimationFrame(raf); size(); draw(); });
  }

  /* ───────── Escena de una sala ───────── */
  function Scene(host, room, o) {
    o = o || {}; const NB = window.NovaBots, agents = room.flow.map(id => room.agents.find(a => a.id === id)).filter(Boolean), nodes = new Map(), hasBack = agents.some(a => a.back && a.output === 'verdict');
    host.classList.add('sc'); host.innerHTML = `<div class="sc-core"><i></i><b class="sc-round">Listos</b><span class="sc-status">Esperando tu pedido</span>${hasBack ? '<span class="sc-legend"><i></i>regresa para corregir</span>' : ''}</div>
      <div class="sc-in"><svg class="sc-links" aria-hidden="true"><defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g class="sc-back"></g><g class="sc-ring"></g><g class="sc-pk"></g></svg><div class="sc-nodes"></div></div>`;
    const svg = host.querySelector('svg'), inn = host.querySelector('.sc-in'), gRing = svg.querySelector('.sc-ring'), gBack = svg.querySelector('.sc-back'), gPk = svg.querySelector('.sc-pk'), box = host.querySelector('.sc-nodes');
    const all = agents.concat([{id: 'user', name: room.final === 'proposal' ? 'Nova Bot Lab' : 'Tú', role: room.final === 'proposal' ? 'Recibe el bot aprobado' : 'Recibes el resultado', icon: null, color: '#c6f432'}]);
    all.forEach((a, i) => {
      const el = document.createElement('div'), user = a.id === 'user', tag = o.tap && !user ? 'button' : 'div'; el.className = 'sc-node' + (user ? ' is-user' : ''); el.style.setProperty('--c', a.color); el.dataset.id = a.id;
      el.innerHTML = `<${tag} class="pod"${tag === 'button' ? ` type="button" data-a="agInfo" data-id="${esc(a.id)}" aria-label="${esc(a.name)}, ${esc(a.role)}. Ver su ficha"` : ''}>
          <span class="pod-fig"><i class="pod-fl"></i>${a.icon ? NB.html(a.icon, 'var(--pf)', {k: room.id + '-' + a.id}) : `<span class="pod-u"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${room.final === 'proposal' ? '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-7"/>' : '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c1.2-3.7 4-5.4 7.2-5.4s6 1.7 7.2 5.4"/>'}</svg></span>`}</span>
          <span class="pod-t"><b>${user ? '' : `<i>${i + 1}</i>`}${esc(a.name)}</b><small>${esc(a.role)}</small>${user ? '' : `<em>${esc(o.what ? o.what(a) : a.what || '')}</em><span class="sc-st">En espera</span>`}</span></${tag}>${user ? '' : '<div class="sc-bub" hidden></div>'}`;
      box.appendChild(el); nodes.set(a.id, {a, el, bot: el.querySelector('nova-bot'), x: 0, y: 0});
    });
    const paths = new Map(); let W = 0, H = 0, PW = -1;
    function layout() { // en PC: filas que van y regresan; en el celular: una lista de arriba abajo
      W = host.clientWidth; if (!W) return; const n = all.length, narrow = W < 620; host.classList.toggle('narrow', narrow);
      const alto = !narrow && host.clientHeight > 850; host.style.setProperty('--pf', narrow ? '104px' : alto ? '146px' : '120px');
      const NW = narrow ? W - 24 : 210, NH = narrow ? 128 : alto ? 294 : 262, FR = narrow ? 50 : alto ? 66 : 58, max = narrow ? 1 : Math.max(1, Math.min(5, Math.floor((W - 24) / NW))), rows = Math.ceil(n / max), cols = Math.ceil(n / rows), step = narrow ? 0 : Math.min(260, (W - 24) / cols), gy = narrow ? 14 : hasBack ? 44 : 34, top = narrow ? 8 : 88;
      const free = narrow ? 0 : Math.max(0, (host.clientHeight - 54 - (top + rows * NH + (rows - 1) * gy + 8)) / 2); H = top + free + rows * NH + (rows - 1) * gy + 8; inn.style.height = H + 'px'; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); const hk = W + '|' + H + '|' + alto; if (PW === hk && paths.size) return; PW = hk;
      all.forEach((a, i) => { const N = nodes.get(a.id), r = Math.floor(i / cols), k = i % cols, last = r === rows - 1, m = last ? n - r * cols : cols, x0 = (W - (cols - 1) * step) / 2, kk = r % 2 ? cols - 1 - k : k; N.r = r; N.x = x0 + kk * step; N.y = top + free + r * (NH + gy); N.fx = narrow ? 12 + 58 : N.x; N.fy = N.y + (narrow ? NH / 2 : alto ? 81 : 68); N.el.style.setProperty('--nw', NW + 'px'); N.el.style.setProperty('--nh', NH + 'px'); N.el.style.left = (narrow ? 12 : N.x - NW / 2) + 'px'; N.el.style.top = N.y + 'px'; });
      gRing.innerHTML = ''; gBack.innerHTML = ''; paths.clear();
      const mk = (d, cls, g) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); g.appendChild(p); return p; };
      const arrow = (pth, c, g) => { const L = pth.getTotalLength(); if (L < 8) return; const e = pth.getPointAtLength(L), t = pth.getPointAtLength(L - 6), g2 = Math.atan2(e.y - t.y, e.x - t.x), s = 7, h = mk(`M${e.x - s * Math.cos(g2 - .6)},${e.y - s * Math.sin(g2 - .6)}L${e.x},${e.y}L${e.x - s * Math.cos(g2 + .6)},${e.y - s * Math.sin(g2 + .6)}`, 'arw', g); h.style.setProperty('--c', c); };
      for (let i = 0; i < n - 1; i++) { const A = nodes.get(all[i].id), B = nodes.get(all[i + 1].id); let d;
        if (narrow) d = `M${A.fx},${A.fy + FR + 2} L${B.fx},${B.fy - FR - 2}`;
        else if (A.r === B.r) { const s = B.x > A.x ? 1 : -1, x1 = A.x + s * (FR + 10), x2 = B.x - s * (FR + 12); d = `M${x1},${A.fy} L${x2},${B.fy}`; }
        else d = `M${A.x},${A.y + NH + 2} L${B.x},${B.y - 6}`;
        const p = mk(d, 'ln', gRing); p.style.setProperty('--c', A.a.color); paths.set(A.a.id + '>' + B.a.id, p); arrow(p, A.a.color, gRing); }
      for (const a of agents) if (a.back && a.output === 'verdict' && a.back !== a.id && nodes.get(a.back)) { const A = nodes.get(a.id), B = nodes.get(a.back); let d; // solo los revisores pueden regresar el trabajo (igual que el motor)
        if (narrow) { const x = 7; d = `M${A.fx - FR + 4},${A.fy} C${x - 4},${A.fy} ${x - 4},${A.fy} ${x},${A.fy - 26} L${x},${B.fy + 26} C${x - 4},${B.fy} ${x - 4},${B.fy} ${B.fx - FR + 2},${B.fy}`; }
        else if (A.r === B.r) { const y = A.y - 2, pk = y - 26; d = `M${A.x},${y} C${A.x},${pk} ${B.x},${pk} ${B.x + 8},${y}`; }
        else { const rt = (A.x + B.x) / 2 >= W / 2, gx = rt ? Math.min(W - 8, Math.max(A.x, B.x) + NW / 2 + 6) : Math.max(8, Math.min(A.x, B.x) - NW / 2 - 6), k = rt ? 1 : -1; d = `M${A.x + k * (FR + 4)},${A.fy + 26} C${gx},${A.fy + 26} ${gx},${A.fy} ${gx},${(A.fy + B.fy) / 2} C${gx},${B.fy + 26} ${gx},${B.fy + 26} ${B.x + k * (FR + 8)},${B.fy + 26}`; }
        const p = mk(d, 'ln back', gBack); paths.set(a.id + '>' + a.back, p); arrow(p, '#f5b942', gBack); }
    }
    const ro = new ResizeObserver(() => layout()); ro.observe(host); layout();

    /* en espera, el equipo ensaya: una luz recorre las líneas de agente en agente hasta ti (js/fluidez.js). En cuanto trabajan de verdad, se quita */
    const FL = window.NovaFluidez; let vuelta = 0;
    const ensayo = () => {
      if (!host.isConnected && vuelta) return; vuelta = setTimeout(ensayo, 2400); if (document.hidden || RM() || !FL || !FL.viaja || FL.quieto || !W || host.classList.contains('busy') || core.classList.contains('run') || inn.querySelector('.nl')) return;
      const L = all.map(a => nodes.get(a.id)); if (L.length < 2) return;
      const T = L.slice(0, -1).map((N, i) => { const p = paths.get(N.a.id + '>' + L[i + 1].a.id), M = L[i + 1], pts = [[N.fx, N.fy]]; if (p) { const l = p.getTotalLength(); for (let k = 0; k <= 4; k++) { const q = p.getPointAtLength(l * k / 4); pts.push([q.x, q.y]); } } pts.push([M.fx, M.fy]); const d = [0]; for (let k = 1; k < pts.length; k++) d.push(d[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return {pts, d}; });
      const tramo = (i, q) => { const {pts, d} = T[i], s = q * d[d.length - 1]; let k = 1; while (k < d.length - 1 && d[k] < s) k++; const f = (s - d[k - 1]) / (d[k] - d[k - 1] || 1); return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f]; };
      FL.viaja(inn, L.map(N => [N.fx, N.fy]), {paso: 720, pausa: 260, tramo, llega(i, ultimo) { const N = L[i], fig = N.el.querySelector('.pod-fig'); if (host.classList.contains('busy')) return; if (fig) FL.brinca(fig); if (ultimo && L[i - 1].bot) L[i - 1].bot.saluda(); const M = L[i + 1]; if (M) for (const o of L) if (o !== M && o.bot && Math.abs(o.fx - M.fx) > 20) o.bot.ve(o.fx < M.fx ? .9 : -.9, 1000); }});
    };
    vuelta = setTimeout(ensayo, 1500);

    const core = host.querySelector('.sc-core'), q = s => core.querySelector(s);
    const set = (id, cls, on) => { const N = nodes.get(id); if (N) N.el.classList.toggle(cls, on); };
    const status = (id, t) => { const N = nodes.get(id), e = N && N.el.querySelector('.sc-st'); if (e) e.textContent = t; };
    const mood = (id, m, ms) => { const N = nodes.get(id); if (!N || !N.bot) return; clearTimeout(N.mt); N.bot.mood = m; if (ms) N.mt = setTimeout(() => { N.bot.mood = N.el.classList.contains('think') ? 'think' : 'idle'; }, ms); };
    const focus = id => { for (const [k, N] of nodes) N.el.classList.toggle('now', k === id); host.classList.toggle('busy', !!id); };
    function bubble(id, text, ms) {
      const N = nodes.get(id), b = N && N.el.querySelector('.sc-bub'); if (!b) return; clearTimeout(b._t);
      for (const [k, M] of nodes) if (k !== id) { const x = M.el.querySelector('.sc-bub'); if (x) x.hidden = true; } // una sola burbuja a la vez
      const s = String(text || '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim(); b.textContent = s.length > 96 ? s.slice(0, 94) + '…' : s; b.hidden = !s; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); b._t = setTimeout(() => { b.hidden = true; }, ms || 5200);
    }
    function packet(from, to, color) {
      return new Promise(done => {
        const p = paths.get(from + '>' + to) || (() => { const A = nodes.get(from), B = nodes.get(to); if (!A || !B) return null; const x = document.createElementNS(NS, 'path'); x.setAttribute('d', `M${A.fx},${A.fy} Q${(A.fx + B.fx) / 2},${Math.min(A.fy, B.fy) - 90} ${B.fx},${B.fy}`); x.setAttribute('class', 'ln tmp'); gBack.appendChild(x); setTimeout(() => x.remove(), 1800); return x; })();
        if (!p) return done(); p.classList.add('hot'); p.style.setProperty('--h', color); setTimeout(() => p.classList.remove('hot'), 1500);
        if (RM() || !p.getTotalLength()) return done();
        const len = p.getTotalLength(), dots = [0, 1, 2].map(k => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', k ? 3 - k * .6 : 5); c.setAttribute('fill', color); c.setAttribute('opacity', k ? .55 - k * .15 : 1); if (!k) c.setAttribute('filter', 'url(#glow)'); gPk.appendChild(c); return c; });
        const T = Math.max(650, Math.min(1300, len * 2.4)), t0 = performance.now(), ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const step = now => { const t = Math.min(1, Math.max(0, (now - t0) / T)); dots.forEach((c, k) => { const pt = p.getPointAtLength(len * Math.max(0, ease(t) - k * .045)); c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); }); if (t < 1) requestAnimationFrame(step); else { dots.forEach(c => c.remove()); const N = nodes.get(to); if (N) { N.el.classList.remove('hit'); void N.el.offsetWidth; N.el.classList.add('hit'); } done(); } };
        requestAnimationFrame(step);
      });
    }
    function reset() { inn.querySelectorAll('.nl').forEach(e => e.remove()); for (const [id, N] of nodes) { ['think', 'talk', 'tool', 'ok', 'warn', 'done', 'hit'].forEach(c => set(id, c, false)); status(id, 'En espera'); mood(id, 'idle'); const b = N.el.querySelector('.sc-bub'); if (b) b.hidden = true; } focus(null); core.classList.remove('run', 'win', 'lose'); q('.sc-round').textContent = 'Listos'; q('.sc-status').textContent = 'Esperando tu pedido'; }
    const nm = id => (nodes.get(id) || {a: {}}).a.name || '';

    /* Eventos del orquestador → animación */
    async function on(e) {
      if (e.type === 'start') { reset(); core.classList.add('run'); q('.sc-round').textContent = 'Ronda 1'; q('.sc-status').textContent = 'El equipo está trabajando'; }
      else if (e.type === 'round') { q('.sc-round').textContent = 'Ronda ' + e.round; q('.sc-status').textContent = 'Regresa a ' + nm(e.to); }
      else if (e.type === 'tool') { set(e.agent, 'tool', e.state === 'run'); if (e.state === 'run') { focus(e.agent); mood(e.agent, 'think'); status(e.agent, (TOOL_TXT[e.tool] || 'Usando su herramienta') + '…'); q('.sc-status').textContent = nm(e.agent) + ': ' + (TOOL_TXT[e.tool] || 'usando su herramienta').toLowerCase(); } if (e.state === 'ok' && e.text) bubble(e.agent, e.text, 3600); }
      else if (e.type === 'think') { focus(e.agent); set(e.agent, 'think', true); mood(e.agent, 'think'); status(e.agent, 'Pensando…'); q('.sc-status').textContent = nm(e.agent) + ' está pensando'; }
      else if (e.type === 'msg') {
        const A = nodes.get(e.agent); focus(e.agent); set(e.agent, 'think', false); set(e.agent, 'talk', true); mood(e.agent, 'talk', 4200); setTimeout(() => set(e.agent, 'talk', false), 1600);
        if (e.verdict) { set(e.agent, 'ok', e.verdict === 'aprobado'); set(e.agent, 'warn', e.verdict === 'cambios'); status(e.agent, e.verdict === 'aprobado' ? 'Aprobó' : 'Pidió cambios'); if (e.verdict === 'cambios') mood(e.to, 'sad', 2600); } else { set(e.agent, 'ok', true); status(e.agent, 'Terminó su parte'); }
        q('.sc-status').textContent = nm(e.agent) + (e.to === 'user' ? ' entrega el resultado' : ' le pasa el trabajo a ' + nm(e.to)); bubble(e.agent, e.text, 5600); await packet(e.agent, e.to, A ? A.a.color : '#fff');
        if (e.to === 'user') set('user', 'done', true); else { set(e.to, 'ok', false); set(e.to, 'warn', false); status(e.to, 'Recibió el trabajo'); }
      }
      else if (e.type === 'note') { if (e.agent) { if (e.state === undefined && e.to) { set(e.agent, 'ok', true); status(e.agent, 'Terminó su parte'); } bubble(e.agent, e.text, 4200); } }
      else if (e.type === 'done') { core.classList.remove('run'); focus(null); const win = ['propuesta', 'informe'].includes(e.outcome); core.classList.add(win ? 'win' : 'lose'); q('.sc-round').textContent = win ? (e.outcome === 'propuesta' ? 'Aprobado' : 'Listo') : e.outcome === 'cancelado' ? 'Detenido' : 'Sin aprobar'; q('.sc-status').textContent = e.outcome === 'propuesta' ? 'Propuesta lista para Nova Bot Lab' : e.outcome === 'informe' ? 'Resultado entregado' : e.outcome === 'cancelado' ? 'Sesión detenida' : 'El equipo no aprobó'; for (const [id] of nodes) { set(id, 'think', false); set(id, 'tool', false); if (e.outcome !== 'cancelado') mood(id, win ? 'happy' : 'sad', win ? 3200 : 2600); } }
      else if (e.type === 'error') { set(e.agent, 'think', false); set(e.agent, 'warn', true); mood(e.agent, 'sad', 5000); status(e.agent, 'No respondió'); }
    }
    return {on, reset, destroy: () => { ro.disconnect(); clearTimeout(vuelta); }};
  }

  window.SalaScene = {sky, Scene};
})();

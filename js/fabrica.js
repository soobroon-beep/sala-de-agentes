/* NOVA AGENTS · CREAR UNA SALA CON UN PROMPT: escribes tu idea o pegas el texto que te dio otra IA y la sala se arma sola frente a ti.
   La animación cuenta lo que pasa: tus palabras entran en una estrella; de ella salen los agentes y forman una constelación en su orden de trabajo;
   cada uno se prueba de verdad (SalaEncender.revisa) y al encenderse le pasa la luz al siguiente; al final la luz los recorre y se juntan. La luz está en js/brillo.js.
   Si algo falla se arregla solo (SalaEncender.arranca): fuentes que faltaban, instrucciones que pedían algo imposible, sitios que no contestaron.
   Al final solo se ve lo que te toca a ti (iniciar sesión, conectar, activar avisos), con su botón, y lo que de plano no se puede. La sala ya está guardada.
   repara(sala): lo mismo con una sala que ya tenías, sin rediseñarla.
   receta(): el texto para pedirle la sala a otra IA; lo que conteste se pega y se usa tal cual. */
(function () {
  'use strict';
  const O = window.SalaOpciones, EC = window.SalaEncender, NB = window.NovaBots, A = () => window.SalaArqui;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])), dormir = ms => new Promise(r => setTimeout(r, ms)), quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const IC = {clock: 'M12 7v5l3.5 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', send: 'M4 12l16-8-6 17-3-7z', tri: 'M12 8v5M12 16.5v.5M12 3l9.5 17h-19z', ok: 'M5 12.5l4.5 4.5L19 7.5'}, ic = (k, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
  let vivo = null;

  const receta = () => `Ayúdame a crear una sala de agentes de IA para mi app. Primero pregúntame qué quiero lograr. Cuando lo tengas claro, contéstame SOLO con un JSON con esta forma, sin explicaciones:
${A().FORMATO}
En "prompt" escribe las instrucciones completas de cada agente, de 3 a 6 frases que empiecen con «Eres …»: qué recibe, qué hace, con qué criterio y qué entrega.
Una sala no puede publicar en Instagram ni TikTok, mandar correos o mensajes, comprar o vender, ni hacer imágenes.`;

  const repara = r => abre([r.name, r.desc, r.auto && r.auto.goal].filter(Boolean).join('. '), Object.assign(JSON.parse(JSON.stringify(r)), {salidas: r.salidas || [], auto: r.auto || {}}));
  async function abre(texto, lista) {
    texto = String(texto || '').trim().slice(0, 12000); if (!texto || vivo) return; const yo = vivo = {}, sigue = () => vivo === yo, foco = document.activeElement, C = window.SalaCloud, SV = window.SalaServidor;
    const el = document.createElement('div'); el.id = 'fabrica'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Creando tu sala');
    el.innerHTML = `<canvas class="fb-luz" aria-hidden="true"></canvas><button type="button" class="ib fb-x" data-x="sal" aria-label="Cancelar">✕</button>
      <div class="fb-esc"></div><div class="fb-txt"><h2 aria-live="polite">${lista ? 'Revisando tu sala' : 'Entendiendo tu idea'}</h2><p></p><div class="fb-puntos"></div><div class="fb-fin"></div></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('fb-on'); el.querySelector('.fb-x').focus({preventScroll: true});
    const $ = s => el.querySelector(s), di = (t, p) => { const h = $('h2'); if (h.textContent !== t) { h.textContent = t; for (const x of [h, $('.fb-txt p')]) { x.classList.remove('n'); void x.offsetWidth; x.classList.add('n'); } } $('.fb-txt p').textContent = p || ''; }, R = {}, V = escena(el, texto);
    let suelta = null; el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'sal') return cierra(); if (b.dataset.x === 'haz') return hazlo(b); if (suelta) suelta(b.dataset.x); }); el.addEventListener('keydown', e => { if (e.key === 'Escape') cierra(); if (e.key === 'Tab') { const L = [...el.querySelectorAll('button,a')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } } });
    const con = SV && C.user() ? SV.conexiones().catch(() => {}) : null; let sala = null;
    const falta = t => SV ? SV.falta(t, sala.salidas.find(s => s.tipo === t)) : '';
    const leido = [], revisa = a => EC.arranca({agente: a, sala, pedido: texto, tools: window.SalaTools.fuentes, ai: window.SalaAI.chat, falta, ajusta: A().ajusta, leido, avisa: di, sigue});
    const pinta = (a, st) => { V.estado(a, st); const i = $(`.fb-puntos [data-id="${a.id}"]`); if (i) i.className = st; };
    const prueba = async a => { pinta(a, 'va'); di(`Probando a ${a.name}`, a.role); const r = R[a.id] = (await Promise.all([revisa(a), dormir(quieto() ? 0 : 1100)]))[0]; if (!sigue()) return; EC.prende(a, r); pinta(a, r.ia === false ? 'no' : r.st); await dormir(quieto() ? 200 : 900); };
    try {
      const paso2 = setTimeout(() => { if (sigue() && !sala) di('Pensando el equipo', 'Puede tardar unos segundos'); }, 2600);
      if (window.SalaAI.boot) await window.SalaAI.boot().catch(() => {});
      const res = await A().disena(texto, null, {sigue,
        equipo(d) { clearTimeout(paso2); sala = d; di(d.name, d.desc); $('.fb-puntos').innerHTML = d.agents.map(a => `<i data-id="${esc(a.id)}"></i>`).join(''); V.equipo(d.agents); },
        async empieza(a, i) { if (!i) { await dormir(quieto() ? 200 : 2300); if (con) await Promise.race([con, dormir(4000)]); } if (!sigue()) return; di(`Creando a ${a.name}`, a.role); pinta(a, 'nace'); await dormir(quieto() ? 100 : 1050); },
        agente: prueba}, lista);
      if (!res || !sigue()) return; await final(res);
    } catch (e) { if (!sigue()) return; console.warn('fabrica', e && e.message); di('No se pudo crear la sala', 'Tu texto sigue guardado. Inténtalo otra vez.'); $('.fb-fin').innerHTML = '<div class="fb-bt"><button type="button" class="btn" data-x="sal">Cerrar</button><button type="button" class="btn pri" data-x="otra">Intentar otra vez</button></div>'; if (await new Promise(r => { suelta = r; }) === 'otra' && sigue()) { cierra(); abre(texto); } }

    async function final({d, used}) {
      let id = window.SalaApp.guarda(d); if (!lista) await V.recorre(); if (!sigue()) return;
      for (;;) {
        const L = d.agents, sin = L.filter(a => R[a.id].ia === false), todo = EC.pasos({sala: d, resultados: L.map(a => R[a.id]), falta, pedido: texto}), P = todo.pasos;
        const ya = new Set(), notas = L.flatMap(a => sin.includes(a) ? [] : R[a.id].pasos.filter(p => p.m && !p.ir && !p.login).map(p => ({a, m: p.m}))).concat(todo.no).filter(x => !ya.has(x.m) && ya.add(x.m)).slice(0, 3), mal = L.filter(a => !sin.includes(a) && R[a.id].st === 'mal' && R[a.id].pasos.some(p => p.st === 'mal' && !p.ir && !p.login));
        const s = d.salidas.find(x => x.tipo === 'redes'), horas = O.limpiaAuto(d.auto).on;
        const antes = V.mide(); el.dataset.fin = sin.length || mal.length ? 'ojo' : 'ok'; di(sin.length ? `${d.name}: falta probarla` : mal.length ? `${d.name} necesita un cambio` : `${d.name} está lista`, sin.length ? 'La IA gratis está ocupada. La sala ya quedó guardada y va a trabajar a su hora; puedes probarla otra vez en un minuto.' : used === 'local' ? 'La IA gratis no contestó al diseñarla, así que usé papeles de la app. Ya quedó guardada.' : P.length ? `Ya quedó guardada. ${P.length === 1 ? 'Solo falta que hagas esto:' : `Solo faltan estos ${P.length} pasos tuyos:`}` : `${L.length === 1 ? 'Su agente está encendido' : `Sus ${L.length} agentes están encendidos`}${horas ? '. No tienes que hacer nada más.' : ''}`);
        $('.fb-fin').innerHTML = `${P.length ? `<ol class="fb-pasos">${P.map((p, i) => `<li><i>${i + 1}</i><span><b>${esc(p.m)}</b>${p.que ? `<small>${esc(p.que)}</small>` : ''}</span>${p.hace ? `<button type="button" class="btn sm pri" data-x="haz" data-h="${p.hace}">${{login: 'Entrar', push: 'Activar', hub: 'Conectar'}[p.hace]}</button>` : `<a class="btn sm pri" href="${esc(p.ir)}">Abrir</a>`}</li>`).join('')}</ol>` : ''}
          <ul>${`<li>${ic('clock', 18)}${esc(O.horarioTxt(d.auto))}</li>`}${d.salidas.length ? `<li>${ic('send', 18)}${esc(O.lista(d.salidas.map(x => O.SALIDAS[x.tipo].n)))}${s ? s.modo === 'solo' ? '. Sale sola' : '. Tú la apruebas antes' : ''}</li>` : ''}${notas.map(x => `<li class="ojo">${ic('tri', 18)}<span>${x.a ? `<b>${esc(x.a.name)}:</b> ` : ''}${esc(x.m)}</span>${x.ir ? `<a href="${esc(x.ir)}">Abrir</a>` : ''}</li>`).join('')}</ul>
          <div class="fb-bt"><button type="button" class="btn" data-x="${sin.length ? 'prueba' : 'cambia'}">${sin.length ? 'Probar otra vez' : 'Cambiar algo'}</button><button type="button" class="btn pri" data-x="entra">Entrar a la sala</button></div>`;
        V.junta(antes, !sin.length && !mal.length); $('[data-x=entra]').focus({preventScroll: true});
        const x = await new Promise(r => { suelta = r; }); suelta = null; if (!sigue()) return;
        if (x === 'prueba' || x === 'hecho') { const otra = x === 'prueba' ? sin : L.filter(a => R[a.id].pasos.some(p => p.ir || p.login)); if (otra.length) { el.dataset.fin = 'va'; $('.fb-fin').innerHTML = ''; } for (const a of otra) { await prueba(a); if (!sigue()) return; } id = window.SalaApp.guarda(d); continue; }
        cierra(); location.hash = (x === 'cambia' ? '#/editor/' : '#/sala/') + encodeURIComponent(id); return;
      }
    }
    async function hazlo(b) { // lo que te toca a ti, sin salir de aquí
      const t = b.textContent, k = b.dataset.h; b.disabled = true; b.textContent = 'Un momento'; try { await hace(k); if (SV) await SV.conexiones(true).catch(() => {}); if (sigue() && suelta) suelta('hecho'); } catch (e) { if (!b.isConnected) return; b.disabled = false; b.textContent = t; const m = b.parentElement.querySelector('small') || b.parentElement.querySelector('b'); m.textContent = /^[A-ZÁÉÍÓÚ]/.test(e.message || '') && !/firebase/i.test(e.message) ? e.message : 'No se pudo. Inténtalo otra vez.'; }
    }
    function cierra() { fuera(); if (foco && foco.isConnected) foco.focus({preventScroll: true}); }
  }
  /* ───────── la escena ───────── */
  function escena(el, texto) {
    const B = window.SalaBrillo, {SU, azar} = B, Q = quieto(), F = B.crea(el.querySelector('canvas')), esc0 = el.querySelector('.fb-esc'), LIMA = '#c6f432', COL = {ok: LIMA, ojo: '#f5b942', mal: '#ff6b7d', no: '#8d9ac4'}, X = {}; let L = [], T = 100, pulso = null, fin = false;
    const caja = () => esc0.getBoundingClientRect(), centro = () => { const c = caja(); return [c.left + c.width / 2, c.top + c.height / 2]; };
    /* cielo: estrellas que respiran */
    const cielo = Array.from({length: 90}, () => ({x: Math.random(), y: Math.random(), r: azar(1, 2.6), f: azar(0, 6), v: azar(.4, 1.5)})); F.capa((dt, t) => { for (const s of cielo) F.mancha(s.x * F.W, ((s.y + t * .0016 * s.r) % 1) * F.H, s.r * 1.5, '#c9d4ff', Q ? .4 : .3 + .28 * Math.sin(t * s.v + s.f)); });
    /* 1 · tus palabras entran en la estrella */
    const W = [...new Set((texto.replace(/"(id|icon|color|name|role|prompt|tools|agents|desc|ask|auto|on|tipo|modo)"\s*:/g, ' ').match(/[\p{L}\d]{3,14}/gu) || ['idea']))].slice(0, 60), vuelan = [], N = {r: 0, meta: 26, late: 0, o: 1, vive: true}; let k = 0, prox = .15;
    F.capa((dt, t) => {
      if (N.o <= 0) return; const [cx, cy] = centro(), R0 = Math.min(caja().height * .56, 250), RX = Math.min(1.25, (Math.min(F.W, 900) / 2 - 50) / R0);
      if (N.vive && !Q) { prox -= dt; if (prox <= 0 && vuelan.length < 13) { prox = .24; vuelan.push({w: W[k % W.length], a: k * 2.39996, t: 0, d: azar(2.8, 3.1), R: R0 * azar(.92, 1.06)}); k++; } }
      const g = F.g; g.globalCompositeOperation = 'source-over'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = vuelan.length; i--;) { const p = vuelan[i]; p.t += dt * (N.vive ? 1 : 2.4); const q = p.t / p.d; if (q >= 1) { vuelan.splice(i, 1); N.late = 1; N.meta = Math.min(46, N.meta + 1.3); F.polvo(cx, cy, 4, ['#a9b8ff', '#c79bff'], 120, .8); continue; } const e = SU.entra(q), r = p.R * (1 - e), a = p.a + q * .5 + e * 2.2, x = cx + Math.cos(a) * r * RX, y = cy + Math.sin(a) * r * .82, s = 18 * (1 - e * .72); g.globalAlpha = Math.min(1, q * 4) * (1 - e * .55); g.fillStyle = '#dfe5fb'; g.font = `600 ${s.toFixed(1)}px Figtree, system-ui, sans-serif`; g.fillText(p.w, Math.max(48, Math.min(F.W - 48, x)), y); g.globalAlpha = 1; if (q > .62) { g.globalCompositeOperation = 'lighter'; F.mancha(x, y, 9 * e + 3, '#a9b8ff', e); g.globalCompositeOperation = 'source-over'; } }
      g.globalCompositeOperation = 'lighter'; N.late = Math.max(0, N.late - dt * 3.2); N.r += (N.meta - N.r) * Math.min(1, dt * 5); if (!N.vive) N.o = Math.max(0, N.o - dt * 1.5); const r = N.r * (1 + .05 * Math.sin(t * 2.4) + .16 * N.late);
      F.mancha(cx, cy, r * 6.2, '#4b45d8', .5 * N.o); F.mancha(cx, cy, r * 3, '#8f7bff', .75 * N.o); F.mancha(cx, cy, r * 1.35, '#ffffff', N.o); g.save(); g.translate(cx, cy); g.rotate(t * .25); g.globalAlpha = .5 * N.o; g.fillStyle = '#dcd9ff'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * .16); g.quadraticCurveTo(r * .5, 0, r * (2.5 + .3 * Math.sin(t * 2 + i)), 0); g.quadraticCurveTo(r * .5, 0, 0, r * .16); g.fill(); } g.restore(); g.globalAlpha = 1;
    });
    /* 2 · la constelación: los agentes en su orden, unidos por líneas */
    function lugares() {
      const c = caja(), n = L.length, ancho = c.width > 620; T = ancho ? Math.min(178, c.width / n * 1.12, c.height * .52) : Math.min(150, c.width * .4, (c.height - 30) / ((n - 1) * .56 + 1) * (n > 5 ? 1.08 : 1)); el.classList.toggle('muchos', !ancho && n > 5);
      L.forEach((a, i) => { const q = n > 1 ? i / (n - 1) : .5, z = i % 2 ? 1 : -1, m = T * .56, o = X[a.id]; o.x = ancho ? m + (c.width - 2 * m) * q : c.width / 2 + z * Math.min(c.width * .235, c.width / 2 - m); o.y = ancho ? c.height * .47 + z * Math.min(c.height * .16, (c.height - T) / 2 - 14) : m + (c.height - 2 * m - 22) * q; });
    }
    const abs = o => { const c = caja(); return [c.left + (o.vx == null ? o.x : o.vx), c.top + (o.vy == null ? o.y : o.vy)]; };
    F.capa((dt, t) => {
      if (!L.length) return; const g = F.g, ap = fin ? 0 : 1;
      L.forEach((a, i) => { const o = X[a.id]; o.lin += ((ap && o.st !== '' ? 1 : 0) - o.lin) * Math.min(1, dt * (ap ? 3.2 : 7)); if (o.enc != null && o.enc < 1) o.enc = Math.min(1, o.enc + dt * 1.7);
        if (i && o.lin > .01) { const [x1, y1] = abs(X[L[i - 1].id]), [x2, y2] = abs(o), ln = Math.hypot(x2 - x1, y2 - y1), u = T * .4 / ln, ax = x1 + (x2 - x1) * u, ay = y1 + (y2 - y1) * u, bx = x2 - (x2 - x1) * u, by = y2 - (y2 - y1) * u, px = q => ax + (bx - ax) * q, py = q => ay + (by - ay) * q; if (ln > T * .85) { g.lineCap = 'round'; g.strokeStyle = '#8794d6'; g.globalAlpha = .4 * o.lin; g.lineWidth = 1.5; g.setLineDash([1, 8]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(px(o.lin), py(o.lin)); g.stroke(); g.setLineDash([]); if (o.enc != null) { const e = SU.va(o.enc); g.strokeStyle = COL[o.st] || LIMA; g.globalAlpha = .75 * (ap ? 1 : o.lin); g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(px(e), py(e)); g.stroke(); g.globalAlpha = 1; if (o.enc < 1) F.mancha(px(e), py(e), 15, LIMA, 1); } g.globalAlpha = 1; } }
        const [x, y] = abs(o);
        if (o.vuela != null) { o.vuela += dt / .95; if (o.vuela >= 0) { const q = Math.min(1, o.vuela), e = SU.sale(q), [cx, cy] = centro(), mx = (cx + x) / 2 + (y - cy) * .45, my = (cy + y) / 2 - (x - cx) * .45, qx = (1 - e) ** 2 * cx + 2 * (1 - e) * e * mx + e * e * x, qy = (1 - e) ** 2 * cy + 2 * (1 - e) * e * my + e * e * y; F.mancha(qx, qy, 17, o.c, 1); if (Math.random() < dt * 46) F.polvo(qx, qy, 1, o.c, 26, .8); if (q >= 1) { o.vuela = null; o.sem = 1; F.aro(x, y, 4, 34, o.c, .7, 2); } } }
        if (o.sem > 0) { if (o.bot) o.sem = Math.max(0, o.sem - dt * 2.5); F.mancha(x, y, (13 + 2.5 * Math.sin(t * 3 + i * 1.3)) * o.sem, o.c, o.sem); F.mancha(x, y, 5 * o.sem, '#ffffff', o.sem); }
        if (o.bot && o.luz != null) { if (o.pausa > 0) o.pausa -= dt; o.luz += ((o.pausa > 0 ? 0 : o.st === 'ok' || o.st === 'ojo' ? 1 : o.st === 'mal' ? .5 : .28) - o.luz) * Math.min(1, dt * (o.pausa > 0 ? 14 : 4)); F.mancha(x, y, T * (fin ? .7 : .92) * (1 + .03 * Math.sin(t * 1.7 + i)), o.st === 'mal' ? COL.mal : o.c, .34 * o.luz); }
        if (o.st === 'va') { o.gira = Math.min(1, (o.gira || 0) + dt * 3); const r = T * (fin ? .46 : .54), h = t * 4.2 + i; g.lineCap = 'butt'; g.globalCompositeOperation = 'source-over'; for (let s = 0; s < 22; s++) { g.globalAlpha = o.gira * (1 - s / 22) ** 1.6 * .95; g.strokeStyle = '#dfe6ff'; g.lineWidth = 3.2 * (1 - s / 30); g.beginPath(); g.arc(x, y, r, h - (s + 1) * .1, h - s * .1 + .012); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; F.mancha(x + Math.cos(h) * r, y + Math.sin(h) * r, 11, '#ffffff', o.gira); } else o.gira = 0;
      });
      if (pulso) { pulso.q += dt / pulso.d; const n = L.length - 1, q = Math.min(1, pulso.q), s = SU.va(q) * n, i = Math.min(n - 1, Math.floor(s)), f = s - i, [x1, y1] = abs(X[L[i].id]), [x2, y2] = abs(X[L[i + 1].id]), x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f; F.mancha(x, y, 30, LIMA, 1); F.mancha(x, y, 12, '#ffffff', 1); if (Math.random() < dt * 80) F.polvo(x, y, 2, LIMA, 60, .9); const paso = Math.floor(s + .12); if (paso > pulso.ya) { for (let z = pulso.ya + 1; z <= paso && z <= n; z++) salta(L[z]); pulso.ya = paso; } if (q >= 1) { const v = pulso.ok; pulso = null; v(); } }
    });
    const pon = (o, x, y, s) => { o.vx = x; o.vy = y; o.e = s; if (o.el) o.el.style.transform = `translate(${x}px,${y}px) scale(${s})`; }, salta = a => { const o = X[a.id], b = o.bot && o.bot.querySelector('nova-bot'); if (!b || Q) return; if (b.salta) b.salta(); o.bot.animate([{transform: 'none'}, {transform: 'scale(1.07,.9)', offset: .18}, {transform: 'translateY(-15%) scale(.96,1.06)', offset: .5, easing: 'ease-in'}, {transform: 'scale(1.06,.93)', offset: .82}, {transform: 'none'}], {duration: 620, easing: 'cubic-bezier(.3,.6,.4,1)'}); };
    function nace(a) {
      const o = X[a.id], s = document.createElement('div'); s.className = 'fb-bot'; s.style.setProperty('--t', T + 'px'); s.innerHTML = `<div class="fb-cu">${NB.html(a.icon, Math.round(T), {k: 'fb-' + a.id, mood: 'think'})}</div><em>${esc(a.name)}</em>`; esc0.appendChild(s); o.el = s; o.bot = s.firstChild; o.luz = 0; pon(o, o.x, o.y, 1); const [x, y] = abs(o);
      if (Q) return; F.junta(x, y, 34, [o.c, '#ffffff', o.c], T * .95, .62); setTimeout(() => { if (!s.isConnected) return; F.aro(x, y, T * .2, T * .85, o.c, .8, 4); F.polvo(x, y, 16, [o.c, '#ffffff'], T * 1.6); }, 470);
      o.bot.animate([{transform: 'scale(.05) rotate(-24deg)', opacity: 0, filter: 'brightness(5)'}, {transform: 'scale(.05) rotate(-24deg)', opacity: 0, filter: 'brightness(5)', offset: .4}, {transform: 'scale(1.16) rotate(5deg)', opacity: 1, filter: 'brightness(2.6)', offset: .64}, {transform: 'scale(.95) rotate(-2deg)', filter: 'brightness(1.4)', offset: .82}, {transform: 'none', opacity: 1, filter: 'brightness(1)'}], {duration: 1080, easing: 'cubic-bezier(.3,.7,.3,1)'}); s.lastChild.animate([{opacity: 0, transform: 'translate(-50%,8px)'}, {opacity: 1, transform: 'translate(-50%,0)'}], {duration: 380, delay: 780, fill: 'backwards', easing: 'ease-out'});
    }
    addEventListener('resize', function re() { if (!el.isConnected) return removeEventListener('resize', re); if (!L.length) return; lugares(); if (fin) grupo(false); else L.forEach(a => { const o = X[a.id]; if (o.el) { o.el.style.setProperty('--t', T + 'px'); pon(o, o.x, o.y, 1); } }); });
    /* 3 · se juntan: el del centro al frente */
    function grupo(anima, dy = 0) {
      if (L.length > 5) { // equipo grande: dos filas, como foto de grupo
        const c = caja(), at = Math.floor(L.length / 2), S = Math.min(1.25, c.height * .62 / T, c.width * .34 / T);
        return L.forEach((a, i) => { const o = X[a.id], f = i >= at, m = f ? L.length - at : at, q = (f ? i - at : i) - (m - 1) / 2, s = S * (f ? 1 : .84), d = Math.min(T * S * .82, (c.width - T * S) / Math.max(1, m - 1)); coloca(o, c.width / 2 + q * d, c.height * (f ? .66 : .3), s, f ? 20 : 10, i, anima, dy); });
      }
      const c = caja(), n = L.length, S = Math.min(1.12, c.height * .86 / T, c.width * .62 / T), d = n > 1 ? Math.min(T * S * .62, (c.width - T * S * .86) / (n - 1)) : 0, m = (n - 1) / 2;
      L.forEach((a, i) => { const o = X[a.id], q = i - m, l = m ? Math.abs(q) / m : 0, s = S * (1 - .24 * l), x = c.width / 2 + q * d, y = c.height * .52 + T * S * .1 * (1 - l); coloca(o, x, y, s, Math.round(20 - l * 10), i, anima, dy); });
    }
    function coloca(o, x, y, s, z, i, anima, dy) { if (!o.el) return; const v = [o.vx, o.vy, o.e]; o.el.style.zIndex = z; pon(o, x, y, s); if (anima && !Q) o.el.animate([{transform: `translate(${v[0]}px,${v[1] - dy}px) scale(${v[2]})`}, {transform: `translate(${x}px,${y - T * .1}px) scale(${s * 1.05})`, offset: .7}, {transform: `translate(${x}px,${y}px) scale(${s})`}], {duration: 980, delay: i * 45, fill: 'backwards', easing: 'cubic-bezier(.5,.05,.2,1)'}); }
    return {
      mide: () => caja().top,
      equipo(A) { L = A; A.forEach(a => { X[a.id] = {st: '', lin: 0, c: a.color}; B.tono(a.icon, a.color).then(c => { X[a.id].c = c; }); }); lugares(); const [cx, cy] = centro(); N.meta = 60; N.late = 1; setTimeout(() => { if (!el.isConnected) return; N.vive = false; F.aro(cx, cy, 20, Math.min(F.W, F.H) * .62, '#a99bff', 1.2, 4); F.polvo(cx, cy, 60, ['#a9b8ff', '#c79bff', '#ffffff'], 420, 1.1); A.forEach((a, i) => { X[a.id].vuela = Q ? 1 : -i * .13; }); }, Q ? 0 : 520); },
      estado(a, st) {
        const o = X[a.id]; if (!o) return; if (st === 'nace') { o.st = 'nace'; return nace(a); } o.st = st; if (!o.el) return; o.el.dataset.st = st; const b = o.bot.querySelector('nova-bot'); if (st === 'va') { b.mood = 'think'; return; } const [x, y] = abs(o), c = COL[st]; F.aro(x, y, T * .54, T * .95, c, .85, 5); if (st === 'ok' || st === 'ojo') { o.enc = 0; F.polvo(x, y, 26, [c, '#ffffff', o.c], T * 1.9); b.mood = 'happy'; salta(a); } else b.mood = 'sad'; setTimeout(() => { if (b.isConnected && st !== 'mal' && !fin) b.mood = 'idle'; }, 1900);
      },
      recorre: () => L.length < 2 || Q ? Promise.resolve() : new Promise(ok => { salta(L[0]); pulso = {q: 0, d: .55 + L.length * .2, ya: 0, ok: () => { const [x, y] = abs(X[L[L.length - 1].id]); F.aro(x, y, 10, T * 1.1, LIMA, .8, 4); F.polvo(x, y, 30, [LIMA, '#ffffff'], 300); setTimeout(ok, 420); }}; }),
      junta(top, bien) { const de = caja().top - top; fin = true; if (!Q) L.forEach(a => { X[a.id].pausa = .8; }); el.classList.add('junto'); grupo(true, de); if (!Q) setTimeout(() => { if (!el.isConnected) return; const [x, y] = centro(); F.aro(x, y, T * .4, Math.min(F.W * .8, 620), bien ? LIMA : COL.ojo, 1.1, 4); F.polvo(x, y, bien ? 70 : 24, bien ? [LIMA, '#ffffff', '#a9b8ff'] : [COL.ojo], 460, 1.1); if (bien) L.forEach((a, i) => { const b = X[a.id].bot.querySelector('nova-bot'); b.mood = 'happy'; setTimeout(() => salta(a), i * 70); setTimeout(() => { if (b.isConnected) b.mood = 'idle'; }, 3200); }); }, 760 + L.length * 45); }
    };
  }
  const hace = async k => { const C = window.SalaCloud; if (k !== 'login' && !C.user()) await C.signIn(); if (k === 'login') await C.signIn(); else if (k === 'push') await window.SalaExito.pushOn(); else if (k === 'hub') await window.SalaConn.connect(); };
  function fuera() { vivo = null; const e = document.getElementById('fabrica'); if (e) e.remove(); document.documentElement.classList.remove('fb-on'); }
  addEventListener('hashchange', fuera);
  window.SalaFabrica = {abre, repara, hace, receta, cierra: fuera};
})();

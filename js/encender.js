/* NOVA AGENTS · ENCENDER: cuando creas un agente se prueba de verdad en ese momento, sin esperar a que trabaje.
   revisa() (sin DOM, con pruebas) hace cuatro cosas: 1) mira si lo que pediste cabe en lo que una sala puede hacer, 2) lee cada una de sus fuentes,
   3) revisa que lo que pide al terminar esté encendido y conectado, 4) le pregunta a la IA, con esos datos reales, si puede cumplir y qué diría primero.
   Con «pedido» (lo que escribiste) se revisa como parte de un equipo: lo que leen sus compañeros cuenta, y lo que sobra en sus instrucciones se corrige solo
   (arranca) en vez de enseñarte un error. falta() dice qué tienes que conectar tú.
   st: 'ok' verde, funciona · 'ojo' funciona, pero algo no lo puede hacer · 'mal' así no puede trabajar. abre() es la animación. */
(function (root) {
  'use strict';
  const O = () => typeof module === 'object' && module.exports ? require('./opciones.js') : root.SalaOpciones;
  const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }, plano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  /* Lo que ninguna sala propia hace, dicho claro y con a dónde ir */
  const NO = [
    [/\b(public|poste|sub[aei])\w*.{0,30}\b(instagram|tiktok|facebook|reels?)\b/, 'No publica en Instagram ni TikTok. De eso se encargan Agentes del Éxito.', '#/exito'],
    [/\b(mand|envi|contest|respond)\w*.{0,28}\b(correos?|e?mails?|gmail)\b/, 'No manda correos. Tareas y Pendientes te deja la respuesta escrita.', '#/zelda'],
    [/\b(mand|envi|contest|respond)\w*.{0,28}\b(whatsapp|sms|mensajes? a|dms?)\b/, 'No manda mensajes a otras personas. A tus clientes de Instagram les contesta Sofi.', '#/exito'],
    [/\b(abr|ejecut|coloc|met|pon|haz|hag)\w*.{0,22}\b(orden|ordenes|trades?|operacion|operaciones|posicion|posiciones)\b|\b(opere|opera|compre|venda) por mi\b/, 'No abre ni cierra operaciones. Solo analiza y te avisa.', ''],
    [/\b(pag(a|ue|ar)|transfier\w+|deposit(a|e|ar))\b.{0,25}\b(dinero|recibo|factura|tarjeta|cuenta|\$|pesos)\b/, 'No paga ni mueve dinero.', ''],
    [/\b(crea|genera|disena|dibuja|haz|haga)\w*.{0,22}\b(imagen|imagenes|fotos?|logos?|ilustracion\w*|portadas?)\b/, 'No hace imágenes. La única que puede poner es tu gráfico de VORTEX.', ''],
    [/\b(borr|elimin|modific|corrig|arregl|sub)\w*.{0,22}\b(codigo|repos?|repositorios?|commits?)\b/, 'No cambia tu código. GitHub solo lo lee.', ''],
    [/\b(lee|revis|vigil|checa)\w*.{0,25}\b(mi banco|cuenta bancaria|estados? de cuenta)\b/, 'No entra a tu banco. Tareas y Pendientes lee los avisos que te llegan al celular.', '#/zelda'],
    [/\b(trafico (de|en) (la|las|mi|el)|estado del trafico|camaras? de seguridad)\b/, 'No hay una fuente gratis de tráfico ni de cámaras.', ''],
    [/\b(llam|marc)\w* (por telefono|al cliente|a mis clientes)\b/, 'No hace llamadas.', '']
  ];
  const sinNegar = (t, i) => !/\b(no|nunca|jamas|sin|evita|tampoco)\b[^.,;:]{0,18}$/.test(t.slice(Math.max(0, i - 26), i)); // «nunca publiques en Instagram» no es un pedido
  function imposibles(texto) { const t = plano(texto), L = []; for (const [rx, m, ir] of NO) { const x = rx.exec(t); if (x && sinNegar(t, x.index)) L.push({m, ir}); } return L; }
  /* Si cambias algo de esto, el agente se vuelve a revisar */
  function firma(a) { const s = JSON.stringify([a.prompt, O().fuentesDe(a), O().extras(a).cfg || {}, a.ia || '', a.reglas || '']); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  const luz = a => a && a.luz && a.luz.f === firma(a) ? a.luz.st : '';

  const porque = (e, n) => { e = String(e && e.message || e || ''); return /Inicia sesi/.test(e) ? {m: `Inicia sesión para que lea ${n}`, login: true} : /Nova Hub no est/.test(e) ? {m: 'Nova Hub no está conectado', ir: '#/memoria'} : /no tiene p[aá]ginas/.test(e) ? {m: 'Dile qué páginas tiene que leer', tab: 'datos'} : /no ha entregado|no hace su|todav[ií]a no|no hay/i.test(e) ? {m: clip(e, 140)} : /fetch|HTTP|abort|tiempo|servidor|sin conexi|no contest|no respond/i.test(e) || !e ? {m: `${n}: no contestó en este momento`, otra: true} : {m: `${n}: ${clip(e, 140)}`, otra: true}; };

  /* La IA que revisa a veces llama «falla» a que un dato no venga en lo que leyó, o a no poder comprobarlo por su cuenta. Eso no lo es: los datos los lee la app.
     Solo cuenta lo que de verdad es una acción que una sala no hace, o algo tuyo que no puede abrir */
  const ACCION = /(no (se )?(puede|podra|podria|puedo|es posible|tiene (como|forma|permiso))|imposible|incapaz)\W+(?:\w+\W+){0,3}?(public|poste|envi|mand|contest|respond|pag|transfer|compr|vend|llam|borr|elimin|modific|instal|descarg|imprim|control|reserv|grab|edit|manej|mov)\w*/, TUYO = /\b(banc\w*|whatsapp|camaras?|galeria|contactos|gps|spotify|netflix|trafico)\b/, LA_SALA = /nova hub|drive|\bavis|notific|celular|pendientes|discord|\ben x\b/,
    NIEGA = /no (se )?(puede|podra|podria|es posible)|imposible|no tiene (forma|acceso|permiso|como)/, DATO = /\b(datos?|informacion|fuentes?|noticias?|avances|tiempo real|verific\w*|confirm\w*|comprob\w*|actualiz\w*|recientes?|internet|web|clima|pronostico|temperatura|eventos?|proporcion\w*|inclu\w*|recib\w*|reporte\w*|detalles?|contexto|fechas?|enlaces?|acceso|acceder|especific\w*)\b/;
  const deVerdad = m => { const t = plano(m); return TUYO.test(t) || (ACCION.test(t) ? !LA_SALA.test(t) : NIEGA.test(t) && !DATO.test(t) && !LA_SALA.test(t)); };

  /* agente y sala: como están en el editor · tools: SalaTools.fuentes · ai(mensajes, {purpose}) · falta(tipo) → [motivo, liga] o '' · paso(p): avisa cada avance */
  async function revisa({agente: a, sala, tools, ai, falta, paso, pedido, equipo}) {
    const P = [], pon = p => { P.push(p); if (paso) paso(P.slice()); return p; }, cambia = (p, x) => { Object.assign(p, x); if (paso) paso(P.slice()); }, op = O(), tx = String(a.prompt || '').trim(), datos = [], leyo = [], sobra = [], junto = pedido != null, otros = equipo || [], eq = (sala.agents || []).filter(b => b !== a && b.id !== a.id);
    const p1 = pon({t: 'Entiende su tarea', st: 'va'}); if (tx.length < 12) { cambia(p1, {st: 'mal', m: 'Sus instrucciones son muy cortas. Cuéntale qué hace y qué te entrega.', tab: 'tarea'}); return {st: 'mal', pasos: P, dice: ''}; }
    const F = op.fuentesDe(a), ctx = {room: sala, inputs: {goal: clip((sala.auto && sala.auto.goal) || tx, 300), coins: (sala.monedas && sala.monedas.length ? sala.monedas : ['BTC']).map(op.moneda), interval: sala.tf || '4h'}, msgs: [], tools: {}}; let bien = 0;
    for (const f of F) {
      const n = op.FUENTES[f].n, p = pon({t: n, st: 'va', f});
      try { if (!tools[f]) throw new Error('no existe'); const r = await tools[f](ctx, a); leyo.push({n, text: clip(r.text, 1800), de: a.name}); datos.push(`${n.toUpperCase()}:\n${clip(r.text, 2200)}`); bien++; cambia(p, {st: 'ok', d: clip(r.summary, 60)}); } catch (e) { cambia(p, Object.assign({st: 'mal'}, porque(e, n))); }
    }
    const x = op.interpreta(tx), preset = ((root.SalaRooms || {}).ROLES || []).some(r => r.prompt === tx); // un papel listo no pide nada especial
    if (junto) { if (!preset) imposibles(tx).forEach(i => sobra.push(i.m)); } // lo que hace la sala al terminar y lo imposible se dicen una vez, para toda la sala
    else if (!preset) for (const s of x.salidas) { // lo que pide hacer al terminar: ¿está encendido y conectado?
      const k = (sala.salidas || []).find(v => v.tipo === s.tipo), S = op.SALIDAS[s.tipo]; if (!k) { pon({t: S.n, st: 'ojo', m: 'Todavía no está encendido', salida: s}); continue; } const f = falta ? falta(s.tipo) : ''; pon(f ? {t: S.n, st: 'ojo', m: f[0], ir: f[1], login: !f[1]} : {t: S.n, st: 'ok'});
    }
    for (const i of preset || junto ? [] : imposibles(tx)) pon({t: 'Algo que no puede hacer', st: 'ojo', m: i.m, ir: i.ir});
    const p2 = pon({t: 'Piensa y contesta', st: 'va'}); let j = null, err = '';
    try {
      const t = (await ai([{role: 'system', content: `Revisas si un agente de IA puede cumplir sus instrucciones, antes de encenderlo. Eres honesto y concreto. Responde SOLO JSON en español de México.
LO QUE SÍ PUEDE: pensar, escribir, analizar, y leer SOLO estas fuentes: ${F.length ? F.map(f => op.FUENTES[f].n).join(', ') : 'ninguna, trabaja con lo que le digan el usuario y sus compañeros'}. Al terminar, la sala puede: ${Object.values(op.SALIDAS).map(s => s.n.toLowerCase()).join(', ')}. Eso lo hace la sala, no él: no lo cuentes como falla.${eq.length ? `\nES PARTE DE UN EQUIPO que se pasa el trabajo: ${eq.map(b => `${b.name}${b.role ? ', ' + b.role : ''}${op.fuentesDe(b).length ? ' (lee ' + op.fuentesDe(b).map(f => op.FUENTES[f].n).join(', ') + ')' : ''}`).join('; ')}. Lo que lean sus compañeros, él lo recibe.` : ''}\nLos datos los lee la app en vivo, ya verificados. NO es falla: que hoy no haya noticias de un tema, que un dato no venga en la muestra, ni no poder verificar o actualizar datos por su cuenta.
LO QUE NO PUEDE: ninguna otra acción fuera de la app, ni leer otras cuentas, sitios o archivos.`}, {role: 'user', content: `SE LLAMA ${a.name}${a.role ? ', ' + a.role : ''}. SUS INSTRUCCIONES:\n"""${clip(tx, 2500)}"""\n\nLO QUE ACABA DE LEER:\n${datos.length ? clip(datos.join('\n\n'), 6000) : '(nada)'}${otros.length ? `\n\nLO QUE LEYERON SUS COMPAÑEROS:\n${otros.map(o => `${o.n.toUpperCase()} (${o.de}):\n${clip(o.text, Math.floor(3600 / otros.length))}`).join('\n\n')}` : ''}\n\n{"puede": "si" si cumple todo, "parte" si hay algo que no podrá hacer, "no" si lo principal es imposible, "falta": ["solo acciones que le piden y no puede hacer, y por qué, máx 110 letras cada una; vacío si puede todo; máx 2"], "dice": "lo primero que diría haciendo su trabajo con esos datos, 1 o 2 frases, sin inventar cifras; si le falta un pedido del usuario, qué haría al recibirlo"}`}], {purpose: 'json', agent: {id: a.id || 'x', ia: a.ia}})).text, i = t.indexOf('{'), k = t.lastIndexOf('}'); try { j = JSON.parse(t.slice(i, k + 1)); } catch { j = {puede: 'si', dice: ''}; } // contestó, aunque no en el formato
    } catch (e) { err = String(e && e.message || e); }
    if (!j) { cambia(p1, {st: 'ok'}); cambia(p2, {st: 'mal', m: 'La IA gratis no contestó. No es culpa de tu agente: inténtalo otra vez en un minuto.', otra: true, d: ''}); return {st: 'mal', pasos: P, dice: '', ia: false, err, leyo, sobra}; }
    const F1 = (Array.isArray(j.falta) ? j.falta : []).map(m => clip(m, 150)).filter(m => m.length > 8).slice(0, 2), F2 = F1.filter(deVerdad), pu = F1.length && !F2.length ? 'si' : plano(j.puede), ya = P.some(p => p.t === 'Algo que no puede hacer'); cambia(p2, {st: 'ok'});
    if (pu === 'no') cambia(p1, {st: 'mal', m: F2[0] || 'Lo que le pides no se puede hacer desde una sala', tab: 'tarea'}); else { cambia(p1, {st: 'ok'}); if (pu === 'parte' && junto) F2.forEach(m => sobra.push(m)); else if (pu === 'parte' && !ya) F2.forEach(m => pon({t: 'Algo que no puede hacer', st: 'ojo', m, tab: 'tarea'})); }
    const malas = P.filter(p => p.st === 'mal').length, st = p1.st === 'mal' || (F.length && !bien) ? 'mal' : malas || P.some(p => p.st === 'ojo') ? 'ojo' : 'ok'; return {st, pasos: P, dice: clip(j.dice, 320), ia: true, leyo, sobra, descarto: F1.filter(m => !F2.includes(m))};
  }
  /* Deja a un agente trabajando sin preguntarte: lo prueba y, si algo no salió, lo corrige y lo vuelve a probar.
     ajusta(agente, qué sobra) → la IA reescribe sus instrucciones · leido: lo que ya leyó el equipo (se va juntando) · avisa(texto, detalle) · sigue() → false si se canceló */
  async function arranca({agente: a, sala, pedido, tools, ai, falta, ajusta, leido, avisa, sigue = () => true, espera = ms => new Promise(r => setTimeout(r, ms))}) {
    const una = () => revisa({agente: a, sala, tools, ai, falta, pedido: pedido || '', equipo: leido}); let r = await una(), ajustes = 0, otras = 0; const quito = new Set(), dijo = m => { const t = plano(pedido); return plano(m).split(/[^a-z0-9ñ]+/).some(w => w.length > 5 && !/^(puede|podra|agente|usuario|directamente|mensaje)/.test(w) && t.includes(w.slice(0, 7))); };
    while (sigue()) {
      const ajenas = pedido ? r.pasos.filter(p => p.f && p.st === 'mal' && !p.otra && !O().pidio(p.f, pedido)).map(p => p.f) : []; // no la pediste y pide conectar algo: se quita en vez de molestarte
      if (ajenas.length) { a.tools = O().fuentesDe(a).filter(f => !ajenas.includes(f)); a.tool = a.tools[0] || ''; r = await una(); continue; }
      const mal1 = r.st === 'mal' && r.pasos[0].st === 'mal' ? [r.pasos[0].m] : [], X = [...new Set((r.sobra || []).concat(mal1))], pasajera = r.ia === false || r.pasos.some(p => p.otra);
      if (X.length && ajustes < 2 && r.ia !== false) { ajustes++; for (const m of X) if (!NO.some(n => n[1] === m) && dijo(m)) quito.add(m); if (avisa) avisa(`Ajustando a ${a.name}`, 'Le quito lo que no se puede hacer'); if (!await ajusta(a, X.join(' · '))) { if (ajustes > 1) break; await espera(2500); continue; } r = await una(); continue; }
      if (pasajera && otras < 2) { otras++; if (avisa && otras > 1) avisa(`Probando a ${a.name}`, 'Algo no contestó, lo intento otra vez'); await espera(otras * 3500); r = await una(); continue; }
      break;
    }
    for (const p of r.pasos) if (p.otra && p.t !== 'Piensa y contesta') { p.st = 'ojo'; p.m = p.m.replace(/ en este momento$/, ' hace un momento') + '. Se vuelve a leer cada vez que trabaja.'; } // un sitio caído hoy no deja inservible al agente
    if (r.ia !== false) for (const m of quito) if (!r.pasos.some(p => p.m === m)) { r.pasos.push({t: 'Algo que no puede hacer', st: 'ojo', m, tab: 'tarea'}); if (r.st === 'ok') r.st = 'ojo'; } // tú lo pediste y no se puede: se te dice
    if (r.ia !== false && r.st === 'mal' && !r.pasos.some(p => p.st === 'mal')) r.st = 'ojo'; if (leido) for (const x of r.leyo || []) leido.push(x); return r;
  }
  /* Lo que te toca a ti para que la sala quede completa, sin repetir: [{m, que, ir|hace}] · hace: 'login' | 'push' | 'hub' se resuelve ahí mismo */
  function pasos({sala, resultados, falta, pedido}) {
    const op = O(), L = [], ya = new Set(), pon = x => { const k = x.hace || x.m; if (!ya.has(k)) { ya.add(k); L.push(x); } };
    const de = (m, ir, login) => login || /inicia sesi/i.test(m) ? {m: 'Inicia sesión con Google', que: 'Para que la sala se guarde y trabaje sola.', hace: 'login'} : /Nova Hub/.test(m) && ir === '#/memoria' ? {m: 'Conecta Nova Hub', que: 'Para que lea tus notas, proyectos y citas.', hace: 'hub'} : {m, ir};
    for (const s of (sala.salidas || [])) { const f = falta && falta(s.tipo, s); if (f) pon(s.tipo === 'aviso' && f[1] ? {m: 'Activa los avisos en este celular', que: 'Para que te llegue lo que entrega la sala.', hace: 'push'} : Object.assign({que: `Para «${op.SALIDAS[s.tipo].n}».`}, de(f[0], f[1], !f[1]))); }
    for (const r of resultados || []) for (const p of r.pasos) if (p.m && (p.login || p.ir) && p.t !== 'Algo que no puede hacer') pon(Object.assign({que: `Para que lea «${p.t}».`}, de(p.m, p.ir, p.login)));
    return {pasos: L, no: imposibles(pedido || '')};
  }
  /* guarda en el agente cómo salió. Si la que falló fue la IA gratis, no se le echa la culpa a él: queda sin encender */
  function prende(a, r) { if (r.ia === false) delete a.luz; else a.luz = {st: r.st, f: firma(a), at: Date.now(), v: 2, m: (r.pasos.find(p => p.st === 'mal') || r.pasos.find(p => p.m) || {}).m || ''}; }
  const api = {arranca, pasos, deVerdad, revisa, imposibles, firma, luz, prende}; if (typeof module === 'object' && module.exports) module.exports = api; root.SalaEncender = api;
  if (typeof document === 'undefined') return;

  /* ───────── la animación ───────── */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])), IC = {ok: 'M5 12.5l4.5 4.5L19 7.5', ojo: 'M12 8v5M12 16.5v.5M12 3l9.5 17h-19z', mal: 'M6 6l12 12M18 6L6 18', on: 'M12 3v8M7 6.5a7 7 0 1 0 10 0'}, ic = (k, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
  const TIT = {ok: 'está encendido', ojo: 'está encendido, con un detalle', mal: 'no puede trabajar así'}, dormir = ms => new Promise(r => setTimeout(r, ms)); let vivo = null;
  /* agentes: los que se encienden (referencias al borrador o a lo guardado) · alTerminar(resultados) · acciones: {tab(agente, pestaña), salida(s), login()} · fin: texto del botón final */
  async function abre({agentes, sala, tools, ai, falta, acciones, alTerminar, fin}) {
    cierra(); const yo = vivo = {}, el = document.createElement('div'), R = {}; el.id = 'encSheet'; let i = 0, brillo = null, tinte = '', foco = document.activeElement; document.body.appendChild(el);
    const NB = root.NovaBots, varios = agentes.length > 1, pinta = (a, r, va) => {
      const st = va ? 'va' : r.st, prob = r.pasos.filter(p => p.m), claros = r.pasos.filter(p => !p.m), nuevo = !el.firstChild || el.dataset.id !== a.id;
      if (nuevo) { el.dataset.id = a.id; el.innerHTML = `<div class="enc-bg"></div><section class="enc" role="dialog" aria-modal="true" aria-label="Encender a ${esc(a.name)}" style="--c:${esc(a.color)}">${varios ? `<div class="enc-fila">${agentes.map(x => `<span data-f="${esc(x.id)}">${NB.html(x.icon, 40, {still: true})}<i></i></span>`).join('')}</div>` : ''}<div class="enc-fig"><i class="enc-aro"></i><i class="enc-luz"></i><canvas class="enc-brillo" aria-hidden="true"></canvas>${NB.html(a.icon, 176, {k: 'enc-' + a.id, mood: 'think'})}</div><div class="enc-b"><span class="enc-on">${ic('on', 24)}</span><h2 aria-live="assertive"></h2></div><ul></ul><div class="enc-x"></div></section>`; const SB = root.SalaBrillo; brillo = SB && !SB.quieto() ? SB.crea(el.querySelector('.enc-brillo')) : null; tinte = a.color; if (SB) SB.tono(a.icon, a.color).then(c => { tinte = c; if (brillo) brillo.junta(220, 180, 30, [c, '#ffffff'], 150, .9); }); }
      if (!va && brillo) { const c = {ok: '#c6f432', ojo: '#f5b942', mal: '#ff6b7d'}[r.st]; brillo.aro(220, 180, 92, 176, c, .9, 5); if (r.st !== 'mal') { brillo.polvo(220, 180, 44, [c, '#ffffff', tinte], 330, 1.1); const f = el.querySelector('.enc-fig nova-bot'); if (f && f.salta) f.salta(); } }
      const box = el.querySelector('.enc'); box.dataset.st = st; el.querySelector('h2').textContent = va ? `Encendiendo a ${a.name}` : `${a.name} ${TIT[r.st]}`; for (const s of el.querySelectorAll('[data-f]')) { const id = s.dataset.f; s.className = id === a.id ? 'ya ' + (va ? 'va' : r.st) : R[id] ? R[id].st : ''; }
      const li = p => `<li class="${p.st}">${p.st === 'va' ? '<i class="enc-r"></i>' : ic(p.st, 17)}<div><b>${esc(p.t)}</b>${p.m ? `<span>${esc(p.m)}</span>` : p.d ? `<span class="d">${esc(p.d)}</span>` : ''}</div>${va ? '' : p.salida ? `<button type="button" data-x="salida" data-i="${r.pasos.indexOf(p)}">Encender</button>` : p.login ? '<button type="button" data-x="login">Iniciar sesión</button>' : p.ir ? `<a href="${esc(p.ir)}" data-x="ir">Abrir</a>` : p.tab ? `<button type="button" data-x="tab" data-t="${p.tab}">Cambiar</button>` : ''}</li>`;
      const ul = el.querySelector('ul'), n0 = ul.children.length; ul.innerHTML = (va ? r.pasos : prob.concat(claros)).map(li).join(''); [...ul.children].slice(n0).forEach(x => x.classList.add('n'));
      el.querySelector('.enc-x').innerHTML = va ? '<button type="button" class="btn ghost sm" data-x="salta">Seguir sin esperar</button>' : `${r.dice ? `<blockquote>${esc(r.dice)}</blockquote>` : ''}<div class="enc-f">${r.st === 'ok' ? '' : `<button type="button" class="btn" data-x="otra">Revisar otra vez</button><button type="button" class="btn" data-x="tab" data-t="tarea">Cambiar a ${esc(a.name)}</button>`}<button type="button" class="btn ${r.st === 'mal' ? '' : 'pri'}" data-x="sigue">${i < agentes.length - 1 ? 'Siguiente' : esc(r.st === 'mal' ? 'Dejarlo así' : fin || 'Listo')}</button></div>`;
      const b = el.querySelector('nova-bot[k]'); if (!va) { if (b) b.mood = r.st === 'mal' ? 'sad' : 'happy'; setTimeout(() => { if (b && b.isConnected && r.st !== 'mal') b.mood = 'idle'; }, 2600); const f = el.querySelector('[data-x="sigue"]'); if (f) f.focus({preventScroll: true}); }
    };
    let suelta = null; const espera = () => new Promise(r => { suelta = r; });
    el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b && suelta) { const s = suelta; if (b.dataset.x !== 'ir') e.preventDefault(); s(b); } }); el.addEventListener('keydown', e => { if (e.key === 'Escape' && suelta) suelta({dataset: {x: 'salta'}}); });
    const acaba = () => { if (vivo === yo) cierra(); if (foco && foco.isConnected) foco.focus({preventScroll: true}); if (alTerminar) alTerminar(R); };
    for (; i < agentes.length; i++) {
      const a = agentes[i]; let ult = {pasos: []}, salto = false; pinta(a, ult, true);
      const corre = async () => { const r = revisa({agente: a, sala, tools, ai, falta, paso: p => { ult = {pasos: p}; if (vivo === yo && !salto && el.dataset.id === a.id) pinta(a, ult, true); }}), s = espera().then(b => b.dataset.x === 'salta' ? 'salta' : espera()); const [x] = await Promise.all([Promise.race([r, s]), dormir(1300)]); return x; }; // nunca tan rápido que no se alcance a ver
      let r = await corre(); if (vivo !== yo) return; if (r === 'salta') { salto = true; break; }
      R[a.id] = r; prende(a, r); pinta(a, r, false);
      if (varios && r.st === 'ok') { await dormir(1100); if (vivo !== yo) return; if (i < agentes.length - 1) continue; }
      let b; for (;;) {
        b = await espera(); if (vivo !== yo) return; const x = b.dataset.x;
        if (x === 'sigue' || x === 'salta') break; if (x === 'ir') { cierra(); if (alTerminar) alTerminar(R, 'ir'); return; } if (x === 'tab') { cierra(); if (alTerminar) alTerminar(R, 'tab'); return acciones.tab(a, b.dataset.t); }
        if (x === 'salida') acciones.salida(r.pasos[+b.dataset.i].salida); if (x === 'login') await acciones.login();
        pinta(a, {pasos: []}, true); r = await corre(); if (vivo !== yo) return; if (r === 'salta') break; R[a.id] = r; prende(a, r); pinta(a, r, false);
      }
      if (b.dataset.x === 'salta') break;
    }
    acaba();
  }
  function cierra() { vivo = null; const e = document.getElementById('encSheet'); if (e) e.remove(); }
  addEventListener('hashchange', cierra);
  Object.assign(api, {abre, cierra});
})(typeof self !== 'undefined' ? self : this);

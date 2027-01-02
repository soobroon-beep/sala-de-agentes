/* NOVA AGENTS · EDITOR DE SALAS: crear o cambiar una sala y sus agentes sin pedírselo a la IA.
   Guiado: una pregunta por pantalla, en cinco partes (Idea → Equipo → Entrega → Horario → Listo); lo que casi nadie cambia va en «Más opciones».
   Todas las opciones salen de js/opciones.js. Crear con un prompt: js/fabrica.js.
   Escribir también sirve: lo que pones en «Dile qué quieres que haga» propone las opciones que le corresponden (con o sin IA).
   Lo arma app.js con SalaEditor.crear(piezas); los botones usan data-e y los campos data-b (la ruta de lo que cambian). */
(function () {
  'use strict';
  const R = window.SalaRooms, O = window.SalaOpciones, E = window.SalaEngine, AI = window.SalaAI, T = window.SalaTools, SC = window.SalaScene, C = window.SalaCloud, EC = window.SalaEncender;

  function crear(P) {
    const {view, $, esc, ic, av, toast, NB, lookPicker, md, whatOf, rooms, save, versionsSheet} = P, S = () => P.S();
    let draft = null, wz = nuevo(), verFor = null, guardado = '', prueba = null, sugT = 0;
    function nuevo(p) { return {p: p || 'nombre', ag: null, a: null, tab: 'tarea', abre: new Set()}; }
    const STEPS = ['Idea', 'Equipo', 'Entrega', 'Horario', 'Listo'];
    const newId = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), copia = x => JSON.parse(JSON.stringify(x));
    const propia = () => !!(draft && S().rooms.some(x => x.id === draft.id)), firma = d => d ? JSON.stringify(d) : '';
    const salida = t => (draft.salidas || []).find(s => s.tipo === t), fuentes = a => O.fuentesDe(a);
    const auto = () => O.limpiaAuto(Object.assign({modo: 'horas', horas: ['09:00'], everyHours: 12}, draft.auto || {}, draft.auto && !draft.auto.modo ? {modo: 'cada'} : {}));

    /* ───────── conexiones: se avisa antes de guardar, no cuando ya falló ───────── */
    const pideCon = f => { if (window.SalaServidor && C.user()) { const antes = JSON.stringify(window.SalaServidor.con()); window.SalaServidor.conexiones(f).then(c => { if (JSON.stringify(c) !== antes && $('.edit') && draft && !document.getElementById('encSheet')) pinta(); }).catch(() => {}); } }, falta = t => window.SalaServidor ? window.SalaServidor.falta(t, salida(t)) : '';
    const faltaHTML = t => { const f = falta(t); return f ? `<p class="ed-falta">${ic('tri', 15)}<span>${esc(f[0])}</span>${f[1] ? `<a href="${f[1]}">Ir</a>` : '<button type="button" data-a="login">Iniciar sesión</button>'}</p>` : ''; };

    /* ───────── piezas de la pantalla ───────── */
    const q = (t, s) => `<div class="q"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>`, idB = b => 'eb-' + b.replace(/[^a-z0-9]/gi, '-');
    const campo = (b, v, o = {}) => o.filas ? `<textarea id="${idB(b)}" data-b="${b}" rows="${o.filas}" maxlength="${o.max || 600}" placeholder="${esc(o.ej || '')}" aria-label="${esc(o.lbl || o.ej || 'Texto')}">${esc(v || '')}</textarea>` : `<input id="${idB(b)}" data-b="${b}" type="${o.type || 'text'}" value="${esc(v || '')}" maxlength="${o.max || 120}" placeholder="${esc(o.ej || '')}" aria-label="${esc(o.lbl || o.ej || 'Texto')}">`;
    const pills = (b, L, v, lbl) => `<div class="pills" role="group" aria-label="${esc(lbl || '')}">${L.map(([k, t]) => `<button type="button" class="pl ${String(k) === String(v == null ? '' : v) ? 'on' : ''}" aria-pressed="${String(k) === String(v == null ? '' : v)}" data-e="pon" data-p="${b}" data-v="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
    const lista = (b, L, v, lbl) => `<select id="${idB(b)}" data-b="${b}" data-r="1" aria-label="${esc(lbl || '')}">${L.map(([k, t]) => `<option value="${esc(k)}" ${k === (v || '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const sw = (e, on, lbl, extra = '') => `<button type="button" class="ed-sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${esc(lbl)}" data-e="${e}" ${extra}><i></i></button>`;
    const mas = (k, cuerpo) => `<details class="ed-mas" data-det="${k}" ${wz.abre.has(k) ? 'open' : ''}><summary>${ic('down', 16)}Más opciones</summary><div class="ed-in">${wz.abre.has(k) ? cuerpo() : ''}</div></details>`;
    const grandes = (b, L, v) => `<div class="ed-dec" role="group">${L.map(([k, i, t, d]) => `<button type="button" class="${k === v ? 'on' : ''}" aria-pressed="${k === v}" data-e="pon" data-p="${b}" data-v="${k}">${ic(i, 22)}<b>${t}</b>${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>`;
    const plega = (k, icono, t, s, cuerpo) => `<details class="glass ed-det" data-det="${k}" ${wz.abre.has(k) ? 'open' : ''}><summary>${ic(icono, 18)}<span><b>${t}</b><small>${s}</small></span>${ic('down', 16)}</summary><div class="ed-in">${wz.abre.has(k) ? cuerpo() : ''}</div></details>`;

    /* ───────── inicio: escribirla o partir de una hecha ───────── */
    const GR = ['Publicar', 'Vigilar', 'Mi día', 'Analizar', 'Crear'], EJ = ['Cada mañana lee el gráfico de Bitcoin y publícalo en X', 'Avísame si una de mis páginas se cae'];
    function galeria() {
      const tpl = t => `<button type="button" class="tpl glass" data-e="tpl" data-t="${t.id}" style="--c:${t.color}"><div class="stack">${t.agents.map(a => av(a, 54)).join('')}</div><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`;
      const mias = rooms().filter(r => r.kind === 'general'), blanco = R.TEMPLATES.find(t => t.id === 'blanco');
      return `${guardado && guardado.name ? `<button type="button" class="glass ed-sigue" data-e="sigue">${av(guardado, 46)}<span><b>Seguir con «${esc(guardado.name)}»</b><small>La dejaste sin guardar</small></span>${ic('open', 16)}</button>` : ''}
        <form class="ed-crea" data-ef="zelda"><div class="ed-guia"><zelda-bot view="head" k="guia"></zelda-bot><label for="edPide">Escribe tu idea o pega un prompt</label></div><div class="ed-caja"><textarea id="edPide" rows="4" maxlength="12000" placeholder="Quiero una sala que…"></textarea><div class="ed-caja-x"><button type="button" class="btn sm" data-e="pega">${ic('note', 15)}Pegar</button><button type="button" class="btn sm" data-e="receta">${ic('copy', 15)}Pedírselo a otra IA</button><div class="sp"></div><button class="btn pri" type="submit">${ic('wand', 17)}Crear sala</button></div></div>
          <div class="ed-ej">${EJ.map(x => `<button type="button" data-e="ej">${esc(x)}</button>`).join('')}</div></form>
        <div class="ed-o"><span>o ármala paso a paso</span></div>
        <button type="button" class="glass ed-blanco" data-e="tpl" data-t="blanco">${ic('plus', 20)}<span><b>Desde cero</b><small>Te voy preguntando</small></span></button>
        ${GR.map(g => `<h3 class="ed-h">${g}</h3><div class="tpls">${R.TEMPLATES.filter(t => t.g === g).map(tpl).join('')}</div>`).join('')}
        <h3 class="ed-h">Copiar una de tus salas</h3><div class="ed-copias">${mias.map(r => `<button type="button" class="glass" data-e="copiar" data-id="${esc(r.id)}">${av(r, 44)}<span><b>${esc(r.name)}</b><small>${r.agents.length} agentes</small></span>${ic('copy', 16)}</button>`).join('')}</div>`;
    }

    /* ───────── 1 · Idea ───────── */
    function nombre() {
      const Q = draft.preguntas || [], mem = draft._mem != null ? draft._mem : P.memoria(draft.id);
      return `${campo('name', draft.name, {max: 40, ej: 'Nombre de la sala'})}${campo('desc', draft.desc, {max: 200, ej: '¿Para qué sirve? En una línea'})}
        ${mas('m1', () => `${q('Lo que te pregunta al empezar')}${campo('ask', draft.ask, {max: 120, ej: 'Ej.: ¿Qué moneda revisamos?'})}
        ${plega('preg', 'note', 'Agregar preguntas', Q.length ? `${Q.length} ${Q.length === 1 ? 'pregunta' : 'preguntas'}` : 'Opciones, números o fechas', () => `${Q.map((p, i) => `<div class="ed-preg"><div class="row">${campo(`p.${i}.label`, p.label, {max: 90, ej: '¿Qué estilo quieres?', lbl: 'Pregunta'})}<button type="button" class="ib" data-e="pregX" data-i="${i}" aria-label="Quitar pregunta">${ic('trash', 15)}</button></div>
            <div class="ed-dos">${lista(`p.${i}.tipo`, Object.entries(O.TIPOS), p.tipo || 'corto', 'Cómo se contesta')}${p.tipo === 'opciones' ? '' : campo(`p.${i}.def`, p.def, {max: 300, type: {numero: 'number', fecha: 'date'}[p.tipo], ej: 'Respuesta de siempre'})}</div>
            ${p.tipo === 'opciones' ? campo(`p.${i}.opciones`, (p.opciones || []).join(', '), {max: 330, ej: 'Koi, Dragón, Hannya', lbl: 'Opciones separadas por comas'}) : ''}</div>`).join('')}${Q.length < 6 ? `<button type="button" class="btn sm" data-e="pregN">${ic('plus', 15)}Agregar pregunta</button>` : ''}`)}
        ${plega('mem', 'brain', 'Reglas y memoria', mem ? 'Con reglas' : 'Lo que todos respetan', () => `${q('Reglas para todo el equipo')}${campo('_mem', mem, {filas: 4, max: 1500, ej: 'Ej.: Nada de textos genéricos. Mi estilo es neo-japonés.'})}${q('¿Recuerda lo que ya entregó?')}${pills('recuerda', [[0, 'No'], [3, 'Las últimas 3'], [7, 'Las últimas 7']], draft.recuerda || 0, 'Cuánto recuerda')}`)}
        ${plega('look', 'layers', 'Criatura y color', NB.NAMES[NB.id(R.icon(draft.icon, 'orbita'))] || '', () => lookPicker({icon: draft.icon, color: draft.color}, 'data-room="1"'))}`)}`;
    }

    /* ───────── 2 · Equipo ───────── */
    const LUZ = {ok: 'Encendido', ojo: 'Encendido, con un detalle', mal: 'No puede trabajar'}, apagados = () => draft.agents.filter(a => EC.luz(a) !== 'ok' && EC.luz(a) !== 'ojo');
    const luzHTML = a => { const l = EC.luz(a); return String(a.prompt || '').trim() ? `<i class="ed-luz ${l}"><u></u>${LUZ[l] || 'Sin encender'}</i>${l === 'mal' && a.luz.m ? `<i class="mal">${esc(a.luz.m)}</i>` : ''}` : ''; };
    /* Encender: se prueban de verdad, uno por uno (js/encender.js) */
    function enciendeA(L, fin, alTerminar) {
      draft.agents.forEach((a, i) => { if (!a.id) a.id = 'a' + i; }); const yo = draft;
      AI.boot().catch(() => {}).then(() => { if (draft !== yo) return; EC.abre({agentes: L, sala: draft, tools: T.fuentes, ai: AI.chat, falta, fin, acciones: {tab: (a, t) => { const i = draft.agents.findIndex(x => x.id === a.id); if (i < 0) return; wz.p = 'equipo'; pinta0(); abreAg(i); wz.tab = t; pinta(); }, salida: s => enciende(s.tipo, s), login: () => C.signIn().catch(() => toast('No se pudo iniciar sesión'))}, alTerminar: alTerminar || (() => { if ($('.edit') && draft) pinta(); })}); });
    }
    const nomF = t => (O.FUENTES[t] || {}).n || '';
    function equipo() {
      const A = draft.agents;
      return `<div class="agl">${A.map((a, i) => `<div class="agc glass" style="--c:${a.color}"><button type="button" class="agc-main" data-e="agAbre" data-i="${i}">${av(a, 78)}<span><b>${i + 1}. ${esc(a.name)}</b><small>${esc(a.role || 'Sin papel')}</small><em class="ed-tags">${luzHTML(a)}${fuentes(a).map(t => `<i>${ic(O.FUENTES[t].ic, 13)}${esc(nomF(t))}</i>`).join('')}${a.back ? `<i>${ic('retry', 13)}Revisa a ${esc((A.find(b => b.id === a.back) || {}).name || '')}</i>` : ''}${String(a.prompt || '').trim() ? '' : `<i class="mal">${ic('tri', 13)}Falta decirle qué hacer</i>`}</em></span></button>
          <div class="agc-x"><button type="button" class="ib" data-e="agSube" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Mover antes">${ic('up', 15)}</button><button type="button" class="ib" data-e="agBaja" data-i="${i}" ${i < A.length - 1 ? '' : 'disabled'} aria-label="Mover después">${ic('down', 15)}</button><button type="button" class="ib" data-e="agDobla" data-i="${i}" ${A.length < 8 ? '' : 'disabled'} aria-label="Duplicar a ${esc(a.name)}">${ic('copy', 15)}</button><button type="button" class="ib" data-e="agQuita" data-i="${i}" ${A.length > 2 ? '' : 'disabled'} aria-label="Quitar a ${esc(a.name)}">${ic('trash', 15)}</button></div></div>`).join('')}</div>
        ${A.length < 8 ? `<button type="button" class="btn ghost wide" data-e="agNuevo">${ic('plus', 16)}Agregar agente</button>` : ''}
        ${apagados().length ? `<button type="button" class="btn wide" data-e="enciende">${ic('power', 16)}Encender al equipo</button>` : ''}
        ${plega('rev', 'retry', 'Quién revisa a quién', `Hasta ${draft.maxRounds || 2} ${(draft.maxRounds || 2) === 1 ? 'vuelta' : 'vueltas'}`, () => `${A.map((a, i) => i ? `<div class="rvrow">${av(a, 34)}<b>${esc(a.name)}</b>${lista(`a.${i}.back`, [['', 'Solo pasa su trabajo']].concat(A.slice(0, i).map(b => [b.id, 'Puede regresarlo a ' + b.name])), a.back, 'A quién revisa ' + a.name)}</div>` : '').join('')}
          ${q('¿Cuántas veces puede regresar el trabajo?', 'Más vueltas dan mejor resultado, pero tardan más.')}${pills('maxRounds', [1, 2, 3, 4].map(n => [n, n]), draft.maxRounds || 2, 'Vueltas')}`)}`;
    }

    /* ───────── 3 · Entrega: se eligen y luego cada una trae su propia pantalla ───────── */
    const CUANDO = [['siempre', 'check', 'Siempre'], ['importante', 'bell', 'Solo si es importante']];
    const cuandoS = s => { const b = 's.' + s.tipo; return `${grandes(b + '.cuando', CUANDO, s.cuando || 'siempre')}${s.cuando === 'importante' ? `${q('¿Qué es importante para ti?')}${campo(b + '.criterio', s.criterio, {filas: 2, max: 300, ej: 'Ej.: Bitcoin se movió más de 5 %', lbl: 'Qué es importante para ti'})}` : ''}`; };
    const instrS = (s, ej) => `${q('¿Cómo lo quieres?')}${campo('s.' + s.tipo + '.instr', s.instr, {filas: 2, max: 500, ej, lbl: 'Cómo lo quieres'})}`;
    function entrega() {
      const T1 = Object.entries(O.SALIDAS).map(([k, t]) => [k, t.ic, t.n, !!salida(k)]).concat([['cadena', 'link', 'Pasarlo a otra sala', !!draft.chain]]);
      return `<div class="ed-fichas" role="group" aria-label="Qué hacen al terminar"><div class="fija">${ic('note', 24)}<b>Dejarlo en la sala</b></div>${T1.map(([k, i, t, on]) => `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${on}" data-e="${k === 'cadena' ? 'cadena' : 'sal'}" data-t="${k}">${ic(i, 24)}<b>${esc(t)}</b><u>${ic(on ? 'check' : 'plus', 14)}</u></button>`).join('')}</div>`;
    }
    function redes() {
      const s = salida('redes'), b = 's.redes', g = s.pieza === 'grafico';
      return `${faltaHTML('redes')}${grandes(b + '.pieza', [['post', 'note', 'Solo texto'], ['grafico', 'chart', 'Con mi gráfico de VORTEX']], s.pieza || 'post')}
        ${g ? `<div class="ed-dos"><label>Moneda${campo(b + '.moneda', String(s.moneda || 'BTCUSDT').replace(/USDT$/, ''), {max: 10, ej: 'BTC', lbl: 'Moneda'})}</label><label>Temporalidad${lista(b + '.tf', Object.entries(O.TF), s.tf || '4h', 'Temporalidad')}</label></div>` : ''}
        ${mas('m3', () => `${q('¿Dónde sale?', g ? 'Con tu gráfico también sale en TikTok, en vertical.' : 'Lo que va a X sale también en Discord.')}${pills(b + '.nets', [['x', g ? 'X, Discord y TikTok' : 'X y Discord'], ['dc', 'Solo Discord']], (s.nets || ['x']).includes('x') ? 'x' : 'dc', 'Dónde')}${g ? `${q('¿Quién escribe el texto?')}${pills(b + '.texto', [['equipo', 'El equipo'], ['grafico', 'Lo que se ve en el gráfico']], s.texto || 'equipo', 'Quién escribe el texto')}` : ''}${g && s.texto === 'grafico' ? '' : instrS(s, 'Ej.: Una sola idea, que termine con una pregunta')}`)}`;
    }
    function decide() {
      const s = salida('redes'), b = 's.redes', g = s.pieza === 'grafico', solo = s.modo === 'solo';
      return `${grandes(b + '.modo', [['preguntar', 'check', 'Yo la apruebo', 'Te espera en Cripto Nahual'], ['solo', 'send', 'Que salga sola', 'Nadie la ve antes']], s.modo || 'preguntar')}
        ${mas('m4', () => `${g ? '' : `${q('¿A qué hora sale?')}${pills(b + '.sale', [['mejor', 'A la mejor hora'], ['ya', solo ? 'Al terminar' : 'Al decir Sí'], ['hora', 'A una hora fija']], s.sale || 'mejor', 'A qué hora sale')}${s.sale === 'hora' ? campo(b + '.hora', s.hora || '09:00', {type: 'time', lbl: 'Hora'}) : ''}`}${q('Máximo al día')}${pills(b + '.max', [1, 2, 3, 4, 6].map(n => [n, n]), s.max || 2, 'Máximo al día')}${q('¿Cuándo publica?')}${cuandoS(s)}`)}`;
    }
    const otra = k => { const s = salida(k); return `${faltaHTML(k)}${cuandoS(s)}${['drive', 'novahub'].includes(k) ? '' : mas('m5' + k, () => instrS(s, {aviso: 'Ej.: Empieza con el precio', video: 'Ej.: Que Pixel cometa el error de siempre', pendientes: 'Ej.: Solo lo que puedo hacer hoy'}[k]))}`; };
    function cadena() { const ch = draft.chain || {}, op = rooms().filter(x => x.id !== draft.id && !x.server); return `<div class="ed-copias">${op.map(x => `<button type="button" class="glass ${x.id === ch.to ? 'on' : ''}" aria-pressed="${x.id === ch.to}" data-e="pon" data-p="chain.to" data-v="${esc(x.id)}">${av(x, 44)}<span><b>${esc(x.name)}</b></span></button>`).join('')}</div>${mas('m6', () => `${q('¿Qué le pides a esa sala?')}${campo('chain.goal', ch.goal, {filas: 2, max: 400, ej: 'Ej.: Con estas noticias, diseña un bot'})}`)}`; }

    /* ───────── 4 · Horario ───────── */
    const cuando = t => { const d = new Date(t), k = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return `${k === 0 ? 'hoy' : k === 1 ? 'mañana' : 'el ' + d.toLocaleDateString('es-MX', {weekday: 'long'})} a las ${d.toLocaleTimeString('es-MX', {hour: 'numeric', minute: '2-digit'})}`; };
    const solos = () => { const on = auto().on; return `<div class="ed-dec ed-dec-g">${[[0, 'tap', 'Cuando yo se lo pida'], [1, 'motor', 'Solos, sin abrir la app']].map(([k, i, t]) => `<button type="button" class="${!!k === on ? 'on' : ''}" aria-pressed="${!!k === on}" data-e="auto" data-v="${k}">${ic(i, 30)}<b>${t}</b></button>`).join('')}</div>${on && !C.user() ? faltaHTML('auto') : ''}`; };
    const tarea = () => campo('auto.goal', auto().goal, {filas: 5, ej: 'Ej.: Revisa las noticias de cripto y dime qué cambió', lbl: 'Qué hacen cada vez'});
    function horas() {
      const a = auto(), px = a.goal ? O.proxima(a, 0, Date.now()) : 0, d = a.dias || [], cob = R.normalizeCustom(draft).inputs.find(f => f.type === 'coins');
      return `${pills('auto.modo', [['horas', 'A ciertas horas'], ['cada', 'Cada cierto tiempo']], a.modo, 'Tipo de horario')}
        ${a.modo === 'horas' ? `<div class="ed-horas">${a.horas.map((h, i) => `<span><input type="time" id="edH${i}" data-h="${i}" value="${h}" aria-label="Hora ${i + 1}">${a.horas.length > 1 ? `<button type="button" data-e="horaX" data-i="${i}" aria-label="Quitar ${h}">${ic('x', 13)}</button>` : ''}</span>`).join('')}${a.horas.length < 6 ? `<button type="button" class="btn sm" data-e="horaN">${ic('plus', 15)}Otra hora</button>` : ''}</div>
          <div class="ed-dias" role="group" aria-label="Días">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button type="button" class="${d.includes(x) ? 'on' : ''}" aria-pressed="${d.includes(x)}" aria-label="${O.DIAN[x]}" data-e="dia" data-d="${x}">${O.DIAS[x]}</button>`).join('')}</div>` : pills('auto.everyHours', O.CADA.map(n => [n, n === 1 ? 'Cada hora' : `Cada ${n} h`]), a.everyHours, 'Cada cuánto')}
        <p class="ed-prox">${ic('clock', 17)}<span>${px && a.modo === 'horas' ? `Empieza <b>${cuando(px)}</b>` : 'Empieza unos 30 minutos después de guardarla'}</span></p>
        ${cob ? mas('m7', () => `<div class="ed-dos"><label>Monedas que revisa${campo('monedas', (draft.monedas || cob.def).map(m => O.moneda(m).replace(/USDT$/, '')).join(', '), {max: 90, ej: 'BTC, ETH, SOL', lbl: 'Monedas que revisa'})}</label><label>Temporalidad${lista('tf', Object.entries(O.TF), draft.tf || '4h', 'Temporalidad')}</label></div>`) : ''}`;
    }

    /* ───────── 5 · Listo ───────── */
    function problemas() { // [paso, texto] de lo que impide guardar o va a fallar
      const L = [], a = auto(); if (!String(draft.name || '').trim()) L.push(['nombre', 'Ponle nombre a la sala', 1]);
      draft.agents.forEach((x, i) => { if (!String(x.prompt || '').trim()) L.push(['equipo', `Dile a ${x.name} qué tiene que hacer`, 1, i]); if (fuentes(x).includes('paginas') && !O.urls((x.cfg || {}).urls).length) L.push(['equipo', `Pon las páginas que lee ${x.name}`, 1, i]); if (fuentes(x).includes('sala') && !(x.cfg || {}).sala) L.push(['equipo', `Elige de qué sala lee ${x.name}`, 1, i]); });
      if (draft.chain && !draft.chain.to) L.push(['cadena', 'Elige a qué sala le pasa el resultado', 1]); if (a.on && !a.goal.trim()) L.push(['tarea', 'Escribe la tarea que hace sola', 1]);
      for (const s of draft.salidas || []) { const f = falta(s.tipo); if (f) L.push([s.tipo, `${O.SALIDAS[s.tipo].n}: ${f[0].replace(/^./, c => c.toLowerCase())}`, 0]); } return L;
    }
    const enSalida = s => s.tipo === 'redes' ? `${s.pieza === 'grafico' ? 'Gráfico de ' + O.moneda(s.moneda || 'BTC').replace(/USDT$/, '') : 'Publicación'} en ${(s.nets || ['x']).includes('x') ? s.pieza === 'grafico' ? 'X, Discord y TikTok' : 'X y Discord' : 'Discord'}, ${s.modo === 'solo' ? 'sale sola' : 'tú dices Sí'}` : O.SALIDAS[s.tipo].n + (s.cuando === 'importante' ? ', solo si es importante' : '');
    function listo() {
      const a = auto(), F = [...new Set(draft.agents.flatMap(fuentes))], X = problemas(), ch = draft.chain && draft.chain.to && rooms().find(r => r.id === draft.chain.to);
      const fila = (n, i, t, v) => `<button type="button" class="ed-res" data-e="ir" data-s="${n}">${ic(i, 18)}<span><small>${t}</small><b>${v}</b></span>${ic('edit', 15)}</button>`;
      const N = draft.agents.length, ap = apagados().length; return `<div class="prev glass" id="wzPrev"></div>${X.some(x => x[2]) ? '' : `<button type="button" class="glass ed-encen ${ap ? '' : 'on'}" data-e="enciende" ${ap ? '' : 'data-todos="1"'}><i>${ic('power', 22)}</i><span><b>${ap ? ap === N ? 'Tu equipo está apagado' : `${ap === 1 ? 'Falta encender a 1' : `Faltan ${ap} por encender`}` : 'Todo el equipo está encendido'}</b><small>${ap ? 'Enciéndelo para comprobar que cada uno sí puede hacer lo suyo' : 'Ya se comprobó que cada uno puede trabajar. Toca para revisarlo otra vez'}</small></span></button>`}${X.length ? `<div class="ed-ojo">${X.map(([n, t, , i]) => `<button type="button" data-e="ir" data-s="${n}" ${i != null ? `data-ag="${i}"` : ''}>${ic('tri', 16)}<span>${esc(t)}</span>${ic('open', 14)}</button>`).join('')}</div>` : ''}
        <div class="glass ed-resumen">${fila('nombre', 'note', 'Se llama', esc(draft.name || 'Sin nombre'))}${fila('equipo', 'users', 'Trabajan', esc(O.lista(draft.agents.map(x => x.name))))}${fila('equipo', 'globe', 'Leen', esc(F.length ? O.lista(F.map(nomF)) : 'Solo lo que tú les digas'))}${fila('entrega', 'send', 'Al terminar', esc((draft.salidas || []).map(enSalida).concat(ch ? 'Se lo pasa a ' + ch.name : []).join('. ') || 'Te lo dejan en la sala'))}${fila('solos', 'clock', 'Trabajan solos', esc(O.horarioTxt(a)))}</div>`;
    }

    /* ───────── hoja de un agente ───────── */
    const TABS = [['tarea', 'Qué hace'], ['datos', 'De dónde lee'], ['estilo', 'Cómo escribe'], ['revisa', 'Revisión'], ['look', 'Personaje'], ['prueba', 'Probar']];
    const CASILLA = {
      tarea: a => `${q('Dile qué quieres que haga')}${campo('@prompt', a.prompt, {filas: 6, max: 3000, ej: 'Ej.: Lee el gráfico de Bitcoin y dime en qué nivel va y qué hay que mirar'})}
        <div class="ed-sug" id="edSug">${sugerencias()}</div><button type="button" class="btn sm" data-e="mejora" ${wz.piensa ? 'disabled' : ''}>${ic('wand', 15)}${wz.piensa ? 'Escribiendo…' : 'Que la IA lo escriba mejor'}</button>
        ${plega('papel', 'users', 'Usar un papel listo', 'Investigador, redactor, juez y más', () => `<div class="roles">${R.ROLES.map(r => `<button type="button" class="rl ${a.preset === r.id ? 'on' : ''}" data-e="papel" data-r="${r.id}" style="--c:${r.color}">${NB.html(r.icon, 54, {k: 'rol-' + r.id})}<b>${esc(r.name)}</b><small>${esc(r.desc)}</small></button>`).join('')}</div>`)}
        ${q('Su puesto')}${campo('@role', a.role, {max: 40, ej: 'Ej.: Lee el gráfico'})}`,
      datos: a => { const f = fuentes(a); return `${q('¿De dónde saca sus datos?', `Hasta ${O.MAX_FUENTES}, o ninguna.`)}${O.GRUPOS.map(g => `<h4 class="ed-h4">${g}</h4><div class="tools">${Object.entries(O.FUENTES).filter(([, v]) => v.g === g).map(([k, v]) => `<button type="button" class="tl ${f.includes(k) ? 'on' : ''}" aria-pressed="${f.includes(k)}" data-e="fuente" data-t="${k}">${ic(v.ic, 17)}<b>${v.n}</b>${f.includes(k) ? `<small>${v.d}</small>` : ''}</button>${f.includes(k) && (v.pide || v.opc) ? `<div class="ed-pide">${pideF(k, a)}</div>` : ''}`).join('')}</div>`).join('')}`; },
      estilo: a => `${q('Tono')}${pills('@tono', Object.entries(O.TONOS).map(([k, v]) => [k, v[0]]), a.tono, 'Tono')}${q('Qué tan largo')}${pills('@largo', Object.entries(O.LARGOS).map(([k, v]) => [k, v[0]]), a.largo, 'Largo')}${q('Formato')}${pills('@formato', Object.entries(O.FORMATOS).map(([k, v]) => [k, v[0]]), a.formato, 'Formato')}
        ${mas('m8', () => `<div class="ed-lin"><b>Puede usar emojis</b>${sw('emojis', a.emojis, 'Puede usar emojis')}</div>${q('Lo que nunca debe hacer')}${campo('@reglas', a.reglas, {filas: 2, ej: 'Ej.: Decir «qué buena onda» ni usar signos de exclamación'})}${q('Un ejemplo de cómo te gusta', 'Copia el estilo, no los datos.')}${campo('@ejemplo', a.ejemplo, {filas: 3, max: 900, ej: 'Pega aquí un texto tuyo que te haya gustado'})}
        ${q('Qué tan creativo')}${pills('@crea', Object.entries(O.CREA).map(([k, v]) => [k, v[0]]), a.crea, 'Creatividad')}${q('Con qué IA piensa', 'Todas son gratis. Si una falla, contesta otra.')}${lista('@ia', [['', 'La que elegí en Configuración']].concat(AI.MODELS), a.ia, 'IA de este agente')}`)}`,
      revisa: a => { const prev = draft.agents.slice(0, wz.ag < 0 ? draft.agents.length : wz.ag).filter(b => b.id !== a.id); return prev.length ? `${q('¿Revisa el trabajo de alguien?', 'Si algo no le gusta, se lo regresa para que lo mejore.')}${lista('@back', [['', 'No, solo hace su parte']].concat(prev.map(b => [b.id, 'Sí, a ' + b.name])), a.back, 'A quién revisa')}${a.back ? `${q('¿Qué tiene que cumplirse para aprobar?', 'Opcional.')}${campo('@criterio', a.criterio, {filas: 3, max: 400, ej: 'Ej.: Que los números sean reales y se lea en 10 segundos'})}` : ''}` : '<p class="ed-nota">Es el primero del equipo, así que no tiene a quién revisar. Muévelo más abajo si quieres que revise.</p>'; },
      look: a => `${q('Nombre')}<div class="row">${campo('@name', a.name, {max: 24, ej: 'Nombre'})}<button type="button" class="btn sm" data-e="nombre">Sugerir otro</button></div>${lookPicker({icon: a.icon, color: a.color}, 'data-agl="1"')}`,
      prueba: a => `${q('Pruébalo antes de guardar', 'Con sus datos reales. No publica ni avisa nada.')}<textarea id="edPrueba" rows="2" maxlength="500" placeholder="${esc(draft.ask || 'Escribe un pedido')}" aria-label="Pedido de prueba">${esc((prueba && prueba.id === a.id && prueba.pide) || (draft.auto && draft.auto.goal) || '')}</textarea><button type="button" class="btn pri" data-e="probar" ${prueba && prueba.va ? 'disabled' : ''}>${ic('play', 16)}${prueba && prueba.va ? 'Trabajando…' : 'Probar a ' + esc(a.name)}</button><div id="edSale" aria-live="polite">${pruebaHTML()}</div>`
    };
    const pideF = (k, a) => { const c = a.cfg || {}; return k === 'paginas' ? `${campo('@cfg.urls', Array.isArray(c.urls) ? c.urls.join('\n') : c.urls, {filas: 3, max: 1500, ej: 'https://mipagina.com', lbl: 'Páginas'})}<small>Una por línea, hasta 5.</small>` : k === 'web' ? `${campo('@cfg.temas', Array.isArray(c.temas) ? c.temas.join('\n') : c.temas, {filas: 3, max: 320, ej: 'Inteligencia artificial', lbl: 'Temas'})}<small>Un tema por línea, hasta 5. Vacío: busca lo que le pidas.</small>` : k === 'clima' || k === 'eventos' ? campo('@cfg.ciudad', c.ciudad, {max: 60, ej: 'Orizaba', lbl: 'Ciudad'}) : lista('@cfg.sala', [['', 'Elige una sala']].concat(rooms().filter(r => r.id !== draft.id && !r.server).map(r => [r.id, r.name])), c.sala, 'Sala'); };
    /* Lo que escribiste → opciones que todavía no están puestas. Tocarlas las enciende */
    function sugerencias() {
      const a = wz.a; if (!a) return ''; const x = O.interpreta(a.prompt), f = fuentes(a), L = [];
      if (f.length < O.MAX_FUENTES) x.fuentes.filter(t => !f.includes(t)).slice(0, 3).forEach(t => L.push(['fuente', t, O.FUENTES[t].n, O.FUENTES[t].ic]));
      x.salidas.filter(s => !salida(s.tipo)).forEach(s => L.push(['salida', JSON.stringify(s), O.SALIDAS[s.tipo].n + (s.pieza === 'grafico' ? ' con gráfico' : ''), O.SALIDAS[s.tipo].ic])); if (x.auto && !auto().on) L.push(['auto', JSON.stringify(x.auto), O.horarioTxt(x.auto).replace(/^Cada/, 'Que trabaje cada').replace(/^(\d)/, 'Que trabaje sola: $1'), 'clock']);
      return L.map(([k, v, t, i]) => `<button type="button" data-e="sug" data-k="${k}" data-v="${esc(v)}">${ic('plus', 13)}${ic(i, 14)}${esc(t)}</button>`).join('');
    }
    function pruebaHTML() { if (!prueba || !wz.a || prueba.id !== wz.a.id) return ''; return `<div class="ed-sale">${prueba.ev.map(e => `<p class="${e.mal ? 'mal' : ''}">${ic(e.mal ? 'tri' : 'check', 14)}${esc(e.t)}</p>`).join('')}${prueba.va ? '<div class="typing"><i></i><i></i><i></i></div>' : ''}${prueba.txt ? `<div class="txt">${md(prueba.txt)}</div>` : ''}</div>`; }
    async function probar() {
      const a = copia(wz.a), pide = $('#edPrueba').value.trim() || draft.ask || 'Haz tu trabajo'; if (!String(a.prompt || '').trim()) return toast('Primero dile qué quieres que haga'); const yo = prueba = {id: a.id, pide, ev: [], txt: '', va: true}, ver = () => { const s = $('#edSale'); if (s && prueba === yo) s.innerHTML = pruebaHTML(); }; pinta();
      try {
        await AI.boot().catch(() => {}); const room = R.normalizeCustom({id: 'prueba', name: draft.name || 'Prueba', monedas: draft.monedas, tf: draft.tf, agents: [Object.assign(a, {back: ''})]}), inp = {goal: pide}; for (const f of room.inputs) if (inp[f.id] == null) inp[f.id] = f.def; const mem = draft._mem != null ? draft._mem : P.memoria(draft.id);
        const c = await E.runRoom(mem ? Object.assign({}, room, {memory: mem}) : room, inp, {ai: AI.chat, tools: T.fuentes}, {emit: e => { if (e.type === 'tool' && e.state !== 'run') { yo.ev.push({t: `${nomF(e.tool)}: ${String(e.text || 'listo').replace(/^La herramienta falló: (Failed to fetch)?/, (_, f) => f ? 'no contestó' : '')}`, mal: e.state === 'err'}); ver(); } if (e.type === 'error') yo.ev.push({t: e.text, mal: true}); }}); yo.txt = c.report || '';
      } catch (e) { yo.ev.push({t: e.message, mal: true}); } yo.va = false; if (prueba === yo && $('#edSale')) pinta();
    }
    function hoja() {
      const a = wz.a; if (wz.ag == null || !a) return '';
      return `<div class="sheet-bg" data-e="agCierra"></div><div class="sheet glass ed-hoja" role="dialog" aria-modal="true" aria-label="${esc(a.name || 'Agente')}" style="--c:${a.color}"><div class="sheet-h">${av(a, 64)}<div><b>${esc(a.name || 'Nuevo agente')}</b><small>${esc(a.role || 'Elige qué hace')}</small></div><div class="sp"></div><button type="button" class="ib" data-e="agCierra" aria-label="Cerrar sin guardar">${ic('x', 16)}</button></div>
        <nav class="ed-tabs" role="tablist" aria-label="Opciones del agente">${TABS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${wz.tab === k}" data-e="tab" data-t="${k}">${t}${k === 'datos' && fuentes(a).length ? `<i>${fuentes(a).length}</i>` : ''}</button>`).join('')}</nav>
        <div class="sheet-b" role="tabpanel">${CASILLA[wz.tab](a)}</div><div class="row end sheet-f"><button type="button" class="btn ghost" data-e="agCierra">Cancelar</button><div class="sp"></div>${(() => { const i = TABS.findIndex(t => t[0] === wz.tab); return wz.ag < 0 && i < 4 ? `<button type="button" class="btn" data-e="tab" data-t="${TABS[i + 1][0]}">Siguiente</button>` : ''; })()}<button type="button" class="btn pri" data-e="agListo">${ic('power', 16)}${wz.ag < 0 || !EC.luz(a) ? 'Encender' : 'Listo'}</button></div></div>`;
    }

    /* ───────── la pantalla completa ───────── */
    /* [clave, parte, pregunta, contenido]. Las de cada entrega y las del horario solo salen si las encendiste */
    function pantallas() {
      const L = [['nombre', 0, '¿Cómo se llama tu sala?', nombre], ['equipo', 1, '¿Quiénes trabajan?', equipo], ['entrega', 2, '¿Qué hacen al terminar?', entrega]], a = auto().on;
      for (const s of draft.salidas || []) if (s.tipo === 'redes') L.push(['redes', 2, '¿Qué publican?', redes], ['decide', 2, '¿Quién decide si sale?', decide]); else L.push([s.tipo, 2, {aviso: '¿Cuándo te avisan?', video: '¿Cuándo piden el video?', pendientes: '¿Cuándo crean pendientes?', novahub: '¿Cuándo lo guardan en Nova Hub?', drive: '¿Cuándo lo guardan en Drive?'}[s.tipo], () => otra(s.tipo)]);
      if (draft.chain) L.push(['cadena', 2, '¿A qué sala se lo pasan?', cadena]); L.push(['solos', 3, '¿Cuándo trabajan?', solos]); if (a) L.push(['tarea', 3, '¿Qué hacen cada vez?', tarea], ['horas', 3, '¿A qué hora?', horas]);
      return L.concat([['listo', 4, propia() ? 'Así trabaja tu sala' : 'Así va a trabajar tu sala', listo]]);
    }
    const cual = L => Math.max(0, L.findIndex(x => x[0] === wz.p));
    function pinta0(dir) { // dir: 1 avanza, -1 regresa, sin valor no se mueve
      const own = propia(), nv = own ? ((S().roomVer || {})[draft.id] || []).length + 1 : 0, L = draft ? pantallas() : [], n = cual(L), X = L[n], fin = X && X[0] === 'listo';
      view.innerHTML = `<section class="edit ${draft ? 'ed-g' : ''}"><div class="room-bar"><a class="ib" href="${own ? '#/sala/' + encodeURIComponent(draft.id) : '#/'}" aria-label="Salir">${ic('back')}</a><div><h1>${draft ? esc(draft.name || 'Nueva sala') : 'Crear sala'}</h1></div><div class="sp"></div>${draft ? `<button type="button" class="btn sm ed-zel" data-e="zelda">${ic('wand', 15)}Pedírselo a Zelda</button>` : ''}${own ? `<button type="button" class="btn sm" data-e="ver" data-id="${esc(draft.id)}">${ic('layers', 14)}<span>Versiones</span> ${nv}</button>` : ''}</div>
        ${draft ? `<ol class="ed-prog">${STEPS.map((t, i) => { const de = L.filter(x => x[1] === i), va = X[1] > i ? 1 : X[1] === i ? (de.indexOf(X) + 1) / de.length : own ? 1 : 0; return `<li class="${X[1] === i ? 'on' : ''}"><button type="button" data-e="ir" data-s="${de[0][0]}" ${X[1] === i ? 'aria-current="step"' : ''}><i><u style="transform:scaleX(${va.toFixed(3)})"></u></i>${t}</button></li>`; }).join('')}</ol>
        <div class="ed-guia ${dir ? 'n' : ''}"><zelda-bot view="head" k="guia"></zelda-bot><h2 id="edQ" tabindex="-1">${X[2]}</h2></div><div class="ed-pan ${dir ? dir > 0 ? 'va' : 'vuelve' : ''}" data-k="${X[0]}">${X[3]()}</div>
        <div class="row end ed-pie">${n ? `<button type="button" class="btn ghost" data-e="ant">${ic('back', 15)}<span>Atrás</span></button>` : `<button type="button" class="btn ghost" data-e="${own ? 'borrar' : 'tira'}">${ic('trash', 15)}${own ? 'Borrar sala' : 'Empezar de nuevo'}</button>`}<div class="sp"></div>${fin ? `<button type="button" class="btn" data-e="guardar" data-v="probar">${ic('play', 15)}Guardar y probar</button><button type="button" class="btn pri" data-e="guardar">${ic('check', 15)}Guardar<span>sala</span></button>` : `${own ? '<button type="button" class="btn" data-e="guardar">Guardar</button>' : ''}<button type="button" class="btn pri" data-e="sig">Siguiente</button>`}</div>` : galeria()}
        ${draft ? hoja() : ''}${verFor ? versionsSheet(verFor) : ''}</section>`;
      if (fin) { const r = R.normalizeCustom(draft); P.demo(SC.Scene($('#wzPrev'), r, {what: whatOf}), r); }
    }
    /* cambiar de pregunta: se desliza hacia donde vas y el lector de pantalla la anuncia */
    function mueve(k, dir) { const L = pantallas(); if (!dir) dir = L.findIndex(x => x[0] === k) < cual(L) ? -1 : 1; if (k !== 'nombre' && !String(draft.name || '').trim()) { wz.p = 'nombre'; pinta0(); $('#eb-name').focus(); return toast('Ponle nombre a la sala'); } wz.p = k; pinta0(dir); scrollTo(0, 0); const h = $('#edQ'); if (h) h.focus({preventScroll: true}); if (!['nombre', 'equipo'].includes(k)) pideCon(); }
    function pinta() { // sin perder dónde ibas ni lo que estabas escribiendo
      const y = scrollY, sb = $('.sheet-b'), st = sb ? sb.scrollTop : 0, nav = $('.ed-tabs'), sx = nav ? nav.scrollLeft : 0, f = document.activeElement, id = f && f.id && f.closest('.edit') ? f.id : '', pos = id && f.selectionStart; pinta0(); scrollTo(0, y); const nb = $('.sheet-b'); if (nb) nb.scrollTop = st; const nn = $('.ed-tabs'); if (nn) { nn.scrollLeft = sx; const on = nn.querySelector('[aria-selected="true"]'); if (on && (on.offsetLeft < nn.scrollLeft || on.offsetLeft + on.offsetWidth > nn.scrollLeft + nn.clientWidth)) nn.scrollLeft = on.offsetLeft - 40; }
      if (id && document.getElementById(id)) { const e = document.getElementById(id); e.focus({preventScroll: true}); try { e.setSelectionRange(pos, pos); } catch {} }
    }
    const arriba = () => scrollTo(0, 0), desde = d => { draft = d; wz = nuevo(); prueba = null; if (location.hash !== '#/editor/nueva') { d._recien = true; location.hash = '#/editor/nueva'; } else { pinta0(1); arriba(); } };

    /* ───────── escribir en lo que se está armando ───────── */
    function pon(b, v) {
      let o = draft, k = b; if (b[0] === '@') { o = wz.a; k = b.slice(1); } else if (/^s\./.test(b)) { const m = /^s\.(\w+)\.(.+)$/.exec(b); o = salida(m[1]); k = m[2]; } else if (/^[pa]\.\d/.test(b)) { const m = /^([pa])\.(\d+)\.(.+)$/.exec(b); o = (m[1] === 'p' ? draft.preguntas : draft.agents)[+m[2]]; k = m[3]; }
      if (!o) return; if (b === 'recuerda' || b === 'maxRounds' || /\.(max)$/.test(b)) v = +v; if (/\.nets$/.test(b)) v = v === 'x' ? ['x', 'dc'] : ['dc']; if (/\.moneda$/.test(b)) v = O.moneda(v); if (/^p\.\d+\.opciones$/.test(b)) v = v.split(',').map(x => x.trim()).filter(Boolean); if (b === 'monedas') v = v.split(/[\s,]+/).map(O.moneda).filter(Boolean).slice(0, 8);
      if (/^auto\./.test(b)) { const a = auto(); a[k.slice(5)] = k === 'auto.everyHours' ? +v : v; draft.auto = a; return; } // tocar el horario lo pasa al formato nuevo
      const L = k.split('.'); while (L.length > 1) { const x = L.shift(); o = o[x] = o[x] && typeof o[x] === 'object' ? o[x] : {}; } o[L[0]] = v;
    }
    const cambia = f => { const a = auto(); f(a); draft.auto = O.limpiaAuto(a); pinta(); };
    function enciende(tipo, x) { draft.salidas = (draft.salidas || []).filter(s => s.tipo !== tipo).concat(O.limpiaSalidas([Object.assign({tipo}, x || {})])); pideCon(); }
    function conAuto(x) { draft.auto = O.limpiaAuto(Object.assign(auto(), x, {on: true})); if (!draft.auto.goal) draft.auto.goal = String(wz.a && wz.a.prompt || draft.desc || '').slice(0, 300); if (!(draft.salidas || []).length) enciende('aviso'); }

    view.addEventListener('input', e => {
      const t = e.target, b = t.dataset && t.dataset.b; if (!draft || !b || !t.closest('.edit') || t.tagName === 'SELECT') return; pon(b, t.value);
      if (b === '@name' || b === '@role') { const h = $(b === '@name' ? '.ed-hoja .sheet-h b' : '.ed-hoja .sheet-h small'); if (h) h.textContent = t.value; } if (b === 'name') { const h = $('.edit h1'); if (h) h.textContent = t.value || 'Nueva sala'; }
      if (b === '@prompt') { delete wz.a.preset; clearTimeout(sugT); sugT = setTimeout(() => { const s = $('#edSug'); if (s && wz.a) s.innerHTML = sugerencias(); }, 350); }
    });
    view.addEventListener('change', e => { const t = e.target; if (!draft || !t.closest('.edit')) return; if (t.tagName === 'SELECT' && t.dataset.b) { pon(t.dataset.b, t.value); pinta(); } else if (t.dataset.h != null && O.hora(t.value)) cambia(a => { a.horas[+t.dataset.h] = t.value; }); else if (t.dataset.b === 'auto.goal') pinta(); });
    view.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.det; if (!k || !draft) return; const ya = wz.abre.has(k); if (e.target.open === ya) return; if (e.target.open) wz.abre.add(k); else wz.abre.delete(k); if (e.target.open) pinta(); }, true);
    view.addEventListener('submit', e => { if (e.target.dataset.ef !== 'zelda') return; e.preventDefault(); const t = $('#edPide').value.trim(); if (!t) return $('#edPide').focus(); window.SalaFabrica.abre(t); });
    view.addEventListener('keydown', e => { if (e.key === 'Escape' && wz.a) { e.stopPropagation(); wz.ag = null; wz.a = null; pinta(); } });
    /* criatura y color (el selector es el de siempre) */
    view.addEventListener('ed-look', e => { const {look, lp} = e.detail; if (lp.dataset.room && draft) Object.assign(draft, look); if (lp.dataset.agl && wz.a) { Object.assign(wz.a, look); const h = $('.ed-hoja .sheet-h .av'); if (h) h.outerHTML = av(wz.a, 64); } });

    const abreAg = i => { wz.ag = i; wz.a = copia(draft.agents[i]); wz.tab = 'tarea'; pinta(); };
    const ordena = A => A.forEach((x, j) => { if (x.back && A.findIndex(y => y.id === x.back) >= j || x.back && !A.some(y => y.id === x.back)) x.back = ''; });
    const F = {
      ej: b => { const t = $('#edPide'); t.value = b.textContent; t.focus(); }, tpl: b => { const t = R.TEMPLATES.find(x => x.id === b.dataset.t), z = t.id === 'blanco', d = copia(t); delete d.g; desde(Object.assign(d, {id: 'u' + Date.now().toString(36), name: z ? '' : t.name, desc: z ? '' : t.desc, maxRounds: 2, _for: 'nueva'})); },
      copiar: b => copiarDe(b.dataset.id), sigue: () => { const d = guardado; guardado = null; desde(d); }, tira: () => { if (confirm('¿Empezar de nuevo? Se pierde lo que llevas.')) { draft = null; wz = nuevo(); pinta0(); arriba(); } },
      sig: () => { const L = pantallas(), n = cual(L); if (wz.p === 'cadena' && !(draft.chain || {}).to) return toast('Elige una sala'); if (wz.p === 'tarea' && !auto().goal.trim()) { $('#eb-auto-goal').focus(); return toast('Escribe qué hacen cada vez'); } mueve(L[n + 1][0], 1); }, ant: () => { const L = pantallas(); mueve(L[cual(L) - 1][0], -1); },
      ir: b => { const k = b.dataset.s; if (b.dataset.ag != null) { mueve('equipo'); abreAg(+b.dataset.ag); if (fuentes(wz.a).some(t => O.FUENTES[t].pide) && String(wz.a.prompt || '').trim()) { wz.tab = 'datos'; pinta(); } return; } mueve(k); },
      pega: async () => { const t = $('#edPide'); try { const x = await navigator.clipboard.readText(); if (!x.trim()) return toast('No hay texto copiado'); t.value = x.slice(0, 12000); t.focus(); } catch { t.focus(); toast('Mantén presionado el cuadro y elige Pegar'); } },
      receta: async () => { const x = window.SalaFabrica.receta(); try { await navigator.clipboard.writeText(x); toast('Copiado. Pégaselo a tu IA, y lo que te dé lo pegas aquí.'); } catch { $('#edPide').value = x; $('#edPide').select(); toast('Copia este texto y pégaselo a tu IA'); } },
      pon: b => { pon(b.dataset.p, b.dataset.v); pinta(); },
      pregN: () => { draft.preguntas = (draft.preguntas || []).concat({id: 'q' + Math.random().toString(36).slice(2, 7), label: '', tipo: 'corto'}); pinta(); const i = document.getElementById(`eb-p-${draft.preguntas.length - 1}-label`); if (i) i.focus(); }, pregX: b => { draft.preguntas.splice(+b.dataset.i, 1); pinta(); },
      agAbre: b => abreAg(+b.dataset.i), agCierra: () => { wz.ag = null; wz.a = null; pinta(); }, tab: b => { wz.tab = b.dataset.t; pinta(); const s = $('.sheet-b'); if (s) s.scrollTop = 0; },
      agNuevo: () => { const n = draft.agents.length, u = new Set(draft.agents.map(x => x.name)); wz.ag = -1; wz.tab = 'tarea'; wz.a = {id: newId(), name: R.NAMES.find(x => !u.has(x)) || 'Agente ' + (n + 1), role: '', icon: R.ICONS[(n * 5) % R.ICONS.length], color: R.COLORS[(n * 3) % R.COLORS.length], prompt: '', tool: '', back: ''}; pinta(); },
      agDobla: b => { const i = +b.dataset.i, u = new Set(draft.agents.map(x => x.name)), a = Object.assign(copia(draft.agents[i]), {id: newId()}); a.name = R.NAMES.find(x => !u.has(x)) || a.name + ' 2'; draft.agents.splice(i + 1, 0, a); ordena(draft.agents); pinta(); toast(`${a.name} es igual a ${draft.agents[i].name}. Cámbiale lo que quieras.`); },
      agSube: b => { const A = draft.agents, i = +b.dataset.i; [A[i - 1], A[i]] = [A[i], A[i - 1]]; ordena(A); pinta(); }, agBaja: b => { const A = draft.agents, i = +b.dataset.i; [A[i + 1], A[i]] = [A[i], A[i + 1]]; ordena(A); pinta(); }, agQuita: b => { draft.agents.splice(+b.dataset.i, 1); ordena(draft.agents); pinta(); },
      papel: b => { const r = R.ROLES.find(x => x.id === b.dataset.r), d = wz.a, propio = String(d.prompt || '').trim() && !R.ROLES.some(x => x.prompt === d.prompt); if (propio && !confirm('¿Cambiar lo que escribiste por este papel?')) return; Object.assign(d, {preset: r.id, role: r.name, prompt: r.prompt, icon: r.icon, color: r.color}); pinta(); },
      nombre: () => { const u = new Set(draft.agents.map(x => x.name)), L = R.NAMES.filter(x => !u.has(x) && x !== wz.a.name); wz.a.name = L[Math.floor(Math.random() * L.length)] || wz.a.name; pinta(); }, emojis: () => { wz.a.emojis = !wz.a.emojis; pinta(); },
      fuente: b => { const f = fuentes(wz.a), t = b.dataset.t, y = f.includes(t); if (!y && f.length >= O.MAX_FUENTES) return toast(`Máximo ${O.MAX_FUENTES}. Quita una para poner otra.`); const n = y ? f.filter(x => x !== t) : f.concat(t); wz.a.tools = n; wz.a.tool = n[0] || ''; pinta(); },
      sug: b => { const k = b.dataset.k, v = b.dataset.v; if (k === 'fuente') { F.fuente({dataset: {t: v}}); const u = O.interpreta(wz.a.prompt).urls; if (v === 'paginas' && u.length) { wz.a.cfg = Object.assign({}, wz.a.cfg, {urls: u}); pinta(); } return; } if (k === 'salida') { const s = JSON.parse(v); enciende(s.tipo, s); toast(`${O.SALIDAS[s.tipo].n}: encendido. Lo ajustas en Entrega.`); } else { conAuto(JSON.parse(v)); toast('Va a trabajar sola. Lo ajustas en Horario.'); } pinta(); },
      mejora: async () => { const t = String(wz.a.prompt || '').trim(); if (t.length < 6) { $('#eb--prompt').focus(); return toast('Escribe primero una idea, aunque sea corta'); } const yo = wz.a; wz.piensa = true; pinta(); try { const r = await window.SalaArqui.agente(t, draft, yo); if (wz.a === yo) { Object.assign(yo, r.cambios); delete yo.preset; } toast(r.ia ? 'Listo. Revisa lo que escribió.' : 'La IA gratis está ocupada. Dejé tu texto como estaba.'); } finally { wz.piensa = false; if ($('.edit')) pinta(); } }, probar,
      agListo: () => { const d = wz.a; if (!String(d.name || '').trim()) { wz.tab = 'look'; pinta(); return toast('Ponle nombre al agente'); } if (!String(d.prompt || '').trim()) { wz.tab = 'tarea'; pinta(); return toast('Dile qué quieres que haga'); } if (fuentes(d).includes('paginas') && !O.urls((d.cfg || {}).urls).length) { wz.tab = 'datos'; pinta(); return toast('Escribe al menos una página'); } if (!String(d.role || '').trim()) d.role = 'Agente'; delete d.preset; if (!fuentes(d).length && !R.ROLES.some(r => r.prompt === d.prompt)) { const x = O.interpreta(d.prompt); if (x.fuentes.length) { d.tools = x.fuentes; d.tool = x.fuentes[0]; if (x.urls.length) d.cfg = Object.assign({}, d.cfg, {urls: x.urls}); else if (d.tools.includes('paginas')) { d.tools = d.tools.filter(t => t !== 'paginas'); d.tool = d.tools[0] || ''; } } } /* lo que pide leer y no estaba puesto */ if (d.cfg && d.cfg.urls) d.cfg.urls = O.urls(d.cfg.urls); if (wz.ag < 0) { const L = draft.agents, u = L[L.length - 1]; if (u && u.back) L.splice(L.length - 1, 0, d); else L.push(d); } else draft.agents[wz.ag] = d; wz.ag = null; wz.a = null; ordena(draft.agents); pinta(); if (EC.luz(d) !== 'ok') enciendeA([d]); }, // se enciende frente a ti
      enciende: b => enciendeA(b.dataset.todos ? draft.agents.slice() : apagados()),
      sal: b => { const t = b.dataset.t; if (salida(t)) draft.salidas = draft.salidas.filter(s => s.tipo !== t); else enciende(t); pinta(); if (salida(t)) { const u = $(`.ed-fichas [data-t="${t}"]`); if (u) u.classList.add('p'); } }, cadena: () => { draft.chain = draft.chain ? null : {to: '', goal: ''}; pinta(); },
      auto: b => { const a = auto(), v = b.dataset.v === '1'; if (!v) draft.auto = Object.assign(a, {on: false}); else if (!a.on) conAuto({}); pinta(); }, horaN: () => cambia(a => { const L = ['09:00', '14:00', '20:30', '07:00', '12:00', '17:00', '22:00'].filter(h => !a.horas.includes(h)); a.horas.push(L[0]); }), horaX: b => cambia(a => { a.horas.splice(+b.dataset.i, 1); }), dias: b => cambia(a => { a.dias = b.dataset.v.split(',').map(Number); }),
      dia: b => cambia(a => { const x = +b.dataset.d; if (a.dias.includes(x) && a.dias.length === 1) return toast('Deja al menos un día'); a.dias = a.dias.includes(x) ? a.dias.filter(y => y !== x) : a.dias.concat(x); }),
      zelda: () => { if (window.SalaArqui) window.SalaArqui.open(); }, ver: b => { verFor = b.dataset.id; pinta(); }, guardar: b => guardar(b.dataset.v === 'probar'),
      borrar: () => { if (!confirm(`¿Borrar «${draft.name}»? Su historial se queda.`)) return; const id = draft.id; S().deleted[id] = Date.now(); S().rooms = S().rooms.filter(x => x.id !== id); save(); draft = null; location.hash = '#/'; }
    };
    function guardar(prob) {
      const X = problemas().filter(x => x[2]); if (X.length) { mueve(X[0][0]); if (X[0][3] != null) abreAg(X[0][3]); return toast(X[0][1]); }
      const id = guardaDatos(), va = () => { draft = null; guardado = null; toast('Sala guardada' + (C.user() ? ' en tu cuenta' : ' en este dispositivo')); P.alGuardar(id, prob); }, L = apagados(); if (!L.length) return va(); draft._for = id; // ya está guardada; ahora se enciende
      enciendeA(L, prob ? 'Probarla' : 'Entrar a la sala', (r, como) => { guardaDatos(); if (como === 'ir') { draft = null; return; } if (como !== 'tab') va(); });
    }
    function guardaDatos() {
      const d = copia(draft), mem = d._mem, st = S(); for (const k of Object.keys(d)) if (k[0] === '_') delete d[k]; if (d.chain && !d.chain.to) d.chain = null; d.preguntas = O.limpiaPreguntas(d.preguntas); d.salidas = O.limpiaSalidas(d.salidas); d.updatedAt = Date.now(); d.agents.forEach(a => { delete a.preset; });
      const i = st.rooms.findIndex(x => x.id === d.id); if (i >= 0) { const old = st.rooms[i]; if (P.firma(old) !== P.firma(d)) { P.keepVersion(old, 'Antes de editar'); d.ver = (+old.ver || 1) + 1; } else d.ver = +old.ver || 1; d.createdAt = old.createdAt || Date.now(); st.rooms[i] = d; } else st.rooms.push(Object.assign(d, {createdAt: Date.now(), ver: 1}));
      if (mem != null && mem !== P.memoria(d.id)) st.roomMem = Object.assign({}, st.roomMem, {[d.id]: Object.assign({}, (st.roomMem || {})[d.id], {notes: mem.slice(0, 1500), updatedAt: Date.now()})});
      save(); return d.id;
    }
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-e]'); if (b && b.closest('.edit') && !b.disabled && F[b.dataset.e]) { F[b.dataset.e](b); return; }
      const v = e.target.closest('[data-a="verClose"], [data-a="verUse"]'); if (!v || !verFor) return; if (v.dataset.a === 'verClose') { verFor = null; pinta(); return; }
      const st = S(), r = st.rooms.find(x => x.id === verFor), w = ((st.roomVer || {})[verFor] || [])[+v.dataset.i]; if (!r || !w || !confirm(`¿Volver a la versión v${w.v}? La actual se guarda primero.`)) return;
      P.keepVersion(r, 'Antes de volver a v' + w.v); const back = Object.assign(copia(w.room), {id: r.id, ver: (+r.ver || 1) + 1, updatedAt: Date.now(), createdAt: r.createdAt}); st.rooms[st.rooms.findIndex(x => x.id === r.id)] = back; save(); verFor = null; draft = null; toast(`Listo: la sala volvió a la versión v${w.v} (ahora es v${back.ver})`); abrir(r.id);
    });

    function copiarDe(id) { const r = S().rooms.find(x => x.id === id) || rooms().find(x => x.id === id && x.kind === 'general'); if (!r) { location.hash = '#/editor/nueva'; return; } const d = copia(r); for (const k of ['createdAt', 'updatedAt', 'ver', 'builtin', 'kind', 'final', 'inputs', 'flow']) delete d[k]; if (d.auto) d.auto.on = false; desde(Object.assign(d, {id: 'u' + Date.now().toString(36), name: (r.name + ' (copia)').slice(0, 40), ask: d.ask || ((r.inputs || [])[0] || {}).label || '', _for: 'nueva', _mem: P.memoria(id)})); }
    /* #/editor/nueva · #/editor/<sala> · #/editor/<sala>/<agente> · #/editor/copia/<sala> */
    function abrir(id, sub) {
      if (id === 'copia' && sub) return copiarDe(sub); const volvio = !$('.edit');
      if (id === 'nueva' || id === 'arqui') { if (draft && !['nueva', 'arqui'].includes(draft._for)) draft = null; if (volvio && draft && draft._for === 'nueva' && !draft._recien) { guardado = String(draft.name || '').trim() ? draft : null; draft = null; wz = nuevo(); } if (draft) delete draft._recien; }
      else if (!draft || draft._for !== id) { const r = S().rooms.find(x => x.id === id); if (!r) { location.hash = '#/editor/nueva'; return; } draft = Object.assign(copia(r), {_for: id}); wz = nuevo('equipo'); }
      if (sub && draft) { const i = draft.agents.findIndex((a, j) => (a.id || 'a' + j) === sub); if (i >= 0) { wz.p = 'equipo'; wz.ag = i; wz.a = copia(draft.agents[i]); wz.tab = 'tarea'; } } pinta0(); pideCon();
    }
    /* guarda una sala ya armada (js/fabrica.js) sin tocar la que tenías a medias */
    const guarda = d => { const v = draft; draft = d; try { return guardaDatos(); } finally { draft = v; } };
    return {abrir, guarda, draft: () => ($('.edit') && draft) || null, carga: d => { draft = Object.assign(d, {_for: 'nueva', _recien: true}); if (S().rooms.some(x => x.id === d.id)) draft._for = d.id; wz = nuevo('listo'); const h = '#/editor/' + draft._for; if (location.hash === h) { pinta0(); arriba(); } else location.hash = h; }};
  }
  window.SalaEditor = {crear};
})();

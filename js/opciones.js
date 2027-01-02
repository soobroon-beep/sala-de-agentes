/* NOVA AGENTS · todas las opciones de una sala propia (puro, sin DOM: lo usan la app, el servidor y las pruebas).
   Agregar una opción nueva = agregarla aquí; el editor (js/editor.js) la enseña sola.
   · FUENTES  — de dónde saca datos reales un agente (se leen en js/tools.js)
   · SALIDAS  — qué se hace con el resultado (se preparan en js/entregas.js y las ejecuta worker/salas.mjs)
   · estilo() — tono, largo, formato y reglas de cada agente → texto para la IA
   · horario  — a qué horas trabaja sola (hora del centro de México) */
(function (root) {
  'use strict';
  const TZ = 'America/Mexico_City', clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n), arr = v => Array.isArray(v) ? v : [];

  /* ───────── De dónde saca datos ───────── */
  const FUENTES = {
    market: {n: 'Precios y tendencia', d: 'Velas reales de las monedas que elijas: tendencia, fuerza y niveles', ic: 'chart', g: 'Mercado'},
    noticias: {n: 'Noticias del mercado', d: 'Lo que leyó Ojos de Dios de cripto y del mundo, con su peso', ic: 'note', g: 'Mercado'},
    radar: {n: 'Lectura de Ojos de Dios', d: 'Ballenas, miedo y codicia, bolsa y hacia dónde apunta todo junto', ic: 'gauge', g: 'Mercado'},
    calendario: {n: 'Calendario económico', d: 'Los datos fuertes de EE. UU. que vienen, con su hora', ic: 'cal', g: 'Mercado'},
    bots: {n: 'Mis bots', d: 'Tus bots de Nova Bot Lab y cómo van', ic: 'bots', g: 'Mercado'},
    web: {n: 'Buscar en internet', d: 'Noticias recientes de los temas que elijas; sin temas, busca lo que le pidas', ic: 'globe', g: 'Internet', opc: 'temas'},
    eventos: {n: 'Eventos y noticias de mi ciudad', d: 'Conciertos, ferias y lo que pasa donde vives', ic: 'cal', g: 'Internet', pide: 'ciudad'},
    paginas: {n: 'Leer páginas que yo diga', d: 'Abre tus enlaces, los lee y te dice si alguna se cayó', ic: 'link', g: 'Internet', pide: 'urls'},
    clima: {n: 'Clima', d: 'Hoy y los próximos días en tu ciudad', ic: 'sun', g: 'Internet', pide: 'ciudad'},
    agenda: {n: 'Mi agenda y citas', d: 'Citas de tatuaje, eventos y recordatorios', ic: 'cal', g: 'Mi día'},
    pendientes: {n: 'Mis pendientes', d: 'Mensajes, correos y cosas por hacer que juntó Tareas y Pendientes', ic: 'check', g: 'Mi día'},
    novahub: {n: 'Mis notas y proyectos', d: 'Proyectos, tareas y notas de Nova Hub', ic: 'note', g: 'Mi día'},
    ias: {n: 'Lo que hablé con mis IAs', d: 'Lo que quedó sin terminar con Claude, ChatGPT y Gemini', ic: 'brain', g: 'Mi día'},
    redes: {n: 'Números de mis redes', d: 'Cómo les fue a tus publicaciones de Instagram y YouTube', ic: 'users', g: 'Mis apps'},
    revision: {n: 'Estado de mis apps', d: 'Las fallas abiertas que encontró la Revisión de apps', ic: 'shield', g: 'Mis apps'},
    github: {n: 'Mis repos de GitHub', d: 'Últimos cambios y tareas que están fallando', ic: 'gh', g: 'Mis apps'},
    sala: {n: 'Resultado de otra sala', d: 'Lo último que entregó el equipo que elijas', ic: 'layers', g: 'Mis apps', pide: 'sala'}
  };
  const GRUPOS = ['Mercado', 'Internet', 'Mi día', 'Mis apps'], MAX_FUENTES = 4;

  /* ───────── Cómo habla ───────── */
  const TONOS = {'': ['Normal', ''], serio: ['Serio', 'serio y profesional, sin bromas'], cercano: ['Cercano', 'cercano y relajado, como se habla en México, sin groserías'], directo: ['Directo', 'muy directo, al grano, sin introducciones'], experto: ['Experto', 'de experto que domina el tema, con los términos correctos explicados en pocas palabras'], divertido: ['Divertido', 'ligero y con humor, sin perder claridad'], maestro: ['Maestro', 'de maestro paciente: explica paso a paso para alguien que empieza']};
  const LARGOS = {corto: ['Corto', 70], '': ['Medio', 0], largo: ['Largo', 330]};
  const FORMATOS = {'': ['Libre', ''], parrafos: ['Párrafos', 'en párrafos cortos, sin listas'], lista: ['Lista', 'en una lista de puntos cortos'], pasos: ['Pasos', 'en pasos numerados y en orden'], final: ['Texto final', 'SOLO el texto final listo para usarse, sin comentarios antes ni después']};
  const CREA = {preciso: ['Preciso', .2], '': ['Equilibrado', null], creativo: ['Creativo', .9]};

  /* Texto que se agrega a las instrucciones de un agente. Vacío si no cambió nada: las salas de antes trabajan igual */
  function estilo(a) {
    const L = [];
    if (a.tono && TONOS[a.tono]) L.push(`Tono ${TONOS[a.tono][1]}.`);
    if (a.formato && FORMATOS[a.formato]) L.push(`Escribe ${FORMATOS[a.formato][1]}.`);
    if (a.emojis) L.push('Puedes usar emojis con medida.');
    if (a.reglas) L.push('NUNCA hagas esto (reglas del usuario): ' + a.reglas);
    if (a.ejemplo) L.push('Ejemplo de cómo le gusta al usuario (copia el estilo, no los datos):\n"""' + a.ejemplo + '"""');
    if (a.criterio) L.push('Para aprobar, revisa que se cumpla: ' + a.criterio);
    return L.length ? '\nCÓMO TRABAJAS (manda sobre lo anterior):\n- ' + L.join('\n- ') : '';
  }

  /* ───────── Qué se hace con el resultado ───────── */
  const SALIDAS = {
    aviso: {n: 'Avisarme al celular', d: 'Te llega un aviso corto con lo importante', ic: 'bell', privada: true},
    redes: {n: 'Publicar en X y Discord', d: 'Escribe la publicación y la manda a Cripto Nahual', ic: 'send'},
    video: {n: 'Pedir un video', d: 'Memo y Tere lo convierten en un episodio de Cripto Nahual', ic: 'film'},
    pendientes: {n: 'Crear pendientes', d: 'Lo que haya que hacer llega a Tareas y Pendientes', ic: 'check', privada: true},
    novahub: {n: 'Guardar en Nova Hub', d: 'El resultado queda como nota en tu Bandeja', ic: 'note', privada: true},
    drive: {n: 'Guardar en Google Drive', d: 'Un documento por sesión en la carpeta «Nova Agents»', ic: 'folder', privada: true}
  };
  const PIEZAS = {post: 'Solo texto', grafico: 'Texto con gráfico'}, TF = {'15m': '15 min', '1h': '1 hora', '4h': '4 horas', '1d': '1 día'};
  function limpiaSalidas(L) {
    const ya = new Set(), out = [];
    for (const s of arr(L)) {
      if (!s || !SALIDAS[s.tipo] || ya.has(s.tipo)) continue; ya.add(s.tipo);
      const o = {tipo: s.tipo, cuando: s.cuando === 'importante' ? 'importante' : 'siempre', criterio: clip(s.criterio, 300), instr: clip(s.instr, 500)};
      if (s.tipo === 'redes') Object.assign(o, {nets: s.x === false || (Array.isArray(s.nets) && !s.nets.includes('x')) ? ['dc'] : ['x', 'dc'], modo: s.modo === 'solo' ? 'solo' : 'preguntar', sale: ['ya', 'hora'].includes(s.sale) ? s.sale : 'mejor', hora: hora(s.hora) || '09:00', max: Math.max(1, Math.min(6, Math.round(+s.max) || 2)), hoy: s.hoy === true,
        pieza: PIEZAS[s.pieza] ? s.pieza : 'post', moneda: moneda(s.moneda) || 'BTCUSDT', tf: TF[s.tf] ? s.tf : '4h', texto: s.texto === 'grafico' ? 'grafico' : 'equipo'}); // todo lo que va a X va también a Discord
      out.push(o);
    }
    return out;
  }
  const moneda = s => { s = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return !s ? '' : (/USDT$/.test(s) && s !== 'USDT' ? s : s + 'USDT').slice(0, 16); };

  /* ───────── Lo que te pregunta antes de empezar ───────── */
  const TIPOS = {corto: 'Texto corto', largo: 'Texto largo', opciones: 'Elegir una opción', numero: 'Número', fecha: 'Fecha', enlace: 'Enlace'};
  const limpiaPreguntas = L => arr(L).filter(p => p && clip(p.label, 90)).slice(0, 6).map((p, i) => ({id: /^q\w{1,20}$/.test(p.id || '') ? p.id : 'q' + i, label: clip(p.label, 90), tipo: TIPOS[p.tipo] ? p.tipo : 'corto', opciones: [...new Set(arr(p.opciones).map(o => clip(o, 40)).filter(Boolean))].slice(0, 8), def: clip(p.def, 300)}));
  /* al formato de campos de la sala (inputHTML / readInputs de app.js) */
  const campos = L => limpiaPreguntas(L).map(p => Object.assign({id: p.id, label: p.label, def: p.def}, p.tipo === 'opciones' && p.opciones.length > 1 ? {type: 'pills', options: p.opciones.map(o => [o, o]), def: p.opciones.includes(p.def) ? p.def : p.opciones[0]} : p.tipo === 'largo' ? {type: 'textarea'} : {type: 'text', html: {numero: 'number', fecha: 'date', enlace: 'url'}[p.tipo] || 'text', max: 200}));

  /* ───────── Horario ───────── */
  const CADA = [1, 2, 3, 6, 12, 24], DIAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'], DIAN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const hora = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '') ? h : '';
  /* «modo» solo existe en las salas guardadas con las opciones nuevas: las de antes conservan su forma y su reloj de siempre */
  function limpiaAuto(a) {
    a = a && typeof a === 'object' ? a : {}; const o = {on: !!a.on, goal: clip(a.goal, 600), everyHours: 12};
    if (!a.modo) { o.everyHours = [3, 6, 12, 24].includes(+a.everyHours) ? +a.everyHours : 12; return o; }
    o.modo = a.modo === 'horas' ? 'horas' : 'cada'; o.everyHours = CADA.includes(+a.everyHours) ? +a.everyHours : 12;
    o.horas = [...new Set(arr(a.horas).map(hora).filter(Boolean))].sort().slice(0, 6); if (!o.horas.length) o.horas = ['09:00'];
    const d = [...new Set(arr(a.dias).map(Number).filter(x => x >= 0 && x <= 6))].sort(); o.dias = d.length ? d : [0, 1, 2, 3, 4, 5, 6]; return o;
  }
  function local(t) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date(t)).map(x => [x.type, x.value])); return {dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: +p.hour * 60 + +p.minute}; }
  const mins = h => +h.slice(0, 2) * 60 + +h.slice(3), GRACIA = 180; // si el servidor llega tarde, todavía corre dentro de las 3 horas siguientes
  /* ¿Le toca trabajar ahora? last = la última vez que corrió sola */
  function toca(auto, last, now) {
    const a = limpiaAuto(auto); if (!a.on || !a.goal) return false; last = +last || 0;
    if (a.modo !== 'horas') return !last || now - last >= a.everyHours * 36e5 - 10 * 6e4;
    const l = local(now); for (const atras of [0, 1]) for (const h of a.horas) { const hace = l.min + atras * 1440 - mins(h); if (hace >= 0 && hace < GRACIA && a.dias.includes((l.dow - atras + 7) % 7) && last < now - hace * 6e4) return true; }
    return false;
  }
  /* La siguiente vez que trabaja sola (ms), para enseñártela */
  function proxima(auto, last, now) {
    const a = limpiaAuto(auto); if (!a.on) return 0; if (a.modo !== 'horas') return last ? Math.max(now, last + a.everyHours * 36e5) : now;
    const l = local(now); let m = Infinity; for (let d = 0; d < 8; d++) for (const h of a.horas) { const en = d * 1440 + mins(h) - l.min; if (en > 0 && a.dias.includes((l.dow + d) % 7)) m = Math.min(m, en); }
    return m === Infinity ? 0 : Math.floor(now / 6e4) * 6e4 + m * 6e4;
  }
  const t12 = h => { const [H, M] = h.split(':').map(Number); return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };
  const lista = L => L.join(', ').replace(/, ([^,]*)$/, ' y $1');
  function diasTxt(d) { const k = d.join(''); return d.length === 7 ? 'todos los días' : k === '12345' ? 'de lunes a viernes' : k === '06' ? 'sábados y domingos' : lista(d.slice().sort((a, b) => (a || 7) - (b || 7)).map(x => DIAN[x])); }
  function horarioTxt(auto) { const a = limpiaAuto(auto); return !a.on ? 'Solo cuando tú se lo pidas' : a.modo === 'horas' ? `${lista(a.horas.map(t12))}, ${diasTxt(a.dias)}` : a.everyHours === 1 ? 'Cada hora' : `Cada ${a.everyHours} horas`; }

  /* ¿Qué servidor la trabaja sola? 'nova' = server/salas.js (este repo, cada media hora) · 'taller' = server/taller.js, el de siempre.
     Una sala vieja sin opciones nuevas se queda donde estaba, para no tocarle nada. */
  const motorDe = r => (r && ((r.auto && r.auto.modo) || arr(r.salidas).length || arr(r.agents).some(a => a && arr(a.tools).concat(a.tool || []).some(t => ['paginas', 'ias', 'eventos'].includes(t))))) ? 'nova' : 'taller';

  /* ───────── Lo que un agente trae de más ───────── */
  const fuentesDe = a => { const L = [...new Set((arr(a.tools).length ? a.tools : [a.tool]).filter(t => FUENTES[t]))]; return L.slice(0, MAX_FUENTES); };
  const urls = L => [...new Set((Array.isArray(L) ? L : String(L || '').split(/[\s,]+/)).map(u => clip(u, 300)).filter(Boolean).map(u => /^https?:\/\//i.test(u) ? u : 'https://' + u).filter(u => /^https?:\/\/[^\s/]+\.[a-z]{2,}([/?#:]|$)/i.test(u)))].slice(0, 5);
  const limpiaTemas = L => { const ya = new Set(); return (Array.isArray(L) ? L : String(L || '').split(/[\n,;]+/)).map(t => clip(t, 60)).filter(t => t.length > 1 && !ya.has(plano(t)) && ya.add(plano(t))).slice(0, 5); };
  function extras(a) { // solo lo que de verdad cambió: una sala vieja sale idéntica
    const o = {}, t = fuentesDe(a); if (t.length > 1) o.tools = t;
    for (const [k, C] of [['tono', TONOS], ['largo', LARGOS], ['formato', FORMATOS], ['crea', CREA]]) if (a[k] && C[a[k]]) o[k] = a[k];
    if (o.largo) o.words = LARGOS[o.largo][1]; if (o.crea) o.temp = CREA[o.crea][1]; if (a.emojis === true) o.emojis = true;
    for (const [k, n] of [['reglas', 600], ['ejemplo', 900], ['criterio', 400], ['ia', 30]]) if (clip(a[k], n)) o[k] = clip(a[k], n);
    const c = a.cfg && typeof a.cfg === 'object' ? a.cfg : {}, f = {}; if (t.includes('paginas') && urls(c.urls).length) f.urls = urls(c.urls); if (t.includes('web') && limpiaTemas(c.temas).length) f.temas = limpiaTemas(c.temas); if ((t.includes('clima') || t.includes('eventos')) && clip(c.ciudad, 60)) f.ciudad = clip(c.ciudad, 60); if (t.includes('sala') && clip(c.sala, 60)) f.sala = clip(c.sala, 60);
    if (Object.keys(f).length) o.cfg = f; return o;
  }

  /* ───────── Entender lo que escribes, sin IA ─────────
     «revisa las noticias de cripto cada mañana y publícalo en X con el gráfico» → fuentes, salidas y horario sugeridos */
  const plano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const LOCAL = /\beventos?\b(?=.*\b(clima|noticias?|briefing)\b)|\b(clima|noticias?|briefing)\b.*(?<!mis )\beventos?\b|\beventos?\b.{0,40}\b(local(es)?|cerca\w*|ciudad|zona|region|orizaba|veracruz|xalapa|cordoba)\b|\b(local(es)?|cartelera)\b.{0,20}\beventos?\b|que hacer (en|este)|\bconciertos?\b|\b(noticias?|resumen|informacion|briefing)\b.{0,40}\b(local(es)?|orizaba|veracruz|mi ciudad)\b/;
  const RX_F = [['market', /\b(precio|btc|bitcoin|ethereum|eth|solana|cripto\w*|tendencia del|velas?|grafic[oa]|temporalidad|soporte|resistencia|nube|dominancia)\b/], ['noticias', /noticias?.{0,30}(cripto|mercado|bitcoin|bolsa|econom)|(cripto|mercado).{0,20}noticias?/], ['radar', /ballenas?|miedo y codicia|ojos de dios|confluencia|sentimiento del mercado/], ['calendario', /calendario economico|datos? economicos?|\bfed\b|\bcpi\b|inflacion/], ['bots', /mis bots|nova bot lab/],
    ['paginas', /https?:\/\/|\bwww\.|(revis|lee|vigil|abr)\w*.{0,25}(pagina|sitio|web|enlace|link)/], ['clima', /\bclima\b|\bllov|\blluvia|pronostico del tiempo/], ['eventos', LOCAL], ['agenda', {test: t => /\bagenda\b|\bcitas?\b|\bmis eventos\b/.test(t) || (/\beventos?\b/.test(t) && !LOCAL.test(t))}], ['pendientes', /pendientes|mensajes por contestar|correos?/], ['novahub', /mis (notas|proyectos|tareas)|nova hub/], ['ias', /(hable|platique|chats?|conversaciones?).{0,25}(ia|claude|chatgpt|gemini)/], ['redes', /(mis|cuant[oa]s?).{0,20}(vistas|seguidores|reproducciones|estadisticas)|numeros de mis redes|como (le|les) fue a mis/], ['revision', /(estado|fallas?|errores).{0,20}(mis apps|vortex|inkbot|nova hub)|mis apps/], ['github', /github|repos?itorios?|\brepos\b/],
    ['web', /internet|noticias?|tendencias?|investig|busca|novedades|avances|briefing/]];
  const RX_S = [['redes', /(public|poste|sub[ae]|tuite|twitte|mand)\w*.{0,40}(\bx\b|twitter|discord|redes)|\btweets?\b|\btuits?\b|posts? (en|para) (x|twitter|discord)/], ['video', /(video|episodio|short)s?.{0,30}(cripto nahual|miniserie|de trading)|miniserie/], ['aviso', /\bavis\w*|notific\w+|alert\w+|mandame un mensaje/], ['pendientes', /(crea|agrega|anota|apunta)\w*.{0,20}(pendientes|tareas)/], ['novahub', /(guard|anot|apunt|manda)\w*.{0,30}(nova hub|bandeja|nota)/], ['drive', /\bdrive\b/]];
  const SIN_PEDIR = /sin (preguntar|consultar|avisar)|sin mi (permiso|aprobacion|si)\b|sin que yo|que salga sol[oa]|publi\w*.{0,30}automatic|automatic\w*.{0,20}publi/; // «publícalo solo si…» no cuenta: publicar sin su Sí se tiene que pedir con todas sus letras
  function interpreta(texto) {
    const t = plano(texto), f = RX_F.filter(([, r]) => r.test(t)).map(x => x[0]), s = RX_S.filter(([, r]) => r.test(t)).map(x => x[0]);
    if (f.includes('noticias') && !/internet|investig|busca/.test(t)) { const i = f.indexOf('web'); if (i >= 0) f.splice(i, 1); }
    const o = {fuentes: f.slice(0, MAX_FUENTES), salidas: s.map(tipo => Object.assign({tipo}, tipo === 'redes' && /grafic|chart|imagen/.test(t) ? {pieza: 'grafico'} : {}, tipo === 'redes' && SIN_PEDIR.test(t) ? {modo: 'solo'} : {})), auto: null, urls: urls((String(texto).match(/https?:\/\/[^\s,)]+/g) || []))};
    const horas = [...t.matchAll(/a las? (\d{1,2})(?::(\d{2}))?\s*(a\.? ?m|p\.? ?m|de la (?:manana|tarde|noche))?/g)].map(m => { let h = +m[1]; const p = m[3] || ''; if (/p|tarde|noche/.test(p) && h < 12) h += 12; if (/^a/.test(p) && h === 12) h = 0; return h < 24 ? String(h).padStart(2, '0') + ':' + (m[2] || '00') : ''; }).filter(hora);
    const cada = /cada (\d+) ?h/.exec(t), man = /(cada|todas las|en la|por la|de la) mananas?/.test(t), noc = /(cada|todas las|en la|por la) noches?/.test(t), diario = /diari|cada dia|todos los dias/.test(t), sem = /(cada|los|todos los) (lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)/.exec(t), lab = /lunes a viernes|entre semana/.test(t);
    if (cada) o.auto = {on: true, modo: 'cada', everyHours: CADA.reduce((a, b) => Math.abs(b - cada[1]) < Math.abs(a - cada[1]) ? b : a)}; else if (/cada hora/.test(t)) o.auto = {on: true, modo: 'cada', everyHours: 1};
    else if (horas.length || man || noc || diario || sem || lab) o.auto = {on: true, modo: 'horas', horas: horas.length ? horas : [...(man || !noc ? ['09:00'] : []), ...(noc ? ['20:30'] : [])], dias: lab ? [1, 2, 3, 4, 5] : sem ? [DIAN.findIndex(d => plano(d).startsWith(sem[2].slice(0, 5)))] : [0, 1, 2, 3, 4, 5, 6]};
    return o;
  }

  /* ───────── Que a una sala no le falte nada ─────────
     Lo que pides leer tiene que leerlo alguien del equipo. La IA que la diseña a veces lo olvida: aquí se completa sin preguntarte. */
  const noQuiere = (t, i) => /\b(no|nunca|jamas|sin|evita|excepto|menos|tampoco)\b[^.;:\n]{0,24}$/.test(t.slice(Math.max(0, i - 32), i)); // «sin noticias de cripto» no es pedirlas
  const TEMAS = [[/inteligencia artificial|\bias?\b/, 'inteligencia artificial'], [/\btecnolog\w+/, 'tecnología'], [/\b(criptos?|criptomonedas?|bitcoin)\b/, 'criptomonedas'], [/\btatuajes?\b/, 'tatuajes'], [/\b(deportes?|futbol)\b/, 'deportes'], [/\beconom\w+/, 'economía'], [/\bciencia\b/, 'ciencia'], [/\bmusica\b/, 'música'], [/\bvideojuegos?\b/, 'videojuegos'], [/\b(cine|peliculas|series)\b/, 'cine y series']];
  const NOTICIA = /\b(noticias?|novedades|avances|tendencias|briefing|informad[oa]|lo nuevo|lo mas importante|resumen (diario|del dia|de la manana))\b/;
  /* De qué temas quiere noticias: «noticias de IA y del mundo» → ['inteligencia artificial', 'noticias internacionales'] */
  function temas(texto) {
    const t = plano(texto), L = [], nt = NOTICIA.exec(t); if (!nt) return L; const hay = rx => { const m = rx.exec(t); return m && !noQuiere(t, m.index); };
    for (const [rx, n] of TEMAS) if (hay(rx)) { const x = n === 'tatuajes' && /tatuajes?\s+([\p{L}-]{5,})/iu.exec(texto); L.push(x && !/^(para|cada|todos|todas|sobre|desde|hasta|porque|cuando|nuevos?|recientes?)$/i.test(x[1]) ? `tatuajes ${x[1].toLowerCase()}` : n); } // «tatuajes japoneses», no cualquier tatuaje
    const ia = L.includes('inteligencia artificial'), pais = hay(/\b(nacional(es)?|mexico|del pais)\b/), mundo = hay(/\b(internacional(es)?|mundial(es)?|mundo|globales)\b/);
    if (ia && pais && /\b(ia|inteligencia artificial)\b.{0,45}\b(nacional|mexico)/.test(t)) L.push('inteligencia artificial en México'); else if (pais) L.push('noticias de México');
    if (mundo && !/\b(ia|inteligencia artificial)\b.{0,45}\b(internacional|mundial|mundo)/.test(t)) L.push('noticias internacionales');
    for (const m of String(texto).matchAll(/\b(?:noticias?|novedades|avances|tendencias)\s+(?:recientes\s+|diarias\s+|importantes\s+)?(?:de|del|sobre|en|acerca de)\s+(?:la\s+|el\s+|los\s+|las\s+)?([^,.;:\n]{3,60})/gi)) { const x = m[1].split(/\s+(?:y|e|para|que|con|a nivel|cada|todos|todas|en)\s+/i)[0].trim(), p = plano(x); if (x.length > 3 && x.split(' ').length < 6 && !noQuiere(t, m.index) && !TEMAS.some(([r]) => r.test(p)) && !/^(mi|cada|hoy|ayer|todo|eventos?|clima|nacional|internacional|mexico|mundo|local)/.test(p) && !/\b(orizaba|veracruz|mercado)\b/.test(p)) L.push(x); }
    return limpiaTemas(L.length || LOCAL.test(t) || noQuiere(t, nt.index) ? L : ['noticias de México', 'noticias internacionales']);
  }
  const SEGURAS = ['clima', 'eventos', 'web', 'noticias', 'radar', 'calendario', 'agenda']; // las que se agregan solas; las demás se confunden fácil («precio», «nube»)
  function pideLeer(texto) { const t = plano(texto), L = RX_F.filter(([k, r]) => { if (!SEGURAS.includes(k) || !r.test(t)) return false; const m = r.exec && r.exec(t); return !m || !noQuiere(t, m.index); }).map(x => x[0]); return L.includes('web') && (L.includes('noticias') || L.includes('eventos')) && !temas(texto).length && !/internet|investig|busca/.test(t) ? L.filter(k => k !== 'web') : L; }
  /* ¿La pidió? Con las tuyas (agenda, notas…) la IA a veces las pone de más, y la sala acababa pidiéndote conectar algo que no usa. Guardar en Nova Hub no es leerlo */
  const pidio = (f, texto) => { const t = plano(texto).replace(/(guard|anot|apunt|mand|dej|envi)\w*.{0,30}(nova hub|bandeja|notas?)/g, ' '), mas = {agenda: /\bmi dia\b|calendario|\bcitas?\b/, pendientes: /tareas|por hacer|recordatorios/, novahub: /\b(notas|proyectos)\b/, ias: /neural brain/}[f], r = RX_F.find(x => x[0] === f); return !!(r && r[1].test(t)) || !!(mas && mas.test(t)); };
  const ciudadDe = texto => { const m = /\b(orizaba|veracruz|xalapa|cordoba|boca del rio|puebla|monterrey|guadalajara|queretaro|ciudad de mexico|cdmx|merida|oaxaca|cancun|tijuana)\b/.exec(plano(texto)); return !m ? 'Orizaba' : {xalapa: 'Xalapa', cordoba: 'Córdoba', cdmx: 'Ciudad de México', queretaro: 'Querétaro', merida: 'Mérida', cancun: 'Cancún'}[m[1]] || m[1].replace(/(^| )(?!del? )(.)/g, (x, a, b) => a + b.toUpperCase()); };
  /* Cambia los agentes de la sala: quita fuentes que nunca podrían leerse, reparte las que faltan y llena ciudad y temas. → lo que agregó */
  function completa(A, texto) {
    const puso = [], da = (a, L) => { a.tools = L; a.tool = L[0] || ''; }, cfg = (a, x) => { a.cfg = Object.assign({}, a.cfg, x); };
    for (const a of A) { const c = a.cfg || {}; da(a, fuentesDe(a).filter(f => f !== 'paginas' || urls(c.urls).length).filter(f => f !== 'sala' || c.sala).filter(f => !texto || !['agenda', 'pendientes', 'novahub', 'ias'].includes(f) || pidio(f, texto))); }
    for (const f of pideLeer(texto)) {
      if (A.some(a => a.tools.includes(f))) continue; const rx = RX_F.find(x => x[0] === f)[1], sirve = (a, i) => (rx.test(plano(`${a.role} ${a.prompt}`)) ? 3 : 0) + (i < A.length - 1 ? 2 : 0) - a.tools.length * .6;
      const a = A.map((x, i) => [x, sirve(x, i)]).filter(([x]) => x.tools.length < MAX_FUENTES).sort((x, y) => y[1] - x[1])[0]; if (a) { da(a[0], a[0].tools.concat(f)); puso.push(f); }
    }
    const W = A.filter(a => a.tools.includes('web')), T = temas(texto), tiene = n => W.some(a => limpiaTemas((a.cfg || {}).temas).some(x => plano(x).includes(plano(n)) || (n === 'inteligencia artificial' && /\bia\b/.test(plano(x))) || (/^noticias /.test(n) && plano(x).includes(plano(n).split(' ').pop().slice(0, 9)))));
    for (const n of T) { if (!W.length || tiene(n)) continue; const a = W.find(x => limpiaTemas((x.cfg || {}).temas).length < 5); if (a) cfg(a, {temas: limpiaTemas((a.cfg || {}).temas).concat(n)}); }
    for (const a of A) if ((a.tools.includes('clima') || a.tools.includes('eventos')) && !clip((a.cfg || {}).ciudad, 60)) cfg(a, {ciudad: ciudadDe(texto)});
    return puso;
  }

  const api = {pidio, temas, limpiaTemas, pideLeer, completa, ciudadDe, FUENTES, GRUPOS, MAX_FUENTES, TONOS, LARGOS, FORMATOS, CREA, SALIDAS, PIEZAS, TF, TIPOS, CADA, DIAS, DIAN, estilo, limpiaSalidas, limpiaPreguntas, campos, limpiaAuto, toca, proxima, horarioTxt, diasTxt, t12, motorDe, fuentesDe, extras, urls, moneda, hora, interpreta, lista};
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SalaOpciones = api;
})(typeof self !== 'undefined' ? self : this);

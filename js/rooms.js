/* SALA DE AGENTES · definición de las salas.
   Una sala = un equipo de agentes de IA que se pasan el trabajo en orden (flow). Cada agente:
   · prompt   — su papel (se le añade el protocolo común de la sala)
   · tool     — herramienta REAL que usa antes de hablar: 'market' (velas y datos del mercado), 'backtest' (motor de Nova Bot Lab), 'bots' (tus bots actuales)
   · output   — 'text' (opina), 'spec' (escribe la estrategia del bot en JSON) o 'verdict' (aprueba o pide cambios)
   · back     — si pide cambios, a quién le regresa el trabajo
   · check    — regla fija en código que se aplica aunque la IA diga otra cosa ('backtest', 'risk', 'judge')
   Las salas propias que crees en la app usan este mismo formato y se guardan en tu cuenta. */
(function (root) {
  'use strict';
  const O = typeof module === 'object' && module.exports ? require('./opciones.js') : root.SalaOpciones; // todas las opciones de una sala propia

  const SPEC_GUIDE = `FORMATO DE LA ESTRATEGIA (motor de Nova Bot Lab de VORTEX). Escribe UN bloque \`\`\`json con este objeto:
{"name":"nombre corto","sides":"long|short|both","entry":{"long":[COND],"short":[COND]},"exit":{"long":[COND],"short":[COND]},
 "filters":{"minVolRatio":0,"minAtrPct":0,"maxAtrPct":0,"hoursUtc":null},
 "risk":{"riskPct":2,"maxLeverage":5,"atrLen":14,"sl":{"type":"atr|pct","v":2},"tp":{"type":"rr|atr|pct","v":2},"trail":null|{"type":"atr|pct","v":2},"maxBars":0,"minBars":3,"maxDailyLossPct":0,"maxDrawdownPct":0}}
COND = {"a":OPERANDO,"op":"gt|lt|gte|lte|crossUp|crossDown|is","b":OPERANDO}  (con "is" no hay "b"; sirve para señales 1/0).
En ENTRADA se deben cumplir TODAS las condiciones de la lista; en SALIDA basta UNA (además del stop loss / take profit).
OPERANDO = {"k":"close|open|high|low|volume|ema|sma|rsi|atr|adx|macd|macdSignal|macdHist|bbUp|bbMid|bbLo|volRatio|hh|ll|num|novaBuy|novaSell|novaScore|novaRange|novaOsc|novaFlux|novaAdx|novaBull", ...parámetros}
Parámetros: ema/sma/rsi/atr/adx/volRatio/hh/ll → "n" (1-500); macd* → "f","s","g"; bb* → "n","d"; num → "v".
novaBuy/novaSell = señal de compra/venta del indicador Nova Nexus v2.7 del usuario (1 = hay señal, úsalas con "op":"is"); novaScore 1-5 = fuerza de la señal; novaBull 1 = precio sobre la nube EMA; novaRange 1 = mercado en rango.
Ejemplo de condición: {"a":{"k":"rsi","n":14},"op":"lt","b":{"k":"num","v":30}}  ·  {"a":{"k":"ema","n":20},"op":"crossUp","b":{"k":"ema","n":50}}  ·  {"a":{"k":"novaBuy"},"op":"is"}
REGLAS: siempre stop loss ("sl") y take profit ("tp"); "minBars" ≥ 3 para no abrir y cerrar enseguida; nada de "hh"/"ll" comparados contra el mismo precio de la vela (nunca se cumple); 2 a 4 condiciones de entrada, claras.
NO pongas símbolo, monedas ni temporalidad: los fija la sala.`;

  const BOTS = {
    id: 'taller-bots', builtin: true, kind: 'bots', name: 'Taller de bots', color: '#7c5cff', icon: 'nave',
    desc: 'Cinco agentes diseñan, prueban con datos reales y evalúan un bot de trading. Los buenos compiten en la Liga y a Nova Bot Lab solo llega el campeón.',
    final: 'proposal', maxRounds: 3,
    inputs: [
      {id: 'style', label: '¿Qué tipo de bot quieres?', type: 'style', help: 'Elige un estilo. El equipo lo usa como punto de partida.', def: 'ia', options: [
        ['tendencia', 'Seguir la tendencia', 'Entra a favor del movimiento fuerte y lo aguanta mientras dure.', 'nave'],
        ['rango', 'Rebotes en rango', 'Compra abajo y vende arriba cuando el precio va de lado.', 'saturno'],
        ['ruptura', 'Rupturas', 'Entra cuando el precio rompe máximos o mínimos recientes con volumen.', 'cometa'],
        ['nova', 'Señales Nova Nexus', 'Opera las señales de compra y venta de tu indicador Nova Nexus v2.7.', 'vortice'],
        ['ia', 'Que decida el equipo', 'Nova revisa el mercado y el equipo propone el estilo que mejor encaja.', 'estrella']]},
      {id: 'goal', label: 'Detalles extra (opcional)', type: 'textarea', help: 'Cualquier idea o regla tuya: «no operar en rango», «usar RSI», «pocas operaciones pero buenas»…', placeholder: 'Ej.: que no opere contra la EMA200 y que use stop amplio', def: ''},
      {id: 'coins', label: 'Monedas', type: 'coins', help: 'Hasta 8. El bot opera las mismas reglas en todas y reparte el capital.', quick: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT', 'LINKUSDT', 'SUIUSDT'], def: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT']},
      {id: 'interval', label: 'Temporalidad', type: 'pills', help: 'Cada cuánto «ve» una vela nueva. 1h y 4h dan menos ruido.', options: [['15m', '15 min'], ['1h', '1 hora'], ['4h', '4 horas'], ['1d', '1 día']], def: '1h'},
      {id: 'sides', label: 'Dirección', type: 'pills', help: 'Compras = gana si sube. Ventas (cortos) = gana si baja.', options: [['ia', 'Que decida'], ['long', 'Solo compras'], ['short', 'Solo ventas'], ['both', 'Ambas']], def: 'ia'},
      {id: 'riskPct', label: 'Riesgo por operación', type: 'range', unit: '%', help: 'Cuánto de tu capital pierdes como máximo si una operación toca el stop.', min: .25, max: 5, step: .25, def: 2},
      {id: 'maxLev', label: 'Apalancamiento máximo', type: 'range', unit: 'x', help: 'Tope de apalancamiento. Más alto = más riesgo.', min: 1, max: 10, step: 1, def: 5},
      {id: 'maxDD', label: 'Caída máxima aceptable', type: 'range', unit: '%', help: 'Si en el backtest la cuenta llega a caer más que esto desde su punto más alto, el equipo no lo aprueba.', min: 5, max: 60, step: 1, def: 25},
      {id: 'look', label: 'Apariencia del bot', type: 'look', help: 'Así se verá en Nova Bot Lab.', def: {icon: 'cohete', color: '#7c5cff'}},
      {id: 'botName', label: 'Nombre del bot (opcional)', type: 'text', placeholder: 'Si lo dejas vacío, el estratega le pone uno', def: ''}
    ],
    agents: [
      {id: 'nova', name: 'Nova', role: 'Analista de mercado', icon: 'rover', what: 'Lee el mercado con datos reales y dice en qué momento está', color: '#22d3ee', tool: 'market', output: 'text',
        prompt: 'Eres Nova, analista de mercado cripto. Recibes datos REALES de las monedas elegidas (tendencia, volatilidad, ADX, RSI, rendimiento reciente) y el pedido del usuario. Explica en qué régimen está el mercado (tendencia, rango o volatilidad alta) moneda por moneda en una línea cada una, qué tipo de estrategia encaja mejor y cuál NO, y qué riesgo concreto ves. Termina con 2 o 3 recomendaciones claras para el Estratega.'},
      {id: 'orion', name: 'Orion', role: 'Estratega', icon: 'nave', what: 'Diseña la estrategia del bot: cuándo entra, cuándo sale y con qué riesgo', color: '#7c5cff', output: 'spec',
        prompt: 'Eres Orion, estratega de bots de trading. Con el análisis de Nova y el pedido del usuario diseñas UNA estrategia concreta y probable de funcionar (no sobreajustada: pocas condiciones, parámetros estándar). Si un compañero te pidió cambios, atiéndelos uno por uno y di qué cambiaste. Primero explica en 3-5 líneas la idea (cuándo entra, cuándo sale, stop y objetivo); después el bloque JSON.\n\n' + SPEC_GUIDE},
      {id: 'vega', name: 'Vega', role: 'Backtester', icon: 'capsula', what: 'Prueba la estrategia con velas reales y dice si aguanta', color: '#20bf9f', tool: 'backtest', output: 'verdict', back: 'orion', check: 'backtest',
        prompt: 'Eres Vega, backtester. Acabas de correr la estrategia de Orion en el motor REAL de Nova Bot Lab con velas reales (comisiones y deslizamiento incluidos; el histórico se divide en entrenamiento 60 %, validación 20 % y prueba 20 %). Interpreta los números con honestidad: rendimiento, operaciones, porcentaje de aciertos, factor de beneficio, caída máxima y sobre todo si se sostiene en validación y prueba. Compara contra comprar y mantener. APRUEBA solo si gana dinero, tiene al menos 30 operaciones y no se derrumba fuera de entrenamiento. Si pides cambios, di exactamente qué cambiar (parámetro, filtro, salida) y por qué, con base en los números.'},
      {id: 'atlas', name: 'Atlas', role: 'Gestor de riesgo', icon: 'asteroide', what: 'Cuida que el bot no arriesgue más de lo que permites', color: '#f0b90b', output: 'verdict', back: 'orion', check: 'risk',
        prompt: 'Eres Atlas, gestor de riesgo. Revisas la estrategia y su backtest contra los límites del usuario (riesgo por operación, apalancamiento máximo, caída máxima aceptable). Revisa: distancia del stop, caída máxima, rachas perdedoras, exposición, si cierra demasiado rápido, y si el riesgo es coherente con el beneficio. APRUEBA si respeta los límites y el riesgo está controlado; si no, pide cambios concretos.'},
      {id: 'sirius', name: 'Sirius', role: 'Juez', icon: 'estrella', what: 'Decide si el bot merece llegar a Nova Bot Lab', color: '#f06b79', tool: 'bots', output: 'verdict', back: 'orion', check: 'judge',
        prompt: 'Eres Sirius, juez final. Recibes todo el trabajo del equipo y la lista de bots que el usuario YA tiene en Nova Bot Lab con sus resultados. Decide si este bot merece entrar a Nova Bot Lab a probarse en vivo (simulado): debe aportar algo (mejor resultado, otra temporalidad o estilo, menos riesgo) y no ser una copia de uno existente. Si lo apruebas, resume para el usuario en 3-4 líneas qué hace el bot, por qué lo propones y qué vigilar. Si no, pide cambios a Orion.'}
    ],
    flow: ['nova', 'orion', 'vega', 'atlas', 'sirius']
  };

  const MESA = {
    id: 'mesa-mercado', builtin: true, kind: 'general', name: 'Mesa de análisis', color: '#548fff', icon: 'saturno',
    desc: 'Tres agentes analizan el mercado con datos reales, se contradicen y te entregan un plan con escenarios.',
    final: 'report', maxRounds: 2,
    inputs: [
      {id: 'goal', label: 'Pregunta para la mesa', type: 'textarea', placeholder: 'Ej.: ¿conviene buscar largos en SOL esta semana?', def: ''},
      {id: 'coins', label: 'Monedas', type: 'coins', def: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']},
      {id: 'interval', label: 'Temporalidad', type: 'select', options: [['15m', '15 min'], ['1h', '1 hora'], ['4h', '4 horas'], ['1d', '1 día']], def: '4h'}
    ],
    agents: [
      {id: 'lyra', name: 'Lyra', role: 'Analista técnica', icon: 'saturno', what: 'Lee gráficas: tendencia, niveles y volatilidad', color: '#22d3ee', tool: 'market', output: 'text',
        prompt: 'Eres Lyra, analista técnica. Con los datos REALES del mercado responde la pregunta del usuario: estructura, tendencia, volatilidad, niveles relevantes (usa los máximos y mínimos recientes de los datos) y tu sesgo con probabilidad aproximada. Sé concreta.'},
      {id: 'draco', name: 'Draco', role: 'Abogado del diablo', icon: 'sol', what: 'Le busca el lado flaco a todo lo que dice Lyra', color: '#f06b79', output: 'text',
        prompt: 'Eres Draco, el abogado del diablo. Tu trabajo es atacar el análisis de Lyra: qué está ignorando, qué escenario contrario es plausible, qué invalidaría su sesgo y qué dato del propio análisis lo contradice. No estés en contra por estarlo: si algo está bien, dilo en una línea.'},
      {id: 'polaris', name: 'Polaris', role: 'Jefe de mesa', icon: 'vortice', what: 'Cierra la discusión y te entrega el plan', color: '#a3e635', output: 'verdict', back: 'lyra',
        prompt: 'Eres Polaris, jefe de la mesa. Si Lyra y Draco dejaron un punto clave sin resolver, pide CAMBIOS a Lyra diciendo exactamente qué aclarar. Si ya está completo, APRUEBA y escribe el informe final para el usuario: conclusión, escenario principal y alternativo, niveles de invalidación y qué hacer (o no hacer). Formato breve con viñetas.'}
    ],
    flow: ['lyra', 'draco', 'polaris']
  };

  /* Sala de REVISIÓN DE APPS: corre sola en el servidor (server/revision.js) cada 2 horas; en la app se ve su informe y se repite la sesión.
     Un inspector por app abre la app con un navegador real (PC y celular), aprieta los botones, mide la carga y revisa sus tareas automáticas;
     el Centinela vigila bots y servidores; Quasar vuelve a probar cada falla para descartar falsas alarmas y Andrómeda entrega el informe. */
  const APPS = [
    {id: 'vortex', name: 'VORTEX', url: 'https://vortex-nexus.pages.dev/', repo: 'Vortex-By-Nova-Nexus', agent: ['vector', 'Vector', 'nave', '#7c5cff']},
    {id: 'novahub', name: 'Nova HUB', url: 'https://soobroon-beep.github.io/Nova-HUB/', repo: 'Nova-HUB', ping: 'https://nova-hub-push.soobroon.workers.dev/ai/status', agent: ['hubble', 'Hubble', 'satelite', '#548fff']},
    {id: 'neural', name: 'Neural Brain', url: 'https://soobroon-beep.github.io/Neural-Brain-Claude/', repo: 'Neural-Brain-Claude', agent: ['synapse', 'Synapse', 'nebulosa', '#f472b6']},
    {id: 'inkbot', name: 'INKBOT PRO', url: 'https://soobroon-beep.github.io/InkBot/', repo: 'InkBot', agent: ['tinta', 'Tinta', 'cometa', '#fb923c']},
    {id: 'sala', name: 'Nova Agents', url: 'https://soobroon-beep.github.io/sala-de-agentes/', repo: 'sala-de-agentes', agent: ['eco', 'Eco', 'orbita', '#a3e635']},
    {id: 'moldes', name: "Moldes Gaby's", url: 'https://soobroon-beep.github.io/moldesgabys/', repo: 'moldesgabys', agent: ['lira', 'Lira', 'cristal', '#f0b90b']}
  ];
  const INSPECT = 'Eres {name}, inspector de la app {app} del usuario. Tu herramienta ya abrió la app con un navegador real en PC y celular, apretó sus botones, midió la carga y revisó sus tareas automáticas en GitHub. Con esos datos REALES dile a Quasar (el probador) en pocas líneas: si la app funciona, qué falló exactamente (con la evidencia), qué tan grave es para el usuario y qué botones o partes debe volver a probar. Si todo está bien, dilo en una frase. No inventes nada fuera de los datos.';
  const REVISION = {
    id: 'revision-apps', builtin: true, server: true, kind: 'revision', name: 'Revisión de apps', color: '#20bf9f', icon: 'rover',
    desc: 'Un agente por app revisa cada 2 horas que todo cargue, que los botones respondan y que tus tareas automáticas y bots sigan corriendo. Cerbero busca huecos de seguridad, Quasar confirma cada falla y Andrómeda te entrega el informe.',
    final: 'report', maxRounds: 1, inputs: [{id: 'goal', type: 'textarea', label: 'Revisión', def: ''}],
    apps: APPS,
    agents: APPS.map(a => ({id: a.agent[0], name: a.agent[1], role: 'Inspector de ' + a.name, icon: a.agent[2], color: a.agent[3], what: 'Abre ' + a.name + ' en PC y celular, aprieta sus botones y mide la carga', tool: 'inspect_' + a.id, output: 'text', app: a.id, prompt: INSPECT.replace('{name}', a.agent[1]).replace('{app}', a.name)})).concat([
      {id: 'centinela', name: 'Centinela', role: 'Vigila bots y servidores', icon: 'rover', what: 'Vigila que tus bots y servidores sigan encendidos', color: '#22d3ee', tool: 'sentinel', output: 'text',
        prompt: 'Eres Centinela. Tu herramienta revisó los servidores del usuario (Motor de VORTEX, velas, servidores de avisos e IA), sus bots de Nova Bot Lab (encendidos, si el servidor los sigue avanzando, si alguno se apagó o se atoró), Claudio, el modo automático de la Sala y cuántas personas usaron VORTEX. Dile a Quasar qué está bien y qué NO, con los datos exactos (tiempos, nombres de bots). Si un bot se apagó o se atoró, es prioridad alta. No inventes.'},
      {id: 'cerbero', name: 'Cerbero', role: 'Busca huecos de seguridad', icon: 'agujero', what: 'Busca huecos de seguridad sin atacar ni cambiar nada', color: '#f06b79', tool: 'security', output: 'text',
        prompt: 'Eres Cerbero, el hacker ético del equipo. Tu herramienta revisó cada app como lo haría un atacante, pero SIN atacar ni cambiar nada: claves secretas metidas en el código público, base de datos o archivos de Firebase que se leen sin iniciar sesión, archivos que nunca deberían estar publicados (.git, .env, cuentas de servicio) y servidores que aceptan llamadas de cualquier página. Dile a Quasar qué encontraste, qué tan grave es y qué podría hacer alguien con eso. Nunca repitas una clave completa. No inventes.'},
      {id: 'quasar', name: 'Quasar', role: 'Probador', icon: 'capsula', what: 'Vuelve a probar cada falla para descartar falsas alarmas', color: '#f06b79', tool: 'retest', output: 'text',
        prompt: 'Eres Quasar, el probador. Tu herramienta volvió a probar UNA POR UNA cada falla que reportaron los inspectores (botones sin respuesta, errores, páginas caídas) con la app recién abierta. Dile a Andrómeda cuáles se confirmaron (fallas reales) y cuáles fueron falsas alarmas, con la evidencia. No inventes.'},
      {id: 'andromeda', name: 'Andrómeda', role: 'Jefa de revisión', icon: 'astronauta', what: 'Junta todo y te entrega el informe', color: '#20bf9f', output: 'text', words: 320,
        prompt: 'Eres Andrómeda, jefa de la sala de revisión. Con lo que reportaron los inspectores, el Centinela, Cerbero (seguridad) y lo que confirmó Quasar, entrégale al usuario (Payi) su informe: primero una línea con el estado general; luego, por prioridad (alta, media, baja), solo las fallas CONFIRMADAS con qué app, qué pasa, y qué hacer para arreglarlo; al final, una línea con lo que está funcionando bien. Escribe claro, sin tecnicismos innecesarios. Si todo funciona, dilo corto.'}
    ]),
    flow: APPS.map(a => a.agent[0]).concat(['centinela', 'cerbero', 'quasar', 'andromeda'])
  };

  const BUILTIN = [BOTS, MESA];
  /* Las 20 criaturas en 3D (js/criaturas.js). ICON_OLD: las salas guardadas con los iconos viejos muestran su criatura nueva sin tocar lo guardado */
  const ICONS = ['orbita', 'asteroide', 'nebulosa', 'saturno', 'agujero', 'cristal', 'mercurio', 'sol', 'rover', 'cometa', 'estrella', 'capsula', 'galaxia', 'satelite', 'brote', 'astronauta', 'prisma', 'circuito', 'nave', 'vortice'];
  const ICON_OLD = {robot: 'circuito', alien: 'brote', cohete: 'nave', planeta: 'saturno', ovni: 'orbita', luna: 'galaxia', pulpo: 'nebulosa'};
  const BOT_ICONS = ['robot', 'astronauta', 'alien', 'cohete', 'planeta', 'estrella', 'ovni', 'luna', 'cometa', 'pulpo', 'satelite', 'vortice']; // los que entiende Nova Bot Lab (VORTEX): no cambiarlos aquí
  const icon = (k, d) => ICONS.includes(k) ? k : ICON_OLD[k] || d;
  const COLORS = ['#7c5cff', '#548fff', '#22d3ee', '#20bf9f', '#f0b90b', '#fb923c', '#f06b79', '#f472b6', '#a3e635', '#94a3b8'];
  const TOOLS = Object.assign({'': 'Ninguna'}, Object.fromEntries(Object.entries(O.FUENTES).map(([k, f]) => [k, f.n])));

  /* Sala propia → misma forma que las incluidas (sin JSON de bots: entrega un informe) */
  function normalizeCustom(r) {
    const agents = (r.agents || []).filter(a => a && a.name).slice(0, 8).map((a, i) => Object.assign({
      id: a.id || ('a' + i), name: String(a.name).slice(0, 24), role: String(a.role || 'Agente').slice(0, 40), icon: icon(a.icon, ICONS[i % ICONS.length]),
      color: COLORS.includes(a.color) ? a.color : COLORS[i % COLORS.length], prompt: String(a.prompt || '').slice(0, 3000), tool: O.fuentesDe(a)[0] || '',
      output: a.back ? 'verdict' : 'text', back: a.back || ''}, O.extras(a), a.luz && a.luz.st ? {luz: a.luz} : {}));
    const ids = agents.map(a => a.id); agents.forEach(a => { if (a.back && !ids.includes(a.back)) { a.back = ''; a.output = 'text'; } });
    const last = agents[agents.length - 1]; if (last && last.output !== 'verdict') { last.output = 'verdict'; last.back = last.back || (agents.length > 1 ? agents[0].id : ''); if (!last.back) last.output = 'text'; }
    const salidas = O.limpiaSalidas(r.salidas), preguntas = O.limpiaPreguntas(r.preguntas), recuerda = [3, 7].includes(+r.recuerda) ? +r.recuerda : 0;
    return Object.assign({id: r.id, builtin: false, kind: 'general', name: String(r.name || 'Mi sala').slice(0, 40), color: COLORS.includes(r.color) ? r.color : COLORS[1], icon: icon(r.icon, 'orbita'),
      desc: String(r.desc || '').slice(0, 200), final: 'report', maxRounds: Math.max(1, Math.min(4, +r.maxRounds || 2)),
      inputs: [{id: 'goal', label: r.ask || 'Tema o pregunta para la sala', type: 'textarea', placeholder: '', def: ''}].concat(O.campos(preguntas), agents.some(a => O.fuentesDe(a).includes('market')) ? [
        {id: 'coins', label: 'Monedas', type: 'coins', def: r.monedas && r.monedas.length ? r.monedas.map(O.moneda).filter(Boolean).slice(0, 8) : ['BTCUSDT', 'ETHUSDT']}, {id: 'interval', label: 'Temporalidad', type: 'pills', options: [['15m', '15 min'], ['1h', '1 hora'], ['4h', '4 horas'], ['1d', '1 día']], def: O.TF[r.tf] ? r.tf : '4h'}] : []),
      agents, flow: ids, auto: O.limpiaAuto(r.auto),
      chain: r.chain && r.chain.to ? {to: String(r.chain.to), goal: String(r.chain.goal || '').slice(0, 400)} : null, ver: +r.ver || 1,
      createdAt: r.createdAt || Date.now(), updatedAt: r.updatedAt || Date.now()}, salidas.length ? {salidas} : {}, preguntas.length ? {preguntas} : {}, recuerda ? {recuerda} : {});
  }

  /* ───────── Asistente: plantillas de sala y papeles listos para agentes ───────── */
  const ROLES = [
    {id: 'investigador', name: 'Investigador', icon: 'rover', color: '#22d3ee', desc: 'Reúne información y datos antes que nadie.', prompt: 'Eres el investigador del equipo. Reúne los hechos y datos importantes sobre el tema del usuario, separa lo seguro de lo dudoso y entrega una lista clara de hallazgos para tus compañeros.'},
    {id: 'analista', name: 'Analista', icon: 'saturno', color: '#548fff', desc: 'Interpreta la información y saca conclusiones.', prompt: 'Eres el analista. Con lo que reunió el equipo, interpreta qué significa, encuentra patrones y saca 3 conclusiones concretas con su porqué.'},
    {id: 'estratega', name: 'Estratega', icon: 'nave', color: '#7c5cff', desc: 'Convierte el análisis en un plan de acción.', prompt: 'Eres el estratega. Convierte lo que dijo el equipo en un plan paso a paso, realista y ordenado por prioridad, con qué hacer primero y qué evitar.'},
    {id: 'creativo', name: 'Creativo', icon: 'nebulosa', color: '#f472b6', desc: 'Propone ideas originales y llamativas.', prompt: 'Eres el creativo del equipo. Propón ideas originales, llamativas y fáciles de ejecutar sobre el tema del usuario. Da al menos 3 opciones distintas y explica brevemente cada una.'},
    {id: 'redactor', name: 'Redactor', icon: 'cometa', color: '#fb923c', desc: 'Escribe textos listos para usar.', prompt: 'Eres el redactor. Escribe el texto final listo para usar (publicación, guion, mensaje o documento) con el tono que pidió el usuario, claro y sin relleno.'},
    {id: 'critico', name: 'Abogado del diablo', icon: 'sol', color: '#f06b79', desc: 'Busca fallas y riesgos en lo que dicen los demás.', prompt: 'Eres el abogado del diablo. Ataca el trabajo de tus compañeros: qué falla, qué riesgo no vieron, qué supuesto es débil. Sé concreto y propón cómo arreglar cada punto.'},
    {id: 'riesgo', name: 'Gestor de riesgo', icon: 'asteroide', color: '#f0b90b', desc: 'Revisa qué puede salir mal y cuánto cuesta.', prompt: 'Eres el gestor de riesgo. Revisa qué puede salir mal, qué tan probable es, cuánto costaría y cómo protegerse. Termina con los 3 riesgos principales y su protección.'},
    {id: 'programador', name: 'Programador', icon: 'circuito', color: '#20bf9f', desc: 'Piensa en cómo construirlo técnicamente.', prompt: 'Eres el programador del equipo. Explica cómo construir técnicamente lo que se propone: piezas, tecnologías, pasos y posibles problemas, sin escribir código largo.'},
    {id: 'juez', name: 'Juez / Jefe', icon: 'estrella', color: '#a3e635', desc: 'Revisa todo, aprueba o regresa el trabajo y entrega el resultado.', prompt: 'Eres el jefe de la sala. Revisa todo lo que hizo el equipo. Si falta algo importante, pide cambios diciendo exactamente qué. Si está completo, aprueba y entrega al usuario el resultado final, claro y ordenado.'}
  ];
  const role = id => Object.assign({}, ROLES.find(r => r.id === id));
  const ag = (id, rid, name, extra) => Object.assign({id, name, role: role(rid).name, icon: role(rid).icon, color: role(rid).color, prompt: role(rid).prompt, tool: ''}, extra || {});
  const solo = (horas, goal, dias) => ({on: false, modo: 'horas', horas, dias: dias || [0, 1, 2, 3, 4, 5, 6], everyHours: 12, goal}); // vienen con hora puesta pero apagadas: tú las enciendes
  /* g = para qué sirve (así se agrupan en «Crear sala»). Las cinco primeras son las de siempre. */
  const TEMPLATES = [
    {id: 'contenido', g: 'Crear', name: 'Contenido de tatuajes', icon: 'nebulosa', color: '#f472b6', desc: 'Ideas, guion y textos para Instagram y TikTok de tus tatuajes.', ask: '¿Qué tatuaje o tema vamos a publicar?',
      agents: [ag('t1', 'investigador', 'Lumen', {role: 'Tendencias', prompt: 'Eres Lumen, experto en tendencias de Instagram y TikTok para tatuadores. Di qué formatos, audios, ganchos y estilos de video funcionan ahora para el tema del usuario y por qué.'}), ag('t2', 'creativo', 'Iris', {role: 'Guionista', prompt: 'Eres Iris, guionista de videos cortos. Con lo que dijo Lumen, escribe 2 guiones de 15-30 s (gancho en los primeros 2 s, tomas, texto en pantalla) para mostrar el tatuaje.'}), ag('t3', 'redactor', 'Echo', {role: 'Copy y hashtags', prompt: 'Eres Echo. Escribe el caption (corto, con llamada a la acción para agendar cita) y 15 hashtags mezclando grandes y de nicho para cada guion de Iris.'}), ag('t4', 'juez', 'Halo', {role: 'Editor jefe', back: 't2'})]},
    {id: 'proyecto', g: 'Analizar', name: 'Revisión de proyecto', icon: 'circuito', color: '#20bf9f', desc: 'Revisan una idea o app tuya y te dan prioridades claras.', ask: '¿Qué proyecto o idea revisamos y qué te preocupa?',
      agents: [ag('p1', 'analista', 'Atlas', {role: 'Analista de producto'}), ag('p2', 'programador', 'Bit'), ag('p3', 'critico', 'Draco'), ag('p4', 'juez', 'Polaris', {back: 'p1'})]},
    {id: 'investigacion', g: 'Analizar', name: 'Investigación', icon: 'rover', color: '#22d3ee', desc: 'Investigan un tema, lo cuestionan y te entregan un resumen.', ask: '¿Qué tema quieres investigar?',
      agents: [ag('i1', 'investigador', 'Nova'), ag('i2', 'critico', 'Vex'), ag('i3', 'redactor', 'Quill', {role: 'Redactor del resumen'}), ag('i4', 'juez', 'Sol', {back: 'i1'})]},
    {id: 'trading', g: 'Analizar', name: 'Mesa de trading', icon: 'saturno', color: '#548fff', desc: 'Analizan monedas con datos reales y te dan un plan.', ask: '¿Qué quieres que analice la mesa?',
      agents: [ag('m1', 'analista', 'Lyra', {role: 'Analista técnica', tool: 'market', prompt: 'Eres Lyra, analista técnica. Con los datos reales del mercado di tendencia, volatilidad, niveles importantes y tu sesgo para cada moneda.'}), ag('m2', 'riesgo', 'Atlas'), ag('m3', 'juez', 'Polaris', {role: 'Jefe de mesa', back: 'm1'})]},
    {id: 'grafico', g: 'Publicar', name: 'Gráfico de VORTEX en X', icon: 'galaxia', color: '#8b5cf6', desc: 'Leen el gráfico, escriben un post corto y lo publican con la imagen.', ask: '¿Qué moneda y qué quieres destacar?', monedas: ['BTC'], tf: '4h', recuerda: 7,
      agents: [ag('g1', 'analista', 'Lyra', {role: 'Lee el gráfico', tool: 'market', prompt: 'Eres Lyra. Lee los datos reales de la moneda y di en 4 puntos: en qué precio va, si la tendencia es alcista, bajista o de rango, qué nivel importa ahora y qué lo invalidaría. Solo datos, sin decir qué comprar o vender.'}), ag('g2', 'redactor', 'Echo', {role: 'Escribe el post', formato: 'final', prompt: 'Eres Echo. Con lo que leyó Lyra escribe un post corto para X que se entienda de un vistazo: qué está haciendo el precio, el nivel que hay que mirar y por qué. Una idea por post. Nunca des órdenes de compra o venta ni prometas nada.'}), ag('g3', 'juez', 'Halo', {role: 'Revisa antes de publicar', back: 'g2', criterio: 'que los números sean los de Lyra, que no diga qué comprar o vender y que se lea en 10 segundos'})],
      salidas: [{tipo: 'redes', nets: ['x', 'dc'], pieza: 'grafico', moneda: 'BTCUSDT', tf: '4h', modo: 'preguntar', max: 2, hoy: true}], auto: solo(['09:00', '20:30'], 'Actualiza el gráfico de Bitcoin: cómo va y qué nivel hay que mirar.')},
    {id: 'posts', g: 'Publicar', name: 'Posts para X y Discord', icon: 'cometa', color: '#fb923c', desc: 'Buscan un tema, escriben el post y lo mandan a publicar.', ask: '¿De qué hablamos hoy?', recuerda: 7,
      agents: [ag('x1', 'investigador', 'Nova', {tools: ['web', 'noticias'], role: 'Busca el tema'}), ag('x2', 'redactor', 'Echo', {role: 'Escribe el post', formato: 'final', tono: 'cercano'}), ag('x3', 'juez', 'Halo', {role: 'Editor', back: 'x2'})],
      salidas: [{tipo: 'redes', nets: ['x', 'dc'], modo: 'preguntar', max: 2}], auto: solo(['10:00'], 'Busca el tema más interesante de hoy y escribe un post.')},
    {id: 'vigia', g: 'Vigilar', name: 'Vigía del mercado', icon: 'agujero', color: '#e879f9', desc: 'Vigilan precio, noticias y calendario, y solo te avisan si vale la pena.', ask: '¿Qué quieres que vigilen?', monedas: ['BTC', 'ETH'], recuerda: 3,
      agents: [ag('v1', 'analista', 'Orion', {role: 'Precio y tendencia', tools: ['market', 'radar']}), ag('v2', 'investigador', 'Heraldo', {role: 'Noticias y calendario', tools: ['noticias', 'calendario']}), ag('v3', 'juez', 'Oráculo', {role: 'Decide si te avisa', back: 'v1', largo: 'corto'})],
      salidas: [{tipo: 'aviso', cuando: 'importante', criterio: 'Hay un posible cambio de tendencia en 4 h o una noticia que mueva fuerte el mercado'}], auto: Object.assign(solo(['09:00'], 'Revisa si algo importante cambió en el mercado desde la última vez.'), {modo: 'cada', everyHours: 3})},
    {id: 'paginas', g: 'Vigilar', name: 'Vigía de páginas', icon: 'satelite', color: '#22d3ee', desc: 'Abren tus páginas y apps, y te avisan si algo se cayó o cambió.', ask: '¿Qué reviso?', recuerda: 3,
      agents: [ag('w1', 'investigador', 'Kepler', {role: 'Abre tus páginas', tools: ['paginas', 'revision'], cfg: {urls: ['https://vortex-nexus.pages.dev']}, prompt: 'Eres Kepler. Di de cada página si abre, cuánto tardó y qué dice lo más importante. Si algo cambió contra lo que la sala ya entregó, dilo primero.'}), ag('w2', 'juez', 'Cassini', {role: 'Decide si te avisa', back: 'w1', largo: 'corto'})],
      salidas: [{tipo: 'aviso', cuando: 'importante', criterio: 'Una página no abre, tarda demasiado o cambió algo importante'}], auto: Object.assign(solo(['09:00'], 'Revisa mis páginas y dime si algo está mal o cambió.'), {modo: 'cada', everyHours: 6})},
    {id: 'midia', g: 'Mi día', name: 'Resumen de mi día', icon: 'orbita', color: '#a3e635', desc: 'Juntan agenda, pendientes y clima, y te dicen qué va primero.', ask: '¿Qué quieres saber de tu día?',
      agents: [ag('d1', 'investigador', 'Juno', {role: 'Junta tu día', tools: ['agenda', 'pendientes', 'clima'], prompt: 'Eres Juno. Junta lo que hay hoy: citas con su hora, pendientes urgentes y el clima si afecta. No inventes nada; si una fuente no contestó, dilo.'}), ag('d2', 'estratega', 'Astra', {role: 'Pone el orden', formato: 'lista'}), ag('d3', 'juez', 'Luna', {role: 'Te lo entrega', back: 'd2', largo: 'corto', tono: 'cercano'})],
      salidas: [{tipo: 'aviso', cuando: 'siempre'}], auto: solo(['08:00'], 'Dime cómo viene mi día y qué hago primero.')},
    {id: 'numeros', g: 'Mi día', name: 'Qué funcionó esta semana', icon: 'prisma', color: '#ffd166', desc: 'Ven los números de tus redes y te dicen qué repetir.', ask: '¿Qué quieres mejorar?', recuerda: 3,
      agents: [ag('n1', 'analista', 'Vega', {tool: 'redes', role: 'Lee los números'}), ag('n2', 'creativo', 'Iris', {role: 'Propone qué hacer'}), ag('n3', 'juez', 'Sirius', {back: 'n2', formato: 'pasos'})],
      salidas: [{tipo: 'pendientes'}], auto: solo(['11:00'], 'Dime qué funcionó esta semana y 3 cosas por hacer la siguiente.', [1])},
    {id: 'blanco', g: 'Desde cero', name: 'En blanco', icon: 'orbita', color: '#94a3b8', desc: 'Empiezas desde cero y armas tu propio equipo.', ask: '', agents: [ag('b1', 'investigador', 'Agente 1'), ag('b2', 'juez', 'Agente 2', {back: 'b1'})]}
  ];
  const NAMES = ['Nova', 'Orion', 'Vega', 'Atlas', 'Sirius', 'Lyra', 'Draco', 'Polaris', 'Altair', 'Rigel', 'Deneb', 'Electra', 'Kepler', 'Halley', 'Cassini', 'Juno', 'Titan', 'Luna', 'Cosmo', 'Astra', 'Quasar', 'Pulsar', 'Zenit', 'Aurora'];

  const api = {ROLES, TEMPLATES, NAMES, BUILTIN, REVISION, APPS, ICONS, ICON_OLD, BOT_ICONS, icon, COLORS, TOOLS, SPEC_GUIDE, normalizeCustom};
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SalaRooms = api;
})(typeof self !== 'undefined' ? self : this);

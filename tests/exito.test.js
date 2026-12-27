/* Agentes del Éxito · reglas fijas de la recepcionista de Instagram (sin red) */
const test = require('node:test'), assert = require('node:assert');
const load = () => import('../worker/exito.mjs');

test('junta idea, zona, tamaño y referencias y luego dice «en un momento te cotizo»', async () => {
  const W = await load(), c = {id: '1', stage: 'nuevo', msgs: []};
  let o = W.decideClient(c, {es_cliente: true, conversacion_nueva: true, respuesta: '¡Qué onda! ¿Qué te gustaría tatuarte?'}, {text: 'hola quiero un tatuaje'});
  assert.equal(c.stage, 'recopilando'); assert.match(o.reply, /tatuarte/);
  o = W.decideClient(c, {idea: 'koi japonés', zona: 'antebrazo', respuesta: '¿De qué tamaño?'}, {text: 'un koi en el antebrazo'});
  assert.equal(c.stage, 'recopilando');
  o = W.decideClient(c, {tamano: '15 cm', respuesta: 'Va'}, {text: '15 cm', image: true});
  assert.equal(c.stage, 'por_cotizar'); assert.equal(o.reply, W.QUOTE_LINE); assert.ok(o.notify);
});

test('nunca manda precios, fechas, horarios ni direcciones', async () => {
  const W = await load();
  for (const t of ['Sale en $1500', 'Te queda en 2 mil pesos', 'Puedo el viernes', 'A las 4 pm', 'Estoy en calle Madero 12', 'el 12 de diciembre']) assert.ok(W.unsafeReply(t), t);
  assert.ok(!W.unsafeReply('¿En qué parte del cuerpo te lo quieres hacer?'));
  const c = {id: '2', stage: 'recopilando', data: {idea: 'dragón'}};
  const o = W.decideClient(c, {respuesta: 'Ese diseño sale en $2000'}, {text: 'cuanto cuesta'});
  assert.ok(!/\$/.test(o.reply)); assert.ok(o.reply.length > 0);
});

test('amigos, spam o pláticas ya empezadas no se contestan', async () => {
  const W = await load();
  const a = {id: '3', stage: 'nuevo'}; W.decideClient(a, {es_cliente: false, respuesta: 'hola'}, {text: 'vendo seguidores, escríbeme'}); assert.equal(a.stage, 'no_cliente');
  const b = {id: '4', stage: 'nuevo'}; const o = W.decideClient(b, {es_cliente: true, conversacion_nueva: false, respuesta: 'Va'}, {text: 'ok nos vemos el viernes'}); assert.equal(b.stage, 'manual'); assert.equal(o.reply, '');
});

test('después de cotizar: da los datos del depósito solo si los pide, y avisa cuando dice que depositó', async () => {
  const W = await load(), c = {id: '5', stage: 'por_cotizar', data: {idea: 'x', zona: 'y', tamano: 'z', refs: true}};
  W.applyEcho(c, {precio: 2500}); assert.equal(c.stage, 'cotizado'); assert.equal(c.price, 2500);
  let o = W.decideClient(c, {pide_cuenta: false, respuesta: 'Claro, tómate tu tiempo. Aquí estoy cuando decidas 🙌'}, {text: 'lo voy a pensar', deposit: 'BBVA 1234'}); assert.match(o.reply, /tiempo/); assert.equal(c.stage, 'cotizado');
  o = W.decideClient(c, {pide_cuenta: true}, {text: 'pásame tu cuenta', deposit: 'Banco: BBVA · Titular: Víctor'}); assert.equal(c.stage, 'espera_deposito'); assert.match(o.reply, /BBVA/);
  o = W.decideClient(c, {dice_que_deposito: true, monto_deposito: 500}, {text: 'ya deposité', image: true}); assert.equal(c.stage, 'por_confirmar'); assert.equal(c.deposit, 500); assert.ok(o.notify);
});

test('Payi confirma depósito y fecha → al aceptar el cliente se guarda la cita con lo que resta', async () => {
  const W = await load(), c = {id: '6', user: 'cliente1', stage: 'por_confirmar', price: 3000, deposit: 500, data: {idea: 'hannya', zona: 'espalda', tamano: '30 cm'}};
  W.applyEcho(c, {confirma_deposito: true, fecha: '2026-12-12', hora: '11:00'}); assert.equal(c.stage, 'agendando');
  const o = W.decideClient(c, {acepta_fecha: true}, {text: 'sí perfecto'}); assert.ok(o.calendar); assert.equal(c.stage, 'agendado');
  const ev = W.eventBody(c); assert.match(ev.summary, /@cliente1/); assert.match(ev.description, /Resta: \$2500/); assert.equal(ev.start.dateTime, '2026-12-12T11:00:00'); assert.equal(ev.end.dateTime, '2026-12-12T14:00:00');
});

test('si Payi escribe «queda agendado» la cita se guarda sin esperar al cliente', async () => {
  const W = await load(), c = {id: '7', stage: 'agendando', price: 1800};
  const o = W.applyEcho(c, {fecha: '2026-12-20', cita_confirmada: true, anticipo: 300}); assert.ok(o.calendar); assert.equal(c.stage, 'agendado'); assert.equal(c.deposit, 300);
  assert.deepEqual(W.eventBody(c).start, {date: '2026-12-20'});
});

test('si preguntan la ubicación: solo «soy de Orizaba»', async () => {
  const W = await load(), c = {id: '8', stage: 'por_cotizar'};
  const o = W.decideClient(c, {}, {text: 'dónde estás?', askedLocation: true}); assert.equal(o.reply, W.LOCATION_LINE);
});

test('el servidor solo acepta tokens de GitHub de la rama main de sala-de-agentes', async () => {
  const {verifyGitHub} = await import('../worker/ghoidc.mjs');
  const kp = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Date.now(), t = Math.floor(now / 1000);
  const mk = async p => { const h = b64({alg: 'RS256', kid: 'k1'}) + '.' + b64(p); return h + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, Buffer.from(h))).toString('base64url'); };
  const fetchFn = async () => ({ok: true, json: async () => ({keys: [Object.assign({kid: 'k1'}, jwk)]})});
  const base = {iss: 'https://token.actions.githubusercontent.com', aud: 'sala-exito', exp: t + 300, repository: 'soobroon-beep/sala-de-agentes', ref: 'refs/heads/main', run_id: '1'};
  assert.ok(await verifyGitHub(await mk(base), {fetchFn, now}));
  assert.equal(await verifyGitHub(await mk(Object.assign({}, base, {repository: 'otro/repo'})), {fetchFn, now}), null);
  assert.equal(await verifyGitHub(await mk(Object.assign({}, base, {ref: 'refs/heads/dev'})), {fetchFn, now}), null);
  assert.equal(await verifyGitHub(await mk(Object.assign({}, base, {exp: t - 600})), {fetchFn, now}), null);
});

test('un «no es cliente» se vuelve a revisar: si después pregunta por un tatuaje, Sofi le contesta', async () => {
  const W = await load(), c = {id: '9', stage: 'no_cliente'};
  const o = W.decideClient(c, {es_cliente: true, conversacion_nueva: true, respuesta: '¡Qué onda! ¿Qué te gustaría tatuarte?'}, {text: 'hola, quiero info de un tatuaje'});
  assert.equal(c.stage, 'recopilando'); assert.match(o.reply, /tatuarte/);
});

test('después de cotizar sigue guiando: explica el proceso, no repite precios y se calla si le toca a Payi', async () => {
  const W = await load(), c = {id: '10', stage: 'cotizado', price: 1500};
  let o = W.decideClient(c, {responder: true, respuesta: `${W.PROCESS}`}, {text: '¿cómo le hago para apartar?'}); assert.equal(o.reply, W.AGENDA_LINE);
  o = W.decideClient(c, {responder: true, respuesta: 'Son $1500 como te dijo Payi'}, {text: 'cuánto era?'}); assert.equal(o.reply, '');
  o = W.decideClient(c, {responder: false, respuesta: 'x'}, {text: 'sí, en el brazo izquierdo'}); assert.equal(o.reply, '');
  o = W.decideClient(Object.assign(c, {stage: 'agendado'}), {responder: true, respuesta: 'El diseño lo preparo un día antes de tu cita 🙌'}, {text: 'cuándo veo el diseño?'}); assert.match(o.reply, /un día antes/);
});

test('IA a prueba de fallas: usa los modelos que existen, espera el límite y saca el JSON aunque falle el modo JSON', async () => {
  const G = await import('../worker/groq.mjs'), calls = [];
  const res = (status, body, h = {}) => ({ok: status < 300, status, headers: {get: k => h[k] || null}, json: async () => body, text: async () => JSON.stringify(body)});
  let n = 0;
  const fetchFn = async (url, o) => {
    if (url.endsWith('/models')) return res(200, {data: [{id: 'openai/gpt-oss-120b'}, {id: 'whisper-large-v3'}, {id: 'qwen/qwen3-32b'}]});
    const b = JSON.parse(o.body); calls.push(b.model + (b.response_format ? ':json' : ':txt')); n++;
    if (n === 1) return res(429, {}, {'retry-after': '0'});
    if (n === 2) return res(400, {error: {message: 'json_validate_failed'}});
    return res(200, {choices: [{message: {content: 'Aquí va: {"gancho": "Koi"}'}}]});
  };
  const out = await G.groqJSON('k', 's', 'u', {fetchFn, maxWaitMs: 5000});
  assert.equal(out.gancho, 'Koi'); assert.ok(!calls.some(c => /llama-3.3|whisper/.test(c))); assert.ok(calls[calls.length - 1].endsWith(':txt'));
});

test('bodega: guarda un video de 10 MB en pedazos y lo sirve entero y por rangos', async () => {
  const W = (await import('../worker/exito.mjs')).default, store = new Map();
  const KV = {get: async (k, t) => { const v = store.get(k); if (v == null) return null; return t === 'json' ? JSON.parse(v) : t === 'arrayBuffer' ? v : v; }, put: async (k, v, o) => { if (o && o.expirationTtl) assert.ok(o.expirationTtl < 2147483647 && o.expirationTtl <= 365 * 86400, 'expirationTtl en segundos'); store.set(k, typeof v === 'string' ? v : v.slice(0)); }, delete: async k => store.delete(k), getWithMetadata: async () => ({})};
  const env = {KV, MEDIA_KEY: 'k'}, waits = [], ctx = {waitUntil: p => waits.push(p)};
  const data = new Uint8Array(10 * 1024 * 1024 + 123).map((_, i) => i % 251), C = 4 * 1024 * 1024, n = Math.ceil(data.length / C);
  for (let k = 0; k < n; k++) { const r = await W.fetch(new Request(`https://x.dev/media/vid1.mp4?part=${k}`, {method: 'PUT', headers: {'x-key': 'k'}, body: data.slice(k * C, (k + 1) * C)}), env, ctx); assert.equal(r.status, 200); }
  const done = await (await W.fetch(new Request('https://x.dev/media/vid1.mp4', {method: 'POST', headers: {'x-key': 'k', 'content-type': 'application/json'}, body: JSON.stringify({parts: n, size: data.length, type: 'video/mp4'})}), env, ctx)).json();
  const url = done.url.replace('https://x.dev', 'https://x.dev');
  const full = new Uint8Array(await (await W.fetch(new Request(url), env, ctx)).arrayBuffer()); assert.equal(full.length, data.length); assert.equal(full[C + 5], data[C + 5]); assert.equal(full[data.length - 1], data[data.length - 1]);
  const r = await W.fetch(new Request(url, {headers: {range: `bytes=${C - 10}-${C + 9}`}}), env, ctx); assert.equal(r.status, 206); const part = new Uint8Array(await r.arrayBuffer()); assert.equal(part.length, 20); assert.equal(part[0], data[C - 10]); assert.equal(part[19], data[C + 9]);
  assert.equal((await W.fetch(new Request('https://x.dev/m/vid1.mp4?s=mal'), env, ctx)).status, 401);
  await Promise.all(waits);
});

/* Equipo de video (Vira, Tago, Ciro, Stats) sin red: la IA se simula */
const crew = require('../server/crew.js');
test('Vira regresa ganchos genéricos, con «Payi» o sin invitación a agendar', async () => {
  const bad = await crew.vira(async () => ({calificacion: 9, problemas: [], arreglo: ''}), {item: {about: 'perrito'}, plan: {hook: '*Nadie* vio cómo quedó', lines: [], narration: 'Soy Payi, quedó chido'}, recent: []});
  assert.equal(bad.ok, false); assert.ok(bad.notes.some(n => /genérico/.test(n))); assert.ok(bad.notes.some(n => /Payi/.test(n)));
  const good = await crew.vira(async () => ({calificacion: 9, problemas: [], arreglo: ''}), {item: {about: 'perrito'}, plan: {hook: 'Su *salchicha* ya vive en su brazo', lines: [], narration: 'Si quieres el tuyo mándame mensaje'}, recent: []});
  assert.equal(good.ok, true); assert.equal(good.score, 9);
  const meh = await crew.vira(async () => ({calificacion: 6, problemas: ['lento'], arreglo: 'más directo'}), {item: {}, plan: {hook: 'Un koi para Mario', lines: [], narration: 'agenda por mensaje'}, recent: []});
  assert.equal(meh.ok, false);
});
test('Tago siempre incluye Orizaba/Veracruz, limpia acentos y no pasa de 18', async () => {
  const t = await crew.tago(async () => ({hashtags: ['#Tatuaje Japonés', 'koi', ...Array.from({length: 30}, (_, i) => '#tag' + i)]}), {plan: {hook: 'x', hashtags: []}, item: {about: 'koi'}});
  assert.ok(t.includes('#orizaba') && t.includes('#veracruz')); assert.ok(t.includes('#tatuajejapones')); assert.ok(t.length <= 18);
});
test('Ciro solo acepta formatos válidos; Stats calcula promedios reales', async () => {
  assert.equal((await crew.ciro(async () => ({formato: 'revelacion', porque: 'x'}), {item: {files: [], about: ''}, plan: {hook: '', narration: ''}})).tpl, 'revelacion');
  assert.equal(await crew.ciro(async () => ({formato: 'inventado'}), {item: {files: [], about: ''}, plan: {hook: '', narration: ''}}), null);
  const st = crew.stats({items: {a: {ig: {}, metrics: {views: 100}, plan: {tpl: 'etapas', hook: 'A', hashtags: ['#koi']}}, b: {ig: {}, metrics: {views: 300}, plan: {tpl: 'revelacion', hook: 'B', hashtags: ['#koi']}}}});
  assert.equal(st.avg, 200); assert.equal(st.best[0].gancho, 'B'); assert.equal(st.formats[0].k, 'revelacion'); assert.equal(st.tags[0].k, '#koi');
});

test('tono serio: un «hola» se contesta solo con «Hola, ¿qué tal?» y una sola vez', async () => {
  const W = await load();
  for (const t of ['hola', 'Qué onda', 'buenas tardes!', 'Holaaa 👋']) {
    const c = {id: 'g', stage: 'nuevo'}; const o = W.decideClient(c, {intencion: 'tatuaje', respuesta: '¡Qué onda! Cuéntame qué te gustaría, la zona y el tamaño 🔥'}, {text: t});
    assert.equal(o.reply, W.GREETING_LINE, t); assert.equal(c.stage, 'nuevo');
    assert.equal(W.decideClient(c, {intencion: 'saludo'}, {text: 'hola'}).reply, '');
  }
});

test('si quiere cotizar: «Primero cuéntame qué te gustaría tatuarte…», sin «qué onda»', async () => {
  const W = await load(), c = {id: 'q', stage: 'nuevo', greeted: true};
  const o = W.decideClient(c, {intencion: 'tatuaje', respuesta: ''}, {text: 'quiero cotizar un tatuaje'});
  assert.equal(o.reply, W.ASK_LINE); assert.ok(!/qu[eé] onda/i.test(o.reply)); assert.equal(c.stage, 'recopilando');
});

test('contesta lo que preguntan: el diseño (aunque la IA falle)', async () => {
  const W = await load();
  let c = {id: 'd1', stage: 'nuevo'}; let o = W.decideClient(c, {}, {text: '¿tú me puedes hacer el diseño?'}); assert.equal(o.reply, W.DESIGN_LINE);
  c = {id: 'd2', stage: 'nuevo'}; o = W.decideClient(c, {intencion: 'pregunta', respuesta: '¡Claro que sí! El diseño lo hago yo, lo preparo un día antes de tu cita y te lo mando en la noche 🔥'}, {text: 'me haces el diseño?'});
  assert.match(o.reply, /El diseño lo hago yo/); assert.ok(!/[!¡🔥]/u.test(o.reply)); // ahora conserva el «claro que sí» amable
});

test('quita el entusiasmo de más: nada de «qué bien la foto» ni «está muy padre tu idea»', async () => {
  const W = await load();
  assert.equal(W.tone('¡Qué bien la foto! ¿De qué tamaño lo quieres?'), '¿De qué tamaño lo quieres?');
  assert.equal(W.tone('¡Está muy padre tu idea! ¿En qué zona del cuerpo?'), '¿En qué zona del cuerpo?');
  assert.equal(W.tone('Va, ¿de qué tamaño?'), 'Va, ¿de qué tamaño?');
});

test('temas ajenos al tatuaje: no contesta; cuando vuelve al tatuaje, contesta otra vez', async () => {
  const W = await load(), c = {id: 'p', stage: 'cotizado', price: 1500};
  let o = W.decideClient(c, {intencion: 'otro', responder: false, respuesta: 'jaja sí'}, {text: 'oye y cómo sigue tu mamá?'}); assert.equal(o.reply, ''); assert.equal(c.stage, 'cotizado');
  o = W.decideClient(c, {intencion: 'pregunta', responder: true, respuesta: 'x'}, {text: '¿cómo aparto?'}); assert.equal(o.reply, W.AGENDA_LINE);
});

test('lo que no sabe con seguridad te lo pasa a ti', async () => {
  const W = await load(), c = {id: 'v', stage: 'nuevo'};
  const o = W.decideClient(c, {intencion: 'pregunta', duda_para_victor: '¿Haces cover-up de un tribal?', respuesta: 'Déjame revisarlo y te confirmo.'}, {text: '¿haces cover up de un tribal?'});
  assert.equal(o.reply, 'Déjame revisarlo y te confirmo.'); assert.ok(o.notify);
});

test('el texto del depósito desde $300 SOLO sale después de cotizar, cuando quiere agendar', async () => {
  const W = await load();
  let c = {id: 'a1', stage: 'nuevo'}; let o = W.decideClient(c, {intencion: 'pregunta', pregunta_agendar: true}, {text: '¿cómo se agenda?'});
  assert.equal(o.reply, W.AGENDA_LINE + '\n\n' + W.ASK_AFTER_AGENDA);
  c = {id: 'a6', stage: 'nuevo'}; o = W.decideClient(c, {intencion: 'tatuaje', pregunta_agendar: true}, {text: '¿cómo se cotiza?'}); assert.equal(o.reply, W.PROCESS_SHORT);
  c = {id: 'a0', stage: 'nuevo'}; o = W.decideClient(c, {intencion: 'tatuaje', pregunta_agendar: true, respuesta: W.AGENDA_LINE}, {text: 'quiero checar una cotización para un tatuaje'});
  assert.equal(o.reply, W.ASK_LINE);
  c = {id: 'a4', stage: 'por_cotizar'}; o = W.decideClient(c, {intencion: 'pregunta', pregunta_agendar: true}, {text: 'y cómo funciona para agendar?'}); assert.equal(o.reply, W.QUOTE_FIRST_LINE);
  c = {id: 'a5', stage: 'cotizado', price: 2000}; o = W.decideClient(c, {intencion: 'pregunta', quiere_agendar: true}, {text: 'va, me late, quiero agendar'}); assert.equal(o.reply, W.AGENDA_LINE);
  c = {id: 'a2', stage: 'cotizado', price: 2000}; o = W.decideClient(c, {}, {text: 'oye cómo le hago para apartar'}); assert.equal(o.reply, W.AGENDA_LINE);
  c = {id: 'a3', stage: 'cotizado', price: 2000}; o = W.decideClient(c, {pide_cuenta: true}, {text: 'pásame tu cuenta para apartar', deposit: 'BBVA 1'}); assert.match(o.reply, /BBVA/);
});

test('después del «Hola, ¿qué tal?», si dice que quiere cotizar, sí contesta (no se queda callado)', async () => {
  const W = await load(), c = {id: 's', stage: 'nuevo', msgs: []};
  W.decideClient(c, {intencion: 'saludo'}, {text: 'hola buenas tardes'}); c.msgs.push({f: 'b', t: W.GREETING_LINE});
  const o = W.decideClient(c, {intencion: 'tatuaje', conversacion_nueva: false}, {text: 'quisiera cotizar un tatuaje'});
  assert.equal(o.reply, W.ASK_LINE); assert.equal(c.stage, 'recopilando');
});

test('nunca promete «te paso la cotización» si falta un dato; con foto + zona + tamaño ya pasa a cotizar', async () => {
  const W = await load();
  let c = {id: 'f1', stage: 'recopilando', msgs: [], data: {zona: 'pantorrilla', refs: true}};
  let o = W.decideClient(c, {intencion: 'tatuaje', tamano: '18 cm', respuesta: 'Va, con eso ya tengo todo. En un momento te paso la cotización.'}, {text: 'de unos 18 cm'});
  assert.equal(c.stage, 'por_cotizar'); assert.equal(o.reply, W.QUOTE_LINE); assert.ok(o.notify);
  c = {id: 'f2', stage: 'recopilando', msgs: [], data: {idea: 'lunita', zona: 'dedo'}};
  o = W.decideClient(c, {intencion: 'tatuaje', tamano: '1 cm', respuesta: 'Va, con eso te cotizo. En un momento te paso el precio.'}, {text: 'una lunita de 1 cm'});
  assert.equal(c.stage, 'recopilando'); assert.match(o.reply, /foto de referencia/); c.msgs.push({f: 'b', t: o.reply});
  o = W.decideClient(c, {intencion: 'tatuaje'}, {text: 'nel, así sencilla'}); assert.equal(c.stage, 'por_cotizar');
});

test('si la IA se cae: no contesta con la lista de datos a cualquier pregunta', async () => {
  const W = await load(), run = (t, st = 'nuevo') => { const c = {id: 'o', stage: st, msgs: []}; return W.decideClient(c, W.offlineX(t), {text: t}); };
  assert.equal(run('hola').reply, W.GREETING_LINE);
  assert.equal(run('¿Haces tradicional japonés?').reply, W.STYLES_LINE); assert.equal(run('aceptas tarjeta?').reply, W.PAY_LINE);
  assert.equal(run('¿me puedes hacer el diseño?').reply, W.DESIGN_LINE);
  assert.equal(run('¿cómo se agenda?').reply, W.AGENDA_LINE + '\n\n' + W.ASK_AFTER_AGENDA); assert.equal(run('quiero cotizar').reply, W.ASK_LINE); assert.equal(run('¿cómo se agenda?', 'cotizado').reply, W.AGENDA_LINE);
  let o = run('puedo tomar alcohol un día antes?'); assert.equal(o.reply, ''); assert.ok(o.notify);
  assert.equal(run('quiero cotizar un tatuaje').reply, W.ASK_LINE);
  o = run('no me haces un descuentito?', 'cotizado'); assert.equal(o.reply, ''); assert.ok(o.notify);
});

test('descuentos o «cuánto era»: «Déjame revisarlo y te confirmo» y te avisa', async () => {
  const W = await load(), c = {id: 'd', stage: 'cotizado', price: 2500, msgs: []};
  const o = W.decideClient(c, {intencion: 'pregunta', duda_para_victor: 'Pide descuento', respuesta: ''}, {text: 'no me haces un descuentito?'});
  assert.equal(o.reply, W.REVISAR_LINE); assert.ok(o.notify);
});

test('lo que Víctor ya definió: diseño incluido, pagos, días, cambio de fecha y estilos sin especialidad', async () => {
  const W = await load();
  assert.ok(!W.unsafeReply(W.DAYS_LINE)); assert.ok(!W.unsafeReply('Los domingos no trabajo, de lunes a sábado sí, solo con cita.')); assert.ok(W.unsafeReply('Tengo espacio el sábado 12'));
  assert.ok(!W.unsafeReply(W.PAY_LINE)); assert.ok(!W.unsafeReply(W.DESIGN_LINE));
  const c = {id: 'w', stage: 'nuevo', msgs: []}; assert.equal(W.decideClient(c, W.offlineX('trabajas en domingo?'), {text: 'trabajas en domingo?'}).reply, W.DAYS_LINE);
  const sys = W.clientSystem({}); assert.match(sys, /diseño va incluido/); assert.match(sys, /NUNCA digas en qué estilos me especializo/); assert.match(sys, /un día de anticipación/);
});

test('sesiones, cover-ups, retoques de otros y láser', async () => {
  const W = await load(), run = t => W.decideClient({id: 'x', stage: 'nuevo', msgs: []}, W.offlineX(t), {text: t}).reply;
  assert.equal(run('Haces cover up? quiero tapar un tribal'), W.COVER_LINE);
  assert.equal(run('cuántas sesiones serían para una espalda completa?'), W.SESSIONS_LINE);
  assert.equal(run('me retocas un tatuaje que me hizo otro tatuador?'), W.NO_RETOUCH_LINE);
  assert.equal(run('Haces eliminación con láser?'), W.NO_LASER_LINE);
  for (const l of [W.COVER_LINE, W.SESSIONS_LINE, W.NO_RETOUCH_LINE, W.NO_LASER_LINE]) assert.ok(!W.unsafeReply(l) && W.tone(l) === l, l);
});

test('flujo completo: hola → datos → cotizas → quiere agendar → texto $300 → cuenta → comprobante → confirmas → elige día → calendario', async () => {
  const W = await load(), c = {id: 'flow', stage: 'nuevo', msgs: [], user: 'cliente1'}, say = (x, t, o = {}) => { const r = W.decideClient(c, x, Object.assign({text: t, deposit: 'BBVA 0123'}, o)); if (r.reply) c.msgs.push({f: 'b', t: r.reply}); return r; };
  assert.equal(say({intencion: 'saludo'}, 'hola').reply, W.GREETING_LINE);
  assert.equal(say({intencion: 'tatuaje'}, 'quiero hacerme un tatuaje').reply, W.ASK_LINE);
  let o = say({intencion: 'tatuaje', idea: 'koi', zona: 'antebrazo', tamano: '15 cm'}, 'un koi en el antebrazo de 15 cm', {image: true});
  assert.equal(o.reply, W.QUOTE_LINE); assert.equal(c.stage, 'por_cotizar');
  W.applyEcho(c, {precio: 2500}); assert.equal(c.stage, 'cotizado');
  assert.equal(say({intencion: 'pregunta', lo_pensara: true}, 'va, lo voy a pensar').reply, W.THINK_LINE);
  assert.equal(say({intencion: 'tatuaje', quiere_agendar: true}, 'ok sí quiero, qué día puedo agendar?').reply, W.AGENDA_LINE);
  o = say({intencion: 'tatuaje', quiere_agendar: true}, 'sí, claro quiero agendar'); assert.match(o.reply, /BBVA/); assert.equal(c.stage, 'espera_deposito');
  o = say({intencion: 'tatuaje'}, '[mandó una foto]', {image: true}); assert.equal(o.reply, W.DEPOSIT_DONE_LINE); assert.equal(c.stage, 'por_confirmar'); assert.ok(o.notify);
  W.applyEcho(c, {confirma_deposito: true, anticipo: 300, fechas: ['2026-12-10', '2026-12-12']}); assert.equal(c.stage, 'agendando');
  o = say({intencion: 'tatuaje', fecha_elegida: '2026-12-12', hora_elegida: '12:00'}, 'el sábado a las 12 me queda');
  assert.ok(o.calendar); assert.equal(o.reply, W.BOOKED_LINE); assert.equal(c.date.date, '2026-12-12');
  const ev = W.eventBody(c); assert.match(ev.description, /@cliente1/); assert.match(ev.description, /Depositó: \$300/); assert.match(ev.description, /Resta: \$2200/);
});

test('pregunta que le toca a Víctor al inicio: «Déjame revisarlo», no la lista de datos', async () => {
  const W = await load(), c = {id: 'r', stage: 'nuevo', msgs: []};
  const o = W.decideClient(c, {intencion: 'pregunta', responder: false, duda_para_victor: 'Retoque de un tatuaje que le hice', respuesta: ''}, {text: 'el tatuaje que me hiciste ya se ve deslavado, lo retocas?'});
  assert.equal(o.reply, W.REVISAR_LINE); assert.ok(o.notify);
});

test('ronda 4: «cómo aparto» tras cotizar → tu texto (no la cuenta); preguntas de cómo agendar antes de cotizar → solo datos; bot; audios', async () => {
  const W = await load();
  let c = {id: 'p1', stage: 'cotizado', price: 2500, msgs: []};
  let o = W.decideClient(c, {intencion: 'pregunta', pide_cuenta: true}, {text: '¿cómo le hago para apartar?', deposit: 'BBVA 1'}); assert.equal(o.reply, W.AGENDA_LINE);
  o = W.decideClient(c, {intencion: 'tatuaje', pide_cuenta: true}, {text: 'pásame los datos de la cuenta', deposit: 'BBVA 1'}); assert.match(o.reply, /BBVA/);
  c = {id: 'p2', stage: 'nuevo', msgs: []}; o = W.decideClient(c, {intencion: 'pregunta', quiere_agendar: true, pregunta_agendar: true}, {text: '¿cómo se cotiza y cómo se agenda?'}); assert.equal(o.reply, W.PROCESS_SHORT);
  c = {id: 'p3', stage: 'nuevo', msgs: []}; o = W.decideClient(c, {intencion: 'pregunta', respuesta: 'Soy un asistente, Víctor revisa todo'}, {text: '¿eres un bot?'}); assert.equal(o.reply, W.BOT_LINE);
  c = {id: 'p4', stage: 'nuevo', msgs: []}; o = W.decideClient(c, {intencion: 'tatuaje'}, {text: '[mandó un audio]', audio: true}); assert.equal(o.reply, ''); assert.ok(o.notify);
});

test('«¿tienes fechas?» NO manda el depósito ni la cuenta ni «primero agenda»: contesta amable', async () => {
  const W = await load();
  const bad = r => /dep[oó]sit|transfer|\$300|cuenta|clabe|primero (tienes|debes)/i.test(r);
  // antes de cotizar (aunque la IA se equivoque y marque quiere_agendar)
  let c = {id: 'f1', stage: 'nuevo', msgs: []}; let o = W.decideClient(c, {intencion: 'pregunta', quiere_agendar: true}, {text: '¿qué días tienes?'});
  assert.ok(o.reply.startsWith(W.AVAIL_PRE_LINE)); assert.ok(!bad(o.reply)); assert.ok(!o.reply.includes(W.AGENDA_LINE));
  // saludo + fechas no se queda en saludo
  c = {id: 'f2', stage: 'nuevo', msgs: []}; o = W.decideClient(c, {intencion: 'saludo'}, {text: 'hola, ¿tienes fechas disponibles?'});
  assert.ok(o.reply.startsWith(W.AVAIL_PRE_LINE)); assert.ok(!bad(o.reply));
  // ya con idea: pide solo lo que falta
  c = {id: 'f3', stage: 'recopilando', msgs: [], data: {idea: 'un dragón'}}; o = W.decideClient(c, {intencion: 'pregunta', pregunta_fechas: true}, {text: 'tienes espacio este mes?'});
  assert.match(o.reply, /zona/); assert.ok(!bad(o.reply));
  // después de cotizar, aunque ya se le haya mandado el texto antes: ni cuenta ni presión, y te avisa a ti
  c = {id: 'f4', stage: 'cotizado', price: 2500, agendaSent: true, msgs: []};
  o = W.decideClient(c, {intencion: 'pregunta', quiere_agendar: true}, {text: 'y qué fechas tienes?', deposit: 'BBVA 1'});
  assert.equal(o.reply, W.AVAIL_POST_LINE); assert.ok(!/BBVA/.test(o.reply)); assert.ok(!bad(o.reply)); assert.ok(o.notify); assert.equal(c.stage, 'cotizado');
  // sin IA también se entiende
  assert.equal(W.offlineX('¿tienes fechas?').pregunta_fechas, true);
  // pero «quiero agendar» sigue funcionando igual
  c = {id: 'f5', stage: 'cotizado', price: 2500, msgs: []}; o = W.decideClient(c, {intencion: 'pregunta', quiere_agendar: true}, {text: 'quiero agendar, qué días tienes?'}); assert.equal(o.reply, W.AGENDA_LINE);
  c = {id: 'f6', stage: 'cotizado', price: 2500, agendaSent: true, msgs: []}; o = W.decideClient(c, {intencion: 'pregunta', quiere_agendar: true}, {text: 'sí, quiero agendar', deposit: 'BBVA 1'}); assert.match(o.reply, /BBVA/);
});

test('el tono ya no borra el «claro» ni el «con gusto», pero sigue sin exclamaciones, emojis ni elogios exagerados', async () => {
  const W = await load();
  assert.equal(W.tone('¡Claro! Con gusto te ayudo. ¿De qué tamaño lo quieres?'), 'Claro. Con gusto te ayudo. ¿De qué tamaño lo quieres?');
  assert.equal(W.tone('¡Qué bien la foto! ¿De qué tamaño lo quieres?'), '¿De qué tamaño lo quieres?');
});

test('respuestas, reacciones y menciones a tus historias: Sofi no contesta', async () => {
  const W = await load();
  assert.equal(W.isStoryMsg({text: 'jaja qué chido', reply_to: {story: {id: '1', url: 'x'}}}), true);
  assert.equal(W.isStoryMsg({text: '🔥', reply_to: {story: {id: '1'}}}), true);
  assert.equal(W.isStoryMsg({attachments: [{type: 'story_mention'}]}), true);
  assert.equal(W.isStoryMsg({text: 'hola, quiero cotizar', reply_to: {mid: 'm1'}}), false); // responder a un mensaje normal sí se contesta
  assert.equal(W.isStoryMsg({text: 'hola'}), false);
});

test('widget «Mis pendientes»: dice quién espera algo de Víctor y no abre sin permiso', async () => {
  const E = await load(), now = Date.now(), c = (stage, f, over = {}) => ({id: 1, stage, user: 'cli_' + stage, unread: f === 'c', msgs: [{f, t: 'texto privado', at: now - 1000}], ...over});
  const r = E.clientesPendientes({at: 5, c_1: c('por_cotizar', 'b', {unread: true}), c_2: c('manual', 'c'), c_3: c('cotizado', 'p'), c_4: c('no_cliente', 'c'), c_5: c('recopilando', 'b', {unread: true}), c_6: c('manual', 'c', {msgs: [{f: 'c', at: now - 20 * 864e5}]}), c_7: c('por_confirmar', 'c')}, now);
  assert.deepEqual(r.items.map(x => x.u + ' ' + x.q).sort(), ['@cli_manual Sin contestar', '@cli_por_cotizar Cotizar', '@cli_por_confirmar Confirmar depósito'].sort());
  assert.ok(!JSON.stringify(r).includes('privado'));
  const W = E.default, call = (h, env) => W.fetch(new Request('https://x.dev/widget/clientes', {headers: h}), env, {});
  assert.equal((await call({}, {})).status, 401);
  assert.equal((await call({authorization: 'Bearer ' + 'a'.repeat(64)}, {})).status, 503);
});
test('widgets «Cabina Nahual» y «Mi vida»: sin una llave tuya no enseñan nada', async () => {
  const W = (await load()).default, KEY = {authorization: 'Bearer ' + 'a'.repeat(64)}, sa = {private_key: 'x', client_email: 'x', project_id: 'p'}, pide = (p, h, env, method = 'GET') => W.fetch(new Request('https://x.dev/widget/' + p, {headers: h, method}), env, {}), real = globalThis.fetch;
  for (const p of ['nahual', 'vida']) { assert.equal((await pide(p, {}, {})).status, 401); assert.equal((await pide(p, KEY, {}, 'POST')).status, 401); assert.equal((await pide(p, KEY, {})).status, 503); }
  const crypto = require('node:crypto'), {encode} = await import('../worker/fbauth.mjs'), {privateKey} = crypto.generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}, publicKeyEncoding: {type: 'spki', format: 'pem'}}), sha = s => crypto.createHash('sha256').update(s).digest('hex'), docs = {'exito/config': {uid: 'u1', email: 'Yo@x.mx'}, 'users/u1/data/nahual_cfg': {at: 1}};
  globalThis.fetch = async u => { u = String(u); if (u.includes('oauth2')) return new Response(JSON.stringify({access_token: 't', expires_in: 3600})); const d = docs[decodeURIComponent(new URL(u).pathname.split('/documents/')[1] || '')]; return d ? new Response(JSON.stringify({fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, encode(v)]))})) : new Response('{}', {status: 404}); };
  try {
    const env = who => ({FB_SA: JSON.stringify(Object.assign({}, sa, {private_key: privateKey})), NOVA: {fetch: async u => new Response(JSON.stringify(u.endsWith('/quien') ? who : {read: true, tareas: 3}))}});
    for (const p of ['nahual', 'vida']) { for (const w of [{linked: false, read: false}, {read: true, mail: sha('otro@x.mx')}, {read: true, mail: ''}]) assert.deepEqual(await (await pide(p, KEY, env(w))).json(), {read: false}); const r = await pide(p, KEY, env({read: true, mail: sha('yo@x.mx')})); assert.equal(r.status, 200); assert.equal((await r.json()).read, true); }
  } finally { globalThis.fetch = real; }
});

test('Google: página de inicio y de privacidad de Nova agents', async () => {
  const W = (await load()).default, ve = async p => { const r = await W.fetch(new Request('https://x.dev' + p), {}, {}); return [r.status, await r.text()]; };
  const [a, inicio] = await ve('/nova-agents'), [b, priv] = await ve('/nova-agents/privacidad'), [c, ig] = await ve('/privacidad');
  assert.deepEqual([a, b, c], [200, 200, 200]); assert.match(inicio, /href="\/nova-agents\/privacidad"/); assert.match(priv, /drive\.file/); assert.match(ig, /Victor Tattoo Bot/);
  assert.ok(!/@gmail|github\.io/.test(inicio + priv));
});

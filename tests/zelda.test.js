/* «Tareas y Pendientes»: reglas de cada agente y una vuelta completa del servidor con todo simulado (sin red, datos inventados) */
const test = require('node:test'), assert = require('node:assert'), crypto = require('node:crypto');
const load = () => import('../worker/zelda.mjs');
const H = 36e5, DAY = 864e5, NOW = Date.parse('2027-01-13T21:05:00Z'); // miércoles 13 de enero, 3:05 p. m. en México

test('hora de México, ida y vuelta', async () => {
  const Z = await load(); assert.deepEqual(Z.local(NOW), {day: '2027-01-13', h: 15, m: 5, min: 905}); assert.equal(Z.localMs('2027-01-13', '15:05'), NOW); assert.equal(Z.addDays('2026-12-31', 1), '2027-01-01');
});
test('los códigos de verificación nunca pasan, los mensajes normales sí', async () => {
  const Z = await load(); for (const t of ['Tu código es 482913', 'Your verification code: 123-456', 'Token 8841 para tu compra', 'NIP 4455']) assert.ok(Z.isOTP(t), t);
  for (const t of ['Quiero pintar algo de 1500', 'Hola, ¿cuánto por 15 cm?', 'Opino que 2027 pinta bien', 'nos vemos a las 4', 'código postal 94300']) assert.ok(!Z.isOTP(t), t);
  assert.ok(!/\d{4}/.test(Z.mask('CLABE 0121 8000 1234 5678 90 y tel 272 123 4567')));
});
test('Sofía entiende cargos, depósitos y rechazos, y no confunde publicidad', async () => {
  const Z = await load();
  assert.deepEqual(Z.parseMoney('Compra por $1,250.50 en OXXO Centro con tu tarjeta'), {kind: 'cargo', amt: 1250.5, who: 'OXXO Centro'});
  assert.equal(Z.parseMoney('Recibiste una transferencia de $300.00').kind, 'abono'); assert.equal(Z.parseMoney('Tu compra de $899.00 fue rechazada').kind, 'rechazo');
  for (const t of ['Gana hasta $5,000 con tu préstamo', 'Aprovecha: $500 de descuento en tu pago', 'Hola, ¿cómo estás?']) assert.equal(Z.parseMoney(t), null, t);
});
test('el mismo movimiento por correo y por notificación cuenta una vez; dos compras iguales cuentan dos', async () => {
  const Z = await load(), m = (at, src) => ({kind: 'cargo', amt: 700, at, src, who: '', bank: 'Banco'});
  assert.equal(Z.mergeMoney([m(NOW, 'gmail'), m(NOW + 60e3, 'phone')]).length, 1); assert.equal(Z.mergeMoney([m(NOW, 'phone'), m(NOW + 60e3, 'phone')]).length, 2);
});
test('pagos: avisa antes, el día y después, también a fin de mes corto y al cambiar de año', async () => {
  const Z = await load(), f = (day, now, at = 0) => Z.sofia({money: [], pays: [{id: 'p1', name: 'Renta', day, amt: 100, at}], dm: {}}, Z.DEFAULTS, now);
  assert.match(f(13, NOW)[0].n, /Vence hoy/); assert.ok(f(13, NOW)[0].now); assert.match(f(15, NOW)[0].n, /2 días/); assert.match(f(10, NOW)[0].n, /Venció hace 3 días/); assert.equal(f(20, NOW).length, 0);
  assert.match(f(31, Date.parse('2027-02-28T18:00:00Z'))[0].n, /Vence hoy/); assert.equal(f(1, Date.parse('2026-12-31T18:00:00Z'))[0].id, 'pay_p1_2027_01'.replace('2027_01', '202701'));
  assert.equal(f(10, NOW, NOW).length, 0, 'un pago recién agregado no nace atrasado');
});
test('Pedro: diseño un día antes, cita en 2 h, choques y horas raras', async () => {
  const Z = await load(), e = (id, title, start, h = 2, x = {}) => Object.assign({id, title, start, end: start + h * H, tattoo: true, cal: 'Tatuajes'}, x), man = Z.localMs('2027-01-14', '16:00');
  const r = Z.pedro([e('a', 'Cita con Ana', NOW + H), e('b', 'Cita con Beto', man), e('c', 'Cita con Caro', man + H), e('d', 'Cita con Dan', Z.localMs('2027-01-16', '23:30'))], NOW), t = r.map(x => x.t).join('|');
  assert.match(t, /Mandar diseño y ubicación: Cita con Beto/); assert.match(t, /Se enciman: Cita con Beto y Cita con Caro/); assert.match(t, /Revisa la hora de Cita con Dan/); assert.ok(r.find(x => /Ana/.test(x.t)).now);
  assert.equal(Z.mergeEvents([e('x@google.com', 'Uno', NOW)], [e('x', 'Uno (copia)', NOW)]).length, 1);
});
test('Juan: quién espera, un pendiente por plática, y si ya contestaste desaparece', async () => {
  const Z = await load(), dm = {c_1: {id: '1', user: 'ana', stage: 'por_cotizar', data: {idea: 'koi'}, msgs: [{f: 'c', t: 'hola', at: NOW - H}], unread: true}, c_2: {id: '2', user: 'beto', stage: 'cotizado', msgs: [{f: 'p', t: 'va', at: NOW - H}], unread: false}, c_3: {id: '3', user: 'spam', stage: 'no_cliente', msgs: [{f: 'c', t: 'x', at: NOW}], unread: true}};
  const notis = [1, 2, 3].map(i => ({cat: 'msg', app: 'WhatsApp', who: 'Mamá', text: 'msg ' + i, at: NOW - i * 60e3})), r = Z.juan({dm, mails: [], tri: {}, notis}, NOW);
  assert.deepEqual(r.map(x => x.t).sort(), ['Cotizar a @ana', 'Mamá te escribió por WhatsApp']); assert.equal(r.find(x => x.k === 'wa').n, 'msg 1');
});
test('Bere quita repetidos y vencidos, y confiesa lo que no se pudo leer', async () => {
  const Z = await load(), i = (id, t, p, x = {}) => Object.assign({id, t, p, a: 'pedro', at: NOW}, x);
  const r = Z.bere([i('a', 'Pagar luz', 50), i('b', 'pagar  LUZ', 60), i('c', 'Ya pasó', 90, {exp: NOW - 1}), {id: 'd'}], {gmail: {on: true, at: NOW - 5 * H}, ig: {on: true, at: NOW}, phone: {on: false}, cal: {on: true, at: NOW, err: true}}, {}, NOW);
  assert.deepEqual(r.items.map(x => x.id), ['b']); assert.deepEqual(r.falla.sort(), ['cal', 'gmail']); assert.equal(r.checks[0].ok, false);
  assert.match(Z.plantilla([], 0, r.falla, NOW), /En lo que sí pude revisar.*no pude leer/s);
});
test('Zelda: la IA no puede inventar cifras y el dinero no se le manda', async () => {
  const Z = await load(), top = [{t: 'Pago de $987', n: '', money: true, k: 'mov'}, {t: 'Cotizar a @ana', n: ''}]; let seen = '';
  const good = await Z.escribe({GROQ_KEY: 'x'}, top, 2, [], NOW, async (k, s, u) => { seen = u; return {texto: 'Empieza por el movimiento de dinero y luego cotízale a Ana, que lleva rato esperando.'}; }); assert.match(good, /cotízale/); assert.ok(!/987/.test(seen));
  assert.match(await Z.escribe({GROQ_KEY: 'x'}, top, 2, [], NOW, async () => ({texto: 'Tienes 14 pagos vencidos por 5000 pesos, corre a pagarlos.'})), /Empieza por lo primero de la lista/);
  assert.match(await Z.escribe({GROQ_KEY: 'x'}, top, 2, ['gmail'], NOW, async () => { throw new Error('caída'); }), /no pude leer/);
});
test('horario de avisos: a su hora, con margen, sin repetir', async () => {
  const Z = await load(), c = Z.cleanCfg({}); assert.equal(Z.dueSlot(c, {}, NOW), '2027-01-13 15:00'); assert.equal(Z.dueSlot(c, {'2027-01-13 15:00': 1}, NOW), null); assert.equal(Z.dueSlot(c, {}, Date.parse('2027-01-13T12:00:00Z')), null);
});

/* ───────── servidor completo simulado ───────── */
async function mundo({groq = true, push = true} = {}) {
  const Z = await load(), {encode, decode} = await import('../worker/fbauth.mjs'), store = new Map(), kv = new Map(), pushes = [], ia = [], U = 'users/u1/data/';
  const {privateKey} = crypto.generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}, publicKeyEncoding: {type: 'spki', format: 'pem'}});
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16), sub = {endpoint: 'https://fcm.googleapis.com/fcm/send/prueba', keys: {p256dh: ua.getPublicKey('base64url'), auth: auth.toString('base64url')}};
  if (push) kv.set('push:nova', JSON.stringify([sub]));
  const env = {FB_SA: JSON.stringify({private_key: privateKey, client_email: 'prueba@x', project_id: 'p'}), GROQ_KEY: groq ? 'g' : '', KV: {get: async (k, t) => { const v = kv.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => void kv.set(k, v), delete: async k => void kv.delete(k)},
    NOVA: {fetch: async () => new Response(JSON.stringify({read: true, hoy: '2027-01-13', rec: [{t: 'Comprar tinta', f: '2027-01-13T18:00'}], proy: [], hab: [], habFaltan: 0, bandeja: 1}))}};
  const open = buf => { const salt = buf.subarray(0, 16), n = buf[20], pub = buf.subarray(21, 21 + n), ct = buf.subarray(21 + n), hk = (s, k, i, l) => Buffer.from(crypto.hkdfSync('sha256', k, s, i, l)), ikm = hk(auth, ua.computeSecret(pub), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), pub]), 32), d = crypto.createDecipheriv('aes-128-gcm', hk(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hk(salt, ikm, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(ct.subarray(-16)); const p = Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]); return JSON.parse(p.subarray(0, p.lastIndexOf(2)).toString()); };
  let calOk = true; const real = globalThis.fetch;
  globalThis.fetch = async (u, o = {}) => { u = String(u);
    if (u.includes('oauth2.googleapis.com')) return new Response(JSON.stringify({access_token: 't', expires_in: 3600}));
    if (u.includes('firestore.googleapis.com')) { const x = new URL(u), p = decodeURIComponent(x.pathname.split('/documents/')[1]); if (o.method !== 'PATCH') return store.has(p) ? new Response(JSON.stringify({fields: Object.fromEntries(Object.entries(store.get(p)).map(([k, v]) => [k, encode(v)]))})) : new Response('{}', {status: 404});
      const f = JSON.parse(o.body).fields, d = Object.assign({}, store.get(p)); for (const k of x.searchParams.getAll('updateMask.fieldPaths')) { assert.match(k, /^[A-Za-z_]\w*$/, 'nombre de campo'); if (k in f) d[k] = decode(f[k]); else delete d[k]; } store.set(p, d); return new Response('{}'); }
    if (u.includes('/calendar/v3/')) return calOk ? new Response(JSON.stringify({items: [{id: 'e1', summary: 'Cita con Ana', start: {dateTime: '2027-01-13T16:00:00-06:00'}, end: {dateTime: '2027-01-13T19:00:00-06:00'}, htmlLink: 'https://www.google.com/calendar/event?eid=1'}]})) : new Response('{}', {status: 500});
    if (u.includes('groq.com')) { if (u.endsWith('/models')) return new Response(JSON.stringify({data: [{id: 'llama-3.3-70b-versatile'}]})); ia.push(o.body); return new Response(JSON.stringify({choices: [{message: {content: JSON.stringify({texto: 'Empieza por la cita con Ana, que ya casi llega.', items: [{n: 1, tipo: 'contestar', que: 'Quiere saber del mural'}]})}}]})); }
    if (u.includes('fcm.googleapis.com')) { pushes.push(open(Buffer.from(o.body))); return new Response('', {status: 201}); }
    if (u.includes('open-meteo.com')) return new Response(JSON.stringify({current: {temperature_2m: 21.4, weather_code: 0}, daily: {time: ['2027-01-13', '2027-01-14'], weather_code: [0, 61], temperature_2m_max: [23.6, 19], precipitation_probability_max: [5, 80]}}));
    throw new Error('red no simulada: ' + u); };
  store.set('exito/config', {uid: 'u1', igToken: 'x', calendarId: 'c1'});
  const deps = {config: async () => store.get('exito/config'), cors: () => ({}), gToken: async () => 't', verify: async t => t === 'yo' ? {uid: 'u1'} : t === 'otro' ? {uid: 'u2'} : null};
  const api = async (op, body, tok = 'yo') => { const r = await Z.personalRoute(new Request('https://x/personal/' + op, body === undefined ? {headers: {authorization: 'Bearer ' + tok}} : {method: 'POST', headers: {authorization: 'Bearer ' + tok}, body: JSON.stringify(body)}), env, {}, '/personal/' + op, deps); return {s: r.status, j: await r.json()}; };
  return {Z, store, kv, pushes, ia, env, deps, api, U, cal: v => { calOk = v; }, fin: () => { globalThis.fetch = real; }};
}
const reloj = (t, at) => t.mock.timers.enable({apis: ['Date'], now: at});

test('vuelta completa: avisa lo urgente una vez, manda el resumen una vez y respeta Hecho', async t => {
  reloj(t, NOW); const m = await mundo(); try {
    assert.equal(await m.Z.vuelta(m.env, m.deps), null, 'sin abrir la sala no hace nada'); const s = await m.api('start', {}); assert.equal(s.s, 200); assert.equal(m.pushes.length, 0, 'al abrir no avisa');
    m.store.set(m.U + 'exito_dm', {c_1: {id: '1', user: 'ana', stage: 'por_confirmar', msgs: [{f: 'c', t: 'ya deposité', at: NOW - H}], unread: true, updatedAt: NOW - H}});
    await m.Z.vuelta(m.env, m.deps); assert.equal(m.pushes.length, 2); assert.match(m.pushes[0].title, /Cita con Ana, 4:00 p/); assert.match(m.pushes[1].title, /Buenas tardes, /); assert.match(m.pushes[1].body, /^Está despejado y hay 21° en Orizaba\. Tienes una cita de tatuaje a las 4:00 p\. m\.: Cita con Ana\.\n\n[\s\S]*Todavía te falta:\n• .*depósito de @ana/); assert.match(m.pushes[1].url, /#\/zelda$/);
    await m.Z.vuelta(m.env, m.deps); assert.equal(m.pushes.length, 2, 'no repite');
    const id = (await m.api('state')).j.day.items.find(i => i.k === 'ig').id; await m.api('act', {id, s: 'done'}); assert.equal((await m.api('state')).j.day.items.find(i => i.id === id).st, 'done');
    await m.api('act', {id, s: 'snooze', u: NOW + H}); assert.equal((await m.api('state')).j.day.items.find(i => i.id === id).st, 'snooze');
    const c = {id: 'mov_cargo_1', a: 'sofia', k: 'mov', t: '¿Reconoces este cargo de $500 en Tienda?', n: 'Banco, hoy', p: 80}, no = m.Z.noFui(c, {mov_cargo_1: {s: 'no'}}); assert.equal(no.t, 'Reporta a tu banco el cargo de $500 en Tienda'); assert.ok(no.p > 90 && m.Z.isOpen(c, {mov_cargo_1: {s: 'no'}}, NOW), '«No fui yo» no lo cierra: lo pone hasta arriba'); assert.equal(m.Z.noFui(c, {mov_cargo_1: {s: 'open'}}).t, c.t, 'se puede deshacer'); assert.equal((await m.api('act', {id, s: 'no'})).s, 200);
  } finally { m.fin(); }
});
test('un día completo: no se calla entre resúmenes, lo pospuesto regresa a su hora y respeta «No molestar»', async t => {
  const T = h => Date.parse('2027-01-14T' + h + ':00-06:00'); reloj(t, T('07:00')); const m = await mundo({groq: false}), log = []; try {
    await m.api('start', {}); m.store.set('exito/config', {uid: 'u1'}); const In = m.U + 'personal_in', f = (id, x, due = 0) => ({[id]: {id, t: x, due, at: T('07:00')}});
    m.store.set(In, Object.assign({}, m.store.get(In), f('mio_a', 'Comprar guantes'), f('mio_b', 'Llamar al banco', T('17:30')), f('mio_c', 'Sacar la basura', T('22:45')), f('mio_d', 'Limpiar máquinas')));
    const corre = async (a, b) => { for (let x = a; x <= b; x += 6e5) { t.mock.timers.setTime(x); const n = m.pushes.length; await m.Z.vuelta(m.env, m.deps); for (const p of m.pushes.slice(n)) log.push(new Date(x - 6 * H).toISOString().slice(11, 16) + ' ' + p.title); } };
    await corre(T('07:00'), T('11:40')); await m.api('act', {id: 'mio_d', s: 'snooze', u: T('12:40')}); await corre(T('11:50'), T('12:50'));
    assert.deepEqual(log.map(x => x.slice(0, 5)), ['09:00', '11:00', '12:40']); assert.equal(log[2], '12:40 ⏰ Limpiar máquinas');
    await m.api('act', {id: 'mio_d', s: 'done'}); await corre(T('13:00'), T('23:50')); assert.ok(log.includes('17:30 📌 Llamar al banco')); assert.ok(!log.some(x => x > '22:30'), 'de noche no suena');
    await corre(T('23:50') + 6e5, T('08:10') + DAY); assert.deepEqual(log.slice(-1), ['08:00 📌 Sacar la basura']); assert.ok(log.filter(x => /Limpiar/.test(x)).length <= 2, 'lo hecho ya no suena');
    const h = log.slice(0, -1).map(x => +x.slice(0, 2) * 60 + +x.slice(3, 5)); assert.ok(h.every((x, i) => !i || x - h[i - 1] <= 180), 'nunca más de 3 h en silencio durante el día: ' + log.join(' | '));
  } finally { m.fin(); }
});
test('con la IA saturada y correos nuevos el resumen sale igual (50 conexiones por vuelta)', async t => {
  const nueve = Date.parse('2027-01-14T09:00:00-06:00'); reloj(t, nueve - H); const m = await mundo(), base = globalThis.fetch; try {
    await m.api('start', {}); const In = m.U + 'personal_in', mails = Array.from({length: 12}, (_, i) => ({id: 'abcdef1234' + (10 + i), at: nueve - 2 * H + i, from: 'P' + i, dom: 'x.com', subject: 'Pregunta', snip: 'hola'}));
    m.store.set(In, Object.assign({}, m.store.get(In), {beat_gmail: nueve - 6e4, gmail: JSON.stringify({items: mails}), mio_a: {id: 'mio_a', t: 'Comprar guantes', due: 0, at: nueve - H}})); let n = 0;
    globalThis.fetch = async (u, o) => { if (++n > 50) throw new Error('Too many subrequests'); if (String(u).endsWith('/models')) return new Response(JSON.stringify({data: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'qwen/qwen3-32b', 'llama-3.1-8b-instant'].map(id => ({id}))})); if (String(u).includes('groq.com')) throw new Error('caída'); return base(u, o); };
    t.mock.timers.setTime(nueve); const d = await m.Z.vuelta(m.env, m.deps); assert.match(m.pushes.at(-1).title, /Buenos días/); assert.ok(d.sent['2027-01-14 09:00']); assert.ok(n <= 35, n + ' conexiones');
  } finally { globalThis.fetch = base; m.fin(); }
});
test('recordar entre resúmenes se puede apagar y si el celular no lo recibe no cuenta como dicho', async t => {
  const Z = await load(), it = [{id: 'mio_x', k: 'mio', t: 'X'}], a = Date.parse('2027-01-14T11:30:00-06:00'), z = {ultimo: a - 3 * H, rep: {}, sent: {}};
  assert.equal(Z.cleanCfg({}).cada, 2); assert.equal(Z.cleanCfg({cada: 0}).cada, 0); assert.equal(Z.cleanCfg({cada: 9}).cada, 2);
  assert.ok(Z.tocaRepaso(Z.cleanCfg({}), it, z, a)); assert.equal(Z.tocaRepaso(Z.cleanCfg({cada: 0}), it, z, a), null); assert.equal(Z.tocaRepaso(Z.cleanCfg({}), it, Object.assign({}, z, {ultimo: a - H}), a), null);
  assert.equal(Z.tocaRepaso(Z.cleanCfg({}), [Object.assign({due: a + H}, it[0])], z, a), null, 'lo que suena a su hora no se adelanta');
  reloj(t, a); const m = await mundo({push: false}); try { await m.api('start', {}); await m.api('add', {text: 'Comprar guantes'}); t.mock.timers.setTime(a + 3 * H - 6e5 * 3); const d = await m.Z.vuelta(m.env, m.deps); assert.deepEqual(d.rep, {}); assert.equal(d.ultimo, 0); } finally { m.fin(); }
});
test('el saludo no se queda viejo cuando cambian los pendientes', async t => {
  reloj(t, Date.parse('2027-01-13T13:00:00Z')); const m = await mundo({groq: false}); try {
    await m.api('start', {}); assert.equal((await m.api('state')).j.day.digest.n, 1); await m.api('add', {text: 'Comprar guantes'}); const d = (await m.api('state')).j.day; assert.equal(d.digest.n, d.items.filter(i => i.st === 'open').length); assert.match(d.digest.text, /Empieza por lo primero/);
  } finally { m.fin(); }
});
test('si el celular no recibe el aviso, lo vuelve a intentar y lo dice', async t => {
  reloj(t, NOW); const m = await mundo({push: false}); try { await m.api('start', {}); const d = await m.Z.vuelta(m.env, m.deps); assert.equal(d.push.ok, false); assert.ok(d.checks.some(c => !c.ok && /avisos/.test(c.t))); assert.ok(!Object.keys(d.sent).length); } finally { m.fin(); }
});
test('si una fuente se cae, sigue con las demás y lo confiesa', async t => {
  reloj(t, NOW); const m = await mundo({groq: false}); try { m.cal(false); await m.api('start', {}); await m.api('hub', {}); const d = await m.Z.vuelta(m.env, m.deps); assert.equal(d.st.cal, 'err'); assert.match(d.digest.text, /no pude leer agenda de tatuajes/); assert.ok(d.items.some(i => i.t === 'Comprar tinta')); } finally { m.fin(); }
});
test('correo y celular entran con su llave; códigos y cuentas no se guardan; el dinero no va a la IA', async t => {
  reloj(t, NOW); const m = await mundo(); try {
    await m.api('start', {}); const gk = (await m.api('pair', {kind: 'gmail'})).j.key, pk = (await m.api('pair', {kind: 'phone'})).j.key;
    assert.equal((await m.api('ingest', {}, 'f'.repeat(64))).s, 401); assert.equal((await m.api('state', undefined, gk)).s, 401, 'la llave del correo no puede leer');
    await m.api('ingest', {mails: [{id: 'abc123abc123', at: NOW - H, from: 'Laura', dom: 'mail.com', subject: 'Mural', snip: '¿Me ayudas?'}, {id: 'abc123abc124', at: NOW, from: 'X', subject: 'Tu código es 991122', snip: ''}], events: [], money: [{kind: 'cargo', amt: 1234, who: 'Tienda', bank: 'Banco', at: NOW - 60e3}]}, gk);
    await m.api('ingest', {notis: [{cat: 'msg', app: 'WhatsApp', title: 'Primo', text: 'llámame al 272 123 4567', at: NOW - 5000}], money: [{kind: 'cargo', amt: 1234, who: '', bank: 'Banco', at: NOW}]}, pk);
    const d = await m.Z.vuelta(m.env, m.deps), all = JSON.stringify([...m.store.entries()]); assert.ok(!/991122|272 123/.test(all)); assert.equal(d.money.length, 1);
    assert.ok(d.items.some(i => /1,234/.test(i.t) && i.now)); assert.ok(d.items.some(i => i.t === 'Contestar el correo de Laura')); assert.ok(d.items.some(i => /Primo/.test(i.t))); assert.ok(!m.ia.some(x => /1,?234|Primo/.test(x)), 'ni dinero ni WhatsApp a la IA');
    const mail = d.items.find(i => i.k === 'mail'); await m.api('gmail-draft', {id: mail.id, text: 'Claro'}); const c = (await m.api('ingest', {}, gk)).j.cmds; assert.equal(c[0].thread, 'abc123abc123'); assert.equal((await m.api('ingest', {done: [c[0].id]}, gk)).j.cmds.length, 0);
    await m.api('pair', {kind: 'gmail', off: true}); assert.equal((await m.api('ingest', {}, gk)).s, 401, 'desconectar apaga la llave');
  } finally { m.fin(); }
});
const W = {c: 'despejado', t: 14, hoy: {c: 'medio', max: 23, agua: false}, man: {c: 'lluvia', max: 19, agua: true}};
test('el aviso cuenta el día: clima, agenda y máximo 5 cosas; de noche habla de mañana', async () => {
  const Z = await load(), at = (d, h) => Z.localMs(d, h), e = (title, s, x = {}) => Object.assign({id: title, title, start: s, end: s + H, cal: 'Horario'}, x), evs = [e('Gimnasio', at('2027-01-13', '10:00')), e('Koi de Ana', at('2027-01-13', '17:00'), {tattoo: true}), e('Clase', at('2027-01-13', '20:00')), e('Junta', at('2027-01-13', '21:00')), e('Dragón', at('2027-01-14', '13:00'), {tattoo: true})];
  const open = [{id: 'cal_hoy_1', a: 'pedro', k: 'cal', t: 'Koi de Ana, hoy'}, ...['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'].map((t, i) => ({id: 'x' + i, a: 'a' + i, k: 'mio', t, n: 'Tel 272 123 4567'}))], r = (h, o = {}) => Z.resumen(Object.assign({open, events: evs, leida: true, w: W, text: 'Buenos días. Empieza por Uno.', falla: []}, o), at('2027-01-13', h));
  const m = r('09:00'); assert.equal(m.title, '☀️ Buenos días, Víctor'); assert.match(m.body, /^Hoy es miércoles 13 de enero y está despejado en Orizaba, con 14° ahora y máxima de 23°\. Tienes una cita de tatuaje a las 5:00 p\. m\.: Koi de Ana\. También tienes Gimnasio a las 10:00 a\. m\., Clase a las 8:00 p\. m\. y una cosa más en tu horario\.\n\nEmpieza por Uno\.\n\nPor hacer:\n• Uno/);
  assert.equal((m.body.match(/^• /gm) || []).length, 2); assert.match(m.body, /Y 3 cosas más en la app\.$/); assert.ok(!/123 4567|Koi de Ana, hoy|\.\./.test(m.body));
  assert.match(r('18:30').body, /Tienes Clase a las 8:00 p\. m\./); assert.ok(!/Koi|Gimnasio/.test(r('18:30').body), 'lo que ya pasó no sale');
  const n = r('21:30'); assert.match(n.title, /^🌙 Buenas noches/); assert.match(n.body, /^Mañana es jueves 14 de enero y se espera lluvia, con máxima de 19°\. Puede llover, tenlo en cuenta\. Te espera una cita de tatuaje a la 1:00 p\. m\.: Dragón\./);
  const v = r('09:00', {open: [], events: [], w: null, falla: ['cal']}).body; assert.match(v, /^Hoy es miércoles 13 de enero\./); assert.match(v, /En lo que sí pude revisar no hay nada pendiente\. Ojo: no pude leer agenda de tatuajes\.$/);
  assert.match(Z.resumen({open: [], events: [], leida: false, w: null, text: '', falla: []}, at('2027-01-13', '09:00')).body, /^Hoy es miércoles 13 de enero\.\n\nEstás al corriente/);
});
test('clima: si falla Open-Meteo usa el respaldo, y si fallan los dos no inventa', async () => {
  const Z = await load(), ts = (h, t, c, mm = 0) => ({time: new Date(NOW + h * H).toISOString(), data: {instant: {details: {air_temperature: t}}, next_1_hours: {summary: {symbol_code: c}, details: {precipitation_amount: mm}}}});
  const w = await Z.clima(NOW, async u => /open-meteo/.test(u) ? new Response('{}', {status: 429}) : new Response(JSON.stringify({properties: {timeseries: [ts(0, 20.6, 'partlycloudy_day'), ts(1, 22, 'fair_day'), ts(24, 17, 'heavyrain', 5)]}}))); assert.deepEqual([w.t, w.hoy.max, w.man.c, w.man.agua], [22, 22, 'lluvia', true]);
  assert.equal(await Z.clima(NOW, async () => { throw new Error('sin red'); }), null); assert.deepEqual([0, 2, 45, 55, 81, 95, null].map(Z.deWMO), ['despejado', 'medio', 'niebla', 'llovizna', 'lluvia', 'tormenta', null]);
});
test('el botón de prueba manda el resumen de verdad y no gasta el de su hora', async t => {
  reloj(t, NOW); const m = await mundo(); try { await m.api('start', {}); assert.equal((await m.api('test', {})).j.sent, 1); assert.equal(m.pushes[0].tag, 'zelda-prueba'); assert.match(m.pushes[0].body, /cita de tatuaje a las 4:00/); await m.Z.vuelta(m.env, m.deps); assert.ok(m.pushes.some(p => p.tag === 'zelda-resumen')); } finally { m.fin(); }
});
test('icono de los avisos: en Android sin el segundo icono, en PC con el de la app', async () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../sw.js'), 'utf8');
  for (const [ua, ico] of [['Mozilla/5.0 (Linux; Android 16) Chrome/140', /sin-icono/], ['Mozilla/5.0 (Windows NT 10.0) Chrome/140', /app5-192/]]) {
    const on = {}, vistos = [], esp = [], self = {navigator: {userAgent: ua}, addEventListener: (k, f) => { on[k] = f; }, registration: {showNotification: async (ti, o) => void vistos.push(o)}};
    new Function('self', 'caches', src)(self, {open: async () => ({match: async () => null})}); on.push({data: {json: () => ({title: 'a', body: 'b'})}, waitUntil: p => esp.push(p)}); await Promise.all(esp); assert.match(vistos[0].icon, ico); assert.match(vistos[0].badge, /insignia/);
  }
});
test('otra cuenta no entra', async t => { reloj(t, NOW); const m = await mundo(); try { for (const tok of ['otro', 'nada']) for (const op of ['run', 'cfg', 'act', 'draft', 'pair', 'add', 'hub', 'test']) assert.equal((await m.api(op, {}, tok)).s, 401); } finally { m.fin(); } });
test('Ernesto trae lo que quedó a medias con tus IAs: un renglón por proyecto, sin lo viejo ni lo terminado', async () => {
  const Z = await load(), c = (proyecto, pend, dias, ia = 'claude') => ({proyecto, pend, at: NOW - dias * DAY, ia, title: 'x'});
  const L = Z.conIAs([c('Alfa', ['Probar el pago', 'Subir icono'], 1), c('alfa', ['Probar el pago', 'Otra cosa'], 3, 'gemini'), c('Beta', [], 1), c('Vieja', ['Algo'], 40), c('Gama', ['Llamar al 272 123 4567'], 2, 'chatgpt'), c('D', ['d'], 4), c('E', ['e'], 5)], NOW);
  assert.equal(L.length, 3); assert.equal(L[0].t, 'Alfa: Probar el pago'); assert.match(L[0].n, /con Claude el .*Faltan 2 cosas más/); assert.ok(!/4567/.test(L[1].t)); assert.match(L[1].n, /ChatGPT/);
  assert.equal(new Set(L.map(i => i.id)).size, 3); assert.ok(L.every(i => i.p < 38), 'nunca van antes que lo que tú anotaste'); assert.deepEqual(Z.conIAs(null, NOW), []);
});
test('Neural Brain conectado: sus pendientes entran a la vuelta; si no contesta, se dice', async t => {
  reloj(t, NOW); const m = await mundo({}); try {
    await m.api('start', {}); const con = m.deps.config; m.deps.config = async sa => Object.assign({}, await con(sa), {nbUid: 'nb1'});
    m.deps.ias = async () => [{ia: 'gemini', proyecto: 'Alfa', title: '', at: NOW - DAY, pend: ['Probar el pago']}];
    let d = await m.Z.vuelta(m.env, m.deps); assert.equal(d.st.ias, 'ok'); assert.ok(d.items.some(i => i.t === 'Alfa: Probar el pago' && i.src === 'ias'));
    m.deps.ias = async () => { throw new Error('caído'); }; d = await m.Z.vuelta(m.env, m.deps, {quiet: true}); assert.equal(d.st.ias, 'err'); assert.ok(d.checks.some(k => !k.ok && /Neural Brain/.test(k.n)));
  } finally { m.fin(); }
});
test('misIAs solo pide tus charlas y deja fuera lo ya hecho', async () => {
  const {misIAs} = await import('../worker/exito.mjs'), s = v => ({stringValue: v}), p = (t, ok) => ({mapValue: {fields: {t: s(t), ok: {booleanValue: ok}}}}); let url = '';
  const L = await misIAs({}, {nbUid: 'nb1'}, async (sa, u) => { url = u; return [{document: {name: 'x/1', fields: {ia: s('claude'), proyecto: s('Alfa'), at: {integerValue: '5'}, pendientes: {arrayValue: {values: [p('a', false), p('b', true)]}}}}}, {readTime: 'x'}]; });
  assert.match(url, /neural-brain-148a4.*users\/nb1\/brains\/ias:runQuery$/); assert.deepEqual(L, [{ia: 'claude', proyecto: 'Alfa', title: '', at: 5, pend: ['a']}]);
});
test('widget «Mi vida»: agenda junta y sin repetidos, pendientes sin dinero y Nova Hub', async () => {
  const Z = await load(), en = h => NOW + h * H, r = Z.vida({cal: [{id: 'a@g', title: 'Koi', start: en(2), end: en(5), cal: 'Tatuajes', tattoo: true}], act: {x3: {s: 'done', at: 1}}, hub: {read: true, tareas: 9, bandeja: 2, rec: [{t: 'Tinta', f: '2027-01-13T18:00'}, {t: 'mala', f: 'x'}], proy: [{n: 'Vortex', c: 4, t: 'Probar', due: ''}], hab: ['Leer'], habTotal: 3, habFaltan: 1},
    inn: {beat_gmail: 7, gcal: JSON.stringify({items: [{id: 'a', title: 'Koi', start: en(2), end: en(5), cal: '🔥Tatuajes🔥'}, {id: 'b', title: 'Gimnasio 2721234567', start: en(1), end: en(2), cal: 'Horario'}, {id: 'c', title: 'Lejos', start: en(24 * 10), end: en(24 * 10 + 1), cal: 'Personal'}, {id: 'd', title: 'Dragón', start: en(24 * 10), end: en(24 * 10 + 3), cal: 'Tatuajes'}]})},
    srv: {s: JSON.stringify({at: 8, st: {gmail: 'old', ig: 'ok'}, items: [{id: 'x1', t: 'Cotizar a @ana', p: 78, k: 'ig', src: 'ig'}, {id: 'x2', t: 'Pagar: Luz, $500', p: 90, money: true, k: 'pay'}, {id: 'x3', t: 'Hecho', p: 50}, {id: 'cal_hoy_1', t: 'Koi, hoy', p: 76}, {id: 'x4', t: 'Tarea', p: 30, src: 'hub'}]})}}, NOW);
  assert.deepEqual(r.ag.map(e => e.t + ' ' + e.k), ['Gimnasio ••• hor', 'Koi tat', 'Dragón tat']); assert.deepEqual(r.pend.map(p => [p.t, p.hot]), [['Cotizar a @ana', true], ['Tarea', false]]); assert.equal(r.pendN, 2); assert.match(r.pend[1].u, /Nova-HUB/); assert.ok(!JSON.stringify(r).includes('$500'));
  assert.deepEqual(r.falla, ['Correo y calendarios']); assert.deepEqual([r.hub.tareas, r.hub.rec.length, r.hub.proy[0].n, r.agAt], [9, 1, 'Vortex', 7]); const v = Z.vida({}, NOW); assert.deepEqual([v.ag, v.pend, v.hub, v.tat], [[], [], null, false]);
});

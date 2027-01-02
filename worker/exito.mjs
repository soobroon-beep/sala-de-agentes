/* SALA DE AGENTES · «Agentes del Éxito» — servidor 24/7 (Cloudflare Worker «sala-exito»).
   · Recepcionista de Instagram: recibe los mensajes de @v.sobrontt (webhook de la app de Meta «Victor Tattoo Bot») y lleva la
     conversación con el cliente HASTA el punto en que Víctor entra: pregunta idea, zona, tamaño y referencias → «en un momento te cotizo».
     NUNCA da precios, fechas, horarios ni ubicación. Solo da los datos para el depósito cuando el cliente ya tiene cotización y los pide.
     Lee también los mensajes que escribe Víctor (ecos) para saber el precio, si confirmó el depósito y la fecha; cuando el cliente
     acepta la fecha, guarda la cita en el calendario «🔥Tatuajes🔥» con el depósito y lo que resta.
   · Conexión de Instagram (inicio de sesión de empresa) y renovación del token cada día.
   · Bodega de videos/fotos ya editados (KV, prefijo «exm:»): la Sala los muestra para aprobar e Instagram los toma de aquí al publicar.
   Secretos: FB_SA (cuenta de servicio de Firebase), GROQ_KEY (IA gratis), IG_APP_SECRET (clave secreta de la app de Instagram),
             MEDIA_KEY (firma de la bodega y de los avisos que manda el servidor de contenido). Avisos al celular: propios (webpush.mjs). */

import {verifyIdToken, saOf, fsGet, fsMerge, b64u, accessToken, encode, decode} from './fbauth.mjs';
import {pushAll, addSub, subsDe, vapidKeys} from './webpush.mjs';
import {verifyGitHub} from './ghoidc.mjs';
import {groqJSON, setBackup} from './groq.mjs';
import {personalRoute, vuelta, leeVida, patch} from './zelda.mjs';
import {nahualRoute, vueltaNahual, leeCabina} from './nahual.mjs';
import {vortexRoute, llamaVortex} from './vortex-redes.mjs';
import {salasRoute} from './salas.mjs';

export const SALA = 'https://soobroon-beep.github.io/sala-de-agentes/';
const GRAPH = 'https://graph.instagram.com/v25.0';
const TZ = 'America/Mexico_City';
const enc = new TextEncoder();
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

/* ───────── firmas ───────── */
async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(key)), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(String(msg))))].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const mediaSig = async (key, id) => (await hmacHex(key, 'm:' + id)).slice(0, 32);
function sameStr(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }

/* ───────── Google (Firestore / Calendar) con la cuenta de servicio, con el alcance que haga falta ───────── */
const gTok = new Map();
async function gToken(sa, scope, now = Date.now()) {
  const c = gTok.get(scope); if (c && c.exp - 120 > now / 1000) return c.tok;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), der = Uint8Array.from(atob(pem), ch => ch.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['sign']);
  const iat = Math.floor(now / 1000), exp = iat + 3600;
  const unsigned = b64u(enc.encode(JSON.stringify({alg: 'RS256', typ: 'JWT'}))) + '.' + b64u(enc.encode(JSON.stringify({iss: sa.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat, exp})));
  const jwt = unsigned + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(unsigned)));
  const r = await fetch('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'}, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt});
  const j = await r.json(); if (!r.ok || !j.access_token) throw new Error('Google OAuth: ' + (j.error_description || j.error || r.status));
  gTok.set(scope, {tok: j.access_token, exp}); return j.access_token;
}

/* ───────── estado: exito/config (solo servidor) · users/<uid>/data/exito (lo escribe la app) · users/<uid>/data/exito_dm (clientes) ───────── */
async function config(sa) { return (await fsGet(sa, 'exito/config')) || {}; }
async function appCfg(sa, uid) { const d = await fsGet(sa, `users/${uid}/data/exito`); let c = {}; try { c = d && d.s ? (JSON.parse(d.s).cfg || {}) : {}; } catch {} if (!c.calendarId) delete c.calendarId; return c; }
const convKey = id => 'c_' + String(id).replace(/[^0-9A-Za-z_]/g, '');
async function getConv(sa, uid, id) { const d = await fsGet(sa, `users/${uid}/data/exito_dm`); const c = d && d[convKey(id)]; return c && typeof c === 'object' ? c : null; }
async function putConv(sa, uid, c) {
  c.updatedAt = Date.now(); c.msgs = (c.msgs || []).slice(-40);
  await fsMerge(sa, `users/${uid}/data/exito_dm`, {[convKey(c.id)]: c, at: Date.now()});
}

/* ───────── avisos al celular ───────── */
async function notify(env, uid, title, body, tag) {
  try { await pushAll(env, [{title: clip(title, 80), body: clip(body, 300), tag: tag || 'exito', url: SALA + '#/exito/clientes'}]); } catch (e) { console.warn('aviso', e.message); }
}

/* ───────── IA (Groq, gratis) en JSON ───────── */
export async function aiJSON(env, system, user, fetchFn = fetch) { return groqJSON(env.GROQ_KEY, system, user, {temperature: .35, max: 1500, fetchFn, maxWaitMs: 12e3}); }

/* ───────── Recepcionista: reglas fijas (el código manda, aunque la IA se equivoque) ───────── */
export const STAGES = ['nuevo', 'recopilando', 'por_cotizar', 'cotizado', 'espera_deposito', 'por_confirmar', 'agendando', 'agendado', 'manual', 'no_cliente'];
export const LOCATION_LINE = 'Estoy en Orizaba. La ubicación exacta te la mando un día antes de tu cita.';
export const QUOTE_LINE = 'Perfecto, en un momento te cotizo.';
export const DEPOSIT_DONE_LINE = 'Gracias. En cuanto confirme tu depósito te escribo para agendar la fecha.';
export const AGENDA_LINE = 'Si gustas para agendar puedes depositarme o transferirme desde $300, lo que deposites o transfieras se resta del costo del tatuaje. Con este depósito ya queda agendado fecha y hora de la cita ☺️';
export const REVISAR_LINE = 'Déjame revisarlo y te confirmo.';
export const PAY_LINE = 'Acepto transferencia y tarjeta de débito o crédito, hasta 3 meses sin intereses. Con tarjeta se cobra un porcentaje por el uso de la terminal.';
export const DAYS_LINE = 'Trabajo de lunes a sábado, solo con cita.';
export const COVER_LINE = 'Sí, hago cover-ups. Mándame una foto del tatuaje que tienes y, si ya tienes una idea de con qué te gustaría taparlo, también mándame foto de referencia.';
export const SESSIONS_LINE = 'Varía, depende del diseño y del tamaño.';
export const NO_RETOUCH_LINE = 'No, no hago retoques de trabajos de otros tatuadores.';
export const NO_LASER_LINE = 'No, no hago eliminación con láser.';
export const BOT_LINE = 'Te contesta un asistente automático, pero yo reviso todos los mensajes personalmente.';
export const STYLES_LINE = 'Sí, trabajo todos los estilos.';
export const GREETING_LINE = 'Hola, ¿qué tal?';
export const ASK_LINE = 'Primero cuéntame qué te gustaría tatuarte, la zona del cuerpo y el tamaño aproximado en centímetros. Si tienes fotos de referencia, también me ayudan.';
export const DESIGN_LINE = 'Sí, el diseño va incluido. Me gusta hacer diseños originales para que cada persona tenga el suyo, así que yo te lo hago sin problema. Normalmente lo preparo un día antes de tu cita y te lo mando en la noche para que lo revises.';
export const QUOTE_FIRST_LINE = 'Primero te paso tu cotización y ya con eso vemos lo de agendar.';
export const THINK_LINE = 'Claro, cuando gustes.';
export const ASK_AFTER_AGENDA = 'Pero si gustas, primero cuéntame qué te gustaría tatuarte, la zona del cuerpo y el tamaño aproximado en centímetros. Si tienes fotos de referencia, también me ayudan.';
export const BOOKED_LINE = 'Listo, queda agendado. Un día antes te mando el diseño y la ubicación.';
export const DEPOSIT_DATA_TAIL = 'Cuando hagas tu depósito mándame tu comprobante por aquí y te confirmo para agendar la fecha.';
/* «quiero agendar / apartar una cita» (no es lo mismo que solo querer cotizar) */
export const WANT_SCHED_RX = /(quiero|quisiera|me gustar[ií]a|puedo|se puede|c[oó]mo)\s+(le\s+hago\s+para\s+|hago\s+para\s+|se\s+)?(agendar|apartar|reservar|separar|agend|apart)|agendar(me)?\s+(una\s+)?(cita|fecha|tatuaje)|apartar\s+(una\s+)?(cita|fecha|lugar)|c[oó]mo\s+(aparto|agendo|reservo|me\s+agendo|separo)/i;
/* «¿tienes fechas?», «¿qué días tienes?»: solo pregunta por disponibilidad, NO es «quiero agendar» (no se le manda depósito ni cuenta) */
export const AVAIL_RX = /(tienes|tendr[aá]s|hay|quedan?|manejas)\s+(alguna\s+|algun[oa]s?\s+)?(fechas?|d[ií]as?|espacios?|lugar(es)?|disponibilidad|citas?\s+disponibles?)|qu[eé]\s+(fechas?|d[ií]as?)\s+(tienes|hay|manejas|ten[ií]as|libres|disponibles)|disponibilidad|disponible|cu[aá]ndo\s+(tienes|hay)\s+(lugar|espacio|fecha|cita)/i;
export const AVAIL_PRE_LINE = 'Claro, en cuanto tengamos tu cotización vemos qué fecha te acomoda mejor.';
export const AVAIL_POST_LINE = 'Claro, déjame revisar mi agenda y te confirmo qué fechas tengo. Si ya tienes un día en mente, dime cuál te acomoda mejor.';
export const PROCESS_SHORT = 'Es muy sencillo: primero me cuentas qué te gustaría tatuarte, la zona del cuerpo y el tamaño aproximado en centímetros (y fotos de referencia, si tienes); yo te cotizo y ya con eso vemos cómo agendar tu cita.';
export const PROCESS_SHORT_TAIL = 'Es muy sencillo: yo te cotizo y ya con eso vemos cómo agendar tu cita.';
/* El depósito, la transferencia y el anticipo NO se mencionan antes de que Víctor cotice */
export const MONEY_RX = /dep[oó]sit|transfer[ií]r|transfieras?\b|anticipo|apart(a|ar|as|o)\b|n[uú]mero de cuenta|datos (de|para) (la cuenta|dep)/i;
export const PRE_QUOTE = ['nuevo', 'no_cliente', 'recopilando', 'por_cotizar'];
export const PROCESS = `Así funciona: 1) me cuentas tu idea, la zona, el tamaño y, si tienes, fotos de referencia; 2) te cotizo; 3) para agendar dejas un depósito o transferencia (te paso los datos); lo que deposites se resta del costo del tatuaje y con ese depósito ya queda agendada la fecha y hora de tu cita; 4) el diseño lo preparo normalmente un día antes de tu cita y te lo mando en la noche; 5) la ubicación exacta te la mando un día antes de la cita.`;

/* Nada de precios, fechas, horarios ni direcciones en lo que escriba la IA */
export function unsafeReply(t) {
  t = String(t || '').replace(/de lunes a s[aá]bado/gi, '').replace(/\b(los )?domingos\b/gi, ''); // tus días de trabajo sí se pueden decir; una fecha concreta no
  return /\$\s?\d|\d+\s?(mil|pesos|mxn|usd|dlls?)\b|precio (es|seria|sería|aproximado)|cuesta|cobro\s+\d|\b\d{1,2}(:\d{2})?\s?(am|pm|hrs?|horas)\b|\b(lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo)\b|\b\d{1,2} de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b|\b(calle|avenida|av\.|col\.|colonia|número|num\.|#\s?\d)\b|maps\.|goo\.gl/i.test(t);
}
export function missingInfo(d) { const m = []; if (!d.idea) m.push('idea'); if (!d.zona) m.push('zona'); if (!d.tamano) m.push('tamaño'); if (!d.refs && !d.sinRefs) m.push('referencias'); return m; }

/* Un mensaje que es SOLO un saludo («hola», «qué onda», «buenas tardes»…) */
const TATTOO_RX = /tatu|cotiz|precio|cu[aá]nto|costo|cobras|dise[nñ]|cita|agenda|fechas?\b|disponib|info|informes|sesi[oó]n|cover|retoque|brazo|pierna|espalda|pecho|mano|cm\b/i;
export function isGreeting(t) {
  t = String(t || '').trim().toLowerCase();
  if (!t || t.length > 45 || TATTOO_RX.test(t)) return false;
  return /^[¡!¿\s]*(hola+|holi+s?|ola|buen[oa]s?( d[ií]as| tardes| noches)?|qu[eé] (onda|tal|pex|hubo|show)|q onda|que onda|hey|saludos|qu[eé] ondas)\b[\s\S]*$/i.test(t) && t.split(/\s+/).length <= 7;
}
/* Preguntas frecuentes que se contestan sin IA (por si la IA falla) */
const DESIGN_RX = /dise[nñ]/i;
export const AGENDA_RX = /c[oó]mo\s+(se\s+|le\s+hago\s+para\s+|hago\s+para\s+|puedo\s+|le\s+hacemos\s+para\s+|es\s+(el\s+proceso\s+)?para\s+)?(cotiza|agend|apart|reserv)|c[oó]mo\s+(aparto|agendo|cotizo|reservo|me\s+agendo|separo)|proceso\s+para\s+(agendar|apartar|cotizar)|qu[eé]\s+(necesito|tengo\s+que\s+hacer)\s+para\s+(agendar|apartar)|c[oó]mo\s+funciona/i;

/* Si la IA no responde: entender lo básico sin IA y, si no se entiende, no contestar y avisarte */
export const BOT_RX = /eres (un )?(bot|robot|ia|inteligencia artificial|m[aá]quina|asistente)|(es|eres) (una )?persona real|me contesta (un )?(bot|robot)|hablo con (un )?(bot|robot|humano|persona)/i;
export function offlineX(text, image) {
  text = String(text || '');
  if (isGreeting(text) && !image) return {intencion: 'saludo'};
  if (BOT_RX.test(text)) return {intencion: 'pregunta', respuesta: BOT_LINE};
  if (/(lo )?(voy a|vo'?y a|déjame|dejame) (pensar|checar|ver)|lo pienso|luego te (aviso|digo|escribo)/i.test(text)) return {intencion: 'pregunta', lo_pensara: true};
  if (WANT_SCHED_RX.test(text)) return {intencion: 'tatuaje', quiere_agendar: true};
  if (AGENDA_RX.test(text)) return {intencion: 'pregunta', pregunta_agendar: true};
  if (AVAIL_RX.test(text)) return {intencion: 'pregunta', pregunta_fechas: true};
  if (DESIGN_RX.test(text) && /\?|puedes|haces|me (lo )?haces/i.test(text)) return {intencion: 'pregunta'};
  if (/japon|realis|fine ?line|lettering|letras|anime|acuarela|blackwork|tradicional|estilo|color|negro y gris/i.test(text) && /\?|haces|tatúas|tatuas|trabajas/i.test(text)) return {intencion: 'pregunta', respuesta: STYLES_LINE};
  if (/l[aá]ser|borrar|eliminar/i.test(text) && /tatu|\?/i.test(text)) return {intencion: 'pregunta', respuesta: NO_LASER_LINE};
  if (/retoc|retoque/i.test(text) && /otro tatuador|otra persona|otro lado|otro estudio|me hizo otro/i.test(text)) return {intencion: 'pregunta', respuesta: NO_RETOUCH_LINE};
  if (/cover|tapar|cubrir (un|mi|el) tatuaje/i.test(text)) return {intencion: 'pregunta', respuesta: COVER_LINE};
  if (/sesi[oó]n|sesiones/i.test(text) && /cu[aá]nt|una sola|dura/i.test(text)) return {intencion: 'pregunta', respuesta: SESSIONS_LINE};
  if (/domingo|qu[eé] d[ií]as|horario|abres|atiendes/i.test(text) && !/este|pr[oó]ximo|ma[nñ]ana|hoy/i.test(text)) return {intencion: 'pregunta', respuesta: DAYS_LINE};
  if (/tarjeta|meses sin intereses|msi|formas? de pago|efectivo/i.test(text)) return {intencion: 'pregunta', respuesta: PAY_LINE};
  if ((image || TATTOO_RX.test(text)) && !/\?/.test(text)) return {intencion: 'tatuaje'};
  if (/cotiz|precio|cu[aá]nto (cuesta|cobras|sale|ser[ií]a)/i.test(text)) return {intencion: 'tatuaje'};
  return {intencion: 'pregunta', responder: false, duda_para_victor: clip(text, 200), sinIA: true};
}

/* El tono: relajado, serio y profesional. Quita entusiasmo de más aunque la IA se emocione */
const HYPE_RX = /^(qu[eé] (onda|buena onda|bien|padre|chido|chulo|bonit[oa]|genial|incre[ií]ble|buena (foto|idea))|est[aá] (muy |bien )?(padre|chid[oa]|genial|incre[ií]ble|bonit[oa]|chul[oa]|buen[ao])|me encanta|me late|excelente|genial|wow|incre[ií]ble|qu[eé] padre|buen[ií]sim[oa])(?=[\s,.?]|$)/i;
export function tone(t) {
  t = String(t || '').replace(/¡/g, '').replace(/!+/g, '.').replace(/\.{2,}/g, '.');
  const sentences = t.split(/(?<=[.?])\s+|\n+/).map(x => x.trim()).filter(Boolean);
  const kept = sentences.map(x => { // quita el «qué onda,» / «qué bien la foto,» del inicio; si la frase era solo eso, se va completa
    x = x.replace(/^(qu[eé] onda|hola)\s*[,.]\s*(?=\S)/i, '');
    if (HYPE_RX.test(x)) { const rest = x.replace(/^[^,.?]*[,.]\s*/, ''); x = rest !== x && rest ? rest : (/[?]$/.test(x) ? x : ''); }
    return x;
  }).filter(Boolean);
  let out = kept.join(' ').replace(/\s+([.,?])/g, '$1').trim();
  out = out.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s{2,}/g, ' ').replace(/^[,.\s]+/, '').trim(); // sin emojis: serio y profesional
  if (out.length < 12 && !/[?]/.test(out)) return ''; // si solo quedó relleno («Cuéntame»), mejor la respuesta fija
  return out[0].toUpperCase() + out.slice(1);
}

export function clientSystem(cfg, style) {
  return `Contestas los mensajes de Instagram de Víctor Sobrón (@v.sobrontt), tatuador de Orizaba, Veracruz, con 10 años de experiencia. Trabaja todos los estilos.
Escribes COMO SI FUERAS ÉL, en primera persona ("te cotizo", "el diseño lo preparo yo"). Nunca hables de Víctor en tercera persona y no menciones su nombre.

TONO (muy importante): amable, tranquilo y cercano, como un tatuador con experiencia que contesta con buena onda, claro y sin presionar. Español de México, natural.
- Mensajes cortos: 1 o 2 frases. Sin signos de exclamación. Sin emojis.
- Sé cálido y amable con palabras sencillas ("claro", "va", "con gusto", "perfecto"), pero sin exagerar ni halagar de más: nada de "qué bien la foto", "está muy padre tu idea", "me encanta", "genial". Si mandan una foto o una idea, tómala en cuenta y sigue.
- No saludes con "qué onda". Si hay que saludar, usa "Hola, ¿qué tal?" y solo al inicio de la plática.
Ejemplos de cómo SÍ:
· Cliente: "hola" → "Hola, ¿qué tal?"
· Cliente: "quiero cotizar un tatuaje" → "${ASK_LINE}"
· Cliente: "¿tú me puedes hacer el diseño?" → "${DESIGN_LINE}"
· Cliente: "¿haces realismo?" → "${STYLES_LINE}"
· Cliente manda foto de referencia → "Va, ¿de qué tamaño más o menos lo tienes pensado, en centímetros?"
Ejemplos de cómo NO: "¡Qué onda! Claro, cuéntame 🔥", "¡Qué bien la foto!", "¡Está muy padre tu idea!".

Si preguntan cómo se cotiza, cómo se agenda, cómo se aparta o cómo es el proceso, pon "pregunta_agendar": true.
TRATO (muy importante): NUNCA presiones al cliente a agendar ni a depositar, y NUNCA digas cosas como "primero tienes que agendar", "primero tienes que depositar" o "para eso necesitas apartar". Ayuda primero a que el cliente se sienta entendido: contesta lo que preguntó, con calma y amabilidad. Los datos del depósito/transferencia los manda el SISTEMA solo cuando el cliente dice claramente que quiere agendar o apartar, o pregunta cómo es el proceso; tú nunca los menciones por tu cuenta ni insistas en agendar.
ENTIENDE EL MENSAJE: los clientes mandan varios mensajes seguidos; léelos todos como UNA sola plática y contesta lo que realmente quieren, no solo la última frase. Si preguntan dos cosas, contesta las dos. Si no queda claro qué quieren, pregunta con amabilidad ("¿Qué tienes pensado?" o "¿Me cuentas un poco más?") en vez de empujarlos a agendar.
FECHAS: si preguntan si tengo fechas, días o disponibilidad ("¿tienes fechas?", "¿qué días tienes?", "¿cuándo hay lugar?"), pon "pregunta_fechas": true y "quiere_agendar": false. NO es quiere_agendar. No des fechas ni hables de depósito, solo di con amabilidad que lo revisas y confirmas.
DEPÓSITO: mientras yo NO haya dado el precio (etapas nuevo, recopilando, por_cotizar) NUNCA hables de depósito, transferencia, anticipo, apartar ni datos de cuenta; primero se piden la idea, la zona y el tamaño. Si ya le di el precio y dice CLARAMENTE que quiere agendar o apartar su cita, pon "quiere_agendar": true (el sistema manda el texto fijo para agendar con depósito). Si solo dice que le parece bien el precio, o pregunta por fechas o días, NO es quiere_agendar: contéstale amable (si le pareció bien, dile que cuando quiera apartar su fecha me avise y le explico cómo). Si dice que lo va a pensar, pon "lo_pensara": true (el sistema contesta "Claro, cuando gustes.").
AGENDANDO: ya le confirmé su depósito y le propuse días. Si el cliente elige o acepta un día, pon "fecha_elegida" (AAAA-MM-DD, usa HOY para saber qué fecha es "el jueves") y, si la dice, "hora_elegida".
Nunca digas "te cotizo", "te paso el precio" ni "ya tengo todo": eso lo dice el sistema solo cuando ya están todos los datos. Tú solo pide lo que falte.
Si piden descuento o preguntan otra vez el precio que ya les di, "intencion": "pregunta", "duda_para_victor" con lo que piden y responde "Déjame revisarlo y te confirmo.".
ENTIENDE EL CONTEXTO: primero contesta EXACTAMENTE lo que el cliente pregunta. No contestes con la lista de datos si te hizo una pregunta concreta. Solo después, si hace falta y el cliente quiere tatuarse, pide en la misma respuesta lo que falte (idea, zona, tamaño aproximado en cm, fotos de referencia si tiene). Pregunta solo lo que falte.
Lo que sabes para contestar:
- Proceso: ${PROCESS}
- Diseño (dilo SOLO si preguntan por el diseño): el diseño va incluido; me gusta hacer diseños originales para que cada persona tenga el suyo, así que yo lo hago sin problema. Lo preparo normalmente un día antes de la cita y lo mando en la noche para que lo revise; si no le gusta algo, le hago los cambios ese mismo día, cuando le mando el diseño. Si no preguntan por el diseño, no digas que va incluido. Si trae su propio diseño o referencia, lo tomo como base.
- Estilos: trabajo todos los estilos. Si preguntan por un estilo (realismo, fineline, lettering, anime, color, etc.), contesta que sí. NUNCA digas en qué estilos me especializo ni que hago "sobre todo" algún estilo.
- Precio mínimo: sí hay, pero NO lo digas ni confirmes montos; di que el precio depende de la idea, la zona y el tamaño y pide esos datos.
- Formas de pago: transferencia, y tarjeta de débito o crédito (hasta 3 meses sin intereses); con tarjeta se cobra un porcentaje por el uso de la terminal.
- Días: trabajo de lunes a sábado y solo con cita (domingos no). Fechas y horarios concretos se ven al agendar.
- Sesiones: si preguntan cuántas sesiones lleva, cuánto dura una sesión o si se hace en una sola, contesta "${SESSIONS_LINE}" (no des números).
- Cover-ups: sí hago. Contesta "${COVER_LINE}" (o pide lo que falte de eso).
- Retoques de tatuajes de otros tatuadores: no hago ("${NO_RETOUCH_LINE}"). Eliminación con láser: no hago ("${NO_LASER_LINE}"). Si es retoque de un tatuaje que yo hice, eso sí revísalo conmigo (duda_para_victor).
- Cambio de fecha: si no puede ir, la fecha se puede cambiar solo si avisa con por lo menos un día de anticipación. No prometas devolver el depósito.
- Precio: lo doy yo en cuanto tenga la idea, la zona y el tamaño.
- Ubicación: responde exactamente "${LOCATION_LINE}".
- Fechas y horarios: no los das tú; si preguntan por fechas, di que revisas la agenda y confirmas (pregunta_fechas).
- Cuidados antes de la cita: llegar comido, hidratado y sin alcohol.
- Fuera de lo de arriba, NO inventes reglas: descuentos, devolución de depósito, horarios exactos, disponibilidad de una fecha o tiempo entre sesiones. En esos casos no inventes; contesta "Déjame revisarlo y te confirmo." y pon "duda_para_victor" con la pregunta.

Según la ETAPA de la plática:
· nuevo: si solo saluda, contesta solo "Hola, ¿qué tal?" y nada más. Si dice que quiere cotizar o tatuarse sin dar datos, contesta "${ASK_LINE}". Si pregunta algo, contéstale eso.
· recopilando: junta lo que falte, de forma natural.
· por_cotizar: estoy por cotizarle; contesta sus dudas y dile que en un momento le paso la cotización.
· cotizado: ya le di su cotización. Si dice claramente que quiere agendar o apartar, o pregunta cómo seguir o cómo es el proceso, pon "quiere_agendar": true. Si solo está de acuerdo con el precio, contesta amable sin mandarlo a agendar. Si lo va a pensar, contesta amable y sin presionar.
· espera_deposito: ya tiene los datos; recuérdale que mande su comprobante por aquí y resuelve sus dudas.
· por_confirmar: dijo que ya depositó; dile que confirmo el depósito y le escribo para agendar.
· agendando / agendado: la fecha la doy yo personalmente; tú contestas dudas (diseño, ubicación, cuidados).
Si el cliente le está contestando algo que yo (Víctor) le pregunté, o yo ya contesté eso en los últimos mensajes, NO te metas: "responder": false.
TEMAS AJENOS: si el mensaje no tiene nada que ver con tatuajes (plática personal, familia, amigos, otros negocios, spam, publicidad, cadenas), "intencion": "otro" y "responder": false. No contestes nada; yo contesto. En cuanto vuelva a hablar de tatuajes, vuelves a contestar.
PROHIBIDO SIEMPRE: dar o repetir precios o rangos de precio, fechas, días, horarios, disponibilidad, dirección exacta, duración de sesiones, descuentos, o prometer algo que solo yo decido. Nunca uses el apodo «Payi».
No digas que eres un bot o una IA salvo que te lo pregunten directamente; si te lo preguntan, contesta "${BOT_LINE}".
${cfg && cfg.extra ? 'Indicaciones extra de Víctor: ' + clip(cfg.extra, 600) : ''}
${cfg && cfg.ejemplos ? 'Ejemplos de cómo le gusta a Víctor que se conteste (copia ese tono, esas palabras y esa naturalidad; no copies datos):\n' + clip(cfg.ejemplos, 1500) : ''}
${style && style.length ? 'Así escribe Víctor a sus clientes (aprende su tono, sus palabras y su forma natural de hablar; NO copies precios, fechas ni datos):\n' + style.slice(-12).map(t => '- ' + clip(t, 200)).join('\n') : ''}
Responde SOLO un objeto JSON con estas llaves:
{"intencion": "saludo" (SOLO saluda, sin decir qué quiere: "hola", "qué onda", "buenas tardes") | "tatuaje" (quiere tatuarse o cotizar, o da datos de su tatuaje: idea, zona, tamaño, fotos) | "pregunta" (pregunta algo sobre tatuajes, el diseño, el proceso, cuidados, ubicación…) | "otro" (nada que ver con tatuajes),
 "es_cliente": true/false (false solo si es "otro"),
 "conversacion_nueva": true/false (false SOLO si el mensaje claramente continúa un trato ya hecho conmigo, p. ej. "ok nos vemos el viernes", "ya llegué", "te mando el depósito que quedamos"; un saludo o una pregunta nueva es true),
 "idea": "texto o null", "zona": "texto o null", "tamano": "texto o null", "sin_referencias": true/false (dijo que no tiene fotos),
 "pide_cuenta": true/false (pide EXPLÍCITAMENTE el número de cuenta o los datos para depositar; "cómo aparto" NO es pide_cuenta), "dice_que_deposito": true/false,
 "acepta_fecha": true/false (acepta la fecha u hora que le propuse), "monto_deposito": número o null,
 "pregunta_agendar": true/false (pregunta cómo se cotiza / cómo se agenda / cómo se aparta / cómo es el proceso),
 "quiere_agendar": true/false (dice CLARAMENTE que quiere agendar/apartar una cita; false si solo quiere cotizar, saber precio, está de acuerdo con el precio o pregunta por fechas),
 "pregunta_fechas": true/false (pregunta si hay fechas, días o disponibilidad),
 "lo_pensara": true/false (dice que lo va a pensar, que luego te avisa, que lo checa),
 "fecha_elegida": "AAAA-MM-DD" o null (el día que el cliente elige o acepta para su cita), "hora_elegida": "HH:MM" o null,
 "duda_para_victor": "texto o null",
 "responder": true/false (false si no hace falta contestar, si es tema ajeno o si eso lo debo contestar yo en persona),
 "respuesta": "tu mensaje para el cliente (o vacío si no hay que contestar)"}`;
}

/* Decide qué hacer con un mensaje del cliente → {reply, stage, notify, calendar} (puro: se prueba sin red) */
export function decideClient(conv, x, opts = {}) {
  const c = conv, out = {reply: '', notify: null, calendar: false};
  const d = c.data = Object.assign({idea: null, zona: null, tamano: null, refs: false, sinRefs: false}, c.data || {});
  for (const k of ['idea', 'zona', 'tamano']) if (x[k] && String(x[k]).trim() && String(x[k]).toLowerCase() !== 'null') d[k] = clip(x[k], 160);
  if (opts.image) d.refs = true; if (x.sin_referencias) d.sinRefs = true;
  if (c.bot === false || c.stage === 'manual') return out;
  if (opts.audio) { out.notify = ['🎤 Te mandó un audio: ' + (c.user ? '@' + c.user : 'cliente'), 'Escúchalo y contéstale tú.']; return out; } // no puede escuchar audios
  const text = String(opts.text || '');
  let intent = ['saludo', 'tatuaje', 'pregunta', 'otro'].includes(x.intencion) ? x.intencion : (x.es_cliente === false ? 'otro' : '');
  if (isGreeting(text) && !opts.image) intent = 'saludo'; // un «hola» solo es saludo, diga lo que diga la IA
  else if (intent === 'saludo' && (opts.image || TATTOO_RX.test(text))) intent = 'tatuaje';
  if (intent === 'otro') { if (c.stage === 'nuevo') c.stage = 'no_cliente'; return out; } // tema ajeno: no contesta, contestas tú
  const safe = t => { t = tone(String(t || '').replace(/\bpayi\b/gi, '')); return unsafeReply(t) || (PRE_QUOTE.includes(c.stage) && MONEY_RX.test(t)) ? '' : clip(t, 500); }; // antes de cotizar, nada de depósito
  if (BOT_RX.test(text)) { out.reply = BOT_LINE; if (c.stage === 'nuevo') c.stage = 'recopilando'; return out; }
  const answer = intent === 'pregunta' || DESIGN_RX.test(text) ? (safe(x.respuesta) || (DESIGN_RX.test(text) ? DESIGN_LINE : '')) : '';
  if (x.duda_para_victor && String(x.duda_para_victor).toLowerCase() !== 'null') out.notify = ['❓ Pregunta para ti: ' + (c.user ? '@' + c.user : 'cliente'), clip(x.duda_para_victor, 200)];
  const ACCOUNT_RX = /cuenta|clabe|datos (para|de)|n[uú]mero de tarjeta|a d[oó]nde (te )?(deposito|transfiero)|p[aá]same (los )?datos/i;
  if (x.pide_cuenta && !ACCOUNT_RX.test(text) && (AGENDA_RX.test(text) || WANT_SCHED_RX.test(text)) && !c.agendaSent) x.pide_cuenta = false; // «¿cómo aparto?» primero lleva tu texto, no la cuenta
  const avail = (x.pregunta_fechas === true || AVAIL_RX.test(text)) && !WANT_SCHED_RX.test(text) && !x.pide_cuenta && !x.dice_que_deposito; // solo pregunta si hay fechas: se le contesta amable, sin depósito ni cuenta
  if (avail) { x.quiere_agendar = false; x.pregunta_agendar = false; }
  const asksQ = /cotiz/i.test(text); // «¿cómo se cotiza (y se agenda)?» antes de cotizar: solo los datos
  const wants = (x.quiere_agendar === true || WANT_SCHED_RX.test(text)) && !x.pide_cuenta && !x.dice_que_deposito && !(PRE_QUOTE.includes(c.stage) && asksQ); // quiere agendar (antes de cotizar, una PREGUNTA de cómo se agenda no cuenta)
  const asks = (x.pregunta_agendar === true || AGENDA_RX.test(text)) && !x.pide_cuenta && !x.dice_que_deposito; // pregunta cómo funciona / cómo se cotiza
  if (c.stage === 'nuevo' || c.stage === 'no_cliente') { // «no es cliente» no es para siempre: cada mensaje nuevo se vuelve a revisar
    if (x.conversacion_nueva === false && !c.greeted && !(c.msgs || []).some(m => m.f === 'b')) { c.stage = 'manual'; return out; } // si ya le contestó el asistente (el saludo), no es plática tuya
    if (intent === 'saludo') { if (!c.greeted) { c.greeted = true; c.stage = 'nuevo'; out.reply = GREETING_LINE; } return out; }
    c.stage = 'recopilando';
  }
  if (avail && PRE_QUOTE.includes(c.stage) && (missingInfo(d).length || c.stage === 'por_cotizar')) { // pregunta por fechas antes de cotizar: amable y sin presionar
    out.reply = c.stage === 'por_cotizar' ? AVAIL_PRE_LINE : (d.idea ? AVAIL_PRE_LINE + ' ' + fallbackAsk(d) : AVAIL_PRE_LINE + ' ' + ASK_LINE); return out;
  }
  if (avail && (c.stage === 'cotizado' || c.stage === 'espera_deposito')) { // ya cotizado: tú das las fechas; ella solo avisa y no manda cuenta
    out.reply = AVAIL_POST_LINE; out.notify = ['📅 Pregunta por fechas: ' + (c.user ? '@' + c.user : 'cliente'), 'Pregunta qué fechas tienes. Contéstale tú con los días disponibles.']; return out;
  }
  if (c.stage === 'recopilando' && missingInfo(d).length && (wants || asks)) { // aún no hay cotización
    if (wants && !c.agendaPre) { c.agendaPre = true; out.reply = AGENDA_LINE + '\n\n' + (d.idea ? fallbackAsk(d) : ASK_AFTER_AGENDA); return out; } // «quiero agendar» de entrada: tu texto + primero los datos
    out.reply = asks && AGENDA_RX.test(text) ? (d.idea ? PROCESS_SHORT_TAIL + ' ' + fallbackAsk(d) : PROCESS_SHORT) : (d.idea ? fallbackAsk(d) : ASK_LINE); return out; // «quiero cotizar» / «cómo funciona»: explica corto y pide los datos
  }
  if ((wants || asks) && c.stage === 'por_cotizar') { out.reply = QUOTE_FIRST_LINE; return out; }
  if (c.stage === 'recopilando') {
    if (!d.idea && d.refs && d.zona && d.tamano) d.idea = 'según su foto de referencia';
    const lastBot = [...(c.msgs || [])].reverse().find(m => m.f === 'b'), ml = missingInfo(d);
    if (ml.length === 1 && ml[0] === 'referencias' && lastBot && /foto|referencia/i.test(lastBot.t) && !opts.image) d.sinRefs = true; // ya se le preguntó por fotos y contestó otra cosa
    if (!missingInfo(d).length) { c.stage = 'por_cotizar'; out.reply = (answer ? answer + '\n\n' : '') + QUOTE_LINE + (avail ? ' Ya con tu cotización vemos qué fecha te acomoda.' : ''); out.notify = ['🖋️ Por cotizar: ' + (c.user ? '@' + c.user : 'cliente nuevo'), `${d.idea} · ${d.zona} · ${d.tamano}${d.refs ? ' · con referencias' : ''}`]; return out; }
    if (intent === 'saludo') return out; // vuelve a saludar a media plática: no hace falta contestar
    let r = answer || safe(x.respuesta);
    if (/cotiz|precio|ya tengo (todo|lo b[aá]sico)/i.test(r) && !/\?/.test(r)) r = ''; // nunca prometer la cotización si aún falta algo
    if (!r && x.sinIA && x.duda_para_victor) return out; // sin IA y no se entendió: te avisa y no contesta
    if (!r && out.notify && intent === 'pregunta') { if (!x.sinIA) out.reply = REVISAR_LINE; return out; } // pregunta que te toca a ti: no le mandes la lista de datos
    out.reply = r || fallbackAsk(d); return out;
  }
  const talk = () => { if (x.responder !== false && intent !== 'saludo') out.reply = answer || safe(x.respuesta) || (out.notify ? REVISAR_LINE : ''); return out; };
  if (opts.askedLocation && c.stage !== 'recopilando') { out.reply = LOCATION_LINE; return out; }
  if (c.stage === 'por_cotizar') return talk();
  if (c.stage === 'cotizado' || c.stage === 'espera_deposito') {
    if (x.dice_que_deposito || (opts.image && c.stage === 'espera_deposito')) {
      if (x.monto_deposito) c.deposit = +x.monto_deposito || c.deposit; c.stage = 'por_confirmar'; out.reply = DEPOSIT_DONE_LINE;
      out.notify = ['💸 Dice que ya depositó: ' + (c.user ? '@' + c.user : 'cliente'), 'Revisa tu cuenta y confírmale el depósito para agendar.']; return out;
    }
    const sendData = x.pide_cuenta || (wants && c.agendaSent); // ya le mandaste tu texto y dice que sí / pide la cuenta → los datos
    if (c.stage === 'cotizado' && !sendData && (wants || asks)) { c.agendaSent = true; out.reply = AGENDA_LINE; return out; } // aceptó el precio / quiere agendar
    if (x.lo_pensara && !wants) { out.reply = THINK_LINE; return out; } // lo va a pensar: solo eso
    if (sendData) {
      if (!opts.deposit) { out.notify = ['🏦 Te pide los datos para depositar: ' + (c.user ? '@' + c.user : 'cliente'), 'Agrega tus datos de depósito en la Sala (Éxito › Ajustes) para que se los mande solo.']; out.reply = 'Va, en un momento te paso los datos para tu anticipo.'; return out; }
      c.stage = 'espera_deposito'; out.reply = clip(opts.deposit, 700) + '\n\n' + DEPOSIT_DATA_TAIL; return out;
    }
    return talk();
  }
  if (c.stage === 'agendando') { // tú ya confirmaste el depósito y le diste días; él elige → se guarda en tu calendario
    const fe = /^\d{4}-\d{2}-\d{2}$/.test(x.fecha_elegida || '') ? x.fecha_elegida : (x.acepta_fecha && c.pendingDate ? c.pendingDate.date : null);
    if (fe) {
      const offered = (c.offered || []).concat(c.pendingDate ? [c.pendingDate.date] : []);
      if (offered.length && !offered.includes(fe)) { out.notify = ['📅 Pide otro día: ' + (c.user ? '@' + c.user : 'cliente'), 'Eligió ' + fe + ', que no estaba entre los días que le diste. Confírmale tú.']; return out; }
      const pd = c.pendingDate && c.pendingDate.date === fe ? c.pendingDate : {};
      c.date = {date: fe, time: /^\d{2}:\d{2}$/.test(x.hora_elegida || '') ? x.hora_elegida : (pd.time || null), hours: pd.hours || null};
      c.stage = 'agendado'; out.calendar = true; out.reply = BOOKED_LINE; return out;
    }
  }
  if (['por_confirmar', 'agendando', 'agendado'].includes(c.stage)) return talk();
  return out;
}
function fallbackAsk(d) {
  if (!d.idea) return ASK_LINE;
  if (!d.zona && !d.tamano) return '¿En qué zona del cuerpo y de qué tamaño aproximado, en centímetros?';
  if (!d.zona) return '¿En qué zona del cuerpo te lo quieres hacer?';
  if (!d.tamano) return '¿De qué tamaño aproximado lo tienes pensado, en centímetros?';
  return '¿Tienes alguna foto de referencia? Si no, no hay problema.';
}

export const ECHO_SYSTEM = `Lees un mensaje que el tatuador Víctor le escribió a un cliente por Instagram. Extrae los datos, sin inventar.
Responde SOLO JSON: {"precio": número o null (el precio total que cotizó, en pesos), "anticipo": número o null (monto del depósito/anticipo mencionado),
"confirma_deposito": true/false (confirma que SÍ recibió el depósito), "fecha": "AAAA-MM-DD" o null (fecha de cita que propone o confirma; usa el año correcto respecto a HOY),
"fechas": ["AAAA-MM-DD", …] (TODOS los días que le ofrece para la cita, o []), "hora": "HH:MM" (24 h) o null, "duracion_horas": número o null, "cita_confirmada": true/false (deja la cita como cerrada/agendada, ej. "queda agendado")}`;

/* Mensaje de Víctor (eco) → actualiza la conversación (puro) */
export function applyEcho(conv, x) {
  const c = conv, out = {calendar: false};
  if (c.stage === 'nuevo' || c.stage === 'no_cliente') c.stage = 'manual';
  if (x.precio && +x.precio > 0) { c.price = +x.precio; if (['nuevo', 'recopilando', 'por_cotizar', 'manual'].includes(c.stage)) c.stage = 'cotizado'; }
  if (x.anticipo && +x.anticipo > 0) c.deposit = +x.anticipo;
  if (x.confirma_deposito) { c.depositOk = true; if (['cotizado', 'espera_deposito', 'por_confirmar', 'manual'].includes(c.stage)) c.stage = 'agendando'; }
  if (x.fecha && /^\d{4}-\d{2}-\d{2}$/.test(x.fecha)) { c.pendingDate = {date: x.fecha, time: /^\d{2}:\d{2}$/.test(x.hora || '') ? x.hora : null, hours: +x.duracion_horas || null}; if (c.stage === 'agendado' && c.date && c.date.date !== x.fecha) c.stage = 'agendando'; }
  if (Array.isArray(x.fechas)) { const f = x.fechas.filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)); if (f.length) c.offered = f.slice(0, 14); }
  if (x.cita_confirmada && c.pendingDate && c.stage !== 'agendado') { c.date = c.pendingDate; c.stage = 'agendado'; out.calendar = true; }
  return out;
}

/* ───────── Instagram ───────── */
async function igSend(cfg, to, text) {
  const r = await fetch(`${GRAPH}/${cfg.igUserId}/messages`, {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + cfg.igToken}, body: JSON.stringify({recipient: {id: to}, message: {text}})});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('IG send ' + r.status + ' ' + JSON.stringify(j.error || j).slice(0, 200)); return j.message_id || '';
}
async function igProfile(cfg, id) {
  try { const r = await fetch(`${GRAPH}/${id}?fields=username,name`, {headers: {authorization: 'Bearer ' + cfg.igToken}}); if (!r.ok) return {}; return await r.json(); } catch { return {}; }
}

/* ───────── Calendario ───────── */
function addHours(date, time, h) { const [Y, M, D] = date.split('-').map(Number), [hh, mm] = time.split(':').map(Number); const t = new Date(Date.UTC(Y, M - 1, D, hh, mm) + h * 3600e3); return t.toISOString().slice(0, 16) + ':00'; }
export function eventBody(c) {
  const who = c.user ? '@' + c.user : (c.name || 'cliente'), d = c.data || {}, rest = c.price && c.deposit ? c.price - c.deposit : null;
  const lines = [`Cliente: ${who}${c.phone ? ' · Tel. ' + c.phone : ''}`, `Instagram: ${c.user ? 'https://instagram.com/' + c.user : '—'}`, `Tatuaje: ${d.idea || '—'} · ${d.zona || '—'} · ${d.tamano || '—'}`,
    `Precio: ${c.price ? '$' + c.price : '—'}`, `Depositó: ${c.deposit ? '$' + c.deposit : '—'}`, `Resta: ${rest != null ? '$' + rest : '—'}`, '', 'Agendado por Agentes del Éxito (Sala de agentes)'];
  const ev = {summary: `🔥 Tatuaje · ${who}${d.idea ? ' · ' + clip(d.idea, 40) : ''}`, description: lines.join('\n')};
  const p = c.date || {};
  if (p.time) { ev.start = {dateTime: p.date + 'T' + p.time + ':00', timeZone: TZ}; ev.end = {dateTime: addHours(p.date, p.time, p.hours || 3), timeZone: TZ}; }
  else { const [Y, M, D] = p.date.split('-').map(Number), n = new Date(Date.UTC(Y, M - 1, D + 1)).toISOString().slice(0, 10); ev.start = {date: p.date}; ev.end = {date: n}; }
  return ev;
}
async function saveEvent(env, sa, calId, c) {
  const tok = await gToken(sa, 'https://www.googleapis.com/auth/calendar.events'), body = JSON.stringify(eventBody(c));
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events`;
  const r = await fetch(c.eventId ? base + '/' + c.eventId : base, {method: c.eventId ? 'PUT' : 'POST', headers: {authorization: 'Bearer ' + tok, 'content-type': 'application/json'}, body});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('Calendar ' + r.status + ' ' + JSON.stringify(j.error || j).slice(0, 200)); return j.id;
}

/* ───────── Webhook ───────── */
export const LOC_RX = /d[oó]nde (est[aá]s|es|queda|te ubicas|tatu[aá]s)|ubicaci[oó]n|direcci[oó]n|en qu[eé] (ciudad|parte)/i;
export const clientUser = (c, now = new Date()) => `HOY: ${now.toLocaleDateString('es-MX', {timeZone: TZ, dateStyle: 'full'})}\nETAPA: ${c.stage}\nDATOS YA JUNTADOS: ${JSON.stringify(c.data || {})}\nPLÁTICA (lo más reciente al final):\n${transcript(c)}`;
export function transcript(c) { return (c.msgs || []).slice(-14).map(m => (m.f === 'c' ? 'Cliente' : m.f === 'p' ? 'Víctor' : 'Tú (asistente)') + ': ' + m.t).join('\n'); }

/* Respuestas, reacciones o menciones a tus historias: se guardan para que las veas, pero Sofi NO contesta */
export const isStoryMsg = m => !!(m && ((m.reply_to && m.reply_to.story) || (m.attachments || []).some(a => a && (a.type === 'story_mention' || a.type === 'reaction'))));
async function onClient(env, sa, cfg, ev) {
  const uid = cfg.uid, from = ev.sender.id, m = ev.message || {}, at = ev.timestamp || Date.now();
  const image = (m.attachments || []).some(a => a && (a.type === 'image' || a.type === 'share')), audio = (m.attachments || []).some(a => a && a.type === 'audio');
  const story = isStoryMsg(m), text = clip((story ? '[Historia] ' : '') + (m.text || (image ? '[mandó una foto]' : audio ? '[mandó un audio]' : (m.attachments || []).length ? '[mandó un archivo]' : '')), 1000); if (!text) return;
  let c = await getConv(sa, uid, from) || {id: from, stage: 'nuevo', msgs: [], createdAt: Date.now(), bot: true};
  if (c.stage !== 'nuevo' && Date.now() - (c.updatedAt || 0) > 45 * 864e5 && ['no_cliente', 'manual', 'agendado'].includes(c.stage)) { c = {id: from, stage: 'nuevo', msgs: c.msgs, createdAt: Date.now(), bot: true, user: c.user, name: c.name}; } // volvió después de mes y medio: plática nueva
  if (!c.user) { const p = await igProfile(cfg, from); c.user = p.username || ''; c.name = p.name || ''; }
  c.msgs.push({f: 'c', t: text, at, mid: m.mid}); c.unread = true; await putConv(sa, uid, c);
  if (story) return; // respuesta/reacción a una historia: no se contesta
  await sleep(+env.DEBOUNCE_MS || 7000); // si manda varios mensajes seguidos, se contesta una sola vez al final
  const fresh = await getConv(sa, uid, from); if (!fresh || (fresh.msgs || []).slice(-1)[0].mid !== m.mid) return; c = fresh;
  const app = await appCfg(sa, uid); if (app.dmOn === false || (app.paused || {})[from]) return;
  if (c.stage === 'manual') return; // pláticas que empezaste tú: ahí no se mete
  let x = {};
  try { x = await aiJSON(env, clientSystem(app, cfg.style), clientUser(c)); }
  catch (e) { console.warn('IA', e.message); x = offlineX(text, image); }
  const out = decideClient(c, x, {image, audio, text, askedLocation: LOC_RX.test(text), deposit: clip(app.deposit || '', 700)});
  if (out.reply) { try { const mid = await igSend(cfg, from, out.reply); c.msgs.push({f: 'b', t: out.reply, at: Date.now(), mid}); (c.botMids = c.botMids || []).push(mid); c.botMids = c.botMids.slice(-20); } catch (e) { c.err = clip(e.message, 200); } }
  if (out.calendar) await bookIt(env, sa, uid, Object.assign({calendarId: cfg.calendarId}, app), c);
  await putConv(sa, uid, c);
  if (out.notify) await notify(env, uid, out.notify[0], out.notify[1]);
}
async function onEcho(env, sa, cfg, ev) {
  const uid = cfg.uid, to = ev.recipient.id, m = ev.message || {}, text = clip(m.text || '', 1000); if (!text) return;
  await sleep(1500);
  let c = await getConv(sa, uid, to) || {id: to, stage: 'manual', msgs: [], createdAt: Date.now(), bot: true};
  if ((c.botMids || []).includes(m.mid) || (c.msgs || []).some(x => x.mid === m.mid)) return; // lo mandó el asistente
  if ((c.msgs || []).slice(-3).some(x => x.f === 'b' && x.t === text && Date.now() - x.at < 120e3)) return;
  if (!c.user) { const p = await igProfile(cfg, to); c.user = p.username || ''; c.name = p.name || ''; }
  c.msgs.push({f: 'p', t: text, at: ev.timestamp || Date.now(), mid: m.mid}); c.unread = false;
  let x = {}; try { x = await aiJSON(env, ECHO_SYSTEM, `HOY: ${new Date().toLocaleDateString('en-CA', {timeZone: TZ})}\nPLÁTICA PREVIA:\n${transcript(c)}\n\nMENSAJE DE PAYI:\n${text}`); } catch (e) { console.warn('IA eco', e.message); }
  x = x || {};
  if (!x.precio) { const m = /^\s*\$?\s?(\d{1,3}(?:[,.]\d{3})+|\d{3,6})\s*(pesos|mxn|varos)?\s*$/i.exec(text) || /\$\s?(\d{1,3}(?:[,.]\d{3})+|\d{3,6})/.exec(text); if (m) x.precio = +m[1].replace(/[,.]/g, ''); } // «1500» o «$1,500» también cuenta como cotización
  const out = applyEcho(c, x);
  // Sofi aprende cómo escribes tú: guarda tus mensajes recientes (sin precios, cuentas ni números largos) como ejemplos de tono
  if (text.length >= 4 && text.length <= 300 && !/\d{3,}|\$|clabe|cuenta|tarjeta|banco/i.test(text)) { try { const cf = await config(sa); await fsMerge(sa, 'exito/config', {style: (cf.style || []).filter(t => t !== text).concat(text).slice(-30)}); } catch (e) {} }
  if (out.calendar) { const app = await appCfg(sa, uid); await bookIt(env, sa, uid, Object.assign({calendarId: cfg.calendarId}, app), c); }
  await putConv(sa, uid, c);
}
async function bookIt(env, sa, uid, app, c) {
  const who = c.user ? '@' + c.user : 'cliente', when = c.date.date + (c.date.time ? ' ' + c.date.time : '');
  if (!app.calendarId) { await notify(env, uid, '📅 Cita lista para guardar: ' + who, when + ' · Falta conectar tu calendario en la Sala (Éxito › Ajustes).'); return; }
  try { c.eventId = await saveEvent(env, sa, app.calendarId, c); c.err = ''; await notify(env, uid, '📅 Cita guardada: ' + who, `${when} · Depositó ${c.deposit ? '$' + c.deposit : '—'} · Resta ${c.price && c.deposit ? '$' + (c.price - c.deposit) : '—'}`); }
  catch (e) { c.err = clip(e.message, 200); await notify(env, uid, '⚠️ No pude guardar la cita de ' + who, clip(e.message, 160)); }
}

async function webhook(req, env, ctx) {
  const raw = await req.text();
  if (env.IG_APP_SECRET) { const sig = (req.headers.get('x-hub-signature-256') || '').replace(/^sha256=/, ''); if (!sig || !sameStr(sig, await hmacHex(env.IG_APP_SECRET, raw))) return new Response('firma', {status: 401}); }
  let b; try { b = JSON.parse(raw); } catch { return new Response('ok'); }
  ctx.waitUntil((async () => {
    const sa = saOf(env); if (!sa) return; const cfg = await config(sa); if (!cfg.igToken || !cfg.uid) return;
    for (const en of (b.entry || [])) for (const ev of (en.messaging || [])) {
      try {
        if (!ev.message || ev.message.is_deleted || ev.message.is_unsupported) continue;
        if (ev.message.is_echo) await onEcho(env, sa, cfg, ev); else if (String(ev.sender && ev.sender.id) !== String(cfg.igUserId)) await onClient(env, sa, cfg, ev);
      } catch (e) { console.warn('mensaje', e.message); }
    }
  })());
  return new Response('ok');
}

/* ───────── Conexión de Instagram (inicio de sesión de empresa) ───────── */
const SCOPES = 'instagram_business_basic,instagram_business_manage_messages,instagram_business_content_publish,instagram_business_manage_insights,instagram_business_manage_comments';
const redirectOf = req => new URL(req.url).origin + '/ig/callback';
async function igStart(req, env) {
  const t = new URL(req.url).searchParams.get('t') || '', who = await verifyIdToken(t); if (!who) return new Response('Inicia sesión en la Sala y vuelve a intentarlo.', {status: 401});
  const sa = saOf(env), cfg = sa ? await config(sa) : {}; if (cfg.uid && cfg.uid !== who.uid) return new Response('Esta Sala ya está conectada a otra cuenta.', {status: 403});
  const exp = Date.now() + 15 * 6e4, state = who.uid + '.' + exp + '.' + (await hmacHex(env.IG_APP_SECRET || env.MEDIA_KEY, who.uid + '.' + exp)).slice(0, 32);
  const u = new URL('https://www.instagram.com/oauth/authorize'); u.search = new URLSearchParams({force_reauth: 'true', client_id: env.IG_APP_ID, redirect_uri: redirectOf(req), response_type: 'code', scope: SCOPES, state}).toString();
  return Response.redirect(u.href, 302);
}
async function igCallback(req, env) {
  const q = new URL(req.url).searchParams, back = s => Response.redirect(SALA + '#/exito/ajustes?ig=' + encodeURIComponent(s), 302);
  if (q.get('error')) return back('cancelado');
  const [uid, exp, sig] = String(q.get('state') || '').split('.'); if (!uid || +exp < Date.now() || !sameStr(sig || '', (await hmacHex(env.IG_APP_SECRET || env.MEDIA_KEY, uid + '.' + exp)).slice(0, 32))) return back('vencido');
  if (!env.IG_APP_SECRET) return back('falta-secreto');
  const f = new URLSearchParams({client_id: env.IG_APP_ID, client_secret: env.IG_APP_SECRET, grant_type: 'authorization_code', redirect_uri: redirectOf(req), code: String(q.get('code') || '').replace(/#_$/, '')});
  const r1 = await fetch('https://api.instagram.com/oauth/access_token', {method: 'POST', body: f}); const j1 = await r1.json().catch(() => ({})); if (!r1.ok || !j1.access_token) return back('error-' + clip(j1.error_message || r1.status, 60));
  const r2 = await fetch(`https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(env.IG_APP_SECRET)}&access_token=${encodeURIComponent(j1.access_token)}`); const j2 = await r2.json().catch(() => ({}));
  const tok = j2.access_token || j1.access_token, exp2 = Date.now() + (+j2.expires_in || 3600) * 1000;
  const me = await (await fetch(`${GRAPH}/me?fields=user_id,username`, {headers: {authorization: 'Bearer ' + tok}})).json().catch(() => ({}));
  await fetch(`${GRAPH}/me/subscribed_apps?subscribed_fields=messages`, {method: 'POST', headers: {authorization: 'Bearer ' + tok}}).catch(() => {});
  const sa = saOf(env); await fsMerge(sa, 'exito/config', {uid, igUserId: String(me.user_id || j1.user_id || ''), igUsername: me.username || '', igToken: tok, igExp: exp2, igAt: Date.now()});
  return back('ok');
}
async function refreshToken(env) {
  const sa = saOf(env); if (!sa) return; const cfg = await config(sa); if (!cfg.igToken) return;
  if (cfg.igExp && cfg.igExp - Date.now() > 20 * 864e5) return;
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(cfg.igToken)}`); const j = await r.json().catch(() => ({}));
  if (r.ok && j.access_token) await fsMerge(sa, 'exito/config', {igToken: j.access_token, igExp: Date.now() + (+j.expires_in || 5184000) * 1000});
  else await notify(env, cfg.uid, '⚠️ Instagram se desconectó de la Sala', 'Entra a Éxito › Ajustes y vuelve a conectar Instagram.');
}

/* ───────── Bodega de medios (KV): los videos llegan en pedazos de 4 MB y se sirven como un solo archivo ───────── */
const CHUNK = 4 * 1024 * 1024;
async function media(req, env, path, ctx) {
  const parts = path.split('/'), id = parts[2] || ''; if (!/^[A-Za-z0-9_.-]{4,80}$/.test(id)) return new Response('id', {status: 400});
  const J = (o, st) => new Response(JSON.stringify(o), {status: st || 200, headers: {'content-type': 'application/json'}});
  if (req.method === 'PUT' || req.method === 'DELETE' || req.method === 'POST') {
    if (!await trusted(req, env)) return new Response('No autorizado', {status: 401});
    const meta = await env.KV.get('exmeta:' + id, 'json');
    if (req.method === 'DELETE') { if (meta) for (let k = 0; k < meta.parts; k++) await env.KV.delete(`exm:${id}:${k}`); await env.KV.delete('exmeta:' + id); return J({ok: true}); }
    const q = new URL(req.url).searchParams;
    if (req.method === 'PUT') { // un pedazo
      const k = +q.get('part') || 0, buf = await req.arrayBuffer(); if (buf.byteLength > CHUNK + 1024) return J({ok: false, error: 'pedazo muy grande'}, 413);
      await env.KV.put(`exm:${id}:${k}`, buf, {expirationTtl: 40 * 86400}); return J({ok: true, part: k});
    }
    const b = await req.json().catch(() => ({})); // POST = terminar: cuántos pedazos, tamaño y tipo
    const m = {parts: +b.parts || 1, size: +b.size || 0, type: String(b.type || 'application/octet-stream').slice(0, 60), chunk: CHUNK, at: Date.now()};
    await env.KV.put('exmeta:' + id, JSON.stringify(m), {expirationTtl: 40 * 86400});
    return J({ok: true, url: new URL(req.url).origin + '/m/' + id + '?s=' + await mediaSig(env.MEDIA_KEY || env.IG_APP_SECRET, id)});
  }
  const s = new URL(req.url).searchParams.get('s') || ''; if (!sameStr(s, await mediaSig(env.MEDIA_KEY || env.IG_APP_SECRET, id))) return new Response('No autorizado', {status: 401});
  const m = await env.KV.get('exmeta:' + id, 'json'); if (!m) return new Response('No existe', {status: 404});
  const n = m.size, h = {'content-type': m.type, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=3600', 'access-control-allow-origin': '*'};
  let a = 0, z = n - 1, status = 200; const rg = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (rg) { a = rg[1] ? +rg[1] : n - +rg[2]; z = rg[1] && rg[2] ? Math.min(+rg[2], n - 1) : n - 1; if (a >= n || a < 0 || a > z) return new Response('', {status: 416, headers: {'content-range': 'bytes */' + n}}); status = 206; h['content-range'] = `bytes ${a}-${z}/${n}`; }
  h['content-length'] = String(z - a + 1);
  if (req.method === 'HEAD') return new Response(null, {status, headers: h});
  const {readable, writable} = new TransformStream(), w = writable.getWriter();
  ctx.waitUntil((async () => {
    try { for (let k = Math.floor(a / m.chunk); k <= Math.floor(z / m.chunk); k++) { const buf = new Uint8Array(await env.KV.get(`exm:${id}:${k}`, 'arrayBuffer')), off = k * m.chunk; await w.write(buf.subarray(Math.max(0, a - off), Math.min(buf.length, z - off + 1))); } await w.close(); }
    catch (e) { try { await w.abort(e); } catch {} }
  })());
  return new Response(readable, {status, headers: h});
}

/* ───────── puerta para el trabajo de contenido (GitHub Actions de la Sala, sin llaves en el repo) ───────── */
async function trusted(req, env) {
  const a = req.headers.get('authorization') || ''; if (/^Bearer /.test(a) && await verifyGitHub(a.slice(7))) return true;
  return !!(env.MEDIA_KEY && sameStr(req.headers.get('x-key') || '', env.MEDIA_KEY));
}
const SRV_DOCS = new Set(['exito', 'exito_srv']);
/* ───────── Neural Brain · cerebro «Tatuaje» (mismo cerebro que usa INKBOT) ─────────
   Usa la cuenta de servicio que ya tiene permiso en neural-brain-148a4 (la de VORTEX). Tu cuenta de Neural Brain se encuentra por tu correo de Google. */
const NB = 'neural-brain-148a4', NBDOC = `projects/${NB}/databases/(default)/documents`;
async function nbFetch(sa, url, body) {
  const r = await fetch('https://firestore.googleapis.com/v1/' + url, {method: body ? 'POST' : 'GET', headers: {authorization: 'Bearer ' + await accessToken(sa), 'content-type': 'application/json'}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('Neural Brain ' + r.status + ': ' + JSON.stringify(j.error && j.error.message || j).slice(0, 140)); return j;
}
async function nbUser(sa, cfg) {
  if (cfg.nbUid) return cfg.nbUid; if (!cfg.email) throw new Error('Abre Agentes del Éxito en la Sala una vez para enlazar tu correo');
  const j = await nbFetch(sa, NBDOC + ':runQuery', {structuredQuery: {from: [{collectionId: 'users'}], where: {fieldFilter: {field: {fieldPath: 'email'}, op: 'EQUAL', value: {stringValue: cfg.email}}}, limit: 1}});
  const d = (j || []).find(x => x.document); if (!d) throw new Error('No encontré tu cuenta de Neural Brain con ese correo (entra una vez a Neural Brain)');
  const uid = d.document.name.split('/').pop(); await fsMerge(sa, 'exito/config', {nbUid: uid}); return uid;
}
/* «Mis IAs»: lo que Claude, ChatGPT y Gemini guardaron en tu cerebro y quedó sin terminar. Solo lectura; lo usa Ernesto en Tareas y Pendientes. */
export async function misIAs(sa, cfg, get = nbFetch) {
  const uid = await nbUser(sa, cfg), j = await get(sa, `${NBDOC}/users/${uid}/brains/ias:runQuery`, {structuredQuery: {from: [{collectionId: 'charlas'}], orderBy: [{field: {fieldPath: 'at'}, direction: 'DESCENDING'}], limit: 30}});
  return (Array.isArray(j) ? j : []).map(x => x.document).filter(Boolean).map(d => { const v = Object.fromEntries(Object.entries(d.fields || {}).map(([k, f]) => [k, decode(f)])); return {ia: v.ia || '', proyecto: v.proyecto || '', title: v.title || '', at: +v.at || 0, pend: (Array.isArray(v.pendientes) ? v.pendientes : []).filter(p => p && !p.ok && p.t).map(p => String(p.t))}; });
}
/* ───────── widget «Mis pendientes» (pantalla de inicio): quién espera respuesta tuya en Instagram ─────────
   Solo lectura. La llave del widget la comprueba el servidor de Nova Hub (enlace NOVA) y su correo tiene que ser el del dueño de la Sala. */
const TE_TOCA = {por_cotizar: 'Cotizar', por_confirmar: 'Confirmar depósito', agendando: 'Dar fecha'};
export function clientesPendientes(dm, now = Date.now()) {
  const out = [];
  for (const [k, c] of Object.entries(dm || {})) {
    if (!/^c_/.test(k) || !c || typeof c !== 'object' || c.stage === 'no_cliente' || c.stage === 'agendado' && !c.unread) continue;
    const m = (Array.isArray(c.msgs) ? c.msgs : []).slice(-1)[0], at = +(m && m.at) || +c.updatedAt || 0; if (!at || now - at > 14 * 864e5) continue;
    const espera = !!m && m.f === 'c' && c.unread === true; // lo último lo escribió el cliente y nadie le ha contestado
    const q = c.stage === 'agendando' && !espera ? '' : TE_TOCA[c.stage] || (espera ? 'Sin contestar' : ''); if (!q) continue;
    out.push({u: c.user ? '@' + clip(c.user, 40) : clip(c.name || 'Cliente', 40), q, at});
  }
  out.sort((a, b) => b.at - a.at); return {n: out.length, items: out.slice(0, 12)};
}
const JW = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
async function duenoWidget(req, env) { // → {sa, cfg, a} si la llave es de un widget tuyo con permiso de lectura; si no, {r: respuesta}
  const a = req.headers.get('authorization') || ''; if (req.method !== 'GET' || !/^Bearer [0-9a-f]{64}$/.test(a)) return {r: JW({error: 'No autorizado'}, 401)};
  const sa = saOf(env); if (!sa || !env.NOVA) return {r: JW({error: 'Servidor sin configurar'}, 503)};
  const r = await env.NOVA.fetch('https://nova-hub-push/widget/quien', {headers: {authorization: a}}), who = await r.json().catch(() => ({}));
  if (!r.ok) return {r: JW({error: 'Nova Hub no respondió'}, 502)};
  const cfg = await config(sa), mine = cfg.email ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(cfg.email).toLowerCase())))].map(b => b.toString(16).padStart(2, '0')).join('') : '';
  return !who.read || !who.mail || !mine || !cfg.uid || !sameStr(who.mail, mine) ? {r: JW({read: false})} : {sa, cfg, a};
}
async function widgetClientes(req, env) {
  const w = await duenoWidget(req, env); return w.r || JW({read: true, ...clientesPendientes(await fsGet(w.sa, `users/${w.cfg.uid}/data/exito_dm`))});
}
async function widgetCabina(req, env) { // «Cabina Nahual»: qué se publica, a qué hora y en qué red
  const w = await duenoWidget(req, env); return w.r || JW({read: true, ...await leeCabina(w.sa, w.cfg.uid)});
}
async function widgetVida(req, env) { // «Mi vida»: agenda, pendientes y Nova Hub en una sola respuesta
  const w = await duenoWidget(req, env); if (w.r) return w.r;
  const hub = await env.NOVA.fetch('https://nova-hub-push/widget/resumen', {headers: {authorization: w.a}}).then(r => r.ok ? r.json() : null).catch(() => null);
  return JW({read: true, ...await leeVida(w.sa, w.cfg, gToken, hub)});
}
async function srv(req, env, path) {
  if (!await trusted(req, env)) return new Response('No autorizado', {status: 401});
  const sa = saOf(env); if (!sa) return new Response('Falta FB_SA', {status: 500});
  const cfg = await config(sa), J = o => new Response(JSON.stringify(o), {headers: {'content-type': 'application/json'}});
  if (path === '/srv/state') { // lee tu material/ajustes y lo que ya hizo el servidor, más la conexión de Instagram
    if (!cfg.uid) return J({ok: true, uid: '', docs: {}, ig: {}});
    const docs = {}; for (const n of SRV_DOCS) docs[n] = await fsGet(sa, `users/${cfg.uid}/data/${n}`);
    return J({ok: true, uid: cfg.uid, docs, ig: {token: cfg.igToken || '', userId: cfg.igUserId || '', username: cfg.igUsername || ''}});
  }
  if (path === '/srv/save' && req.method === 'POST') { // solo puede escribir exito_srv (lo de la app no lo toca)
    if (!cfg.uid) return J({ok: false}); const b = await req.json(); if (typeof b.s !== 'string' || b.s.length > 900000) return new Response('Muy grande', {status: 413});
    await fsMerge(sa, `users/${cfg.uid}/data/exito_srv`, {s: b.s, at: Date.now()}); return J({ok: true});
  }
  if (path === '/srv/radar') { // «Ojos de Dios»: el radar de mercado guarda/lee su estado (solo radar_srv)
    if (!cfg.uid) return J({ok: false});
    if (req.method === 'POST') { const b = await req.json(); if (typeof b.s !== 'string' || b.s.length > 900000) return new Response('Muy grande', {status: 413}); await fsMerge(sa, `users/${cfg.uid}/data/radar_srv`, {s: b.s, at: Date.now()}); return J({ok: true}); }
    const [d, c] = await Promise.all([fsGet(sa, `users/${cfg.uid}/data/radar_srv`), fsGet(sa, `users/${cfg.uid}/data/radar`)]); return J({ok: true, s: d && d.s || '', cfg: c || {}});
  }
  if (path === '/srv/config' && req.method === 'POST') { const b = await req.json(); const o = {}; if (typeof b.calendarId === 'string' && b.calendarId.length < 200) o.calendarId = b.calendarId; if (Object.keys(o).length) await fsMerge(sa, 'exito/config', o); return J({ok: true}); }
  if (path === '/srv/brain') { // GET: lo que sabe tu cerebro de tatuaje · POST {events}: le manda lo que hizo el equipo
    try {
      const uid = await nbUser(sa, cfg), base = `${NBDOC}/users/${uid}/brains/tatuaje`;
      if (req.method === 'POST') {
        const b = await req.json(), evs = (Array.isArray(b.events) ? b.events : []).slice(0, 100).filter(e => e && /^ex_[A-Za-z0-9_-]{4,60}$/.test(e.id || ''));
        if (evs.length) await nbFetch(sa, NBDOC + ':commit', {writes: evs.map(e => ({update: {name: `${base}/inkbot/${e.id}`, fields: Object.fromEntries(Object.entries({app: 'inkbot', via: 'exito', act: String(e.act || '').slice(0, 40), type: String(e.type || '').slice(0, 40), title: String(e.title || '').slice(0, 180), text: String(e.text || '').slice(0, 900), at: +e.at || Date.now()}).map(([k, v]) => [k, encode(v)]))}}))});
        return J({ok: true, n: evs.length});
      }
      const j = await nbFetch(sa, base).catch(e => { if (/ 404/.test(e.message)) return {}; throw e; }), l = j.fields && j.fields.learned ? decode(j.fields.learned) : null;
      return J({ok: true, learned: l && l.text ? {text: String(l.text).slice(0, 4000), at: l.at || 0} : null});
    } catch (e) { return J({ok: false, err: String(e.message).slice(0, 200)}); }
  }
  if (path.startsWith('/srv/drive-list/')) { // qué archivos ya terminaron de subir a una carpeta (los que van a medias todavía no existen en Drive)
    const id = path.split('/')[3]; if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) return new Response('id', {status: 400});
    const ids = []; let page = ''; for (let i = 0; i < 5; i++) {
      const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`'${id}' in parents and trashed=false`)}&fields=nextPageToken,files(id)&pageSize=1000&orderBy=createdTime desc${page ? '&pageToken=' + encodeURIComponent(page) : ''}`, {headers: {authorization: 'Bearer ' + await gToken(sa, 'https://www.googleapis.com/auth/drive.readonly')}});
      if (!r.ok) return new Response('Drive ' + r.status, {status: 502}); const j = await r.json(); ids.push(...(j.files || []).map(f => f.id)); page = j.nextPageToken; if (!page) break; }
    return J({ok: true, ids});
  }
  if (path.startsWith('/srv/drive/')) { // baja tu material de Google Drive (la carpeta que la Sala compartió con el servidor), sin guardarlo
    const id = path.split('/')[3]; if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) return new Response('id', {status: 400});
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, {headers: {authorization: 'Bearer ' + await gToken(sa, 'https://www.googleapis.com/auth/drive.readonly')}});
    return new Response(r.body, {status: r.status, headers: {'content-type': r.headers.get('content-type') || 'application/octet-stream'}});
  }
  return new Response('No existe', {status: 404});
}

/* ───────── Vigía · cada 10 min revisa que el equipo de contenido (GitHub) siga despierto ─────────
   Si lleva más de 40 min sin dar señales: te avisa (máx. 1 vez cada 6 h) y él mismo publica en Instagram lo que ya tocaba,
   para que una publicación programada NUNCA se quede sin salir. Marca la pieza «publicando» para que nadie la suba dos veces. */
async function igCall(cfg, p, method = 'GET', params) {
  const u = new URL(GRAPH + p); let body; if (params) { if (method === 'GET') Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v)); else body = new URLSearchParams(params); }
  const r = await fetch(u, {method, headers: {authorization: 'Bearer ' + cfg.igToken}, body}); const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Instagram: ' + ((j.error && (j.error.error_user_msg || j.error.message)) || r.status)); return j;
}
async function igReady(cfg, id) { for (let i = 0; i < 50; i++) { const s = await igCall(cfg, `/${id}?fields=status_code,status`); if (s.status_code === 'FINISHED') return; if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar el archivo: ' + (s.status || s.status_code)); await sleep(10000); } throw new Error('Instagram tardó demasiado'); }
export async function vigia(env, now = Date.now()) {
  const sa = saOf(env); if (!sa) return {ok: false}; const cfg = await config(sa); if (!cfg.uid) return {ok: false};
  const sd = await fsGet(sa, `users/${cfg.uid}/data/exito_srv`) || {}, ad = await fsGet(sa, `users/${cfg.uid}/data/exito`) || {};
  let srv = {}, app = {}; try { srv = JSON.parse(sd.s || '{}'); } catch {} try { app = JSON.parse(ad.s || '{}'); } catch {}
  const last = +srv.at || +sd.at || 0, asleep = now - last > 40 * 6e4;
  if (!asleep) return {ok: true, asleep: false};
  if ((app.cfg || {}).on === false) return {ok: true, paused: true};
  const items = srv.items || {}, decOf = id => { const it = (app.items || []).find(i => i.id === id); return Object.assign({}, it || {}, (app.dec || {})[id] || {}); };
  const due = Object.entries(items).filter(([id, st]) => { const d = decOf(id); if (d.deleted || d.ok === false || (d.ok === true && !vale(st, d)) || (d.ok == null && (d.noAt || d.okDe))) return false; if ((!d.now || d.now === st.nowDone) && ((st.pubTries || 0) >= 6 || (st.pubTries && now - (st.pubErrAt || 0) < 20 * 6e4))) return false; const when = d.when || st.when;
    return st.plan && st.media && st.media[0] && (st.status === 'aprobado' || (st.status === 'revisar' && d.ok === true)) && (d.now || (when && when <= now + 5 * 6e4)); });
  const msgs = [], lastWarn = +(await env.KV.get('vigia:warn') || 0);
  if (now - lastWarn > 6 * 3600e3) { msgs.push({title: '🛡️ Vigía: el equipo de contenido se durmió', body: `Lleva ${Math.round((now - last) / 6e4)} min sin dar señales. ${due.length ? 'Yo publico lo que ya tocaba.' : 'No hay nada pendiente de publicar.'} Se despierta solo en la siguiente vuelta.`, tag: 'exito-vigia', url: SALA + '#/exito'}); await env.KV.put('vigia:warn', String(now)); }
  for (const [id, st] of due.slice(0, 2)) {
    if (!cfg.igToken) break;
    st.status = 'publicando'; st.pubAt = now; await fsMerge(sa, `users/${cfg.uid}/data/exito_srv`, {s: JSON.stringify(srv)}); // apartado: que nadie la suba dos veces
    try {
      const caption = clip(st.plan.caption + '\n.\n' + (st.plan.hashtags || []).join(' '), 2200), me = cfg.igUserId, m0 = conMusica(st.media[0], decOf(id)); let cid;
      if (st.plan.kind === 'reel') { cid = (await igCall(cfg, `/${me}/media`, 'POST', Object.assign({media_type: 'REELS', video_url: m0.url, caption, share_to_feed: (app.cfg || {}).reelsInFeed ? 'true' : 'false'}, m0.cover ? {cover_url: m0.cover} : m0.coverAt ? {thumb_offset: String(Math.round(m0.coverAt * 1000))} : {}))).id; }
      else if (st.media.length === 1) cid = (await igCall(cfg, `/${me}/media`, 'POST', {image_url: m0.url, caption})).id;
      else { const kids = []; for (const m of st.media.slice(0, 10)) kids.push((await igCall(cfg, `/${me}/media`, 'POST', m.type === 'video' ? {media_type: 'VIDEO', video_url: m.url, is_carousel_item: 'true'} : {image_url: m.url, is_carousel_item: 'true'})).id); for (const k of kids) await igReady(cfg, k); cid = (await igCall(cfg, `/${me}/media`, 'POST', {media_type: 'CAROUSEL', children: kids.join(','), caption})).id; }
      await igReady(cfg, cid);
      const pub = await igCall(cfg, `/${me}/media_publish`, 'POST', {creation_id: cid}), info = await igCall(cfg, `/${pub.id}?fields=permalink`).catch(() => ({}));
      st.ig = {id: pub.id, permalink: info.permalink || '', at: Date.now(), by: 'vigia'}; st.status = 'publicado'; st.nowDone = decOf(id).now || st.nowDone;
      msgs.push({title: '✅ Publicado en Instagram (lo subió el Vigía)', body: `«${String(st.plan.hook || '').replace(/\*/g, '')}»`, tag: 'exito-pub', url: SALA + '#/exito/semana'});
    } catch (e) { st.status = 'aprobado'; st.err = clip(e.message, 300); st.errAt = Date.now(); msgs.push({title: '⚠️ El Vigía no pudo publicar', body: clip(e.message, 200), tag: 'exito-vigia', url: SALA + '#/exito'}); }
    await fsMerge(sa, `users/${cfg.uid}/data/exito_srv`, {s: JSON.stringify(srv)});
  }
  if (msgs.length) await pushAll(env, msgs).catch(() => {});
  return {ok: true, asleep: true, published: due.length};
}

/* ───────── Buzón de Nova Agents: informes de tus salas y de la revisión de apps (los deja server/lib.js › pushNova) ─────────
   Primero se sacan del buzón y luego se mandan, para que nunca salgan dos veces; si ningún celular los recibe, regresan y se vuelve a intentar un día. */
export async function buzonNova(env, now = Date.now()) {
  const sa = saOf(env); if (!sa) return 0; const {uid} = await config(sa); if (!uid) return 0; const doc = `users/${uid}/data/nova_avisos`;
  const L = Object.entries(await fsGet(sa, doc) || {}).filter(([k, m]) => /^a_\w+$/.test(k) && m && typeof m === 'object'); if (!L.length) return 0;
  const viejo = ([, m]) => now - (+m.at || 0) > 864e5, va = (await subsDe(env, 'nova')).length ? L.filter(x => !viejo(x)).sort((a, b) => a[1].at - b[1].at).slice(0, 6) : [], fuera = L.filter(viejo).concat(va); if (!fuera.length) return 0;
  await patch(sa, doc, {}, fuera.map(([k]) => k)); if (!va.length) return 0;
  const n = await pushAll(env, va.map(([, m]) => ({title: clip(m.title, 80), body: clip(m.body, 300), tag: /^sala-/.test(m.tag) ? clip(m.tag, 60) : 'sala', url: SALA + (/^#\/[a-z]*$/.test(m.path || '') ? m.path : '#/')})));
  if (!n) await patch(sa, doc, Object.fromEntries(va)); return n;
}

/* ───────── Subida en segundo plano (☁️ Reels en la nube) ─────────
   Chrome solo termina una subida con la app cerrada si es un POST sencillo, y Google Drive pide PUT. Por eso el celular manda aquí
   cada pedazo y este servidor lo pasa al vuelo a la subida de Drive que el celular ya abrió con su permiso. No se guarda ningún video.
   /up/open  {t, files: [{loc, size}]} → una dirección de un solo propósito por pedazo (dura 3 días; solo tu cuenta) */
const UP_MAX = 64 * 1048576, LOC_OK = /^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?[^#\s]*upload_id=/;
export async function upOpen(req, env, check = verifyIdToken, conf = config) {
  const J = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: Object.assign({'content-type': 'application/json'}, cors(req))});
  const b = await req.json().catch(() => ({})), who = await check(b.t || ''), sa = saOf(env), cfg = sa ? await conf(sa) : {};
  if (!who || !cfg.uid || cfg.uid !== who.uid) return J({ok: false}, 401);
  const fs = Array.isArray(b.files) ? b.files : []; if (!fs.length || fs.length > 200 || fs.some(f => !f || !LOC_OK.test(f.loc || '') || !(f.size > 0 && f.size <= UP_MAX))) return J({ok: false, err: 'Pedazos no válidos'}, 400);
  const keys = fs.map(() => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, ''));
  await env.KV.put('up:' + keys[0], JSON.stringify(fs.map(f => ({loc: f.loc, size: f.size}))), {expirationTtl: 3 * 86400}); // una sola escritura por reel
  return J({ok: true, urls: fs.map((_, i) => `/up/${keys[0]}/${i}`)});
}
export async function upPart(req, env, rest, ctx) {
  const m = /^([a-f0-9]{64})\/(\d{1,3})$/.exec(rest), list = m && await env.KV.get('up:' + m[1], 'json'), f = list && list[+m[2]], h = cors(req);
  if (!f) return new Response('Esta subida ya venció', {status: 410, headers: h});
  const n = req.headers.get('content-length'); if ((n != null && +n !== f.size) || !req.body) return new Response('Tamaño distinto', {status: 400, headers: h});
  const pipe = new FixedLengthStream(f.size); ctx.waitUntil(req.body.pipeTo(pipe.writable).catch(() => {}));
  const r = await fetch(f.loc, {method: 'PUT', body: pipe.readable});
  return new Response(r.ok ? 'ok' : 'Drive ' + r.status, {status: r.ok ? 200 : 502, headers: h});
}

/* ───────── Ponerle música: el video que ya terminó, con la canción que él eligió en la app ─────────
   /mus/<id>?part=k (pedazos de 4 MB) y /mus/<id>/fin {parts, size} → su dirección en la bodega. Solo tu cuenta. */
export async function musSube(req, env, rest, check = verifyIdToken, conf = config) {
  const J = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: Object.assign({'content-type': 'application/json'}, cors(req))});
  const [id, fin] = rest.split('/'); if (!/^mus-[A-Za-z0-9_.-]{4,70}\.mp4$/.test(id)) return J({ok: false, err: 'id'}, 400);
  const who = await check((req.headers.get('authorization') || '').replace(/^Bearer /, '')), sa = saOf(env), cfg = sa ? await conf(sa) : {};
  if (!who || !cfg.uid || cfg.uid !== who.uid) return J({ok: false}, 401);
  if (fin === 'fin') {
    const b = await req.json().catch(() => ({})), parts = +b.parts, size = +b.size; if (!(parts >= 1 && parts <= 15 && size > (parts - 1) * CHUNK && size <= parts * CHUNK)) return J({ok: false, err: 'tamaño'}, 400);
    await env.KV.put('exmeta:' + id, JSON.stringify({parts, size, type: 'video/mp4', chunk: CHUNK, at: Date.now()}), {expirationTtl: 40 * 86400});
    return J({ok: true, url: new URL(req.url).origin + '/m/' + id + '?s=' + await mediaSig(env.MEDIA_KEY || env.IG_APP_SECRET, id)});
  }
  const k = +new URL(req.url).searchParams.get('part'), buf = await req.arrayBuffer(); if (!(k >= 0 && k < 15 && Number.isInteger(k)) || !buf.byteLength || buf.byteLength > CHUNK) return J({ok: false, err: 'pedazo'}, 400);
  await env.KV.put(`exm:${id}:${k}`, buf, {expirationTtl: 40 * 86400}); return J({ok: true});
}
/* Una foto de su Drive para volver a editarla desde la app (/foto/<id>), si ya no está en el celular. Solo su cuenta y solo imágenes. */
export async function fotoBaja(req, env, id, check = verifyIdToken, conf = config, tok = gToken, trae = fetch) {
  const no = st => new Response('', {status: st, headers: cors(req)}); if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) return no(400);
  const who = await check((req.headers.get('authorization') || '').replace(/^Bearer /, '')), sa = saOf(env), cfg = sa ? await conf(sa) : {}; if (!who || !cfg.uid || cfg.uid !== who.uid) return no(401);
  const r = await trae(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, {headers: {authorization: 'Bearer ' + await tok(sa, 'https://www.googleapis.com/auth/drive.readonly')}}), t = r.headers.get('content-type') || ''; if (!r.ok) return no(r.status === 404 ? 404 : 502); if (!/^image\//.test(t)) return no(415);
  return new Response(r.body, {headers: Object.assign({'content-type': t, 'cache-control': 'private, max-age=600'}, cors(req))});
}
/* Lo que se publica: el video con su música, si se la puso a ESTA versión */
export const vale = (st, d) => d.ok === true && !(d.okDe && st.media && st.media[0] && d.okDe !== st.media[0].url && !((d.redoAt || 0) > (d.okAt || 0))); // su Sí es para el video que vio (igual que en server/exito.js)
export const conMusica = (m, d) => m && d && d.mus && d.mus.url && d.mus.de === m.url ? Object.assign({}, m, {url: d.mus.url}) : m;

/* ───────── rutas ───────── */
function cors(req) { const o = req.headers.get('origin') || ''; return {'access-control-allow-origin': o === 'https://soobroon-beep.github.io' ? o : 'https://soobroon-beep.github.io', 'access-control-allow-headers': 'content-type,authorization', 'access-control-allow-methods': 'GET,POST,OPTIONS', vary: 'origin'}; }
export default {
  async fetch(req, env, ctx) {
    setBackup(env.NOVA); // si Groq falla, contestan las otras IAs gratis
    const url = new URL(req.url), path = url.pathname;
    try {
      if (path === '/ig/webhook' && req.method === 'GET') { // verificación de Meta (el token de verificación no es secreto: la firma del cuerpo sí lo es)
        return url.searchParams.get('hub.verify_token') === (env.VERIFY_TOKEN || 'agentes-del-exito') ? new Response(url.searchParams.get('hub.challenge') || '') : new Response('no', {status: 403});
      }
      if (path === '/ig/webhook' && req.method === 'POST') return webhook(req, env, ctx);
      if (path === '/ig/start') return igStart(req, env);
      if (path === '/ig/callback') return igCallback(req, env);
      if (path.startsWith('/m/') || path.startsWith('/media/')) return media(req, env, path.replace('/media/', '/m/'), ctx);
      if (req.method === 'OPTIONS') return new Response(null, {headers: cors(req)});
      if (path === '/info') {
        const sa = saOf(env), cfg = sa ? await config(sa).catch(() => ({})) : {};
        const [ink, nova] = await Promise.all(['inkbot', 'nova'].map(a => subsDe(env, a).then(l => l.length).catch(() => 0)));
        return new Response(JSON.stringify({ok: true, sa: sa ? sa.client_email : '', ig: {connected: !!cfg.igToken, username: cfg.igUsername || '', exp: cfg.igExp || 0}, secret: !!env.IG_APP_SECRET, ai: !!env.GROQ_KEY, owner: !!cfg.uid, calendar: !!cfg.calendarId, push: ink + nova, apps: {inkbot: ink, nova}}), {headers: Object.assign({'content-type': 'application/json'}, cors(req))});
      }
      if (path.startsWith('/personal/')) return personalRoute(req, env, ctx, path, {config, cors, gToken, ias: misIAs}); // «Tareas y Pendientes»
      if (path.startsWith('/nahual/') || path.startsWith('/nsrv/')) return nahualRoute(req, env, ctx, path, {config, cors, trusted}); // «Cripto Nahual»
      if (path.startsWith('/vxr/') || path.startsWith('/vxrsrv/')) return vortexRoute(req, env, ctx, path, {config, cors, trusted}); // «Vortex»: las redes de la app
      if (path.startsWith('/salas/') || path.startsWith('/ssrv/')) return salasRoute(req, env, ctx, path, {config, cors, trusted, ias: misIAs}); // tus salas propias
      if (path === '/widget/clientes') return widgetClientes(req, env);
      if (path === '/widget/nahual') return widgetCabina(req, env);
      if (path === '/widget/vida') return widgetVida(req, env);
      if (path.startsWith('/srv/')) return srv(req, env, path);
      if (path === '/up/open' && req.method === 'POST') return upOpen(req, env);
      if (path.startsWith('/up/') && req.method === 'POST') return upPart(req, env, path.slice(4), ctx);
      if (path.startsWith('/mus/') && req.method === 'POST') return musSube(req, env, path.slice(5));
      if (path.startsWith('/foto/') && req.method === 'GET') return fotoBaja(req, env, path.slice(6));
      if (path === '/hello' && req.method === 'POST') { // la Sala avisa quién es el dueño (la primera vez que abres Agentes del Éxito)
        const b = await req.json().catch(() => ({})), who = await verifyIdToken(b.t || ''), sa = saOf(env), cfg = sa ? await config(sa) : {};
        if (!who || (cfg.uid && cfg.uid !== who.uid)) return new Response(JSON.stringify({ok: false}), {status: 401, headers: cors(req)});
        if (!cfg.uid || (who.emailVerified && who.email && cfg.email !== who.email)) await fsMerge(sa, 'exito/config', Object.assign({uid: who.uid}, who.emailVerified && who.email ? {email: who.email} : {}));
        return new Response(JSON.stringify({ok: true}), {headers: Object.assign({'content-type': 'application/json'}, cors(req))});
      }
      if (path === '/push/key') return new Response(JSON.stringify({key: (await vapidKeys(env)).pub}), {headers: Object.assign({'content-type': 'application/json'}, cors(req))});
      if (path === '/push/sub' && req.method === 'POST') { // InkBot o Nova Agents registran este celular para SUS avisos (solo tu cuenta)
        const b = await req.json().catch(() => ({})), who = await verifyIdToken(b.t || ''), sa = saOf(env), cfg = sa ? await config(sa) : {};
        if (!who || (cfg.uid && cfg.uid !== who.uid)) return new Response(JSON.stringify({ok: false}), {status: 401, headers: cors(req)});
        if (!cfg.uid) await fsMerge(sa, 'exito/config', {uid: who.uid});
        const app = b.app === 'nova' ? 'nova' : 'inkbot', ok = await addSub(env, b.sub, app);
        if (ok && b.test) await pushAll(env, [app === 'nova' ? {title: 'Avisos de Nova Agents listos', body: 'Aquí te llegan tus pendientes, tu agenda, Cripto Nahual y el mercado.', tag: 'nova-test', url: SALA + '#/'} : {title: 'Avisos de InkBot listos', body: 'Aquí te llegan clientes por cotizar, videos para revisar y publicaciones.', tag: 'exito-test', url: SALA + '#/exito'}]);
        return new Response(JSON.stringify({ok, app}), {headers: Object.assign({'content-type': 'application/json'}, cors(req))});
      }
      if (path === '/push/send' && req.method === 'POST') { // el servidor de contenido (GitHub Actions de la Sala) manda sus avisos por aquí
        if (!await trusted(req, env)) return new Response('No autorizado', {status: 401});
        const b = await req.json().catch(() => ({})); const msgs = (Array.isArray(b.msgs) ? b.msgs : []).map(m => ({title: clip(m.title, 80), body: clip(m.body, 300), tag: clip(m.tag || 'exito', 30), url: /^https:\/\/soobroon-beep\.github\.io\/InkBot\/[#\/a-z]*$/.test(m.href || '') ? m.href : m.app === 'radar' ? SALA + '#/radar' : SALA + '#/exito' + (/^\/[a-z]+$/.test(m.path || '') ? m.path : '')}));
        return new Response(JSON.stringify({ok: true, sent: await pushAll(env, msgs)}), {headers: {'content-type': 'application/json'}});
      }
      if (path === '/privacidad') return new Response(PRIVACY, {headers: {'content-type': 'text/html; charset=utf-8'}});
      if (path === '/nova-agents' || path === '/nova-agents/privacidad') return new Response(path === '/nova-agents' ? NOVA_INICIO : NOVA_PRIVACIDAD, {headers: {'content-type': 'text/html; charset=utf-8'}}); // las pide Google para publicar la app que conecta Drive
      return new Response('Agentes del Éxito · Sala de agentes', {status: path === '/' ? 200 : 404});
    } catch (e) { console.warn(path, e.message); return new Response('Error: ' + clip(e.message, 200), {status: 500}); }
  },
  async scheduled(ev, env, ctx) {
    setBackup(env.NOVA);
    if (ev.cron === '17 9 * * *') ctx.waitUntil(refreshToken(env).catch(e => console.warn('token', e.message)));
    else if (Math.floor((ev.scheduledTime || Date.now()) / 6e4) % 10 >= 5) ctx.waitUntil(llamaVortex(env, {config}).catch(e => console.warn('vortex', clip(e.message, 80)))), ctx.waitUntil(vueltaNahual(env, {config}).catch(e => console.warn('nahual', clip(e.message, 80)))); // su propia vuelta (:05, :15, :25…): no le quita tiempo a Zelda ni al Vigía
    else ctx.waitUntil(vuelta(env, {config, gToken, ias: misIAs}).catch(e => console.warn('zelda', clip(e.message, 80))).then(() => vigia(env)).catch(e => console.warn('vigía', e.message)).then(() => buzonNova(env)).catch(e => console.warn('buzón', clip(e.message, 80))));
  }
};

const PRIVACY = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacidad · Victor Tattoo Bot</title>
<body style="font:16px/1.6 system-ui;max-width:720px;margin:40px auto;padding:0 20px;color:#111">
<h1>Aviso de privacidad · Victor Tattoo Bot</h1><p>Esta app la usa únicamente el tatuador Víctor Sobrón (@v.sobrontt) para responder los mensajes de su cuenta de Instagram y publicar su propio contenido.</p>
<ul><li><b>Qué datos usamos:</b> el nombre de usuario de Instagram y los mensajes que nos envías para cotizar un tatuaje (idea, zona, tamaño y fotos de referencia).</li>
<li><b>Para qué:</b> solo para contestarte, cotizar y agendar tu cita. No vendemos ni compartimos tus datos con nadie.</li>
<li><b>Cuánto tiempo:</b> mientras dure tu trámite de cita; puedes pedir que se borren en cualquier momento.</li>
<li><b>Borrar tus datos:</b> escríbenos por Instagram a @v.sobrontt con el mensaje «borrar mis datos» y los eliminamos.</li></ul>
<p>Última actualización: diciembre de 2026.</p></body>`;

/* Páginas públicas de la app de Google «Nova agents» (Google Auth Platform › Información de la marca) */
const novaHoja = (t, h) => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title>
<body style="font:16px/1.6 system-ui;max-width:720px;margin:40px auto;padding:0 20px;color:#111">${h}</body></html>`;
const NOVA_INICIO = novaHoja('Nova agents', `<h1>Nova agents</h1><p>Nova agents es una app personal con equipos de agentes de IA que ayudan a su dueño a preparar, revisar y publicar su propio contenido. Es de uso privado: no se vende y no está abierta a otras personas.</p>
<p><b>Para qué usa Google Drive:</b> guarda en el Drive del dueño las fotos y los videos que él sube desde la app, para que el equipo los edite.</p>
<p><a href="/nova-agents/privacidad">Política de privacidad</a></p>`);
const NOVA_PRIVACIDAD = novaHoja('Política de privacidad · Nova agents', `<h1>Política de privacidad · Nova agents</h1><p>Nova agents es una app personal que solo usa su dueño.</p>
<ul><li><b>Google Drive:</b> la app pide el permiso «drive.file». Solo puede ver y cambiar los archivos y carpetas que ella misma crea o que el dueño abre con ella. No ve el resto de su Drive.</li>
<li><b>YouTube (opcional):</b> si el dueño lo conecta, la app lee los comentarios y los números de su propio canal y puede contestar comentarios.</li>
<li><b>Para qué se usan los datos:</b> guardar sus fotos y videos, editarlos, enseñárselos para que los apruebe y publicarlos en sus propias redes.</li>
<li><b>Con quién se comparten:</b> no se venden ni se usan para publicidad. Se procesan en los servicios que hacen funcionar la app (Google, Cloudflare y GitHub), en servicios de IA que ayudan a analizar y editar el contenido, y en las redes donde el dueño decide publicar.</li>
<li><b>Dónde se guarda el permiso:</b> en el servidor de la app, para no pedirlo cada vez. Las copias de videos ya editados se borran solas a los 40 días.</li>
<li><b>Cómo quitar el acceso:</b> con «Desconectar» dentro de la app o en <a href="https://myaccount.google.com/permissions">los permisos de tu cuenta de Google</a>. Los archivos se quedan en Drive y su dueño puede borrarlos cuando quiera.</li></ul>
<p>El uso de la información que se recibe de las API de Google cumple la <a href="https://developers.google.com/terms/api-services-user-data-policy">Política de Datos del Usuario de los Servicios de las API de Google</a>, incluidos los requisitos de uso limitado.</p>
<p><a href="/nova-agents">Nova agents</a> · Última actualización: diciembre de 2026.</p>`);

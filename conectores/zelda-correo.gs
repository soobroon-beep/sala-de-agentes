/* ZELDA · tu correo y tus calendarios (Google Apps Script). Vive en TU cuenta de Google; nadie más lo ve.
   Qué hace cada 15 min: mira tu bandeja de entrada y tus calendarios y le manda a Zelda solo lo necesario
   (quién escribió, asunto y el inicio del correo). De los bancos manda solo monto, tipo y comercio.
   Nunca envía correos ni borra nada: lo único que escribe son BORRADORES, y solo cuando tú tocas «Guardar borrador».
   Para empezar: elige «conectar» arriba y toca Ejecutar. Para quitarlo: ejecuta «desconectar». */
const LLAVE = '__LLAVE__';
const ZELDA = 'https://sala-exito.soobroon.workers.dev/personal/ingest';
// Dominios de los que sí se leen movimientos. Agrega aquí el de tu banco si falta (lo que va después de la @).
const BANCOS = /(bbva|banamex|santander|banorte|hsbc|scotiabank|bancoazteca|inbursa|banregio|heybanco|bancoppel|afirme|banbajio|nu\.com\.mx|nubank|mercadopago|mercadolibre|paypal|klar|stori|uala|spinbyoxxo|openbank|revolut|stripe|clip\.mx)/i;

function conectar() {
  quitar_(); ScriptApp.newTrigger('revisar').timeBased().everyMinutes(15).create(); revisar(); Logger.log('Listo: Zelda ya puede ver tu correo y tus calendarios.');
}
function desconectar() { quitar_(); Logger.log('Listo: Zelda ya no recibe nada de tu correo.'); }
function quitar_() { ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t)); }

function revisar() {
  const r = manda_({mails: correos_(), money: dinero_(), events: citas_()}); if (!r || !r.cmds || !r.cmds.length) return;
  const done = [];
  r.cmds.forEach(c => { try { const t = GmailApp.getThreadById(c.thread); if (t) t.createDraftReply(String(c.text)); done.push(c.id); } catch (e) { done.push(c.id); } });
  if (done.length) manda_({done: done});
}
function manda_(o) {
  const r = UrlFetchApp.fetch(ZELDA, {method: 'post', contentType: 'application/json', headers: {Authorization: 'Bearer ' + LLAVE}, payload: JSON.stringify(o), muteHttpExceptions: true}), c = r.getResponseCode();
  if (c === 401) { quitar_(); throw new Error('La llave ya no sirve. Copia el código otra vez desde Nova Agents.'); }
  if (c !== 200) throw new Error('Zelda no contestó (' + c + '). Se reintenta en 15 minutos.');
  return JSON.parse(r.getContentText());
}
function correos_() {
  const yo = Session.getEffectiveUser().getEmail().toLowerCase(), out = [];
  GmailApp.search('in:inbox newer_than:14d -category:promotions -category:social', 0, 40).forEach(t => {
    const L = t.getMessages().filter(m => !m.isDraft()), m = L[L.length - 1]; if (!m) return; const de = m.getFrom(), dir = direccion_(de); if (dir === yo) return; // lo último lo escribiste tú
    const asunto = m.getSubject() || '(sin asunto)', banco = BANCOS.test(dominio_(dir)), snip = banco ? '' : m.getPlainBody().slice(0, 600).replace(/\s+/g, ' ').slice(0, 200); if (esCodigo_(asunto + ' ' + snip)) return;
    out.push({id: t.getId(), at: m.getDate().getTime(), from: de.replace(/<[^>]*>/, '').replace(/"/g, '').trim() || dir, addr: dir, dom: dominio_(dir), subject: asunto, snip: snip, bulk: !!(m.getHeader('List-Unsubscribe') || m.getHeader('List-Id')), bank: banco});
  });
  return out;
}
function dinero_() {
  const out = [];
  GmailApp.search('newer_than:2d {cargo compra transferencia depósito retiro pago abono}', 0, 30).forEach(t => t.getMessages().forEach(m => {
    const at = m.getDate().getTime(), dom = dominio_(direccion_(m.getFrom())); if (Date.now() - at > 2 * 864e5 || !BANCOS.test(dom)) return;
    if (!/d(marc|kim)=pass/i.test(m.getHeader('Authentication-Results') || '')) return; // correo que no viene de verdad del banco: se ignora
    const x = parseMoney(m.getSubject() + '. ' + m.getPlainBody().slice(0, 1500).replace(/\s+/g, ' ')); if (x) out.push({kind: x.kind, amt: x.amt, who: x.who, bank: dom.split('.').slice(-3)[0] === 'com' ? dom : dom.replace(/\.(com|net|org|mx).*$/, '').split('.').pop(), at: at});
  }));
  return out;
}
function citas_() {
  const a = new Date(Date.now() - 6 * 36e5), b = new Date(Date.now() + 15 * 864e5), out = [];
  CalendarApp.getAllCalendars().filter(c => c.isSelected() && !/festivo|holiday|cumplea|birthday/i.test(c.getName())).forEach(c => c.getEvents(a, b).slice(0, 40).forEach(e => out.push({id: e.getId(), title: e.getTitle(), start: e.getStartTime().getTime(), end: e.getEndTime().getTime(), allDay: e.isAllDayEvent(), cal: c.getName()})));
  return out;
}
const direccion_ = s => (/<([^>]+)>/.exec(s) || [0, s])[1].trim().toLowerCase();
const dominio_ = s => s.split('@').pop();
const esCodigo_ = s => isOTP(s);

/* Las mismas reglas del servidor (worker/zelda.mjs); una prueba revisa que no se separen */
const clip = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const mask = s => String(s || '').replace(/\+?\d(?:[\s().-]?\d){7,}/g, '•••');
const isOTP = s => /(?<![\p{L}])(c[oó]digos?(?! postal)|codes?|otp|token|clave din[aá]mica|verificaci[oó]n|verification|one[- ]time|nip|pin)(?![\p{L}])/iu.test(s) && /(^|[^\d$.,])\d{3}[\s-]?\d{1,5}(?![\d.,]*\d)/.test(s);
function parseMoney(text) { // «Compra por $1,250.00 en OXXO» → {kind, amt, who}
  const s = String(text || ''); if (isOTP(s) && !/\$/.test(s)) return null;
  const m = /(?:\$|MXN\s?|USD\s?)\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i.exec(s) || /(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s?(?:pesos|MXN)/i.exec(s); if (!m) return null;
  const amt = +m[1].replace(/,/g, ''); if (!(amt > 0) || amt > 1e8) return null;
  const bad = /(rechazad|declinad|no (?:fue|se) (?:proces|realiz)|cancelad|insuficiente)/i.test(s), inn = /(recibiste|te (?:depositaron|transfirieron|enviaron|abonaron)|dep[oó]sito (?:recibido|en tu|a tu)|abono|transferencia recibida|has recibido|devoluci[oó]n|reembolso|bonificaci[oó]n)/i.test(s), outt = /(compra|cargo|pagaste|retiro|enviaste|transferiste|transferencia (?:enviada|realizada)|pago (?:realizado|con|en|a|de)|gastaste|domiciliaci[oó]n)/i.test(s);
  const promo = /(hasta|gana|promoci[oó]n|descuento|aprovecha|pr[eé]stamo|cr[eé]dito preaprobado|meses sin intereses disponibles|oferta)/i.test(s); if (promo && !inn && !/(compra|cargo|retiro) (?:por|de) /i.test(s)) return null;
  if (!inn && !outt && !bad) return null;
  const w = /\b(?:en|a|de|con)\s+([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&.'*-]*(?:\s+[A-ZÁÉÍÓÚÑ0-9][\wÁÉÍÓÚÑáéíóúñ&.'*-]*){0,3})/.exec(s.slice(m.index + m[0].length)), who = w && !/^(tu|su|la|el|una?)$/i.test(w[1]) ? clip(mask(w[1]).replace(/[.,]$/, ''), 40) : '';
  return {kind: bad ? 'rechazo' : inn ? 'abono' : 'cargo', amt, who};
}

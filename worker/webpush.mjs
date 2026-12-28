/* Avisos al celular PROPIOS de la Sala (Web Push con llaves VAPID que se crean solas y se guardan en el KV de «sala-exito»).
   Mismo método estándar que usan todas las PWA; no depende de ningún otro servidor. */
const enc = new TextEncoder();
export const b64u = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64u = str => { const s = String(str).replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s + '='.repeat((4 - s.length % 4) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
const concat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
export const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com)$/;
export function sanSub(s) {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return null;
  try { const u = new URL(s.endpoint); if (u.protocol !== 'https:' || u.port || u.username || !PUSH_HOSTS.test(u.hostname)) return null; } catch { return null; }
  const k = s.keys || {}; if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 200 || k.auth.length > 60) return null;
  return {endpoint: s.endpoint, keys: {p256dh: k.p256dh, auth: k.auth}};
}
let mem = null;
export async function vapidKeys(env) {
  if (mem) return mem;
  let v = await env.KV.get('vapid', 'json');
  if (!v) { const kp = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']); v = {pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), jwk: await crypto.subtle.exportKey('jwk', kp.privateKey)}; await env.KV.put('vapid', JSON.stringify(v)); }
  return (mem = v);
}
async function vapidHeader(endpoint, v) {
  const key = await crypto.subtle.importKey('jwk', v.jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({typ: 'JWT', alg: 'ES256'}))), body = b64u(enc.encode(JSON.stringify({aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://soobroon-beep.github.io/sala-de-agentes/'})));
  const sig = await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, enc.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${v.pub}`;
}
async function hkdf(salt, ikm, info, len) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, k, len * 8)); }
export async function encryptPayload(sub, text) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const local = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: uaKey}, local.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: nonce}, key, concat(enc.encode(text), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
export async function sendPush(sub, msg, v) {
  const r = await fetch(sub.endpoint, {method: 'POST', headers: {'content-type': 'application/octet-stream', 'content-encoding': 'aes128gcm', ttl: '43200', urgency: 'high', topic: String(msg.tag || 'sala').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32), authorization: await vapidHeader(sub.endpoint, v)}, body: await encryptPayload(sub, JSON.stringify(msg))});
  return r.status;
}
/* Cada app tiene su propia lista de celulares y recibe SOLO lo suyo (InkBot: Taller de Éxito, clientes, publicaciones de Instagram y reels
   en la nube; Nova Agents: Tareas y Pendientes, Cripto Nahual, Ojos de Dios y lo demás). Decide la etiqueta: «exito…» es de InkBot; una nueva
   que no empiece así nunca cae en InkBot. «push:subs» es la lista de siempre y solo tenía el registro de InkBot. */
const LISTA = {inkbot: 'push:subs', nova: 'push:nova'};
export const appDe = m => /^exito(-|$)/.test((m && m.tag) || '') ? 'inkbot' : 'nova';
export const subsDe = async (env, app) => (await env.KV.get(LISTA[app], 'json')) || [];
export async function pushAll(env, msgs) {
  const listas = {inkbot: await subsDe(env, 'inkbot'), nova: await subsDe(env, 'nova')}; if (!listas.inkbot.length && !listas.nova.length) return 0;
  const v = await vapidKeys(env), dead = {inkbot: new Set(), nova: new Set()}; let sent = 0;
  for (const m of msgs.slice(0, 6)) {
    let app = appDe(m); if (app === 'inkbot' && !listas.inkbot.length) app = 'nova'; // sin InkBot registrado, los clientes no se pierden: el Taller también vive en Nova Agents. Al revés, nunca
    for (const s of listas[app]) { try { const st = await sendPush(s, m, v); if (st === 404 || st === 410) dead[app].add(s.endpoint); else if (st < 300) sent++; } catch {} }
  }
  for (const app of Object.keys(LISTA)) if (dead[app].size) await env.KV.put(LISTA[app], JSON.stringify(listas[app].filter(s => !dead[app].has(s.endpoint)))); // los que ya no existen (404/410) se borran solos
  return sent;
}
export async function addSub(env, sub, app = 'inkbot') {
  const s = sanSub(sub); if (!s || !LISTA[app]) return false; const otra = app === 'nova' ? 'inkbot' : 'nova', sin = l => l.filter(x => x.endpoint !== s.endpoint);
  await env.KV.put(LISTA[app], JSON.stringify(sin(await subsDe(env, app)).concat(s).slice(-8)));
  const o = await subsDe(env, otra), q = sin(o); if (q.length !== o.length) await env.KV.put(LISTA[otra], JSON.stringify(q)); // un registro es de una sola app
  return true;
}

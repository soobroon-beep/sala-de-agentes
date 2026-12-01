/* Identidad de GitHub Actions SIN llaves: cada corrida del flujo pide a GitHub un token firmado (OIDC) y el Worker revisa
   la firma con las llaves públicas de GitHub y que venga del repo sala-de-agentes. Nada secreto se guarda en el repo. */
import {unb64u} from './fbauth.mjs';
const dec = new TextDecoder(), enc = new TextEncoder();
const ISS = 'https://token.actions.githubusercontent.com', JWKS = ISS + '/.well-known/jwks';
export const REPO = 'soobroon-beep/sala-de-agentes', AUD = 'sala-exito';
let cache = null;
async function keyFor(kid, fetchFn, now) {
  if (!cache || now - cache.at > 3600e3 || (!cache.keys.has(kid) && now - cache.at > 60e3)) {
    const r = await fetchFn(JWKS); if (!r.ok) throw new Error('GitHub JWKS ' + r.status);
    const keys = new Map(); for (const k of ((await r.json()).keys || [])) { if (k.kty !== 'RSA' || !k.kid) continue; try { keys.set(k.kid, await crypto.subtle.importKey('jwk', {kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true}, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify'])); } catch {} }
    cache = {at: now, keys};
  }
  return cache.keys.get(kid) || null;
}
/* → {repo, ref, run} si el token es válido y viene de la rama main de sala-de-agentes; si no, null */
export async function verifyGitHub(token, {fetchFn = fetch, now = Date.now(), repo = REPO, aud = AUD} = {}) {
  try {
    if (typeof token !== 'string' || token.length > 8192) return null;
    const [h, b, s] = token.split('.'); if (!s) return null;
    const head = JSON.parse(dec.decode(unb64u(h))), p = JSON.parse(dec.decode(unb64u(b))), t = Math.floor(now / 1000);
    if (head.alg !== 'RS256' || p.iss !== ISS || (Array.isArray(p.aud) ? !p.aud.includes(aud) : p.aud !== aud)) return null;
    if (!(p.exp > t - 60) || !(p.nbf == null || p.nbf <= t + 60)) return null;
    if (String(p.repository).toLowerCase() !== repo.toLowerCase() || p.ref !== 'refs/heads/main') return null;
    const key = await keyFor(head.kid, fetchFn, now); if (!key) return null;
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(s), enc.encode(h + '.' + b))) return null;
    return {repo: p.repository, ref: p.ref, run: p.run_id};
  } catch { return null; }
}

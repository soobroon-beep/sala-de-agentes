/* Editor Pro · LETRA: acomoda los títulos con el ancho real de cada letra (sin abrir un navegador) */
'use strict';
const F = require('./recursos/letras.json');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const ancho = (t, f, px, sep = 0) => { const m = (F[f] || F.mont8).m; let w = 0; for (const c of String(t)) w += (m[c] != null ? m[c] : /\p{Extended_Pictographic}/u.test(c) ? 1.25 : .6) + sep; return w * px; };
const MAY = {anton: 1, bebas: 1, oswald: 1, serif: 1, mont: 1}; // letras que van en mayúsculas en los títulos
/* «Un *samurái* que…» → [{w, k}] */
function palabras(t, f) { let on = false; return String(t || '').trim().split(/\s+/).filter(Boolean).map(w => { const ini = /^[¿¡("«]*\*/.test(w), fin = /\*[.,;:!?)"»…]*$/.test(w); if (ini) on = true; const k = on; if (fin) on = false; w = w.replace(/\*/g, ''); return {w: MAY[f] ? w.toUpperCase() : w, k}; }).filter(x => x.w); }
/* renglones parejos dentro de un ancho, lo más grande posible */
function acomoda(ws, f, {w, max, min, lineas = 3, sep = 0, alto = 1e4, lh = 1}) {
  const esp = ancho(' ', f, 1) + sep, W = ws.map(x => ancho(x.w, f, 1, sep) + (x.k ? .12 : 0));
  for (let px = max; px >= min; px -= 2) {
    for (let n = 1; n <= lineas; n++) { // reparte en n renglones buscando que queden parejos
      if (n * px * lh > alto || n > ws.length) continue; const tot = W.reduce((a, b) => a + b, 0) + esp * (ws.length - 1), meta = tot / n, L = [[]]; let c = 0;
      W.forEach((x, i) => { const l = L[L.length - 1], q = c + (l.length ? esp : 0) + x; if (l.length && L.length < n && (q > w / px || Math.abs(q - meta) > Math.abs(c - meta))) { L.push([ws[i]]); c = x; } else { l.push(ws[i]); c = q; } });
      if (L.every(l => (l.reduce((a, x) => a + ancho(x.w, f, 1, sep) + (x.k ? .12 : 0), 0) + esp * (l.length - 1)) * px <= w)) return {px, L};
    }
  }
  const L = [[]]; let c = 0; ws.forEach((x, i) => { if (c + W[i] > w / min && L[L.length - 1].length) { L.push([]); c = 0; } L[L.length - 1].push(x); c += W[i] + esp; }); return {px: Math.min(min, w / Math.max(...W, .1)), L};
}
const css = f => `font-family:'${(F[f] || F.mont8).fam}';font-weight:${(F[f] || F.mont8).peso};${MAY[f] ? 'text-transform:uppercase;' : ''}`;
module.exports = {F, esc, ancho, palabras, acomoda, css, MAY};

/* «El mapa de liquidaciones»: una vez al día abre VORTEX de verdad, enciende su mapa de liquidaciones con Bitcoin en 4 horas, le toma la foto, la pone en
   el mismo marco del gráfico del día y escribe dónde están. Sin IA: las zonas del texto son las mismas que VORTEX marca en la imagen.
   Binance Futures no contesta desde GitHub (451) ni desde Cloudflare; su interés abierto se toma de los archivos públicos que Binance deja cada día
   (data.binance.vision), y VORTEX calcula el mapa con él igual que en tu pantalla. Sin esos archivos, VORTEX usa el volumen y tanto la imagen como el texto lo dicen. */
'use strict';
const path = require('path'), zlib = require('zlib'), G = require('./grafico.js');
const H = 36e5, DAY = 24 * H, TF = '4h', PER = 4 * H, VELAS = 190;
const usd = x => '$' + Math.round(x).toLocaleString('en-US'), pct = x => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)} %`, bien = x => typeof x === 'number' && isFinite(x);

/* ───────── interés abierto de Binance (archivos diarios, cada 5 minutos) ───────── */
function abreZip(b) { // un solo archivo adentro; los tamaños se leen del índice del final, que siempre los trae
  let f = b.length - 22; while (f >= 0 && b.readUInt32LE(f) !== 0x06054b50) f--; if (f < 0) throw new Error('zip dañado'); const c = b.readUInt32LE(f + 16); if (b.readUInt32LE(c) !== 0x02014b50) throw new Error('zip dañado');
  const m = b.readUInt16LE(c + 10), n = b.readUInt32LE(c + 20), l = b.readUInt32LE(c + 42), d = l + 30 + b.readUInt16LE(l + 26) + b.readUInt16LE(l + 28), x = b.subarray(d, d + n); return (m ? zlib.inflateRawSync(x) : x).toString('utf8');
}
/* una muestra por periodo, a la hora exacta en que empieza, como las entrega la API de Binance */
function muestras(csv, per = PER) {
  const L = csv.trim().split(/\r?\n/), q = L[0].split(','), a = q.indexOf('create_time'), b = q.indexOf('sum_open_interest_value'), o = new Map(); if (a < 0 || b < 0) return [];
  for (const r of L.slice(1)) { const c = r.split(','), t = Date.parse(c[a].trim().replace(' ', 'T') + 'Z'), v = +c[b], k = Math.floor(t / per) * per; if (t >= 0 && v > 0 && t - k <= 15 * 6e4 && !o.has(k)) o.set(k, v); } return [...o];
}
async function interes({sym = 'BTCUSDT', dias = 30, now = Date.now(), baja = fetch, log = console.log} = {}) {
  const D = Array.from({length: dias}, (_, i) => new Date(now - (i + 1) * DAY).toISOString().slice(0, 10)), uno = async d => { try { const r = await baja(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${d}.zip`, {signal: AbortSignal.timeout(20e3)}); return r.ok ? muestras(abreZip(Buffer.from(await r.arrayBuffer()))) : []; } catch { return []; } };
  const P = []; for (let i = 0; i < D.length; i += 6) P.push(...(await Promise.all(D.slice(i, i + 6).map(uno))).flat()); P.sort((x, y) => x[0] - y[0]);
  const u = P.length ? P[P.length - 1][0] : 0, ok = P.length >= 90 && now - u < 3 * DAY; log(`  interés abierto de Binance: ${P.length} muestras${u ? ', la última de hace ' + Math.round((now - u) / H) + ' h' : ''}${ok ? '' : '. No alcanza: el mapa sale con volumen'}`);
  return ok ? P.map(([t, v]) => ({symbol: sym, timestamp: t, sumOpenInterestValue: String(v)})) : null;
}

/* ───────── lectura y texto ───────── */
/* C: las zonas que VORTEX marcó en la foto {up: [{p, v}], dn: […]}. Cuál pesa más se decide con la más fuerte de cada lado. */
function lectura(C, precio) {
  const Z = a => (a || []).filter(q => bien(q.p) && q.v > 0).map(q => ({p: q.p, v: q.v, d: (q.p / precio - 1) * 100})), cerca = a => a.slice().sort((x, y) => Math.abs(x.d) - Math.abs(y.d)), up = Z(C.up), dn = Z(C.dn); if (!up.length && !dn.length) throw new Error('el mapa no marcó ninguna zona');
  const max = a => a.reduce((m, q) => !m || q.v > m.v ? q : m, null), a = max(up), b = max(dn), r = a && b ? a.v / b.v : a ? 9 : 0, lado = r > 1.15 ? 1 : r < 1 / 1.15 ? -1 : 0; return {up: cerca(up), dn: cerca(dn), fuerte: lado > 0 ? a : lado < 0 ? b : null, lado};
}
const HOLA = ['Mapa de liquidaciones de Bitcoin.', '¿Dónde están las liquidaciones de Bitcoin?', 'Así están las liquidaciones de Bitcoin.'];
const rotulo = R => R.lado ? `Zona más cargada: ${usd(R.fuerte.p)}, ${R.lado > 0 ? 'arriba' : 'abajo'}` : 'Zonas parejas arriba y abajo';
/* L: {precio, d24, R: lectura, src: 'oi' | 'vol'} */
function textos({L, dia = 0}) {
  const {R} = L, h = HOLA[dia % 3], z = q => `${usd(q.p)} (${pct(q.d)})`, lista = a => a.map(z).join(' y '), cabe = P => P.filter(Boolean).join('\n\n');
  const ar = R.up.length ? `Arriba: cortos en ${lista(R.up)}.` : 'Arriba no se marca ninguna zona fuerte.', ab = R.dn.length ? `Abajo: largos en ${lista(R.dn)}.` : 'Abajo no se marca ninguna zona fuerte.';
  const peso = R.lado > 0 ? `La zona más cargada está arriba, en ${usd(R.fuerte.p)}.` : R.lado < 0 ? `La zona más cargada está abajo, en ${usd(R.fuerte.p)}.` : 'Están parejas: no pesa más un lado que el otro.', ojo = 'El precio suele buscar esa liquidez, pero no es una garantía.';
  let x = cabe([`${h} Precio: ${usd(L.precio)}.`, ar + '\n' + ab, peso, ojo]); if ([...x].length > 275) x = cabe([`${h} Precio: ${usd(L.precio)}.`, ar + '\n' + ab, peso]);
  const si = R.lado > 0 ? 'Si el precio sube hasta ahí, a esos cortos los cierran a la fuerza comprando, y eso puede acelerar la subida.' : R.lado < 0 ? 'Si el precio baja hasta ahí, a esos largos los cierran a la fuerza vendiendo, y eso puede acelerar la caída.' : 'El primer lado que el precio toque puede provocar un movimiento rápido.';
  const dc = cabe([`**${h}** Precio: ${usd(L.precio)} (${pct(L.d24)} en 24 horas). Gráfico de 4 horas.`, ar + '\n' + ab, `${peso} ${si}`, 'Cómo leerlo: mientras más amarilla la franja, más posiciones se liquidarían en ese precio. Las etiquetas verdes son cortos y las rojas son largos.', `Es una estimación de VORTEX con ${L.src === 'oi' ? 'el interés abierto de Binance Futures' : 'el volumen de Binance'}. ${ojo}`, '¿Qué zona creen que toque primero?']);
  return {x, dc};
}

/* ───────── la foto ───────── */
/* de tu pestaña solo se toman las velas con tus colores y cómo tienes configurado el mapa; sin los demás indicadores, para que las zonas se lean */
function soloMapa(tab) { const s = tab.snap || {}, P = Object.assign({}, (s.stdParams || {}).liqmap, {prof: 'Sí', marks: 'Sí', real: 'No'}); return {tab: {tf: TF, luz: tab.luz, snap: {indicators: {liqmap: true}, stdParams: {liqmap: P}, stdHide: {}, candleZ: {}, pine: [], chartStyle: s.chartStyle || {}, ctype: s.ctype || 'candles'}}, pro: {}, mios: []}; }
/* medida del gráfico: la misma forma que su hueco en el marco, para que no se corte nada, y letras que se lean en el celular */
const ANCHO = 800, ALTO = Math.round(ANCHO * 691 / 1529) + 22; // los 22 de más son la franja vacía de arriba: el marco los recorta
async function toma(p, {conOi, log}) {
  await p.evaluate(t => window.__vx(`(() => { candles = []; state.interval = ${JSON.stringify(t)}; state.symbol = ''; selectSymbol('BTCUSDT'); })()`), TF);
  await p.waitForFunction(() => window.__vx(`state.symbol === 'BTCUSDT' && candles.length > 150 && !!ind.lm`), null, {timeout: 40e3, polling: 400});
  if (conOi) await p.waitForFunction(() => window.__vx(`ind.lm.src === 'oi'`), null, {timeout: 20e3, polling: 400}).catch(() => log('  VORTEX no alcanzó a usar el interés abierto: el mapa sale con volumen'));
  /* la escala se abre hasta donde estén las zonas más fuertes (a 15 % o menos del precio): si una queda pegada al borde, VORTEX no la marca y el texto diría que la más cargada es otra */
  const B = await p.evaluate(V => window.__vx(`(() => { stopMotion(); PR.cd = 'off'; visible = ${V}; pan = -Math.round(${V} * .22); const q = candles.slice(-Math.round(${V} * .78)), c = q[q.length - 1].c, a = Math.min(...q.map(x => x.l)), b = Math.max(...q.map(x => x.h)), lo = Math.min(a, c * .85), hi = Math.max(b, c * 1.15), C = CCTIndicators.liqClusters(ind.lm, c, 2, lo, hi), P = [...C.up, ...C.dn].map(z => z.p), m = Math.min(a, c * .955, ...P), M = Math.max(b, c * 1.045, ...P), d = M - m; priceMan = {min: m - d * .15, max: M + d * .08}; render(); return [lo, hi]; })()`), VELAS); await new Promise(o => setTimeout(o, 800));
  const r = await p.evaluate(([W, A, B]) => window.__vx(`(() => { const ver = []; /* se anotan las zonas que VORTEX dibuja en ESTA foto: el texto no puede decir otra cosa */
    const I = CCTIndicators, f = I.liqClusters; I.liqClusters = (m, c, k) => { const C = f(m, c, k, ${B[0]}, ${B[1]}); ver.push(C); return C; }; let c; try { c = CCT_shareHost.shot(${W}, ${A}, 4, false); } finally { I.liqClusters = f; } const C = ver[0]; if (!c || !C) return null; const z = a => a.map(q => ({p: q.p, v: q.v})), n = candles.length;
    return {img: c.toDataURL('image/png'), C: {up: z(C.up), dn: z(C.dn)}, src: ind.lm.src, t: candles[n - 1].t, precio: candles[n - 1].c, antes: candles[n - 7].c}; })()`), [ANCHO, ALTO, B]);
  if (!r) throw new Error('VORTEX no entregó el mapa'); if (Date.now() - r.t > PER + 40 * 6e4) throw new Error('las velas no están al día'); return r;
}
async function produce({vx, dir, dia, trae = G.trae, oi, ejemplo, log = console.log}) {
  const I = oi === undefined ? await interes({log}) : oi, {p, cierra} = await G.abre(soloMapa((vx && vx.tab) || {}), {log, trae: async u => /fapi\.binance\.com\/futures\/data\/openInterestHist\?symbol=BTCUSDT&period=4h/.test(decodeURIComponent(u)) ? I : trae(u)}); // directo o por el servidor de VORTEX: la app prueba los dos caminos
  const cuando = new Date().toLocaleString('es-MX', {timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}) + ', hora de México';
  try { const r = await toma(p, {conOi: !!I, log}), R = lectura(r.C, r.precio), L = {sym: 'BTCUSDT', tf: TF, precio: r.precio, nube: {precio: r.precio}, d24: (r.precio / r.antes - 1) * 100, R, src: r.src, que: 'Liquidaciones', rotulo: rotulo(R)}; return {foto: await G.enmarca(p, {img: r.img, L}, path.join(dir, 'liquidaciones.jpg'), {cuando, ejemplo}), L, txt: textos({L, dia})}; } finally { await cierra(); }
}
module.exports = {abreZip, muestras, interes, lectura, rotulo, textos, soloMapa, produce};

/* SALA DE AGENTES · «Ojos de Dios» — radar de cambios de mercado (cripto + bolsa), 24/7 en GitHub Actions.
   Cada 30 min seis agentes revisan TODO con fuentes gratis y le pasan su lectura al Oráculo:
   · Orión      — estructura en 4 h de BTC, ETH, S&P 500 y Nasdaq (nube EMA 100, rupturas, money flow, volumen)
   · Leviatán   — ballenas y flujos: compras/ventas agresivas, prima de Coinbase (EE. UU.), open interest, funding,
                  posiciones long/short, liquidaciones y entrada de stablecoins
   · Pulso      — miedo y codicia (cripto), VIX, dólar (DXY) y bonos a 10 años
   · Heraldo    — noticias cripto (CoinDesk, Cointelegraph, Decrypt, The Block, Bitcoin Magazine) leídas por la IA
   · Atlas      — noticias globales (Fed, aranceles, guerras, inflación, regulación, bolsa) leídas por la IA
   · Cronos     — calendario económico de alto impacto (EE. UU.) que puede mover todo
   · Oráculo    — junta todo: si varias señales independientes apuntan al MISMO lado y contra la tendencia de 4 h
                  dos revisiones seguidas, te manda una notificación al celular («pocas y fuertes»).
   No opera ni da consejos de inversión: avisa que hay confluencias de un posible cambio. Después mide si acertó.
   Estado en users/<tú>/data/radar_srv (a través del servidor de la Sala, con la identidad firmada de GitHub). */
'use strict';
const TZ = 'America/Mexico_City';
const WORKER = process.env.EXITO_URL || 'https://sala-exito.soobroon.workers.dev';
const DRY = process.argv.includes('--dry');
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const clip = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
const UA = {'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36', accept: '*/*'};

async function get(url, {json = true, timeout = 20e3, tries = 2, headers = {}} = {}) {
  let last;
  for (let t = 0; t < tries; t++) {
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), timeout);
      const r = await fetch(url, {headers: Object.assign({}, UA, headers), signal: ac.signal}).finally(() => clearTimeout(to));
      if (!r.ok) throw new Error(r.status + ' ' + url.split('/')[2]);
      return json ? await r.json() : await r.text();
    } catch (e) { last = e; await sleep(800 * (t + 1)); }
  }
  throw last;
}

/* ───────── matemáticas de velas ───────── */
function ema(v, n) { const k = 2 / (n + 1), o = []; let e = v[0]; for (let i = 0; i < v.length; i++) { e = i ? v[i] * k + e * (1 - k) : v[i]; o.push(e); } return o; }
function atr(c, n = 14) { const tr = c.map((x, i) => i ? Math.max(x.h - x.l, Math.abs(x.h - c[i - 1].c), Math.abs(x.l - c[i - 1].c)) : x.h - x.l); return ema(tr, n); }
function mfi(c, n = 14) { // money flow (oscilador de dinero que entra/sale)
  const out = new Array(c.length).fill(50);
  for (let i = n; i < c.length; i++) { let up = 0, dn = 0; for (let k = i - n + 1; k <= i; k++) { const tp = (c[k].h + c[k].l + c[k].c) / 3, tp0 = (c[k - 1].h + c[k - 1].l + c[k - 1].c) / 3, f = tp * c[k].v; if (tp > tp0) up += f; else if (tp < tp0) dn += f; } out[i] = dn ? 100 - 100 / (1 + up / dn) : 100; }
  return out;
}
function group(c, n) { // 1 h → 4 h
  const o = []; for (let i = c.length % n; i + n <= c.length; i += n) { const s = c.slice(i, i + n); o.push({t: s[0].t, o: s[0].o, h: Math.max(...s.map(x => x.h)), l: Math.min(...s.map(x => x.l)), c: s[n - 1].c, v: s.reduce((a, x) => a + x.v, 0)}); }
  return o;
}
/* Lectura de estructura en 4 h de un activo → {score -2..2, regime -1/0/1, notes} */
function structure(c, name) {
  if (!c || c.length < 120) return null;
  const cl = c.map(x => x.c), e = ema(cl, 100), a = atr(c), m = mfi(c), L = c.length - 1, notes = [];
  const slope = (e[L] - e[L - 6]) / a[L], above = cl[L] > e[L], dist = (cl[L] - e[L]) / a[L];
  const regime = above && slope > .15 ? 1 : !above && slope < -.15 ? -1 : 0;
  let s = 0;
  const crossUp = cl.slice(L - 2).some((x, i) => x > e[L - 2 + i]) && cl[L - 4] < e[L - 4] && above, crossDn = cl.slice(L - 2).some((x, i) => x < e[L - 2 + i]) && cl[L - 4] > e[L - 4] && !above;
  if (crossUp) { s += 1.2; notes.push(`${name} cruzó arriba de la nube de 100 (4 h)`); } else if (crossDn) { s -= 1.2; notes.push(`${name} perdió la nube de 100 (4 h)`); }
  const hi = Math.max(...c.slice(L - 23, L - 2).map(x => x.h)), lo = Math.min(...c.slice(L - 23, L - 2).map(x => x.l));
  if (cl[L] > hi) { s += .8; notes.push(`${name} rompió su máximo de ~4 días`); } else if (cl[L] < lo) { s -= .8; notes.push(`${name} rompió su mínimo de ~4 días`); }
  const roc = (cl[L] - cl[L - 3]) / a[L]; if (Math.abs(roc) > 1.6) { s += Math.sign(roc) * .5; notes.push(`${name} ${roc > 0 ? 'subió' : 'cayó'} fuerte en 12 h (${(roc).toFixed(1)}× su rango normal)`); }
  if (m[L - 1] < 22 && m[L] > m[L - 1] + 3) { s += .6; notes.push(`${name}: money flow salió de sobreventa`); } else if (m[L - 1] > 78 && m[L] < m[L - 1] - 3) { s -= .6; notes.push(`${name}: money flow salió de sobrecompra`); }
  const vAvg = c.slice(L - 20, L).reduce((x, y) => x + y.v, 0) / 20; if (c[L].v > vAvg * 2.2 && Math.abs(cl[L] - c[L].o) > a[L] * .6) { s += Math.sign(cl[L] - c[L].o) * .5; notes.push(`${name}: volumen ${(c[L].v / vAvg).toFixed(1)}× lo normal en la última vela`); }
  return {score: clamp(s, -2, 2), regime, dist: +dist.toFixed(2), price: cl[L], ema100: e[L], mfi: Math.round(m[L]), notes};
}

/* ───────── fuentes ───────── */
const binance4h = async sym => (await get(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=4h&limit=300`)).map(k => ({t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5], tb: +k[9]}));
// Yahoo limita a los servidores de GitHub si se le pregunta todo a la vez: se pregunta en fila, se alterna el host
// y, si aún así no responde, se usa Stooq (velas diarias) para no quedarse sin bolsa.
let yq = Promise.resolve(); const ycache = {};
const CNBC = {'^GSPC': '.SPX', '^IXIC': '.IXIC', '^VIX': '.VIX', 'DX-Y.NYB': '.DXY', '^TNX': 'US10Y'};
const STOOQ = {'^GSPC': '^spx', '^IXIC': '^ndq', '^VIX': 'vi.f', 'DX-Y.NYB': 'dx.f', '^TNX': '10usy.b'};
function yahoo(sym) {
  if (ycache[sym]) return ycache[sym];
  const job = yq.then(async () => {
    let last;
    for (const host of ['query2', 'query1']) {
      try {
        const j = await get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1h&range=90d`, {tries: 1}), r = j.chart.result[0], q = r.indicators.quote[0];
        return r.timestamp.map((t, i) => ({t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i] || 0})).filter(x => x.c != null && x.h != null);
      } catch (e) { last = e; await sleep(2500); }
    }
    if (CNBC[sym]) { // CNBC: velas intradía (se juntan en bloques de 4 h por hora real)
      for (const rng of ['1M', '5D']) {
        try {
          const j = await get(`https://ts-api.cnbc.com/harmony/app/charts/${rng}.json?symbol=${encodeURIComponent(CNBC[sym])}`, {tries: 1}), bars = ((j.barData || {}).priceBars || []).map(b => ({t: +b.tradeTimeinMills, o: +b.open, h: +b.high, l: +b.low, c: +b.close, v: +b.volume || 0})).filter(b => isFinite(b.c) && b.c > 0 && b.t);
          if (bars.length > 30) { bars.bucket = true; return bars; }
        } catch (e) { last = e; }
      }
    }
    if (STOOQ[sym]) {
      const csv = await get(`https://stooq.com/q/d/l/?s=${encodeURIComponent(STOOQ[sym])}&i=d`, {json: false}), rows = csv.trim().split('\n').slice(1).map(l => l.split(','));
      const c = rows.map(r => ({t: Date.parse(r[0]), o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] || 0})).filter(x => isFinite(x.c) && x.c > 0);
      if (c.length > 50) { c.daily = true; return c; }
    }
    throw last;
  });
  yq = job.catch(() => {}).then(() => sleep(1200));
  return (ycache[sym] = job);
}
function by4h(c) { // velas de cualquier tamaño → bloques de 4 h por hora real
  const m = new Map(); for (const x of c) { const k = Math.floor(x.t / 144e5); const b = m.get(k); if (!b) m.set(k, Object.assign({}, x)); else { b.h = Math.max(b.h, x.h); b.l = Math.min(b.l, x.l); b.c = x.c; b.v += x.v; } }
  return [...m.values()].sort((a, b) => a.t - b.t);
}
const to4h = c => c.daily ? c : c.bucket ? by4h(c) : group(c, 4);

/* ═════════ Orión · estructura 4 h ═════════ */
async function orion() {
  const out = {id: 'orion', assets: {}, notes: [], errs: []}, W8 = {BTC: .45, ETH: .2, SPX: .2, NDX: .15};
  const tasks = {BTC: () => binance4h('BTCUSDT'), ETH: () => binance4h('ETHUSDT'), SPX: async () => to4h(await yahoo('^GSPC')), NDX: async () => to4h(await yahoo('^IXIC'))};
  const names = {BTC: 'Bitcoin', ETH: 'Ethereum', SPX: 'S&P 500', NDX: 'Nasdaq'};
  let s = 0, wsum = 0;
  await Promise.all(Object.entries(tasks).map(async ([k, fn]) => {
    try { const c = await fn(), r = structure(c, names[k] + (c.daily ? ' (diario)' : '')); if (!r) throw new Error('pocas velas'); out.assets[k] = Object.assign(r, {candles: k === 'BTC' ? c.slice(-60).map(x => [x.t, +x.c.toFixed(0)]) : undefined}); s += r.score * W8[k]; wsum += W8[k]; out.notes.push(...r.notes); }
    catch (e) { out.errs.push(`${k}: ${clip(e.message, 60)}`); }
  }));
  out.score = wsum ? clamp(s / wsum, -2, 2) : 0; out.conf = clamp(wsum, 0, 1); out.ok = wsum > 0;
  out.regime = out.assets.BTC ? out.assets.BTC.regime : 0;
  if (!out.notes.length && out.ok) out.notes.push(`Sin rupturas: BTC ${out.regime > 0 ? 'arriba' : out.regime < 0 ? 'abajo' : 'pegado a'} de la nube de 100 en 4 h`);
  return out;
}

/* ═════════ Leviatán · ballenas y flujos (fuentes gratis) ═════════ */
async function leviatan(btc4h) {
  const out = {id: 'leviatan', notes: [], errs: [], data: {}}; let s = 0, n = 0;
  // 1) compras/ventas agresivas en spot (quién está pegándole al mercado) en las últimas 2 velas de 4 h
  try {
    const c = btc4h || await binance4h('BTCUSDT'), L = c.length - 1, tb = (c[L].tb + c[L - 1].tb) / (c[L].v + c[L - 1].v), base = c.slice(L - 30, L - 1).reduce((a, x) => a + x.tb / x.v, 0) / 29;
    const d = tb - base; out.data.taker = +tb.toFixed(3);
    if (Math.abs(d) > .025) { s += clamp(d / .025, -2, 2) * .5; out.notes.push(`Órdenes agresivas de ${d > 0 ? 'COMPRA' : 'VENTA'} en spot: ${(tb * 100).toFixed(1)}% vs ${(base * 100).toFixed(1)}% normal`); }
    n++;
  } catch (e) { out.errs.push('taker: ' + clip(e.message, 50)); }
  // 2) prima de Coinbase: si EE. UU. (instituciones, ETFs) paga más que el resto del mundo, están comprando
  try {
    const [cb, bn] = await Promise.all([get('https://api.exchange.coinbase.com/products/BTC-USD/ticker'), get('https://data-api.binance.vision/api/v3/ticker/price?symbol=BTCUSDT')]);
    const prem = (+cb.price / +bn.price - 1) * 100; out.data.coinbasePrem = +prem.toFixed(3);
    if (Math.abs(prem) > .06) { s += clamp(prem / .06, -2, 2) * .5; out.notes.push(`Prima de Coinbase ${prem > 0 ? '+' : ''}${prem.toFixed(2)}%: ${prem > 0 ? 'ballenas de EE. UU. comprando' : 'ballenas de EE. UU. vendiendo'}`); }
    n++;
  } catch (e) { out.errs.push('coinbase: ' + clip(e.message, 50)); }
  // 3) derivados (OKX): open interest vs precio, funding y long/short de cuentas
  try {
    const oi = (await get('https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-volume?ccy=BTC&period=1H')).data.map(r => ({t: +r[0], oi: +r[1]})).sort((a, b) => a.t - b.t);
    const px = await get('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=30'), p0 = +px[px.length - 13][4], p1 = +px[px.length - 1][4];
    const o1 = oi[oi.length - 1].oi, o0 = oi[Math.max(0, oi.length - 13)].oi, dOI = (o1 / o0 - 1) * 100, dP = (p1 / p0 - 1) * 100; out.data.oi12h = +dOI.toFixed(2); out.data.px12h = +dP.toFixed(2);
    if (dOI > 3 && dP < -1) { s -= .8; out.notes.push(`Open interest +${dOI.toFixed(1)}% mientras el precio cae ${dP.toFixed(1)}%: entran shorts grandes`); }
    else if (dOI > 3 && dP > 1) { s += .6; out.notes.push(`Open interest +${dOI.toFixed(1)}% con precio +${dP.toFixed(1)}%: entran longs grandes`); }
    else if (dOI < -4 && dP < -2) { s += .4; out.notes.push(`Open interest ${dOI.toFixed(1)}% con caída: los longs ya se liquidaron (posible capitulación)`); }
    else if (dOI < -4 && dP > 2) { s -= .3; out.notes.push(`Subida con open interest ${dOI.toFixed(1)}%: es cierre de shorts, no dinero nuevo`); }
    n++;
  } catch (e) { out.errs.push('open interest: ' + clip(e.message, 50)); }
  try {
    const f = +(await get('https://www.okx.com/api/v5/public/funding-rate?instId=BTC-USDT-SWAP')).data[0].fundingRate * 100; out.data.funding = +f.toFixed(4);
    if (f > .03) { s -= .6; out.notes.push(`Funding alto (${f.toFixed(3)}%): demasiados longs apalancados, riesgo de barrida hacia abajo`); }
    else if (f < -.01) { s += .6; out.notes.push(`Funding negativo (${f.toFixed(3)}%): demasiados shorts, riesgo de squeeze hacia arriba`); }
    n++;
  } catch (e) {
    try { const h = await (await fetch('https://api.hyperliquid.xyz/info', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({type: 'metaAndAssetCtxs'})})).json(), i = h[0].universe.findIndex(u => u.name === 'BTC'), f = +h[1][i].funding * 100 * 8; out.data.funding = +f.toFixed(4);
      if (f > .03) { s -= .6; out.notes.push(`Funding alto (${f.toFixed(3)}%/8 h)`); } else if (f < -.01) { s += .6; out.notes.push(`Funding negativo (${f.toFixed(3)}%/8 h)`); } n++; }
    catch (e2) { out.errs.push('funding: ' + clip(e.message, 40)); }
  }
  try {
    const ls = (await get('https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=BTC&period=1H')).data, r = +ls[0][1]; out.data.longShort = +r.toFixed(2);
    if (r > 2.6) { s -= .4; out.notes.push(`${r.toFixed(1)} cuentas en long por cada short: la masa está de un lado (contrario: bajista)`); }
    else if (r < .9) { s += .4; out.notes.push(`Más cuentas en short que en long (${r.toFixed(2)}): combustible para subir`); }
  } catch (e) { out.errs.push('long/short: ' + clip(e.message, 40)); }
  // 4) liquidaciones grandes recientes (capitulación de un lado)
  try {
    const lq = (await get('https://www.okx.com/api/v5/public/liquidation-orders?instType=SWAP&uly=BTC-USDT&state=filled&limit=100')).data[0].details || [], since = Date.now() - 4 * 3600e3;
    let longs = 0, shorts = 0; lq.filter(x => +x.ts > since).forEach(x => { const usd = +x.sz * 0.01 * +x.bkPx; if (x.posSide === 'long' || (x.posSide !== 'short' && x.side === 'sell')) longs += usd; else shorts += usd; });
    out.data.liqL = Math.round(longs); out.data.liqS = Math.round(shorts);
    if (longs > 5e6 && longs > shorts * 3) { s += .3; out.notes.push(`Barrida de longs en 4 h (~$${(longs / 1e6).toFixed(1)} M): suele marcar suelo de corto plazo`); }
    else if (shorts > 5e6 && shorts > longs * 3) { s -= .3; out.notes.push(`Barrida de shorts en 4 h (~$${(shorts / 1e6).toFixed(1)} M): suele marcar techo de corto plazo`); }
  } catch (e) { out.errs.push('liquidaciones: ' + clip(e.message, 40)); }
  // 5) stablecoins: dinero nuevo listo para entrar al mercado
  try {
    const all = await get('https://stablecoins.llama.fi/stablecoincharts/all'), L = all.length - 1, v = x => +((x.totalCirculatingUSD || x.totalCirculating || {}).peggedUSD || 0), d7 = (v(all[L]) / v(all[L - 7]) - 1) * 100; out.data.stable7d = +d7.toFixed(2);
    if (d7 > .8) { s += .5; out.notes.push(`Stablecoins +${d7.toFixed(1)}% en 7 días: está entrando dinero nuevo al ecosistema`); } else if (d7 < -.6) { s -= .5; out.notes.push(`Stablecoins ${d7.toFixed(1)}% en 7 días: sale dinero del ecosistema`); }
    n++;
  } catch (e) { out.errs.push('stablecoins: ' + clip(e.message, 40)); }
  out.ok = n >= 2; out.score = clamp(s, -2, 2); out.conf = clamp(n / 5, 0, 1);
  if (!out.notes.length && out.ok) out.notes.push('Flujos sin nada fuera de lo normal');
  return out;
}

/* ═════════ Pulso · sentimiento y riesgo global ═════════ */
async function pulso() {
  const out = {id: 'pulso', notes: [], errs: [], data: {}}; let s = 0, n = 0;
  try {
    const f = (await get('https://api.alternative.me/fng/?limit=8')).data.map(x => +x.value), now = f[0], wk = f[7]; out.data.fng = now; out.data.fng7 = wk;
    if (now <= 20) { s += now > f[1] ? 1 : .6; out.notes.push(`Miedo extremo (${now}): las grandes subidas suelen nacer aquí${now > f[1] ? ' y ya empieza a girar' : ''}`); }
    else if (now >= 80) { s -= now < f[1] ? 1 : .6; out.notes.push(`Codicia extrema (${now}): zona típica de techo${now < f[1] ? ' y ya empieza a bajar' : ''}`); }
    else if (Math.abs(now - wk) >= 20) { s += (now > wk ? .3 : -.3); out.notes.push(`Miedo/codicia cambió de ${wk} a ${now} en una semana`); }
    n++;
  } catch (e) { out.errs.push('miedo y codicia: ' + clip(e.message, 40)); }
  const chg = async (sym, h) => { const c = await yahoo(sym), L = c.length - 1, tgt = c[L].t - h * 3600e3 * (c.daily ? 1.4 : 1); let b = c[0]; for (const x of c) if (x.t <= tgt) b = x; return {last: c[L].c, pct: (c[L].c / b.c - 1) * 100}; };
  try {
    const v = await chg('^VIX', 24); out.data.vix = +v.last.toFixed(1);
    if (v.last > 25 && v.pct > 12) { s -= .8; out.notes.push(`VIX en ${v.last.toFixed(1)} y subiendo ${v.pct.toFixed(0)}%: pánico en la bolsa (risk-off)`); }
    else if (v.last > 22 && v.pct < -12) { s += .6; out.notes.push(`VIX bajando ${v.pct.toFixed(0)}% desde ${v.last.toFixed(1)}: se calma el pánico (risk-on)`); }
    else if (v.last < 14) out.notes.push(`VIX muy bajo (${v.last.toFixed(1)}): bolsa confiada`);
    n++;
  } catch (e) { out.errs.push('VIX: ' + clip(e.message, 40)); }
  try {
    const d = await chg('DX-Y.NYB', 24); out.data.dxy = +d.last.toFixed(2);
    if (d.pct > .6) { s -= .5; out.notes.push(`Dólar (DXY) +${d.pct.toFixed(2)}% en un día: presión para cripto y bolsa`); } else if (d.pct < -.6) { s += .5; out.notes.push(`Dólar (DXY) ${d.pct.toFixed(2)}% en un día: viento a favor para cripto`); }
    n++;
  } catch (e) { out.errs.push('DXY: ' + clip(e.message, 40)); }
  try {
    const t = await chg('^TNX', 24); out.data.us10y = +t.last.toFixed(2);
    if (t.pct > 3) { s -= .3; out.notes.push(`Bono a 10 años sube fuerte (${t.last.toFixed(2)}%)`); } else if (t.pct < -3) { s += .3; out.notes.push(`Bono a 10 años baja fuerte (${t.last.toFixed(2)}%)`); }
  } catch (e) { out.errs.push('bonos: ' + clip(e.message, 40)); }
  out.ok = n >= 1; out.score = clamp(s, -2, 2); out.conf = clamp(n / 3, 0, 1);
  if (!out.notes.length && out.ok) out.notes.push('Sentimiento sin extremos');
  return out;
}

/* ═════════ noticias (RSS) ═════════ */
function rss(xml, source) {
  const items = [], re = /<item[\s>][\s\S]*?<\/item>/gi; let m;
  const tag = (s, t) => { const x = s.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return x ? x[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : ''; };
  while ((m = re.exec(xml))) { const s = m[0], t = Date.parse(tag(s, 'pubDate') || tag(s, 'dc:date') || ''); items.push({title: clip(tag(s, 'title'), 200), src: tag(s, 'source') || source, t: isFinite(t) ? t : 0}); }
  return items;
}
async function feeds(list, hours) {
  const since = Date.now() - hours * 3600e3, all = [], errs = [];
  await Promise.all(list.map(async ([name, url]) => { try { rss(await get(url, {json: false, timeout: 15e3}), name).forEach(x => { if (x.t >= since && x.title) all.push(x); }); } catch (e) { errs.push(name + ': ' + clip(e.message, 40)); } }));
  const seen = new Set(); return {items: all.sort((a, b) => b.t - a.t).filter(x => { const k = x.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 50); if (seen.has(k)) return false; seen.add(k); return true; }), errs};
}
const CRYPTO_FEEDS = [['CoinDesk', 'https://www.coindesk.com/arc/outboundfeeds/rss/'], ['Cointelegraph', 'https://cointelegraph.com/rss'], ['Decrypt', 'https://decrypt.co/feed'], ['The Block', 'https://www.theblock.co/rss.xml'], ['Bitcoin Magazine', 'https://bitcoinmagazine.com/.rss/full/'], ['CryptoSlate', 'https://cryptoslate.com/feed/']];
const gnews = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:1d')}&hl=en-US&gl=US&ceid=US:en`;
const WORLD_FEEDS = [['Fed', gnews('Federal Reserve OR Powell OR rate cut OR rate hike')], ['Inflación', gnews('CPI OR inflation OR jobs report OR nonfarm payrolls')], ['Aranceles', gnews('tariffs OR trade war OR sanctions')],
  ['Geopolítica', gnews('war OR missile OR invasion OR ceasefire')], ['Bolsa', gnews('stock market selloff OR rally OR Wall Street')], ['Regulación', gnews('SEC crypto OR bitcoin ETF OR stablecoin bill OR crypto regulation')], ['Ballenas', gnews('bitcoin whales OR BlackRock bitcoin OR MicroStrategy OR Strategy buys bitcoin OR ETF inflows OR ETF outflows')]];

let groqMod = null;
async function aiJSON(system, user) { groqMod = groqMod || await import('../worker/groq.mjs'); return groqMod.groqJSON(process.env.GROQ_KEY, system, user, {temperature: .2, max: 2200, maxWaitMs: 90e3}); }

async function readNews(id, items, focus) {
  const out = {id, notes: [], errs: [], items: []};
  if (!items.length) { out.ok = true; out.score = 0; out.conf = .3; out.notes.push('Sin noticias nuevas en las últimas horas'); return out; }
  const list = items.slice(0, 40), sys = `Eres analista de mercados. Lees titulares y juzgas SOLO su posible efecto en ${focus} en las próximas 4-48 h. Eres frío y conservador: la mayoría de las noticias NO mueven el mercado (impacto 0). Impacto 3 solo para cosas que mueven todo (decisión de la Fed, guerra, quiebra de un exchange grande, aprobación/rechazo regulatorio grande, hackeo enorme, compras/ventas gigantes de instituciones). No inventes nada que no diga el titular.`;
  const u = `Titulares (más nuevos primero):\n${list.map((x, i) => `${i + 1}. [${x.src}] ${x.title}`).join('\n')}\nResponde SOLO JSON: {"items":[{"n":número,"impacto":0-3,"direccion":-1|0|1,"activo":"cripto|bolsa|ambos","resumen":"en español, máx 14 palabras"}] (incluye SOLO los de impacto ≥1), "tono":"en 1 frase en español, el tono general"}`;
  try {
    const j = await aiJSON(sys, u), got = (Array.isArray(j.items) ? j.items : []).filter(x => x && list[+x.n - 1] && +x.impacto >= 1);
    let s = 0; got.forEach(x => { const imp = clamp(+x.impacto, 0, 3), dir = Math.sign(+x.direccion || 0), age = (Date.now() - list[+x.n - 1].t) / 3600e3, fresh = age < 3 ? 1 : age < 8 ? .7 : .45; s += imp * dir * fresh * .45;
      out.items.push({t: list[+x.n - 1].t, src: list[+x.n - 1].src, title: list[+x.n - 1].title, es: clip(x.resumen, 120), imp, dir, act: String(x.activo || '')}); });
    out.items.sort((a, b) => b.imp - a.imp || b.t - a.t);
    out.score = clamp(s, -2, 2); out.conf = clamp(.4 + got.length * .1, .4, 1); out.ok = true;
    out.items.filter(x => x.imp >= 2).slice(0, 4).forEach(x => out.notes.push(`${x.dir > 0 ? '🟢' : x.dir < 0 ? '🔴' : '⚪'} ${x.es || x.title}`));
    if (!out.notes.length) out.notes.push(clip(j.tono || 'Noticias sin peso fuerte', 160));
  } catch (e) { out.errs.push('IA: ' + clip(e.message, 80)); out.ok = false; out.score = 0; out.conf = 0; }
  return out;
}
async function heraldo() { const f = await feeds(CRYPTO_FEEDS, 8), r = await readNews('heraldo', f.items, 'Bitcoin y las criptomonedas'); r.errs.push(...f.errs); r.count = f.items.length; return r; }
async function atlas() { const f = await feeds(WORLD_FEEDS, 10), r = await readNews('atlas', f.items, 'el apetito de riesgo global: la bolsa de EE. UU. (S&P 500/Nasdaq) y Bitcoin'); r.errs.push(...f.errs); r.count = f.items.length; return r; }

/* ═════════ Cronos · calendario económico ═════════ */
async function cronos() {
  const out = {id: 'cronos', notes: [], errs: [], events: [], score: 0, conf: 1};
  try {
    const cal = await get('https://nfs.faireconomy.media/ff_calendar_thisweek.json'), now = Date.now();
    out.events = cal.filter(e => e.impact === 'High' && /USD/.test(e.country)).map(e => ({t: Date.parse(e.date), title: e.title, forecast: e.forecast || '', previous: e.previous || ''})).filter(e => isFinite(e.t) && e.t > now - 8 * 3600e3 && e.t < now + 48 * 3600e3).sort((a, b) => a.t - b.t);
    const near = out.events.filter(e => Math.abs(e.t - now) < 6 * 3600e3);
    out.hot = near.length > 0; out.ok = true;
    near.forEach(e => out.notes.push(`${e.t > now ? '⏳' : '✅'} ${e.title} ${e.t > now ? 'a las' : 'salió a las'} ${new Date(e.t).toLocaleTimeString('es-MX', {timeZone: TZ, hour: 'numeric', minute: '2-digit'})}${e.forecast ? ` (esperado ${e.forecast}, antes ${e.previous})` : ''}`));
    if (!near.length) { const nx = out.events.find(e => e.t > now); out.notes.push(nx ? `Próximo evento fuerte: ${nx.title}, ${new Date(nx.t).toLocaleString('es-MX', {timeZone: TZ, weekday: 'short', hour: 'numeric', minute: '2-digit'})}` : 'Sin eventos fuertes en 48 h'); }
  } catch (e) { out.errs.push(clip(e.message, 60)); out.ok = false; }
  return out;
}

/* ═════════ Oráculo · confluencias ═════════ */
const WEIGHTS = {orion: 1.2, leviatan: 1.2, heraldo: 1, atlas: .9, pulso: .8};
const SENS = {fuertes: {S: 3.6, agree: 4, confirm: 2, sameCool: 24, flipCool: 8}, medio: {S: 2.8, agree: 3, confirm: 2, sameCool: 12, flipCool: 6}, muchas: {S: 2.2, agree: 3, confirm: 1, sameCool: 6, flipCool: 3}};
function oracle(read, state, now = Date.now(), sens = 'fuertes') {
  const cfg = SENS[sens] || SENS.fuertes, parts = Object.keys(WEIGHTS).map(k => read[k]).filter(r => r && r.ok);
  let S = parts.reduce((a, r) => a + WEIGHTS[r.id] * r.score * clamp(r.conf, .3, 1), 0);
  if (read.cronos && read.cronos.hot) S *= 1.15; // con un evento fuerte cerca, las señales pesan más
  S = +S.toFixed(2);
  const dir = Math.sign(S), agree = parts.filter(r => r.score * dir >= .6), against = parts.filter(r => r.score * dir <= -.6);
  const hasCore = agree.some(r => r.id === 'leviatan' || r.id === 'orion');
  const regime = read.orion && read.orion.ok ? read.orion.regime : 0;
  const strong = dir !== 0 && Math.abs(S) >= cfg.S && agree.length >= cfg.agree && hasCore && against.length <= 1;
  const kind = !strong ? 'nada' : regime === -dir ? 'giro' : regime === 0 ? 'inicio' : 'continuacion';
  // persistencia: lo mismo dos revisiones seguidas para no avisar por un ruido de media hora
  const streak = strong && state.last && state.last.strongDir === dir ? (state.last.streak || 1) + 1 : strong ? 1 : 0;
  const lastAlert = (state.alerts || [])[0], hrs = lastAlert ? (now - lastAlert.at) / 3600e3 : 1e9;
  const cool = lastAlert && (lastAlert.dir === dir ? hrs < cfg.sameCool : hrs < cfg.flipCool);
  const notify = strong && kind !== 'continuacion' && streak >= cfg.confirm && !cool;
  const pct = Math.round(clamp(Math.abs(S) / 7, 0, 1) * 100);
  return {S, dir, pct, regime, strong, kind, streak, notify, agree: agree.map(r => r.id), against: against.map(r => r.id), cool: !!cool};
}

/* El Oráculo redacta el aviso (con IA; si falla, con plantilla) */
async function writeAlert(v, read) {
  const side = v.dir > 0 ? 'ALCISTA' : 'BAJISTA', what = v.kind === 'giro' ? `Posible giro a ${side}` : `Posible inicio de tendencia ${side.toLowerCase()}`;
  const ev = Object.keys(WEIGHTS).filter(k => read[k] && v.agree.includes(k)).flatMap(k => (read[k].notes || []).slice(0, 2).map(n => `${NAMES[k]}: ${n}`));
  if (read.cronos && read.cronos.hot) ev.push('Cronos: ' + read.cronos.notes.join(' · '));
  let title = `${v.dir > 0 ? '🟢' : '🔴'} ${what} (4 h)`, body = ev.slice(0, 4).map(x => x.replace(/^[^:]+: /, '')).join(' · ');
  try {
    const j = await aiJSON('Eres el Oráculo de una sala de agentes que vigila el mercado. Escribes avisos de celular en español de México: claros, sin exagerar, sin prometer nada ni dar consejos de inversión.',
      `Confluencia ${side} (fuerza ${v.pct}%), tipo: ${what}. Tendencia actual de BTC en 4 h: ${v.regime > 0 ? 'alcista' : v.regime < 0 ? 'bajista' : 'lateral'}. Evidencias:\n- ${ev.join('\n- ')}\nResponde SOLO JSON: {"titulo":"máx 55 caracteres, empieza con 🟢 o 🔴","cuerpo":"máx 230 caracteres: las 2-3 señales más fuertes en lenguaje simple y qué vigilar"}`);
    if (j.titulo) title = clip(j.titulo, 60); if (j.cuerpo) body = clip(j.cuerpo, 280);
  } catch (e) { log('Oráculo sin IA: ' + clip(e.message, 80)); }
  return {title, body: clip(body, 280), evidence: ev.slice(0, 8)};
}
const NAMES = {orion: 'Orión', leviatan: 'Leviatán', pulso: 'Pulso', heraldo: 'Heraldo', atlas: 'Atlas', cronos: 'Cronos'};

/* ───────── servidor de la Sala (identidad firmada de GitHub) ───────── */
let gh = {tok: '', exp: 0};
async function ghToken() {
  if (gh.tok && gh.exp > Date.now()) return gh.tok;
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN; if (!u || !t) throw new Error('Solo corre en GitHub Actions (id-token)');
  const j = await (await fetch(u + '&audience=sala-exito', {headers: {authorization: 'bearer ' + t}})).json(); if (!j.value) throw new Error('GitHub no dio identidad'); gh = {tok: j.value, exp: Date.now() + 4 * 6e4}; return gh.tok;
}
async function W(p, opt = {}) { const r = await fetch(WORKER + p, Object.assign({}, opt, {headers: Object.assign({authorization: 'Bearer ' + await ghToken()}, opt.headers || {})})); if (!r.ok) throw new Error(`Servidor ${p}: ${r.status}`); return r; }

/* Después de cada aviso: ¿acertó? (cambio de BTC a las 24 h y a las 72 h en la dirección avisada) */
function score(alerts, price, now = Date.now()) {
  (alerts || []).forEach(a => {
    if (!a.p0 || !price) return;
    const h = (now - a.at) / 3600e3, ch = (price / a.p0 - 1) * 100 * a.dir;
    if (h >= 24 && a.r24 == null) a.r24 = +ch.toFixed(2);
    if (h >= 72 && a.r72 == null) a.r72 = +ch.toFixed(2);
  });
  const done = (alerts || []).filter(a => a.r24 != null);
  return {n: done.length, hits: done.filter(a => a.r24 > 0).length};
}

async function run() {
  let state = {};
  if (!DRY) { try { const j = await (await W('/srv/radar')).json(); state = j && j.s ? JSON.parse(j.s) : {}; state.cfg = Object.assign({sens: 'fuertes', on: true}, j && j.cfg || {}); } catch (e) { log('estado previo: ' + clip(e.message, 80)); } }
  const sens = (state.cfg && state.cfg.sens) || 'fuertes';
  const t0 = Date.now(), read = {};
  read.orion = await orion().catch(e => ({id: 'orion', ok: false, errs: [e.message], notes: []}));
  const btc = read.orion.assets && read.orion.assets.BTC;
  const [lev, pul, her, atl, cro] = await Promise.all([leviatan().catch(e => ({id: 'leviatan', ok: false, errs: [e.message], notes: []})), pulso().catch(e => ({id: 'pulso', ok: false, errs: [e.message], notes: []})),
    heraldo().catch(e => ({id: 'heraldo', ok: false, errs: [e.message], notes: []})), atlas().catch(e => ({id: 'atlas', ok: false, errs: [e.message], notes: []})), cronos().catch(e => ({id: 'cronos', ok: false, errs: [e.message], notes: []}))]);
  Object.assign(read, {leviatan: lev, pulso: pul, heraldo: her, atlas: atl, cronos: cro});
  Object.values(read).forEach(r => log(`${(NAMES[r.id] || r.id).padEnd(9)} ${r.ok ? (r.score >= 0 ? '+' : '') + (+r.score || 0).toFixed(2) : 'sin datos'} · ${clip((r.notes || []).join(' | '), 180)}${r.errs && r.errs.length ? ' ⚠ ' + r.errs.join(', ') : ''}`));
  const v = oracle(read, state, Date.now(), sens);
  log(`Oráculo: S=${v.S} (${v.pct}%) ${v.dir > 0 ? 'alcista' : v.dir < 0 ? 'bajista' : 'neutral'} · ${v.kind} · coinciden ${v.agree.join(', ') || '—'} · racha ${v.streak}${v.cool ? ' · en descanso' : ''}${v.notify ? ' → AVISO' : ''}`);
  state.alerts = state.alerts || [];
  const price = btc ? btc.price : 0, acc = score(state.alerts, price);
  if (v.notify && state.cfg && state.cfg.on === false) { log('avisos en pausa (desde la app): no mando notificación'); v.notify = false; v.paused = true; }
  if (v.notify) {
    const a = await writeAlert(v, read), item = Object.assign({at: Date.now(), dir: v.dir, kind: v.kind, S: v.S, pct: v.pct, p0: price, agree: v.agree}, a);
    state.alerts.unshift(item); state.alerts = state.alerts.slice(0, 40);
    if (!DRY) { try { const j = await (await W('/push/send', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({msgs: [{title: a.title, body: a.body, tag: 'radar', app: 'radar'}]})})).json(); log(`aviso al celular: ${j.sent || 0} enviado(s)`); } catch (e) { log('aviso: ' + clip(e.message, 80)); } }
  }
  const slim = r => r && {id: r.id, ok: !!r.ok, score: +(+r.score || 0).toFixed(2), conf: +(+r.conf || 0).toFixed(2), notes: (r.notes || []).slice(0, 6), errs: (r.errs || []).slice(0, 4), data: r.data, items: r.items && r.items.slice(0, 10), events: r.events && r.events.slice(0, 8), count: r.count, regime: r.regime,
    assets: r.assets && Object.fromEntries(Object.entries(r.assets).map(([k, x]) => [k, {score: x.score, regime: x.regime, price: x.price, ema100: Math.round(x.ema100), mfi: x.mfi, dist: x.dist, candles: x.candles}]))};
  state.now = {at: Date.now(), secs: Math.round((Date.now() - t0) / 1000), verdict: v, read: Object.fromEntries(Object.entries(read).map(([k, r]) => [k, slim(r)]))};
  state.last = {at: Date.now(), strongDir: v.strong ? v.dir : 0, streak: v.streak};
  state.hist = (state.hist || []).concat([[Date.now(), v.S, price ? Math.round(price) : 0]]).filter(h => h[0] > Date.now() - 10 * 864e5).slice(-500);
  state.acc = acc;
  if (!DRY) { try { await W('/srv/radar', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({s: JSON.stringify(state)})}); log('estado guardado'); } catch (e) { log('no se guardó el estado: ' + clip(e.message, 80)); process.exitCode = 1; } }
  else console.log(JSON.stringify(state.now.verdict, null, 1));
}

if (require.main === module) run().catch(e => { console.error(e); process.exit(1); });
module.exports = {structure, ema, mfi, group, oracle, rss, score, WEIGHTS, SENS, NAMES};

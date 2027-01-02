/* SALA DE AGENTES · herramientas REALES de los agentes (nada de números inventados por la IA).
   · market   — velas reales (Binance; si no responde, las velas propias de VORTEX en Firestore) y un resumen técnico por moneda
   · backtest — el MISMO motor de Nova Bot Lab (botlab-engine.js de VORTEX) con comisiones, deslizamiento y validación fuera de muestra
   · bots     — tus bots actuales de Nova Bot Lab con sus resultados (para que el Juez no proponga copias ni algo peor)
   También: validar la estrategia del Estratega, reglas fijas de riesgo y enviar la propuesta a Nova Bot Lab. */
(function () {
  'use strict';
  const B = () => window.CCTBotLab, C = () => window.SalaCloud, O = () => typeof module === 'object' && module.exports ? require('./opciones.js') : window.SalaOpciones;
  const IV = {'15m': 9e5, '1h': 36e5, '4h': 144e5, '1d': 864e5}, WANT = typeof document === 'undefined' ? {'15m': 17500, '1h': 17500, '4h': 6500, '1d': 1500} : {'15m': 3000, '1h': 3000, '4h': 2000, '1d': 1000}; // en el servidor el equipo diseña viendo de 6 meses a 4 años: con un mes de historia casi todo parece bueno
  const cache = new Map(), num = (x, d = 2) => x == null || !Number.isFinite(+x) ? '—' : (+x).toFixed(d), base = s => String(s).replace(/USDT$/, '');

  /* ───────── Velas ───────── */
  async function binance(sym, tf, total) {
    let end = Date.now(), out = [];
    while (out.length < total) {
      const n = Math.min(1000, total - out.length), r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${tf}&limit=${n}&endTime=${end}`);
      if (!r.ok) throw new Error('Binance ' + r.status); const a = await r.json(); if (!Array.isArray(a) || !a.length) break;
      out = a.map(k => ({t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5]})).concat(out); end = +a[0][0] - 1; if (a.length < n) break;
    }
    return out;
  }
  async function vortexStore(sym, tf) { const d = C() && await C().pub(`candles/${sym}_${tf}`); if (!d || !d.d) return []; return JSON.parse(d.d).map(a => ({t: +a[0], o: +a[1], h: +a[2], l: +a[3], c: +a[4], v: +a[5]})); }
  async function candles(sym, tf) {
    const k = sym + '|' + tf, hit = cache.get(k); if (hit && Date.now() - hit.at < 10 * 6e4) return hit.c;
    let c = [], src = 'Binance';
    try { c = await binance(sym, tf, WANT[tf] || 1500); } catch { c = []; }
    if (c.length < 200) { try { c = await vortexStore(sym, tf); src = 'velas de VORTEX'; } catch { c = []; } }
    const now = Date.now(); c = c.filter(x => x.t + (IV[tf] || 0) <= now); // solo velas cerradas
    if (c.length < 120) throw new Error(`No hay suficientes velas de ${base(sym)} en ${tf}`);
    c.src = src; cache.set(k, {c, at: Date.now()}); return c;
  }

  /* ───────── Herramienta: datos del mercado ───────── */
  function coinStats(sym, c) {
    const L = B(), cl = c.map(x => x.c), N = c.length - 1, e50 = L.ema(cl, 50), e200 = L.ema(cl, 200), rsi = L.rsi(cl, 14), atr = L.atr(c, 14), adx = L.adx(c, 14);
    const pct = (a, b) => (b - a) / a * 100, back = k => c[Math.max(0, N - k)].c;
    const atrPct = atr.slice(-50).filter(Number.isFinite).map((a, i, arr) => a / c[N - arr.length + 1 + i].c * 100), atrAvg = atrPct.reduce((s, x) => s + x, 0) / (atrPct.length || 1);
    const hi = Math.max(...c.slice(-100).map(x => x.h)), lo = Math.min(...c.slice(-100).map(x => x.l)), slope = e50[N] && e50[N - 20] ? pct(e50[N - 20], e50[N]) : null;
    const trend = e200[N] == null ? 'sin dato' : cl[N] > e200[N] && slope > 0 ? 'alcista' : cl[N] < e200[N] && slope < 0 ? 'bajista' : 'mixta';
    const reg = adx[N] == null ? 'sin dato' : adx[N] >= 25 ? 'tendencia ' + trend : adx[N] < 20 ? 'rango' : 'transición';
    return {sym, last: cl[N], ch24: pct(back(24), cl[N]), chAll: pct(cl[0], cl[N]), days: Math.round((c[N].t - c[0].t) / 864e5), rsi: rsi[N], adx: adx[N], atrPct: atrAvg, above200: e200[N] != null ? cl[N] > e200[N] : null, slope50: slope, hi, lo, trend, regime: reg, src: c.src, n: c.length};
  }
  async function market(ctx) {
    const coins = (ctx.inputs.coins || []).slice(0, 8), tf = ctx.inputs.interval || '1h'; if (!coins.length) throw new Error('Elige al menos una moneda');
    const rows = [], fails = []; ctx.candles = {};
    for (const s of coins) { try { const c = await candles(s, tf); ctx.candles[s] = c; rows.push(coinStats(s, c)); } catch (e) { fails.push(base(s)); } }
    if (!rows.length) throw new Error('No se pudieron leer las velas (' + fails.join(', ') + ')');
    const text = `Temporalidad ${tf}. ${rows.length} monedas, ${rows[0].n} velas cerradas c/u (~${rows[0].days} días; fuente: ${rows[0].src}).\n` + rows.map(r => `${base(r.sym)}: precio ${r.last} · 24 velas ${num(r.ch24)}% · todo el periodo ${num(r.chAll)}% · régimen ${r.regime} (ADX ${num(r.adx, 1)}) · RSI ${num(r.rsi, 1)} · ATR medio ${num(r.atrPct)}% por vela · ${r.above200 == null ? '' : r.above200 ? 'sobre' : 'bajo'} EMA200 · pendiente EMA50 (20 velas) ${num(r.slope50)}% · máx/mín 100 velas ${r.hi} / ${r.lo}`).join('\n') + (fails.length ? `\nSin datos: ${fails.join(', ')}.` : '');
    const reg = rows.reduce((m, r) => { const k = r.regime.split(' ')[0]; m[k] = (m[k] || 0) + 1; return m; }, {});
    return {text, summary: `${rows.length} monedas · ${tf} · ${Object.entries(reg).map(([k, v]) => v + ' en ' + k).join(', ')}`, data: {rows, tf}};
  }

  /* ───────── Estrategia del Estratega → especificación válida para el motor (con tus límites aplicados) ───────── */
  function parseSpec(obj, inputs) {
    const L = B(); if (!L) return {errors: ['El motor de Nova Bot Lab no cargó']};
    const coins = (inputs.coins || ['BTCUSDT']).slice(0, 8), o = JSON.parse(JSON.stringify(obj || {})), d = L.defaultSpec();
    const risk = Object.assign({}, d.risk, o.risk || {}), errs = [];
    risk.capital = 10000; risk.riskPct = +inputs.riskPct || 2; risk.maxLeverage = Math.max(1, Math.min(+inputs.maxLev || 5, +risk.maxLeverage || +inputs.maxLev || 5));
    risk.minBars = Math.max(3, +risk.minBars || 0);
    if (!risk.sl) errs.push('Falta el stop loss ("sl")'); if (!risk.tp && !risk.trail) errs.push('Falta take profit ("tp") o trailing ("trail")');
    const spec = L.normalizeSpec(Object.assign({}, d, o, {v: 1, name: String(inputs.botName || o.name || 'Bot de la Sala').slice(0, 40), symbol: coins[0], interval: inputs.interval || '1h', risk}));
    if (coins.length >= 2) spec.basket = coins; else delete spec.basket;
    if (inputs.sides && inputs.sides !== 'ia') spec.sides = inputs.sides;
    if (spec.sides === 'long') spec.entry.short = [], spec.exit.short = []; if (spec.sides === 'short') spec.entry.long = [], spec.exit.long = [];
    const v = L.validateSpec(spec); errs.push(...v.errors);
    let text = ''; try { text = L.describeSpec(spec); } catch {}
    return {spec, errors: errs, text};
  }

  /* ───────── Herramienta: backtest con el motor de Nova Bot Lab ───────── */
  const down = (arr, n) => { if (arr.length <= n) return arr; const k = arr.length / n; return Array.from({length: n}, (_, i) => arr[Math.floor(i * k)]); };
  async function backtest(ctx) {
    const L = B(), sp = ctx.spec; if (!sp) throw new Error('No hay estrategia que probar');
    const coins = sp.basket || [sp.symbol], by = {};
    for (const s of coins) by[s] = (ctx.candles && ctx.candles[s]) || await candles(s, sp.interval);
    const opts = {nova: window.NovaNexus}, r = coins.length >= 2 ? L.backtestBasket(by, sp, opts) : L.backtest(by[coins[0]], sp, opts);
    const m = r.metrics, S = r.segments, seg = x => `${x.n} ops · ${num(x.retPct)}% · aciertos ${x.winRate == null ? '—' : num(x.winRate, 1) + '%'} · factor ${x.profitFactor == null ? (x.pfInf ? '∞' : '—') : num(x.profitFactor)}`;
    ctx.bt = {metrics: m, segments: S, verdict: r.verdict, buyHold: r.buyHold, warnings: r.warnings || [], perSymbol: r.perSymbol || null, from: r.from, to: r.to, bars: r.bars,
      equity: down(r.equity.map(p => p.e), 80), spec: sp};
    const text = `Periodo: ${new Date(r.from).toISOString().slice(0, 10)} a ${new Date(r.to).toISOString().slice(0, 10)} · capital 10000 · riesgo ${sp.risk.riskPct}% por operación · comisión ${sp.costs.feePct}% y deslizamiento ${sp.costs.slipPct}% por lado.
TOTAL: ${m.n} operaciones · rendimiento ${num(m.retPct)}% · aciertos ${m.winRate == null ? '—' : num(m.winRate, 1) + '%'} · factor de beneficio ${m.profitFactor == null ? (m.pfInf ? '∞' : '—') : num(m.profitFactor)} · relación ganancia/pérdida media ${num(m.rr)} · caída máxima ${num(m.maxDDPct)}% · exposición ${num(m.exposurePct, 0)}% del tiempo.
Entrenamiento: ${seg(S.train)}
Validación: ${seg(S.val)}
Prueba: ${seg(S.test)}
Comprar y mantener en el mismo periodo: ${num(r.buyHold && r.buyHold.retPct)}%.
${r.perSymbol ? 'Por moneda: ' + r.perSymbol.map(p => `${base(p.symbol)} ${p.n} ops ${num(p.retPct)}%`).join(' · ') + '\n' : ''}Veredicto del motor: ${r.verdict.text}${(r.warnings || []).length ? '\nAvisos: ' + r.warnings.slice(0, 3).join(' ') : ''}`;
    return {text, summary: `${m.n} ops · ${num(m.retPct)}% · caída ${num(m.maxDDPct)}%`, data: ctx.bt};
  }

  /* ───────── Herramienta: tus bots de Nova Bot Lab ───────── */
  async function bots(ctx) {
    if (!C() || !C().user()) return {text: 'El usuario no inició sesión: no se pueden ver sus bots actuales. Evalúa solo con el trabajo del equipo.', summary: 'Sin sesión: no veo tus bots', data: {bots: []}};
    const d = await C().get('botlab'); let o = null; try { o = d && typeof d.items === 'string' ? JSON.parse(d.items) : d && typeof d.items === 'object' ? d.items : null; } catch { o = null; } // Nova Bot Lab guarda {items: '<JSON>'}
    const list = (o && Array.isArray(o.bots) ? o.bots : []).filter(b => b.status !== 'archived' && !(o.deleted && o.deleted[b.id] >= (b.updatedAt || 0)));
    const rows = list.map(b => { const v = (b.versions || []).find(x => x.v === b.mainV) || (b.versions || [])[0] || {}, sp = v.spec || {}, run = (b.runs || []).filter(r => r && r.metrics).slice(-1)[0], m = run && run.metrics, live = (b.paper || []).some(p => p.status === 'running');
      return {name: b.name, interval: sp.interval, sides: sp.sides, coins: (sp.basket || [sp.symbol]).filter(Boolean).map(base), live, m: m ? {n: m.n, ret: m.retPct, win: m.winRate, dd: m.maxDDPct, pf: m.profitFactor} : null}; });
    const text = rows.length ? `El usuario tiene ${rows.length} bots en Nova Bot Lab (${rows.filter(r => r.live).length} encendidos):\n` + rows.slice(0, 25).map(r => `- ${r.name} · ${r.interval || '?'} · ${r.sides === 'long' ? 'compras' : r.sides === 'short' ? 'ventas' : 'ambos'} · ${r.coins.join(',')}${r.live ? ' · ENCENDIDO' : ''}${r.m ? ` · backtest: ${r.m.n} ops, ${num(r.m.ret)}%, aciertos ${num(r.m.win, 1)}%, caída ${num(r.m.dd)}%` : ''}`).join('\n') : 'El usuario todavía no tiene bots en Nova Bot Lab.';
    return {text, summary: rows.length ? `${rows.length} bots tuyos revisados` : 'Aún no tienes bots', data: {bots: rows}};
  }

  /* ───────── Reglas fijas (en código; la IA no puede saltárselas) ───────── */
  function btRule(ctx) {
    const b = ctx.bt, out = []; if (!b) return ['no hay un backtest válido de esta versión'];
    if (b.metrics.n < 30) out.push(`solo ${b.metrics.n} operaciones (mínimo 30)`);
    if (b.metrics.retPct <= 0) out.push('pierde dinero en el histórico');
    if (b.segments.val.net < 0 && b.segments.test.net < 0) out.push('pierde en validación y en prueba (sobreajuste)');
    return out;
  }
  function riskRule(ctx) {
    const b = ctx.bt, sp = ctx.spec, i = ctx.inputs, out = []; if (!sp) return ['no hay estrategia'];
    if (!sp.risk.sl) out.push('no tiene stop loss'); if (sp.risk.riskPct > (+i.riskPct || 2) + 1e-9) out.push('se pasa del riesgo por operación');
    if (sp.risk.maxLeverage > (+i.maxLev || 5)) out.push('se pasa del apalancamiento máximo');
    if (b && b.metrics.maxDDPct > (+i.maxDD || 25)) out.push(`caída máxima ${num(b.metrics.maxDDPct)}% mayor a tu límite de ${+i.maxDD || 25}%`);
    return out;
  }
  const checks = {backtest: btRule, risk: riskRule, judge: ctx => [...new Set(btRule(ctx).concat(riskRule(ctx)))]};

  /* ───────── Propuesta para Nova Bot Lab ───────── */
  const LOOK = ['robot', 'astronauta', 'alien', 'cohete', 'planeta', 'estrella', 'ovni', 'luna', 'cometa', 'pulpo', 'satelite', 'vortice'], COL = ['#7c5cff', '#548fff', '#22d3ee', '#20bf9f', '#f0b90b', '#fb923c', '#f06b79', '#f472b6', '#a3e635'];
  function buildProposal(ctx) {
    const judge = ctx.msgs.filter(m => m.verdict === 'aprobado').slice(-1)[0], b = ctx.bt, m = b.metrics, h = Math.abs([...ctx.spec.name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
    return {id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), room: ctx.room.name, name: ctx.spec.name, status: 'nueva',
      desc: String(judge ? judge.text : '').slice(0, 600), goal: String(ctx.inputs.goal || '').slice(0, 300), spec: ctx.spec, look: ctx.inputs.look && LOOK.includes(ctx.inputs.look.icon) ? {color: ctx.inputs.look.color || COL[0], icon: ctx.inputs.look.icon} : {color: COL[h % COL.length], icon: LOOK[h % LOOK.length]},
      metrics: {n: m.n, retPct: +num(m.retPct), winRate: m.winRate == null ? null : +num(m.winRate, 1), profitFactor: m.profitFactor == null ? null : +num(m.profitFactor), maxDDPct: +num(m.maxDDPct), valRet: +num(b.segments.val.retPct), testRet: +num(b.segments.test.retPct), bhRet: b.buyHold ? +num(b.buyHold.retPct) : null},
      verdict: b.verdict.text, rounds: ctx.round, team: ctx.msgs.filter(x => x.verdict).slice(-3).map(x => `${x.fromName}: ${x.verdict}`)};
  }
  async function sendProposal(p) {
    const cur = (await C().get('sala_props')) || {}, items = Array.isArray(cur.items) ? cur.items : [];
    await C().set('sala_props', {items: [p].concat(items.filter(x => x.id !== p.id)).slice(0, 20), at: Date.now()}); return p;
  }
  /* Sin esperar a la Liga: llega a Nova Bot Lab como propuesta normal */
  async function mandaYa(p) { const {liga, why, ...x} = p; return sendProposal(Object.assign({}, x, {status: 'nueva', ya: true, at: Date.now()})); }
  async function propose(ctx) {
    const p = buildProposal(ctx); p.status = 'liga'; ctx.pending = p; // entra a la Liga (server/liga.js); a Nova Bot Lab llega si gana, o si tocas «Mandarlo ya»
    if (!C() || !C().user()) { const e = new Error('Inicia sesión con Google para enviarla a Nova Bot Lab'); e.login = true; throw e; }
    await sendProposal(p); ctx.pending = null; return p;
  }


  /* ───────── Herramientas reales nuevas: internet, Nova Hub (notas, proyectos y agenda) y GitHub ───────── */
  const SERVER = typeof document === 'undefined'; // en el servidor (GitHub Actions) no hay CORS: se lee directo
  const STOP = new Set('a al algo como con cual de del el ella en es esa ese esta este hay la las le lo los mas me mi mis muy no o para pero por que se si sin sobre su sus te tu tus un una y ya quiero dame dime haz hazme necesito sala equipo hoy favor'.split(' '));
  const queryOf = ctx => { const g = String(ctx.inputs.goal || '').split(/\n|RESULTADO DE/)[0]; const w = g.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s-]/g, ' ').split(/\s+/).filter(x => x.length > 2 && !STOP.has(x)); return w.slice(0, 7).join(' ') || 'noticias'; };
  const clipT = (s, n) => { s = String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const ago2 = t => { const h = (Date.now() - t) / 36e5; return !t ? '' : h < 1 ? 'hace minutos' : h < 48 ? `hace ${Math.round(h)} h` : `hace ${Math.round(h / 24)} d`; };
  /* Un tropiezo de internet no tira la sesión: se intenta otra vez antes de rendirse */
  async function otra(fn) { try { return await fn(); } catch (e) { if (/HTTP 4(?!29|08)/.test(e.message)) throw e; await new Promise(ok => setTimeout(ok, 1200)); return fn(); } }
  const getJ = (u, ms = 12000) => otra(async () => { const r = await fetch(u, {signal: AbortSignal.timeout(ms)}); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  async function getT(u, ms = 12000) { const r = await fetch(u, {signal: AbortSignal.timeout(ms), headers: SERVER ? {'user-agent': 'Mozilla/5.0 (sala-de-agentes)'} : {}}); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }
  const rssItems = x => [...String(x).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => { const g = k => { const r = new RegExp(`<${k}[^>]*>([\\s\\S]*?)<\\/${k}>`).exec(m[1]); return r ? r[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim() : ''; }; return {title: g('title'), link: g('link'), date: Date.parse(g('pubDate')) || 0, source: g('source')}; });
  async function news(q) {
    const gn = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=MX&ceid=MX:es-419`, bn = `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=es`;
    const tries = SERVER ? [() => getT(gn).then(rssItems), () => getT(bn).then(rssItems)]
      : [() => getJ('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(bn)).then(j => (j.items || []).map(i => ({title: i.title, link: i.link, date: Date.parse(String(i.pubDate).replace(' ', 'T') + 'Z') || 0, source: i.author || ''}))),
         () => getT('https://api.allorigins.win/raw?url=' + encodeURIComponent(gn)).then(rssItems)];
    for (const f of tries) { try { const it = (await f()).filter(i => i.title); if (it.length) return it.sort((a, b) => b.date - a.date).slice(0, 8); } catch {} }
    return [];
  }
  /* Noticias de varios temas, cada uno con su propia búsqueda. Las lee tu servidor (worker/salas.mjs); si no contesta, por los caminos de siempre */
  async function porTemas(T) {
    const s = window.SalaServidor; let r = null;
    if (s && (SERVER || (C() && C().user()))) { try { r = ((await s.pide('noticias', {temas: T})).temas || []).filter(x => x && Array.isArray(x.items)); } catch { r = null; } }
    const por = new Map((r || []).map(x => [x.tema, x.items])); return Promise.all(T.map(async t => { let it = por.get(t) || []; if (!it.length) it = await news(t); const f = it.filter(i => i.date && Date.now() - i.date < 7 * 864e5); return {tema: t, items: (f.length > 1 ? f : it).slice(0, 6)}; }));
  }
  const linea = i => `- ${clipT(i.title, 170)}${i.source ? ' (' + clipT(i.source, 40) + ')' : ''}${i.date ? ' · ' + ago2(i.date) : ''}${i.d ? `. ${clipT(i.d, 170)}` : ''}`;
  async function wiki(q) {
    try { const j = await getJ(`https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&origin=*&srlimit=2`); const out = [];
      for (const s of (j.query && j.query.search) || []) { try { const p = await getJ('https://es.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(s.title.replace(/ /g, '_'))); if (p.extract) out.push({title: s.title, text: clipT(p.extract, 420)}); } catch {} }
      return out; } catch { return []; }
  }
  async function web(ctx, ag) {
    const fijos = O().limpiaTemas(((ag && ag.cfg) || {}).temas), goal = String(ctx.inputs.goal || '').split(/\n*RESULTADO DE/)[0], suyo = goal && goal !== String(((ctx.room || {}).auto || {}).goal || ''), T = fijos.length ? O().limpiaTemas((suyo ? O().temas(goal) : []).concat(fijos)) : O().temas(goal);
    if (fijos.length || T.length > 1 || (T.length && ctx.room && ctx.room.auto && ctx.room.auto.on)) { // un resumen con temas: cada tema se busca por su lado
      const L = await porTemas(T), n = L.reduce((s, x) => s + x.items.length, 0); if (!n) throw new Error('Las noticias no contestaron');
      return {text: 'Noticias recientes, leídas en vivo:\n' + L.map(x => `\nTEMA «${x.tema}»:\n${x.items.length ? x.items.slice(0, L.length > 3 ? 4 : 6).map(linea).join('\n') : 'Hoy no hay noticias nuevas de este tema.'}`).join('\n'), summary: `${n} noticias de ${L.length === 1 ? 'un tema' : L.length + ' temas'}`, data: {q: T.join(', '), news: L.flatMap(x => x.items.slice(0, 2)).slice(0, 6).map(i => ({title: clipT(i.title, 120), link: i.link}))}};
    }
    const q = queryOf(ctx), short = q.split(' ').slice(0, 3).join(' '), words = q.split(' ');
    let [nw, wk] = await Promise.all([news(q), wiki(short)]);
    if (nw.length < 3 && short !== q) { const more = await news(short); const seen = new Set(nw.map(i => i.title)); nw = nw.concat(more.filter(i => !seen.has(i.title))).slice(0, 8); } // pocas noticias: se busca más amplio
    const norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    wk = wk.filter(w => words.some(x => x.length > 3 && norm(w.title + ' ' + w.text).includes(x))); // solo artículos que sí tratan del tema
    if (!nw.length && !wk.length) throw new Error('Internet no respondió para «' + q + '»');
    const text = `Búsqueda en internet: «${q}».\n` + (nw.length ? 'Noticias recientes:\n' + nw.map(i => `- ${clipT(i.title, 160)}${i.source ? ' (' + clipT(i.source, 40) + ')' : ''}${i.date ? ' · ' + ago2(i.date) : ''}`).join('\n') : 'Sin noticias recientes.') + (wk.length ? '\nWikipedia:\n' + wk.map(w => `- ${w.title}: ${w.text}`).join('\n') : '');
    return {text, summary: `${nw.length} noticias · ${wk.length} de Wikipedia · «${q}»`, data: {q, news: nw.slice(0, 5).map(i => ({title: clipT(i.title, 120), link: i.link}))}};
  }
  /* Lo que pasa en tu ciudad. Sin eventos publicados no es una falla: se dice y ya */
  async function eventos(ctx, ag) {
    const c = ((ag && ag.cfg && ag.cfg.ciudad) || 'Orizaba').split(',')[0].trim(), N = {[`eventos ${c}`]: 'EVENTOS', [`concierto feria festival ${c}`]: 'CONCIERTOS, FERIAS Y FESTIVALES', [`${c} noticias`]: 'NOTICIAS DE LA CIUDAD'}, L = await porTemas(Object.keys(N)), ya = new Set(); let n = 0;
    for (const x of L) { x.items = x.items.filter(i => { const k = i.title.toLowerCase().slice(0, 60); return !ya.has(k) && ya.add(k); }).slice(0, 5); n += x.items.length; } if (!n) throw new Error(`Las noticias de ${c} no contestaron`);
    return {text: `Lo publicado estos días sobre ${c}. Solo es un evento próximo si la nota lo dice o trae una fecha que todavía no pasa. Si ninguna anuncia un evento, di «no encontré eventos anunciados» (no que no haya) y cuenta lo más importante de la ciudad.\n` + L.map(x => `\n${N[x.tema]}:\n${x.items.length ? x.items.map(linea).join('\n') : 'Nada nuevo publicado.'}`).join('\n'), summary: `${c} · ${n} publicaciones`, data: {ciudad: c, news: L.flatMap(x => x.items.slice(0, 2)).map(i => ({title: clipT(i.title, 120), link: i.link}))}};
  }
  /* Nova Hub: se lee la copia que la app guarda en tu cuenta (sala_ctx) al conectarla; así también funciona en el servidor */
  async function hubSnap() { const c = C(); if (!c || !c.user()) throw new Error('Inicia sesión para leer Nova Hub'); const d = await c.get('sala_ctx'); if (!d || !d.novahub) throw new Error('Nova Hub no está conectado: conéctalo en Memoria › Conexiones'); return d.novahub; }
  async function novahub(ctx) {
    const h = await hubSnap(), P = h.projects || [], N = h.notes || [];
    const text = `Nova Hub de Payi (copia de ${ago2(h.at) || 'hace poco'}).\nPROYECTOS (${P.length}):\n` + P.slice(0, 20).map(p => `- ${p.name}${p.status ? ' [' + p.status + ']' : ''}${p.desc ? ': ' + clipT(p.desc, 120) : ''}${p.pending ? ` · pendientes: ${p.pendingList.slice(0, 5).join('; ')}${p.pending > 5 ? ' …' : ''}` : ' · sin pendientes'}`).join('\n') +
      `\nNOTAS RECIENTES (${N.length}):\n` + N.slice(0, 25).map(n => `- ${n.title}${n.body ? ': ' + clipT(n.body, 150) : ''}${n.tags && n.tags.length ? ' #' + n.tags.join(' #') : ''}`).join('\n');
    return {text, summary: `${P.length} proyectos · ${N.length} notas`, data: {projects: P.length, notes: N.length}};
  }
  async function agenda(ctx) {
    const h = await hubSnap(), E = (h.events || []).slice(0, 40), Rm = (h.reminders || []).slice(0, 20);
    const text = `Agenda de Payi (Google Calendar y Nova Hub; copia de ${ago2(h.at) || 'hace poco'}). Hoy es ${new Date().toLocaleDateString('es-MX', {weekday: 'long', day: 'numeric', month: 'long'})}.\nEVENTOS Y CITAS PRÓXIMOS:\n` + (E.length ? E.map(e => `- ${e.date}${e.start ? ' ' + e.start : ''}${e.end ? '-' + e.end : ''}: ${e.title}${e.cal ? ' (' + e.cal + ')' : ''}`).join('\n') : 'Nada en los próximos días.') +
      (Rm.length ? '\nRECORDATORIOS:\n' + Rm.map(r => `- ${r.when}: ${r.title}`).join('\n') : '');
    return {text, summary: `${E.length} eventos · ${Rm.length} recordatorios`, data: {events: E.length}};
  }
  async function github(ctx) {
    const H = SERVER && typeof process !== 'undefined' && process.env.GITHUB_TOKEN ? {authorization: 'Bearer ' + process.env.GITHUB_TOKEN} : {};
    const gj = async u => { const r = await fetch('https://api.github.com/' + u, {headers: Object.assign({accept: 'application/vnd.github+json'}, H), signal: AbortSignal.timeout(12000)}); if (!r.ok) throw new Error('GitHub ' + r.status); return r.json(); };
    const repos = (await gj('users/soobroon-beep/repos?sort=pushed&per_page=12')).filter(r => !r.fork);
    const rows = await Promise.all(repos.slice(0, 8).map(async r => { let runs = []; try { runs = ((await gj(`repos/${r.full_name}/actions/runs?per_page=12`)).workflow_runs || []); } catch {}
      const last = {}; for (const x of runs) if (x.status === 'completed' && !last[x.name]) last[x.name] = x.conclusion; const bad = Object.entries(last).filter(([, c]) => c === 'failure').map(([n]) => n);
      return {name: r.name, desc: r.description || '', pushed: Date.parse(r.pushed_at), issues: r.open_issues_count, bad}; }));
    const text = 'Repos de GitHub de Payi (públicos, del más reciente):\n' + rows.map(r => `- ${r.name}${r.desc ? ': ' + clipT(r.desc, 90) : ''} · último cambio ${ago2(r.pushed)}${r.issues ? ' · ' + r.issues + ' pendientes abiertos' : ''}${r.bad.length ? ' · TAREAS FALLANDO: ' + r.bad.join(', ') : ''}`).join('\n');
    return {text, summary: `${rows.length} repos · ${rows.reduce((n, r) => n + r.bad.length, 0)} tareas fallando`, data: {repos: rows.length}};
  }

  /* ───────── Fuentes de las salas propias (js/opciones.js › FUENTES): solo leen lo que tus otras salas ya juntaron en tu cuenta ───────── */
  const doc = async (n, quien) => { const c = C(); if (!c || !c.user()) throw new Error('Inicia sesión para leer ' + quien); const d = await c.get(n); if (!d) throw new Error(quien + ' todavía no tiene nada guardado'); return d; };
  const deS = d => { try { return typeof d.s === 'string' ? JSON.parse(d.s) : d; } catch { return {}; } };
  const cuandoMx = t => new Date(t).toLocaleString('es-MX', {timeZone: 'America/Mexico_City', weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  async function ojos() { const n = deS(await doc('radar_srv', 'Ojos de Dios')).now; if (!n || !n.read) throw new Error('Ojos de Dios todavía no hace su primera lectura'); return n; }
  async function radar() {
    const n = await ojos(), v = n.verdict || {}, N = {orion: 'Estructura 4 h', leviatan: 'Ballenas y flujos', pulso: 'Miedo, codicia y dólar', heraldo: 'Noticias cripto', atlas: 'Noticias del mundo', cronos: 'Calendario'};
    const lado = v.dir > 0 ? 'alcista' : v.dir < 0 ? 'bajista' : 'neutral';
    return {text: `Lectura de Ojos de Dios (${ago2(n.at) || 'reciente'}): apunta ${lado}, fuerza ${v.pct || 0}%${v.strong ? ', con confluencia fuerte' : ', sin confluencia fuerte'}.\n` + Object.entries(N).filter(([k]) => n.read[k]).map(([k, t]) => `- ${t}: ${n.read[k].ok ? (n.read[k].notes || []).slice(0, 4).join(' · ') || 'sin novedades' : 'no contestó'}`).join('\n'), summary: `${lado} · fuerza ${v.pct || 0}%`, data: {dir: v.dir || 0}};
  }
  async function noticias() {
    const n = await ojos(), L = ['heraldo', 'atlas'].flatMap(k => ((n.read[k] || {}).items || [])).sort((a, b) => (b.imp || 0) - (a.imp || 0) || b.t - a.t).slice(0, 12);
    return {text: `Noticias que pueden mover el mercado (leídas ${ago2(n.at) || 'hace poco'}):\n` + (L.length ? L.map(x => `- ${clipT(x.es || x.title, 160)} (${clipT(x.src, 30)}, ${ago2(x.t)}) · impacto ${x.imp} de 3, ${x.dir > 0 ? 'a favor' : x.dir < 0 ? 'en contra' : 'sin dirección clara'}`).join('\n') : 'Ninguna noticia con peso en las últimas horas.'), summary: L.length === 1 ? '1 noticia con peso' : `${L.length} noticias con peso`, data: {n: L.length}};
  }
  async function calendario() {
    const n = await ojos(), now = Date.now(), L = ((n.read.cronos || {}).events || []).filter(e => e.t > now - 6 * 36e5).slice(0, 10); if (!n.read.cronos || !n.read.cronos.ok) throw new Error('El calendario económico no contestó');
    return {text: 'Datos económicos fuertes de EE. UU. (hora del centro de México):\n' + (L.length ? L.map(e => `- ${cuandoMx(e.t)}: ${e.title}${e.t < now ? ' (ya salió)' : ''}${e.forecast ? ` · esperado ${e.forecast}` : ''}${e.previous ? ` · antes ${e.previous}` : ''}`).join('\n') : 'Nada fuerte en las próximas 48 horas.'), summary: `${L.length} eventos`, data: {n: L.length}};
  }
  async function pendientes() { // el dinero nunca pasa por la IA
    const s = deS(await doc('personal_srv', 'Tareas y Pendientes')), act = (await C().get('personal_act')) || {}, now = Date.now(), ab = i => { const a = act[i.id]; return !a || a.s === 'open' || (a.s === 'snooze' && +a.u <= now); };
    const L = (s.items || []).filter(i => i && !i.money && i.a !== 'sofia' && ab(i)).slice(0, 15);
    return {text: `Pendientes abiertos (${ago2(s.at) || 'hace poco'}):\n` + (L.length ? L.map(i => `- ${i.now ? 'URGENTE: ' : ''}${clipT(i.t, 120)}${i.n ? ' (' + clipT(i.n, 120) + ')' : ''}`).join('\n') : 'No hay nada pendiente.'), summary: L.length === 1 ? '1 pendiente' : `${L.length} pendientes`, data: {n: L.length}};
  }
  async function revision() {
    const r = await doc('sala_revision', 'la Revisión de apps'), L = (r.issues || []).filter(i => i.status !== 'resuelta').slice(0, 12), A = Object.values(r.apps || {});
    return {text: `Revisión de apps (${ago2(r.at) || 'hace poco'}). ${A.map(a => `${a.name}: ${a.state === 'bien' ? 'bien' : a.state === 'falla' ? 'con falla' : 'con detalles'}`).join(' · ')}.\n` + (L.length ? 'Fallas abiertas:\n' + L.map(i => `- [${i.sev}] ${((r.apps || {})[i.app] || {}).name || i.app}: ${clipT(i.title, 160)}`).join('\n') : 'No hay fallas abiertas.'), summary: L.length ? `${L.length} fallas abiertas` : 'Todo bien', data: {n: L.length}};
  }
  async function redes() {
    const c = C(); if (!c || !c.user()) throw new Error('Inicia sesión para leer los números de tus redes'); const [e, n] = await Promise.all([c.get('exito_srv'), c.get('nahual_srv')]), out = [], num0 = x => Number(x || 0).toLocaleString('es-MX');
    const P = Object.values(deS(e || {}).items || {}).filter(s => s && s.ig && s.metrics && s.plan).sort((a, b) => b.ig.at - a.ig.at).slice(0, 12);
    if (P.length) out.push('INSTAGRAM (de la más nueva a la más vieja):\n' + P.map(s => { const m = s.metrics; return `- «${clipT(String(s.plan.hook || '').replace(/\*/g, ''), 80)}» (${s.plan.kind === 'reel' ? 'Reel' : 'publicación'}, ${ago2(s.ig.at)}): ${num0(m.views || m.reach)} vistas, ${num0(m.likes)} me gusta, ${num0(m.saved)} guardados, ${num0(m.shares)} compartidos`; }).join('\n'));
    const y = deS(n || {}).num; if (y) out.push(`YOUTUBE DE CRIPTO NAHUAL: ${num0(y.subs)} suscriptores, ${num0(y.vistas)} vistas en videos de los últimos 60 días.${(y.top || []).length ? ' Los mejores: ' + y.top.map(v => `«${clipT(v.t, 70)}» (${num0(v.v)})`).join(', ') + '.' : ''}`);
    if (!out.length) throw new Error('Todavía no hay números de tus redes'); return {text: out.join('\n\n'), summary: `${P.length} publicaciones${y ? ' · YouTube' : ''}`, data: {n: P.length}};
  }
  const CIELO = c => c >= 95 ? 'tormenta' : c >= 71 && c <= 77 ? 'nieve' : c >= 61 ? 'lluvia' : c >= 51 ? 'llovizna' : c >= 45 ? 'niebla' : ['despejado', 'casi despejado', 'algo nublado', 'nublado'][c] || 'variable';
  async function clima(ctx, ag) {
    const ciudad = (ag && ag.cfg && ag.cfg.ciudad) || 'Orizaba', g = ((await getJ(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ciudad.split(',')[0])}&count=5&language=es`)).results || []), l = g.find(x => x.country_code === 'MX') || g[0]; if (!l) throw new Error('No encontré «' + ciudad + '»');
    const j = await getJ(`https://api.open-meteo.com/v1/forecast?latitude=${l.latitude}&longitude=${l.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m,weather_code&timezone=auto&forecast_days=4`), d = j.daily;
    return {text: `Clima en ${l.name}${l.admin1 ? ', ' + l.admin1 : ''}. Ahora ${Math.round(j.current.temperature_2m)} °C, ${CIELO(j.current.weather_code)}. Es un pronóstico por día: no dice a qué hora llueve.\n` + d.time.map((t, i) => `- ${['hoy, ', 'mañana, '][i] || ''}${new Date(t + 'T12:00:00').toLocaleDateString('es-MX', {weekday: 'long'})}: ${CIELO(d.weather_code[i])}, de ${Math.round(d.temperature_2m_min[i])} a ${Math.round(d.temperature_2m_max[i])} °C, lluvia ${d.precipitation_probability_max[i] == null ? '—' : d.precipitation_probability_max[i]}%`).join('\n'), summary: `${l.name} · ${Math.round(j.current.temperature_2m)} °C`, data: {ciudad: l.name}};
  }
  const srv = () => { const s = window.SalaServidor; if (!s) throw new Error('El servidor de tus salas no está disponible'); return s; };
  async function paginas(ctx, ag) {
    const L = (ag && ag.cfg && ag.cfg.urls) || []; if (!L.length) throw new Error('Este agente no tiene páginas elegidas'); const r = (await srv().pide('lee', {urls: L})).paginas || [];
    return {text: r.map(p => `PÁGINA ${p.url}\n${p.ok ? `Abre bien, tardó ${(p.ms / 1000).toFixed(1)} s.${p.titulo ? ' Título: ' + p.titulo : ''}\n${clipT(p.texto, 2200)}` : `NO ABRE: ${p.err}`}`).join('\n\n'), summary: `${r.filter(p => p.ok).length} de ${r.length} abren bien`, data: {paginas: r.map(p => ({url: p.url, ok: p.ok, ms: p.ms}))}};
  }
  async function ias() {
    const L = ((await srv().pide('ias', {})).ias || []).slice(0, 20); if (!L.length) throw new Error('No hay conversaciones guardadas en Neural Brain');
    return {text: 'Últimas conversaciones guardadas en Neural Brain:\n' + L.map(x => `- ${clipT(x.title, 90)}${x.proyecto ? ` [${x.proyecto}]` : ''} (${x.ia}, ${ago2(x.at)})${x.pend.length ? '. Sin terminar: ' + x.pend.slice(0, 4).map(p => clipT(p, 110)).join('; ') : ''}`).join('\n'), summary: `${L.length} conversaciones`, data: {n: L.length}};
  }
  async function sala(ctx, ag) {
    const id = ag && ag.cfg && ag.cfg.sala, r = id && window.SalaResultado && await window.SalaResultado(id); if (!r) throw new Error('Esa sala todavía no ha entregado nada');
    return {text: `Lo último que entregó «${r.name}» (${ago2(r.at)}):\n${String(r.text).replace(/VEREDICTO:.*$/m, '').trim().slice(0, 3500)}`, summary: `${r.name} · ${ago2(r.at)}`, data: {sala: id}};
  }
  /* todas las que puede usar una sala propia */
  const fuentes = {market, bots, web, novahub, agenda, github, radar, noticias, calendario, pendientes, revision, redes, clima, eventos, paginas, ias, sala};

  window.SalaTools = {fuentes, web, novahub, agenda, github, queryOf, candles, market, backtest, bots, parseSpec, checks, propose, sendProposal, mandaYa, buildProposal};
})();

/* «El gráfico del día»: abre VORTEX de verdad con TU pestaña CLOUD (indicadores, colores y opacidad tal cual los tienes en tu cuenta), le toma la foto,
   la pone en el marco de VORTEX y escribe el post. Los números salen de lo que se ve en el gráfico: aquí no escribe ninguna IA.
   VORTEX solo se lee. El código de tus indicadores Nova Nexus llega del servidor, vive en memoria y nunca se guarda ni se imprime. */
'use strict';
const fs = require('fs'), path = require('path'), est = require('./estudio.js');
const RAIZ = path.join(__dirname, '..', '..'), VX = () => process.env.VORTEX_DIR || path.join(RAIZ, '..', 'vortex'), H = 36e5, TF = {'1h': '1 hora', '4h': '4 horas', '1d': '1 día', '15m': '15 minutos', '30m': '30 minutos', '2h': '2 horas', '1w': '1 semana'}, MS = {'15m': 9e5, '30m': 18e5, '1h': H, '2h': 2 * H, '4h': 4 * H, '1d': 24 * H, '1w': 168 * H};
const num = v => +v || 0, bien = x => typeof x === 'number' && isFinite(x);

/* ───────── lectura (funciones puras, con pruebas) ───────── */
/* cs: velas · top/bot: bordes de la nube en cada vela. La última vela sigue abierta. */
function nube(cs, top, bot, K = 6) {
  const n = cs.length - 1, lado = i => cs[i].c > top[i] ? 1 : cs[i].c < bot[i] ? -1 : 0, L = lado(n), r = {precio: cs[n].c, arriba: top[n], abajo: bot[n], lado: L}, pon = e => Object.assign(r, {estado: e}); if (!bien(top[n]) || !bien(bot[n])) throw new Error('la nube no se calculó'); if (!L) return pon('dentro');
  let j = n; while (j > 0 && lado(j) === L) j--; const fuera = n - j; // velas seguidas de este lado, contando la abierta
  if (fuera > K) { let toco = false; for (let i = n - K; i <= n; i++) if (L > 0 ? cs[i].l <= top[i] : cs[i].h >= bot[i]) toco = true; return pon(toco ? L > 0 ? 'rebote' : 'rechazo' : L > 0 ? 'encima' : 'debajo'); }
  if (fuera === 1) return pon(L > 0 ? 'saliendo_arriba' : 'saliendo_abajo'); // solo la vela abierta: todavía no confirma
  while (j > 0 && lado(j) === 0) j--; return pon(lado(j) === L ? L > 0 ? 'rebote' : 'rechazo' : L > 0 ? 'rompio' : 'perdio');
}
/* de las líneas que dibujan tus indicadores sobre las velas, los dos bordes de la nube y de cuántos periodos es (tú la puedes cambiar) */
function bordes(cs, L) {
  const n = cs.length, P = L.filter(x => bien(x.v[n - 1]) && bien(x.v[n - 40])), q = k => P.find(x => new RegExp('(cloud|nube).*(' + k + ')', 'i').test(x.t)); let A = q('top|sup|up|alt'), B = q('bot|inf|low|baj'); const c = cs.map(x => x.c);
  const dif = (m, e) => { let s = 0; for (let i = n - 40; i < n; i++) s += Math.abs(m(i) / e[i] - 1); return s / 40; };
  if (!A || !B) { const e = ema(c, 100); let g = null; for (const x of P) for (const y of P) if (x !== y && x.v[n - 1] > y.v[n - 1]) { const d = dif(i => (x.v[i] + y.v[i]) / 2, e); if (d < 3e-4 && (!g || d < g.d)) g = {d, x, y}; } if (!g) throw new Error('no encontré tu nube en el gráfico'); A = g.x; B = g.y; }
  let N = 0, m = 4e-4; for (const k of [100, 50, 55, 20, 21, 34, 89, 144, 200]) { const d = dif(i => (A.v[i] + B.v[i]) / 2, ema(c, k)); if (d < m) { m = d; N = k; } } const [t, b] = A.v[n - 1] >= B.v[n - 1] ? [A, B] : [B, A]; return {top: t.v, bot: b.v, n: N};
}
const ema = (v, n) => { const k = 2 / (n + 1), o = []; let e = NaN; for (let i = 0; i < v.length; i++) { if (i === n - 1) e = v.slice(0, n).reduce((a, b) => a + b, 0) / n; else if (i >= n) e = v[i] * k + e * (1 - k); o.push(e); } return o; }, cero = a => a.map(x => bien(x) ? x : 0);
/* la misma fórmula que VORTEX usa en «Trades a Discord» (oscilador 10/21 y money flow 60). Solo sirve para reconocer cuál línea de tu oscilador es cuál. */
function onda(cs) { const ap = cs.map(x => (x.h + x.l + x.c) / 3), e = ema(ap, 10), d = ema(cero(ap.map((x, i) => Math.abs(x - e[i]))), 10), wt = ema(cero(ap.map((x, i) => d[i] ? (x - e[i]) / (.015 * d[i]) : 0)), 21), f = cs.map(x => x.h > x.l ? (x.c - x.o) / (x.h - x.l) * 150 : 0); return {wt, mf: f.map((_, i) => i < 59 ? NaN : f.slice(i - 59, i + 1).reduce((a, b) => a + b, 0) / 60)}; }
function parecido(a, b) { const P = []; for (let i = Math.max(0, a.length - 240); i < a.length; i++) if (bien(a[i]) && bien(b[i])) P.push([a[i], b[i]]); if (P.length < 120) return 0; const m = k => P.reduce((s, p) => s + p[k], 0) / P.length, x = m(0), y = m(1); let c = 0, u = 0, v = 0; for (const [p, q] of P) { c += (p - x) * (q - y); u += (p - x) ** 2; v += (q - y) ** 2; } return u && v ? c / Math.sqrt(u * v) : 0; }
/* Lee TU oscilador: de las líneas que dibuja, la principal del momentum (la primera de las que se mueven con él; las otras son el ancho de la banda) y la del flujo de dinero.
   Medido con el tuyo: momentum .84 a .90, flujo .82 a .89. Si no se reconoce, no se menciona: antes nada que algo distinto a la imagen. */
function oscilador(cs, lineas) {
  const R = onda(cs), P = lineas.map(v => ({v, w: parecido(R.wt, v), f: parecido(R.mf, v)})), m = Math.max(0, ...P.map(x => x.w)), W = m >= .78 && P.find(x => x.w >= m - .015), F = P.filter(x => x.w < .72 && x.f >= .75).sort((a, b) => b.f - a.f)[0]; if (!W) return null; const v = W.v.filter(bien), n = v.length - 1, a = v[n], alto = Math.max(...v.map(Math.abs)); if (alto < 25 || alto > 160) return null; // otra escala: los niveles no significarían lo mismo
  const f = F && F.v.filter(bien).pop(); return {valor: +a.toFixed(1), zona: a >= 53 ? 'sobrecompra' : a <= -53 ? 'sobreventa' : '', sube: a >= v[n - 1], flujo: bien(f) ? f >= 0 ? 'positivo' : 'negativo' : ''};
}

/* ───────── textos (escritos a mano; cambian con lo que pasa en el gráfico) ───────── */
const ROTULO = {encima: 'Por encima de la nube', debajo: 'Por debajo de la nube', dentro: 'Dentro de la nube', rebote: 'Rebote en la nube', rechazo: 'Rechazo en la nube', rompio: 'Recuperó la nube', perdio: 'Perdió la nube', saliendo_arriba: 'Saliendo de la nube por arriba', saliendo_abajo: 'Saliendo de la nube por abajo'};
const NUBE = {
  encima: d => `Va por encima de ${d.nb}. Su primer soporte está en ${d.a}.`, debajo: d => `Va por debajo de ${d.nb}. Su primera resistencia está en ${d.b}.`, dentro: d => `Está dentro de ${d.nb}, entre ${d.b} y ${d.a}. Todavía no manda nadie.`,
  rebote: d => `Rebotó en ${d.nb} y se mantiene arriba de ${d.a}.`, rechazo: d => `Llegó a ${d.nb} y lo rechazó. Sigue abajo de ${d.b}.`, rompio: d => `Recuperó ${d.nb}. Ahora ${d.a} es la zona que tiene que cuidar.`, perdio: d => `Perdió ${d.nb}. Ahora ${d.b} es resistencia.`,
  saliendo_arriba: d => `Está saliendo de ${d.nb} por arriba de ${d.a}. Falta que cierre la vela.`, saliendo_abajo: d => `Está saliendo de ${d.nb} por abajo de ${d.b}. Falta que cierre la vela.`
};
const MIRO = {encima: 'si la nube aguanta como soporte', rebote: 'si ese rebote junta fuerza', rompio: 'si la nube aguanta como soporte', saliendo_arriba: 'si la vela confirma arriba', dentro: 'de qué lado de la nube sale', debajo: 'si logra regresar a la nube', rechazo: 'si defiende el último piso', perdio: 'si logra regresar a la nube', saliendo_abajo: 'si la vela confirma abajo'};
const SALUDO = {manana: ['Buenos días.', 'Así amanece el gráfico.', 'Primer vistazo del día.'], noche: ['Así cierra el día.', 'Último vistazo del día.', 'Buenas noches.']};
const usd = x => '$' + Math.round(x).toLocaleString('en-US'), pct = x => `${x >= 0 ? '+' : ''}${x.toFixed(1)} %`, porc = x => x.toFixed(2) + ' %';
const plata = x => x >= 1000 ? usd(x) : '$' + (x >= 1 ? x.toFixed(2) : x.toPrecision(3)); // monedas chicas: con sus centavos
const paraTT = (x, m) => `${x}\n\n#${/^USDT/.test(m) ? 'usdt' : m.toLowerCase()} #trading #criptomonedas #vortex`; // TikTok encuentra por etiquetas
const fraseOsc = o => !o ? '' : (o.zona ? `Oscilador en ${o.zona}${o.sube ? ' y subiendo' : ' y bajando'}` : `Oscilador girando ${o.sube ? 'al alza' : 'a la baja'}`) + (o.flujo ? `, con flujo de dinero ${o.flujo}.` : '.');
/* L: {tf, nube, osc, d24} · dom: lo mismo para USDT.D (solo en la noche) · manana: precio del post de la mañana */
function textos({L, dom, momento, manana, dia = 0}) {
  const n = L.nube, d = {a: usd(n.arriba), b: usd(n.abajo), nb: L.n ? `la nube de ${L.n} periodos` : 'la nube'}, noche = momento === 'noche', hola = SALUDO[momento][dia % 3], c = noche && manana ? (n.precio / manana - 1) * 100 : null, tf = TF[L.tf] || L.tf, osc = fraseOsc(L.osc), LADO = {1: 'por encima de', 0: 'dentro de', '-1': 'por debajo de'};
  const p1 = `${hola} Bitcoin en ${usd(n.precio)}${c == null ? '' : Math.abs(c) < .1 ? ', casi igual que en la mañana' : `, ${pct(c)} desde la mañana`}.`, nb = NUBE[n.estado](d), ud = dom ? `USDT.D en ${porc(dom.nube.precio)}, ${LADO[dom.nube.lado]} su nube.` : '', miro = `${noche ? 'Mañana' : 'Hoy'} miro ${MIRO[n.estado]}.`;
  const cabe = P => P.filter(Boolean).join('\n\n'), larg = t => [...t].length; let x = cabe([p1, nb, osc, ud, miro]); if (larg(x) > 275) x = cabe([p1, nb, osc, ud]); if (larg(x) > 275) x = cabe([p1, nb, osc]);
  const dc = cabe([`**${hola} Bitcoin en ${usd(n.precio)}**${c == null ? ` (${pct(L.d24)} en 24 horas)` : `, ${pct(c)} desde la mañana`}. Gráfico de ${tf}.`, nb, osc, ud && ud + ' Cuando USDT.D sube, el dinero se está refugiando en dólares; cuando baja, regresa a las criptos.', miro, noche ? '¿Cómo les fue hoy?' : '¿Ustedes qué zona están mirando?']);
  return {x, dc, tt: paraTT(x, 'bitcoin')};
}

/* El texto de cualquier moneda, para las salas propias que eligen «lo que se ve en el gráfico»: mismas frases, sin IA */
function textoMoneda(L) {
  const n = L.nube, m = L.sym.replace(/USDT$/, ''), d = {a: plata(n.arriba), b: plata(n.abajo), nb: L.n ? `la nube de ${L.n} periodos` : 'la nube'}, nb = NUBE[n.estado](d), osc = fraseOsc(L.osc), miro = `Ahora miro ${MIRO[n.estado]}.`, tf = TF[L.tf] || L.tf, cabe = P => P.filter(Boolean).join('\n\n');
  const p1 = `${m} en ${plata(n.precio)}, ${pct(L.d24)} en 24 horas.`; let x = cabe([p1, nb, osc, miro]); if ([...x].length > 275) x = cabe([p1, nb, osc]); return {x, tt: paraTT(x, m === 'BTC' ? 'bitcoin' : m), dc: cabe([`**${m} en ${plata(n.precio)}** (${pct(L.d24)} en 24 horas). Gráfico de ${tf}.`, nb, osc, miro, '¿Ustedes qué zona están mirando?'])};
}

/* ───────── la foto ───────── */
/* vx: lo que da el servidor en /nsrv/grafico {tab: {snap, tf, luz}, pro: {id: código}, mios: [scripts tuyos]} · trae(url) → lo que contesta un dato público */
async function abre(vx, {trae, log = console.log} = {}) {
  const srv = await est.servidor(), port = srv.address().port, br = await est.pw().chromium.launch({executablePath: est.CHROME(), args: ['--no-sandbox']}), app = fs.readFileSync(path.join(VX(), 'app.js'), 'utf8'), k = app.lastIndexOf('})();'), cierra = async () => { await br.close().catch(() => {}); srv.close(); };
  try {
    const cx = await br.newContext({viewport: {width: 1694, height: 650}, deviceScaleFactor: 3, screen: {width: 1920, height: 1080}, serviceWorkers: 'block', locale: 'es-MX', timezoneId: 'America/Mexico_City'}), p = await cx.newPage(); p.on('pageerror', e => log('  VORTEX: ' + e.message.slice(0, 120)));
    await p.route('**/*', async rt => { const u = rt.request().url(), ok = {'access-control-allow-origin': '*'}; if (u.startsWith(`http://127.0.0.1:${port}`)) return /tour/.test(u) ? rt.abort() : new URL(u).pathname === '/app.js' ? rt.fulfill({contentType: 'text/javascript', body: app.slice(0, k) + ';window.__vx = s => eval(s);\n' + app.slice(k)}) : rt.continue(); const j = await trae(u).catch(() => null); return j ? rt.fulfill({json: j, headers: ok}) : rt.abort(); });
    await p.addInitScript(() => { try { localStorage.setItem('vx-style', 'clasico'); localStorage.setItem('vx_tour_done', '1'); } catch {} }); await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.__vx && window.CCT_tradeHost && window.CCTCatalog, null, {timeout: 60e3}); await new Promise(r => setTimeout(r, 3000));
    await p.evaluate(({vx}) => { // tu pestaña, tal cual; lo demás de la app no importa porque solo se fotografía el gráfico
      for (const s of ['#plGate', '#vxSplash', '.vt-ov', '#welcome']) document.querySelectorAll(s).forEach(e => e.remove()); if (window.CCTPlans) CCTPlans.can = () => true; window.__foto = vx;
      window.__vx(`(() => { const F = window.__foto; if (window.CCTPlans) CCTPlans.current = () => 'infinity'; if (F.mios && F.mios.length) scripts = withCatalog(F.mios); applyProCode(F.pro || {}); theme(!!F.tab.luz); state.tabs = []; state.tab = ''; state.drawings = {}; const S = F.tab.snap; S.indicators = Object.assign(Object.fromEntries(Object.keys(state.indicators).map(k => [k, false])), S.indicators); applyDesign({snap: S}); })()`); delete window.__foto;
    }, {vx});
    return {p, cierra};
  } catch (e) { await cierra(); throw e; }
}
/* la misma pantalla en vertical para TikTok: menos velas y más altas, sin volver a pedir datos. Si falla, el post sale igual en las demás redes */
const ALTO = {width: 940, height: 824}; // así la foto mide lo mismo que su hueco en el marco y no se corta nada
async function tomaAlta(p, {velas = 120, aire = .3, log = console.log} = {}) {
  const antes = p.viewportSize(); try { await p.setViewportSize(ALTO); await new Promise(r => setTimeout(r, 900)); await p.evaluate(([V, A]) => window.__vx(`(() => { stopMotion(); PR.cd = 'off'; priceMan = null; visible = ${V}; pan = -Math.round(${V} * ${A}); render(); })()`), [velas, aire]); for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, 350)); await p.evaluate(() => window.__vx('render()')); }
    return await p.evaluate(() => window.__vx(`(() => { if (window.__velas && window.__velas[0].t === candles[0].t) candles = window.__velas; const c = CCT_tradeHost.shot([], 4000); return c && c.height > c.width * .8 ? c.toDataURL('image/png') : ''; })()`)); } catch (e) { log('  la foto para TikTok no salió: ' + String(e.message).slice(0, 120)); return ''; } finally { await p.setViewportSize(antes).catch(() => {}); await new Promise(r => setTimeout(r, 600)); }
}
async function toma(p, sym, tf, {velas = 270, aire = .24, log = console.log} = {}) {
  await p.evaluate(([s, t]) => window.__vx(`(() => { candles = []; state.interval = ${JSON.stringify(t)}; state.symbol = ''; selectSymbol(${JSON.stringify(s)}); })()`), [sym, tf]);
  await p.waitForFunction(([s, t]) => window.__vx(`state.symbol === ${JSON.stringify(s)} && candles.length > 150`), [sym, tf], {timeout: 40e3, polling: 400});
  const fin = Date.now() + 60e3; let falta; do { await new Promise(r => setTimeout(r, 1200)); falta = await p.evaluate(() => window.__vx(`(() => { const k = state.symbol + '|' + state.interval + '|' + candles[0].t, L = activePine().filter(x => !x.hide && pineVisibleOn(x, state.interval) && !(pineRes[x.sid] && pineRes[x.sid]._key === k)).map(x => x.sid); if (L.length && !pineTimer) schedulePine(); return L; })()`)); } while (falta.length && Date.now() < fin); const mal = await p.evaluate(() => window.__vx(`activePine().filter(x => !x.hide && pineVisibleOn(x, state.interval) && !(pineRes[x.sid] && pineRes[x.sid].ok)).map(x => x.sid)`)); falta = [...new Set(falta.concat(mal))]; if (falta.length) throw new Error('no se calculó: ' + falta.join(', '));
  await p.evaluate(([V, A]) => window.__vx(`(() => { stopMotion(); PR.cd = 'off'; priceMan = null; visible = ${V}; pan = -Math.round(${V} * ${A}); render(); })()`), [velas, aire]); for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, 350)); await p.evaluate(() => window.__vx('render()')); } // la escala de precio se acomoda poco a poco: se espera a que quepan todas las velas
  const r = await p.evaluate(() => window.__vx(`(() => { const c = CCT_tradeHost.shot([], 8000), n = Math.min(500, candles.length), corta = a => Array.from(a || []).slice(-n); if (!c) return null; window.__velas = candles.map(x => ({...x})); /* el precio de esta foto, para que la vertical diga lo mismo */
    return {img: c.toDataURL('image/png'), src: dataSrc, cs: candles.slice(-n), encima: ind.nn && ind.nn.emaTop ? [{t: 'EMA Cloud Top', v: corta(ind.nn.emaTop)}, {t: 'EMA Cloud Bot', v: corta(ind.nn.emaBot)}] : activePine().filter(x => !x.hide && pineRes[x.sid] && (pineRes[x.sid].meta || {}).overlay).flatMap(x => pineRes[x.sid].plots.map(q => ({t: String(q.title || ''), v: corta(q.values)}))), lineas: activePine().filter(x => !x.hide && pineRes[x.sid] && !(pineRes[x.sid].meta || {}).overlay).flatMap(x => pineRes[x.sid].plots.map(q => corta(q.values)))}; })()`));
  if (!r) throw new Error('VORTEX no entregó la foto'); const ult = r.cs[r.cs.length - 1], viejo = Date.now() - ult.t; if (viejo > MS[tf] + 40 * 6e4) throw new Error('las velas no están al día'); const v = r.cs, d = Math.round(24 * H / MS[tf]); const B = bordes(v, r.encima), L = {sym, src: r.src, tf, n: B.n, nube: nube(v, B.top, B.bot), osc: oscilador(v, r.lineas), d24: v.length > d ? (ult.c / v[v.length - 1 - d].c - 1) * 100 : 0}; if (!L.osc) { const R = onda(v); log(`  no reconocí las líneas del oscilador (${r.lineas.length}): ` + r.lineas.map((x, i) => [i, parecido(R.wt, x), parecido(R.mf, x), x.filter(bien).pop()]).filter(x => Math.abs(x[1]) > .5 || Math.abs(x[2]) > .5).map(x => `${x[0]}:${x[1].toFixed(3)}/${x[2].toFixed(3)}/${(+x[3]).toFixed(1)}`).join(' ') + ` · referencia ${R.wt[v.length - 1].toFixed(1)}/${R.mf[v.length - 1].toFixed(1)}`); } return {img: r.img, L, alta: await tomaAlta(p, {log})};
}
/* el marco: cielo negro con estrellas, la V oficial y VORTEX. 1600×900, que en X se ve completa sin recortar */
function marcoHTML({img, L, cuando, ejemplo = ''}) {
  const b = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64'), dom = /^USDT\.D/.test(L.sym), V = b(path.join(VX(), 'icons', 'vortex-mark.png'), 'image/png'), pr = dom ? porc(L.nube.precio) : plata(L.nube.precio); let st = '', s = dom ? 91 : 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, libre = (x, y, m) => !(y > 836 - m && y < 892 + m && (x < 290 + m || x > 1340 - m || x > 520 - m && x < 1080 + m) || y > 18 - m && y < 136 + m && (x < 400 + m || x > 530 - m && x < 1070 + m || x > 1225 - m));
  for (let i = 0; i < 1700; i++) { const x = r() * 1600, y = r() * 900, z = r(), g = .5 + z * z * 1.5; if (y > 142 && y < 832 && x > 28 && x < 1572 || !libre(x, y, 3)) continue; st += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${g.toFixed(2)}" fill="${r() < .2 ? '#bcd0ff' : '#fff'}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`; } // cielo del marco: nunca sobre las letras ni sobre el gráfico
  const pica = (x, y, t, o) => `<path d="M${x} ${y - t}Q${x} ${y} ${x + t} ${y}Q${x} ${y} ${x} ${y + t}Q${x} ${y} ${x - t} ${y}Q${x} ${y} ${x} ${y - t}Z" fill="#fff" opacity="${o}"/>`; for (const [x, y, t, o] of [[468, 44, 11, .95], [430, 112, 6, .6], [1134, 108, 9, .85], [1188, 36, 6, .65], [402, 866, 8, .8], [1200, 858, 7, .7], [1288, 878, 4, .5]]) st += pica(x, y, t, o); // la misma estrella de la V
  return `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:S;src:url(${b(path.join(VX(), 'fonts', 'space-grotesk.woff2'), 'font/woff2')});font-weight:300 700}@font-face{font-family:G;src:url(${b(path.join(VX(), 'fonts', 'geist.woff2'), 'font/woff2')});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1600px;height:900px;background:#000;color:#fff;font-family:G;position:relative;overflow:hidden}svg{position:absolute;inset:0}
header{position:absolute;left:44px;right:44px;top:22px;height:108px;display:grid;grid-template-columns:400px 1fr 400px;align-items:center}.a b{font:700 40px/46px S;display:block}.a span{font-size:23px;color:#a3abba}.m{text-align:center}.m b{font:700 54px/58px S}.m i{font:600 26px G;margin-left:14px;color:${L.d24 >= 0 ? '#20bf9f' : '#ff5468'}}.m p{font-size:26px;font-weight:550;color:#e6eaf2}
.v{display:flex;align-items:center;justify-content:flex-end;gap:12px}.v img{width:96px}.v b{font:700 46px S;letter-spacing:.14em;margin-right:-.14em}
main{position:absolute;left:28px;right:28px;top:140px;height:694px;border-radius:26px;overflow:hidden;background:#05070d;border:1.5px solid #ffffff42}main .c{position:absolute;inset:0 6px 0 6px;display:block;width:calc(100% - 12px);height:100%;object-fit:cover;object-position:right bottom}main .w{position:absolute;left:50%;top:38%;width:170px;transform:translate(-50%,-50%);opacity:.1}
footer{position:absolute;left:44px;right:44px;bottom:12px;height:48px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;font-size:22px;color:#a3abba}footer div{display:flex;align-items:center;gap:12px}footer b{color:#fff;font-weight:600}footer img{height:48px}footer span:last-child{text-align:right}.ej{color:#ffcf5c;font-weight:650}</style>
<svg width="1600" height="900">${st}</svg><header><div class="a"><b>${dom ? 'USDT.D' : L.sym.replace(/USDT$/, '') + ' / USDT'}</b><span>${L.que ? L.que + ', ' : dom ? 'Dominancia de USDT, ' : ''}${TF[L.tf] || L.tf}</span></div><div class="m"><b>${pr}</b><i>${pct(L.d24)} en 24 h</i><p>${L.rotulo || ROTULO[L.nube.estado].replace('la nube', L.n ? 'la nube de ' + L.n : 'la nube')}</p></div><div class="v"><img src="${V}" alt=""><b>VORTEX</b></div></header>
<main><img class="c" src="${img}" alt=""><img class="w" src="${V}" alt=""></main><footer><div><img src="${b(path.join(RAIZ, 'icons', 'nahual', 'busto.webp'), 'image/webp')}" alt=""><b>Cripto Nahual</b></div><span class="${ejemplo ? 'ej' : ''}">${ejemplo || cuando}</span><span>Contenido educativo</span></footer>`;
}
async function enmarca(p, foto, salida, o) { const cx = await p.context().browser().newContext({viewport: {width: 1600, height: 900}, deviceScaleFactor: 2.4}), q = await cx.newPage(); /* 3840×2160: el gráfico se dibuja más grande y se reduce, para que quede nítido; X empeora lo que pasa de 4096 */ try { await q.setContent(marcoHTML(Object.assign({}, foto, o))); await q.evaluate(() => document.fonts.ready); await q.screenshot({path: salida, type: 'jpeg', quality: 95}); } finally { await cx.close(); } return salida; }
/* el mismo marco en vertical, 1080×1350, para TikTok (no acepta imágenes de más de 1080) */
function marcoAltoHTML({alta, L, cuando, ejemplo = ''}) {
  const b = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64'), dom = /^USDT\.D/.test(L.sym), V = b(path.join(VX(), 'icons', 'vortex-mark.png'), 'image/png'), pr = dom ? porc(L.nube.precio) : plata(L.nube.precio); let st = '', s = dom ? 77 : 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1300; i++) { const x = r() * 1080, y = r() * 1350, z = r(), g = .5 + z * z * 1.6; if (y > 296 && y < 1262 && x > 22 && x < 1058) continue; st += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${g.toFixed(2)}" fill="${r() < .2 ? '#bcd0ff' : '#fff'}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`; }
  for (const [x, y, t, o] of [[560, 66, 11, .95], [640, 116, 6, .6], [706, 48, 8, .8], [560, 1306, 7, .75]]) st += `<path d="M${x} ${y - t}Q${x} ${y} ${x + t} ${y}Q${x} ${y} ${x} ${y + t}Q${x} ${y} ${x - t} ${y}Q${x} ${y} ${x} ${y - t}Z" fill="#fff" opacity="${o}"/>`;
  return `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:S;src:url(${b(path.join(VX(), 'fonts', 'space-grotesk.woff2'), 'font/woff2')});font-weight:300 700}@font-face{font-family:G;src:url(${b(path.join(VX(), 'fonts', 'geist.woff2'), 'font/woff2')});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;background:#000;color:#fff;font-family:G;position:relative;overflow:hidden}svg{position:absolute;inset:0}
.v{position:absolute;left:44px;top:30px;display:flex;align-items:center;gap:14px}.v img{width:104px}.v b{font:700 50px S;letter-spacing:.14em}.a{position:absolute;right:44px;top:38px;text-align:right}.a b{font:700 40px/46px S;display:block}.a span{font-size:26px;color:#a3abba}
.m{position:absolute;left:44px;right:44px;top:146px}.m b{font:700 76px/82px S}.m i{font:600 34px G;margin-left:18px;color:${L.d24 >= 0 ? '#20bf9f' : '#ff5468'}}.m p{font-size:36px;line-height:46px;font-weight:550;color:#e6eaf2}
main{position:absolute;left:22px;right:22px;top:296px;height:966px;border-radius:30px;overflow:hidden;background:#05070d;border:1.5px solid #ffffff42}main .c{position:absolute;inset:0 6px;display:block;width:calc(100% - 12px);height:100%;object-fit:cover;object-position:right bottom}main .w{position:absolute;left:44%;top:36%;width:190px;transform:translate(-50%,-50%);opacity:.1}
footer{position:absolute;left:44px;right:44px;bottom:14px;height:62px;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:#a3abba}footer div{display:flex;align-items:center;gap:12px}footer b{color:#fff;font-weight:600}footer img{height:58px}.ej{color:#ffcf5c;font-weight:650}</style>
<svg width="1080" height="1350">${st}</svg><div class="v"><img src="${V}" alt=""><b>VORTEX</b></div><div class="a"><b>${dom ? 'USDT.D' : L.sym.replace(/USDT$/, '') + ' / USDT'}</b><span>${dom ? 'Dominancia de USDT, ' : ''}${TF[L.tf] || L.tf}</span></div><div class="m"><b>${pr}</b><i>${pct(L.d24)} en 24 h</i><p>${ROTULO[L.nube.estado].replace('la nube', L.n ? 'la nube de ' + L.n : 'la nube')}</p></div>
<main><img class="c" src="${alta}" alt=""><img class="w" src="${V}" alt=""></main><footer><div><img src="${b(path.join(RAIZ, 'icons', 'nahual', 'busto.webp'), 'image/webp')}" alt=""><b>Cripto Nahual</b></div><span class="${ejemplo ? 'ej' : ''}">${ejemplo || cuando}</span></footer>`;
}
/* → el archivo para TikTok, o '' si esa foto no salió (entonces el post no va a TikTok) */
async function enmarcaAlta(p, foto, salida, o, log = console.log) {
  if (!foto.alta) return ''; const cx = await p.context().browser().newContext({viewport: {width: 1080, height: 1350}, deviceScaleFactor: 1}), q = await cx.newPage();
  try { await q.setContent(marcoAltoHTML(Object.assign({}, foto, o))); await q.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])); await q.evaluate(() => { const L = []; for (const e of document.querySelectorAll('.v,.a b,.a span,.m b,.m i,.m p,footer div,footer>span')) { const g = document.createRange(); g.selectNodeContents(e); L.push(...g.getClientRects()); } for (const c of document.querySelectorAll('svg>*')) { const b = c.getBoundingClientRect(); if (L.some(r => b.right > r.left - 5 && b.left < r.right + 5 && b.bottom > r.top - 5 && b.top < r.bottom + 5)) c.remove(); } }); /* ninguna estrella sobre las letras */ await q.screenshot({path: salida, type: 'jpeg', quality: 93}); return salida; }
  catch (e) { log('  el marco para TikTok no salió: ' + String(e.message).slice(0, 120)); return ''; } finally { await cx.close(); }
}
/* datos públicos y gratis: velas de Binance y las muestras de dominancia de VORTEX. Todo lo demás se corta. */
async function trae(u) {
  const x = new URL(u); let v = ''; if (/^(api|data-api)\.binance\.(com|vision)$/.test(x.hostname) && /\/klines$/.test(x.pathname)) v = 'https://data-api.binance.vision' + x.pathname + x.search; else if (/^vortex-push\./.test(x.hostname) && x.pathname === '/dom') v = u; else return null;
  const r = await fetch(v, {signal: AbortSignal.timeout(20e3)}); return r.ok ? r.json() : null;
}
async function produce({vx, momento, manana, dir, dia, trae: t = trae, ejemplo, log = console.log}) {
  const {p, cierra} = await abre(vx, {trae: t, log}), cuando = new Date().toLocaleString('es-MX', {timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}) + ', hora de México', tf = MS[vx.tab.tf] ? vx.tab.tf : '1h', fotos = [], altas = [];
  try {
    const b = await toma(p, 'BTCUSDT', tf, {log}); /* Binance: Bybit no contesta desde GitHub, y con el mismo exchange las señales no cambian de un post a otro */ fotos.push(await enmarca(p, b, path.join(dir, 'btc.jpg'), {cuando, ejemplo})); altas.push(await enmarcaAlta(p, b, path.join(dir, 'btc-tt.jpg'), {cuando, ejemplo}, log)); let dom = null;
    if (momento === 'noche') try { const d = await toma(p, 'USDT.D@dom', tf, {log}); fotos.push(await enmarca(p, d, path.join(dir, 'usdtd.jpg'), {cuando})); dom = d.L; altas.push(await enmarcaAlta(p, d, path.join(dir, 'usdtd-tt.jpg'), {cuando}, log)); } catch (e) { log('  USDT.D no salió: ' + String(e.message).slice(0, 120)); } // el post de Bitcoin sale igual
    return {fotos, altas: altas[0] ? altas.filter(Boolean) : [], L: b.L, dom, txt: textos({L: b.L, dom, momento, manana, dia})};
  } finally { await cierra(); }
}
/* Una sola foto de la moneda y temporalidad que pidió una sala propia (kind «sala» con «pide») */
async function una({vx, sym, tf, salida, conAlta = false, trae: t = trae, log = console.log}) {
  const {p, cierra} = await abre(vx, {trae: t, log}), cuando = new Date().toLocaleString('es-MX', {timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}) + ', hora de México';
  try { const b = await toma(p, sym, tf, {log}); await enmarca(p, b, salida, {cuando}); return {L: b.L, txt: textoMoneda(b.L), alta: conAlta ? await enmarcaAlta(p, b, salida.replace(/\.jpg$/, '-tt.jpg'), {cuando}, log) : ''}; } finally { await cierra(); }
}
module.exports = {abre, enmarca, trae, marcoAltoHTML, una, textoMoneda, nube, bordes, oscilador, onda, textos, produce, ROTULO, marcoHTML};

/* NOVA AGENTS · LA LIGA: los bots del Taller se prueban y compiten solos; a Nova Bot Lab solo llega el campeón.
   (Víctor lo pidió el 30 dic 2026: le llegaban demasiados bots y no le daba tiempo de probarlos.)
   1) LABORATORIO · años de velas reales con el mismo laboratorio de Nova Bot Lab (botlab-lab.js): costos al doble, números movidos ±20 %,
      1.000 historias al azar (mala suerte) y mercado alcista, bajista y lateral. El que no pasa se queda fuera y el equipo aprende por qué.
   2) LIGA · los que pasan operan con dinero de prueba en velas NUEVAS, que no existían cuando se diseñaron: ahí no hay forma de hacer trampa.
      Todos con el mismo capital y los mismos costos. Cada 3 días hay jornada: duelos de todos contra todos, y también contra tus bots encendidos.
   3) CAMPEÓN · cuando uno cumple TODOS los requisitos (REQ) llega a Nova Bot Lab, uno a la vez y máximo uno por semana.
   Se guarda en users/<tú>/data/sala_liga (la app solo lo lee). La puerta de entrada es sala_props con estado «liga»; Nova Bot Lab solo enseña los «nueva».
   Nada envía órdenes reales. Del repo de VORTEX solo se leen sus módulos. */
'use strict';
const path = require('path');
const DAY = 864e5, IV = {'15m': 9e5, '1h': 36e5, '4h': 144e5, '1d': 864e5}, HIST = {'15m': 365, '1h': 1095, '4h': 1460, '1d': 1825};
const CUPO = 12, JORNADA = 3, WARM = 1000, FIN = 40;
/* Lo que hace falta para coronarse. En 4h y 1d se opera menos: se pide más tiempo y menos operaciones. */
const REQ = tf => ({dias: tf === '4h' || tf === '1d' ? 30 : 21, ops: tf === '1d' ? 10 : tf === '4h' ? 18 : 25, pf: 1.2, suerte: .85, caida: 15, duelos: 55, minDuelos: 10});
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, sum = a => a.reduce((x, y) => x + y, 0), pct = x => (x > 0 ? '+' : '') + r1(x) + ' %';
const symsOf = sp => Array.isArray(sp.basket) && sp.basket.length ? sp.basket : [sp.symbol];

/* ───────── Laboratorio: qué se le exige a un bot para entrar a la Liga ───────── */
/* L: resultado de botlab-lab.js › full. Devuelve por qué NO pasa (vacío = pasa).
   Medido el 30 dic 2026 con 24 estrategias comunes y velas reales: pasan muy pocas y casi todas de 4 h; las de 15 min y 1 h pierden casi siempre por los costos. */
function filtro(L) {
  const no = [], J = L.jit, M = L.mc;
  if (L.liq) no.push('perdió todo su margen en la prueba larga');
  if (L.m.n < 60) no.push(`solo ${L.m.n} operaciones en ${Math.round(L.days / 30)} meses (mínimo 60)`);
  if (!(L.m.retPct > 0)) no.push(`pierde ${r1(-L.m.retPct)} % en ${Math.round(L.days / 30)} meses de velas reales`);
  else {
    if (L.test.retPct < -1) no.push(`pierde ${r1(-L.test.retPct)} % en el último 20 % del tiempo`);
    if (!(L.cost2 > 0)) no.push('con el doble de costos ya pierde');
    if (J && J.pos / J.n < .6) no.push(`depende de números exactos (solo ${J.pos} de ${J.n} versiones parecidas ganan)`);
    if (M && M.win < 75) no.push(`gana en ${Math.round(M.win)} de cada 100 historias al azar (mínimo 75)`);
    if (M && M.dd95 > 45) no.push(`con mala suerte puede caer ${Math.round(M.dd95)} % (máximo 45)`);
  }
  return no;
}
const labCorto = L => ({at: L.at, dias: L.days, n: L.m.n, ret: L.m.retPct, dd: L.m.dd, pf: L.m.pf, win: L.m.win, test: L.test.retPct, cost2: L.cost2, jit: L.jit ? [L.jit.pos, L.jit.n] : null, mc: L.mc ? Math.round(L.mc.win) : null, dd95: L.mc ? r1(L.mc.dd95) : null,
  reg: Object.fromEntries(Object.entries(L.reg || {}).map(([k, x]) => [k, x.days >= 45 ? x.pct : null])), pasa: L.exam ? L.exam.pass : 0, de: L.exam ? L.exam.total : 0});

/* ───────── En vivo ───────── */
/* Rendimiento de cada día: [[día, capital al cierre]…] desde la entrada */
function porDia(equity, cap) { const m = new Map(); for (const p of equity) m.set(Math.floor(p.t / DAY), p.e); return {cap, d: [...m].sort((a, b) => a[0] - b[0])}; }
/* Cómo le fue a uno en una jornada: gana más y cae menos. null = no estuvo la jornada completa */
function marca(p, j) {
  const a = j * JORNADA, b = a + JORNADA; if (!p.d.length || p.desde > a || p.d[p.d.length - 1][0] < b - 1) return null;
  let e0 = p.cap; for (const [d, e] of p.d) { if (d < a) e0 = e; else break; } if (!(e0 > 0)) return null;
  let pk = e0, dd = 0, fin = e0; for (const [d, e] of p.d) { if (d < a) continue; if (d >= b) break; fin = e; if (e > pk) pk = e; dd = Math.max(dd, (pk - e) / pk * 100); }
  return {ret: (fin / e0 - 1) * 100, nota: (fin / e0 - 1) * 100 - dd / 2};
}
/* Duelos de todos contra todos, jornada por jornada. Quien gana debe haber ganado dinero: perder menos no es ganar. */
function duelos(L) {
  const T = new Map(L.map(p => [p.id, {w: 0, l: 0, d: 0}])), js = L.flatMap(p => p.d.length ? [Math.floor(p.desde / JORNADA), Math.floor(p.d[p.d.length - 1][0] / JORNADA)] : []); if (!js.length) return T;
  for (let j = Math.min(...js); j <= Math.max(...js); j++) { const M = L.map(p => [p.id, marca(p, j)]).filter(x => x[1]);
    for (let i = 0; i < M.length; i++) for (let k = i + 1; k < M.length; k++) { const [a, x] = M[i], [b, y] = M[k], A = T.get(a), B = T.get(b);
      const g = Math.abs(x.nota - y.nota) < .1 ? null : x.nota > y.nota ? (x.ret > 0 ? 1 : null) : (y.ret > 0 ? -1 : null);
      if (g === null) { A.d++; B.d++; } else if (g > 0) { A.w++; B.l++; } else { B.w++; A.l++; } } }
  return T;
}
const pctDuelos = u => u.w + u.l ? u.w / (u.w + u.l) * 100 : 0;
const orden = (a, b) => (pctDuelos(b.duel) * Math.min(1, (b.duel.w + b.duel.l) / 10) - pctDuelos(a.duel) * Math.min(1, (a.duel.w + a.duel.l) / 10)) || (b.live.ret - a.live.ret);

/* Requisitos del campeón, uno por uno. ok: true cumple · false no cumple · null le falta tiempo */
function requisitos(b, rivales, maxDD) {
  const q = REQ(b.spec.interval), v = b.live, t = b.duel.w + b.duel.l, few = v.n < 8, it = [], add = (k, x, ok, d) => it.push({k, t: x, ok, d}), cap = Math.min(q.caida, +maxDD || 25);
  add('dias', `${q.dias} días compitiendo`, v.dias >= q.dias ? true : null, `Lleva ${Math.floor(v.dias)}`);
  add('ops', `${q.ops} operaciones cerradas`, v.n >= q.ops ? true : null, `Lleva ${v.n}`);
  add('gana', 'Gana después de todos los costos', few ? null : v.ret > 0 && v.pf >= q.pf, `${pct(v.ret)} · gana ${r1(v.pf)} por cada 1 que pierde (mínimo ${q.pf})`);
  add('suerte', 'No parece suerte', few || v.p == null ? null : v.p >= q.suerte, few || v.p == null ? 'Faltan operaciones' : `${Math.round(v.p * 100)} % de probabilidad de que sea bueno (mínimo ${q.suerte * 100})`);
  add('caida', `Nunca cayó más de ${cap} %`, v.dd <= cap, `Su peor caída: ${r1(v.dd)} %`);
  add('duelos', `Gana al menos ${q.duelos} % de sus duelos`, t < q.minDuelos ? null : pctDuelos(b.duel) >= q.duelos, t ? `Ganó ${b.duel.w} de ${t}` : 'Todavía no termina su primera jornada');
  const R = rivales.filter(r => r.live.dias >= 7).map(r => r.live.ret).sort((x, y) => x - y); if (R.length >= 2) { const md = R[Math.floor((R.length - 1) / 2)]; add('tuyos', 'Rinde más que la mitad de tus bots', v.dias < 7 ? null : v.ret > md, `Él ${pct(v.ret)}, la mitad de los tuyos ${pct(md)}`); }
  return it;
}
/* ¿Se va de la Liga? Devuelve el motivo o '' */
function fuera(b, maxDD) {
  const v = b.live, cap = Math.min(20, +maxDD || 25); if (v.dd > cap) return `cayó ${r1(v.dd)} % en vivo (límite ${cap} %)`;
  if (v.dias >= 14 && v.ret <= -5) return `perdió ${r1(-v.ret)} % en ${Math.floor(v.dias)} días`;
  if (v.dias >= 30 && v.ret <= 0) return `después de ${Math.floor(v.dias)} días no gana (${pct(v.ret)})`;
  if (v.dias >= 30 && v.n < 5) return `casi no opera: ${v.n} operaciones en ${Math.floor(v.dias)} días`;
  if (v.dias >= 60) return 'en 60 días no cumplió todos los requisitos'; return '';
}
const firma = sp => JSON.stringify([sp.interval, sp.sides, sp.entry, sp.exit, symsOf(sp).slice().sort()]);

/* Tus bots encendidos en Nova Bot Lab, con sus resultados de verdad (simulación en vivo): son los rivales de casa */
function tuyos(doc, desdeT, now) {
  let o = null; try { o = doc && typeof doc.items === 'string' ? JSON.parse(doc.items) : doc && doc.items; } catch { o = null; } const out = [];
  for (const b of (o && Array.isArray(o.bots) ? o.bots : [])) { if (b.status === 'archived') continue; const S = (b.paper || []).filter(s => s.status === 'running' && Array.isArray(s.curve) && s.curve.length > 1); if (!S.length) continue;
    const t0 = Math.max(desdeT, ...S.map(s => +s.startT || 0)), d0 = Math.floor(t0 / DAY), d1 = Math.floor(now / DAY), at = (s, t) => { let e = s.capital; for (const p of s.curve) { if (p[0] <= t) e = p[1]; else break; } return +e || 0; };
    const cap = sum(S.map(s => at(s, t0))); if (!(cap > 0) || d1 <= d0) continue; const d = []; for (let k = d0; k <= d1; k++) d.push([k, sum(S.map(s => at(s, Math.min(now, (k + 1) * DAY - 1))))]);
    let pk = cap, dd = 0; for (const [, e] of d) { if (e > pk) pk = e; dd = Math.max(dd, (pk - e) / pk * 100); }
    out.push({id: 'tuyo-' + b.id, name: String(b.name || 'Bot').slice(0, 40), look: b.look || null, tuyo: true, p: {id: 'tuyo-' + b.id, cap, d, desde: d0 + 1}, live: {dias: (now - t0) / DAY, ret: r2((d[d.length - 1][1] / cap - 1) * 100), dd: r2(dd), n: sum(S.map(s => (s.ledger || []).filter(t => t.exitT >= t0).length))}}); }
  return out.slice(0, 12);
}

/* ───────── La Liga (con tu cuenta y las velas) ───────── */
/* deps: {L: server/lib.js, B, LAB, EX, nova, velas(sym, tf, desde), now()} — las pruebas pasan las suyas */
function crea(deps) {
  const {L, B, LAB, EX, nova, velas} = deps, now = deps.now || Date.now; let G = null, P = {}, avisos = [];
  const cambios = new Map(); // estados de sala_props que hay que guardar (se vuelve a leer antes, por si tú cambiaste algo)
  const cierra = (b, st, why) => { G.fin.unshift({id: b.id, name: b.name, look: b.look || null, interval: b.spec.interval, coins: symsOf(b.spec), at: now(), st, why, live: b.live ? {dias: b.live.dias, ret: b.live.ret, dd: b.live.dd, n: b.live.n} : null, duel: b.duel || null, lab: b.lab || null}); G.fin = G.fin.slice(0, FIN); };
  const run = (by, sp, per) => LAB.symsOf(sp).length >= 2 ? B.backtestBasket(by, sp, {per}) : B.backtest(by[LAB.symsOf(sp)[0]], sp, per(LAB.symsOf(sp)[0]));

  async function laboratorio(spec) {
    const sp = B.normalizeSpec(spec), desde = now() - (HIST[sp.interval] || 1095) * DAY, by = {}; for (const s of symsOf(sp)) by[s] = await velas(s, sp.interval, desde);
    const r = LAB.full(by, sp, {nova}); return {lab: labCorto(r), no: filtro(r)};
  }
  async function enVivo(b) {
    const sp = B.normalizeSpec(b.spec), iv = IV[sp.interval], by = {}, i0 = {}; for (const s of symsOf(sp)) { by[s] = await velas(s, sp.interval, b.at - WARM * iv); i0[s] = by[s].findIndex(c => c.t >= b.at); }
    const cap = sp.risk.capital, d0 = Math.floor(b.at / DAY) + 1; // su primer día completo
    if (Object.values(i0).some(i => i < 0)) { b.live = {dias: Math.max(0, (now() - b.at) / DAY), n: 0, ret: 0, dd: 0, pf: 0, win: null, p: null, curva: []}; return {id: b.id, cap, d: [], desde: d0}; }
    const r = run(by, sp, s => ({nova, tradeFrom: i0[s]})), eq = r.equity.filter(p => p.t >= b.at), C = r.trades.filter(t => !t.open), g = sum(C.map(t => Math.max(0, t.net))), l = -sum(C.map(t => Math.min(0, t.net))), D = porDia(eq, cap);
    const dif = D.d.map((x, i) => x[1] - (i ? D.d[i - 1][1] : cap)).filter(x => x), k = Math.max(1, Math.ceil(eq.length / 60));
    b.live = {dias: (now() - b.at) / DAY, n: C.length, ret: r2(r.metrics.retPct), dd: r2(r.metrics.maxDDPct), pf: l > 0 ? r2(g / l) : g > 0 ? 99 : 0, win: C.length ? r1(C.filter(t => t.net > 0).length / C.length * 100) : null, p: EX.luck(dif).p, curva: eq.filter((_, i) => i % k === 0 || i === eq.length - 1).map(p => Math.round(p.e))};
    return {id: b.id, cap, d: D.d, desde: d0};
  }

  async function abre() {
    const d = (await L.getDoc('sala_liga')) || {}; G = {v: 1, at: 0, bots: Array.isArray(d.bots) ? d.bots : [], tuyos: [], fin: Array.isArray(d.fin) ? d.fin : [], tot: Object.assign({lab: 0, pasaron: 0, campeones: 0}, d.tot), ultimo: d.ultimo || 0};
    P = {}; for (const p of (((await L.getDoc('sala_props')) || {}).items || [])) P[p.id] = p; return api;
  }
  const espera = () => Object.values(P).some(p => p.campeon && (cambios.get(p.id) || p).status === 'nueva');
  const lugar = () => G.bots.length < CUPO || G.bots.some(b => b.live && b.live.dias >= 7 && b.live.ret <= 0);

  /* Un bot que aprobó el equipo quiere entrar. → {ok, why} */
  async function entra(p) {
    P[p.id] = p; const igual = G.bots.find(b => firma(b.spec) === firma(p.spec)); let lab = null, no = igual ? [`es igual a «${igual.name}», que ya compite`] : [];
    if (!no.length) { const r = await laboratorio(p.spec); lab = r.lab; no = r.no; G.tot.lab++; }
    const b = {id: p.id, name: p.name, look: p.look || null, spec: p.spec, desc: p.desc || '', metrics: p.metrics || null, room: p.room || '', auto: !!p.auto, rounds: p.rounds || 1, lab, at: p.at && now() - p.at < 21 * DAY ? p.at : now(), duel: {w: 0, l: 0, d: 0}, live: {dias: 0, n: 0, ret: 0, dd: 0, pf: 0, win: null, p: null, curva: []}}; // las velas de después de diseñarlo ya son nuevas para él
    if (no.length) { P[p.id] = Object.assign({}, p, {status: 'liga-fuera'}); cierra(Object.assign(b, {live: null, duel: null}), 'lab', no.join('; ')); cambios.set(p.id, {status: 'liga-fuera', why: L.clip(no.join('; '), 240)}); return {ok: false, why: no.join('; ')}; }
    if (G.bots.length >= CUPO) { const peor = G.bots.filter(x => x.live.dias >= 7 && x.live.ret <= 0).sort((x, y) => x.live.ret - y.live.ret)[0]; if (!peor) return {ok: false, espera: true, why: 'la Liga está llena'}; G.bots = G.bots.filter(x => x !== peor); cierra(peor, 'fuera', `iba perdiendo (${pct(peor.live.ret)}) y dejó su lugar a «${p.name}»`); cambios.set(peor.id, {status: 'liga-fuera'}); }
    G.tot.pasaron++; G.bots.push(b); if (p.status !== 'liga') cambios.set(p.id, {status: 'liga'}); return {ok: true};
  }

  /* Los que esperan en la puerta: los que mandaste tú desde la app y las propuestas automáticas de antes que nunca se revisaron */
  async function puerta(max = 4) {
    if (!lugar()) return 0;
    const dentro = new Set(G.bots.map(b => b.id).concat(G.fin.map(f => f.id))), q = Object.values(P).filter(p => p.spec && !dentro.has(p.id) && !p.campeon && !p.ya && (p.status === 'liga' || (p.status === 'nueva' && p.auto))).sort((a, b) => a.at - b.at).slice(0, max);
    for (const p of q) { try { const r = await entra(p); L.log(`  Liga · «${p.name}»: ${r.ok ? 'pasó el laboratorio y ya compite' : r.why}`); } catch (e) { L.log(`  Liga · «${p.name}» no se pudo probar: ${L.clip(e.message, 140)}`); } }
    return q.length;
  }

  /* Cómo está todo, para el registro (solo cuentas, sin nombres) */
  async function estadoTxt() {
    const n = {}; for (const p of Object.values(P)) { const s = p.status + (p.auto ? '' : ' (tuya)'); n[s] = (n[s] || 0) + 1; }
    const casa = tuyos(await L.getDoc('botlab').catch(() => null), now() - 7 * DAY, now()); return `Liga: ${G.bots.length} compitiendo · ${casa.length} bots tuyos encendidos como rivales (${casa.filter(c => c.live.n).length} operaron esta semana) · propuestas: ${Object.entries(n).map(([k, v]) => v + ' ' + k).join(', ') || 'ninguna'}`;
  }

  /* Una vuelta: todos operan hasta la última vela cerrada, se juegan los duelos, salen los malos y se corona al que cumple todo */
  async function vuelta(maxDD) {
    const act = []; for (const b of G.bots) { try { act.push(await enVivo(b)); } catch (e) { L.log(`  Liga · «${b.name}» no se pudo actualizar: ${L.clip(e.message, 120)}`); } }
    const ini = G.bots.length ? Math.min(...G.bots.map(b => b.at)) : now(), casa = tuyos(await L.getDoc('botlab').catch(() => null), ini, now()), T = duelos(act.concat(casa.map(c => c.p)));
    for (const b of G.bots) if (T.has(b.id)) b.duel = T.get(b.id); G.tuyos = casa.map(c => ({id: c.id, name: c.name, look: c.look, live: c.live, duel: T.get(c.id)}));
    for (const b of G.bots.slice()) { const why = fuera(b, maxDD); if (why) { G.bots = G.bots.filter(x => x !== b); cierra(b, 'fuera', why); cambios.set(b.id, {status: 'liga-fuera', why}); L.log(`  Liga · sale «${b.name}»: ${why}`); } }
    G.bots.sort(orden); for (const b of G.bots) b.req = requisitos(b, G.tuyos, maxDD);
    const listo = G.bots.filter(b => b.req.every(r => r.ok === true)); for (const b of G.bots) b.listo = listo.includes(b);
    if (listo.length && !espera() && now() - G.ultimo >= 7 * DAY) corona(listo[0]);
    G.jornada = Math.floor(now() / DAY / JORNADA); G.sigue = (G.jornada + 1) * JORNADA * DAY; return G;
  }
  function corona(b) {
    const v = b.live, t = b.duel.w + b.duel.l, txt = `Campeón de la Liga: ${Math.floor(v.dias)} días en vivo, ${v.n} operaciones, ${pct(v.ret)}, ganó ${b.duel.w} de ${t} duelos y su peor caída fue de ${r1(v.dd)} %. En el laboratorio ganó ${pct(b.lab.ret)} en ${Math.round(b.lab.dias / 30)} meses. `;
    G.bots = G.bots.filter(x => x !== b); cierra(b, 'campeon', txt.trim()); G.ultimo = now(); G.tot.campeones++;
    if ((P[b.id] || {}).ya) return; // ya lo tienes en Nova Bot Lab porque lo pediste antes
    P[b.id] = {id: b.id, campeon: true, status: 'nueva'}; cambios.set(b.id, {status: 'nueva', campeon: true, at: now(), base: {id: b.id, name: b.name, look: b.look, spec: b.spec, metrics: b.metrics, room: 'Liga de Nova Agents', auto: b.auto, rounds: b.rounds}, desc: L.clip(txt + (b.desc || ''), 600)});
    avisos.push({title: `Campeón de la Liga: ${b.name}`, body: `${Math.floor(v.dias)} días en vivo · ${v.n} operaciones · ${pct(v.ret)} · ganó ${b.duel.w} de ${t} duelos. Está en Nova Bot Lab.`, tag: 'sala-prop-' + b.id}); L.log(`  Liga · CAMPEÓN «${b.name}»`);
  }
  async function guarda() {
    G.at = now(); await L.setDoc('sala_liga', JSON.parse(JSON.stringify(G)));
    if (cambios.size) { const d = (await L.getDoc('sala_props')) || {}, items = Array.isArray(d.items) ? d.items : [];
      for (const [id, c] of cambios) { const {base, ...x} = c; let p = items.find(i => i.id === id); if (!p && base) items.unshift(p = base); if (!p || p.ya || /^(agregad|descartad)/.test(p.status)) continue; Object.assign(p, x); } // «ya»: pediste que te lo mandaran sin esperar
      await L.setDoc('sala_props', {items: items.filter(i => i.status === 'nueva' || i.status === 'liga').concat(items.filter(i => i.status !== 'nueva' && i.status !== 'liga')).slice(0, 24), at: now()}); cambios.clear(); }
    if (avisos.length) { await L.push(avisos); avisos = []; }
  }
  const api = {abre, entra, puerta, vuelta, guarda, lugar, laboratorio, estadoTxt, estado: () => G, cupo: CUPO};
  return api;
}

/* ───────── Velas reales (el espejo público de Binance; ver lib.js) ───────── */
function velasDe(getJ, now = Date.now) {
  const mem = new Map();
  return async (sym, tf, desde) => {
    const iv = IV[tf]; if (!iv) throw new Error('Temporalidad sin velas: ' + tf); const k = sym + tf, h = mem.get(k); let C = h && h.desde <= desde ? h.C : null;
    if (!C) { C = []; let t = desde; for (let i = 0; i < 90; i++) { const a = await getJ(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${tf}&limit=1000&startTime=${Math.floor(t)}`); if (!Array.isArray(a) || !a.length) break; for (const x of a) C.push({t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5]}); if (a.length < 1000) break; t = +a[a.length - 1][0] + 1; }
      C = C.filter(c => c.t + iv <= now()); if (C.length < 120) throw new Error(`No hay suficientes velas de ${sym} en ${tf}`); mem.set(k, {desde, C}); }
    const i = C.findIndex(c => c.t >= desde); return i > 0 ? C.slice(i) : C;
  };
}
async function deVerdad(L) {
  const V = f => require(path.join(L.VORTEX_DIR, f)); const getJ = async u => { for (let i = 0; ; i++) { try { const r = await fetch(u, {signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('Binance ' + r.status); return await r.json(); } catch (e) { if (i >= 3) throw e; await new Promise(k => setTimeout(k, 1500 * (i + 1))); } } };
  return crea({L, B: V('botlab-engine.js'), LAB: V('botlab-lab.js'), EX: V('botlab-exam.js'), nova: globalThis.NovaNexus, velas: velasDe(getJ)}).abre();
}
module.exports = {crea, deVerdad, velasDe, filtro, labCorto, duelos, marca, porDia, requisitos, fuera, tuyos, orden, firma, REQ, CUPO, JORNADA};

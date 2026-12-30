const L = require('./server/lib.js'); L.loadAll(); const G = require('./server/liga.js'); const path = require('path');
const B = require(path.join(L.VORTEX_DIR, 'botlab-engine.js')); const D = 864e5;
const n = v => ({k: 'num', v}), k = (x, o) => Object.assign({k: x}, o), c = (a, op, b) => b ? {a, op, b} : {a, op};
const BK = [['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT'], ['ETHUSDT','SOLUSDT','XRPUSDT','DOGEUSDT','SUIUSDT','LINKUSDT','AVAXUSDT']];
const mk = (name, tf, bk, long, short, xl, xs, risk) => { const d = B.defaultSpec(); return B.normalizeSpec(Object.assign(d, {name, interval: tf, symbol: BK[bk][0], basket: BK[bk].slice(), sides: short.length ? 'both' : 'long', entry: {long, short}, exit: {long: xl, short: xs}, risk: Object.assign({}, d.risk, {capital: 10000, riskPct: 2, maxLeverage: 5, minBars: 3}, risk)})); };
const cl = k('close'), ema = x => k('ema', {n: x}), adx = k('adx', {n: 14}), rsi = k('rsi', {n: 14}), vr = k('volRatio', {n: 20});
const S = []; for (const tf of ['15m', '1h', '4h']) { const a = (v) => ({type: 'atr', v}), rr = v => ({type: 'rr', v});
  S.push(mk('Tend EMA ' + tf, tf, 0, [c(ema(20), 'crossUp', ema(50)), c(cl, 'gt', ema(200)), c(adx, 'gt', n(20))], [c(ema(20), 'crossDown', ema(50)), c(cl, 'lt', ema(200)), c(adx, 'gt', n(20))], [], [], {sl: a(2), tp: rr(2.5)}));
  S.push(mk('Ruptura ' + tf, tf, 0, [c(cl, 'crossUp', k('hh', {n: 50})), c(vr, 'gt', n(1.5))], [c(cl, 'crossDown', k('ll', {n: 50})), c(vr, 'gt', n(1.5))], [], [], {sl: a(2), tp: null, trail: a(3)}));
  S.push(mk('Rango BB ' + tf, tf, 1, [c(cl, 'crossUp', k('bbLo', {n: 20, d: 2})), c(adx, 'lt', n(20))], [c(cl, 'crossDown', k('bbUp', {n: 20, d: 2})), c(adx, 'lt', n(20))], [c(cl, 'crossUp', k('bbMid', {n: 20, d: 2}))], [c(cl, 'crossDown', k('bbMid', {n: 20, d: 2}))], {sl: a(2), tp: rr(1.5)}));
  S.push(mk('RSI retro ' + tf, tf, 1, [c(cl, 'gt', ema(200)), c(rsi, 'crossUp', n(35))], [c(cl, 'lt', ema(200)), c(rsi, 'crossDown', n(65))], [], [], {sl: a(2.5), tp: rr(2)}));
  S.push(mk('Nova ' + tf, tf, 0, [c(k('novaBuy'), 'is')], [c(k('novaSell'), 'is')], [c(k('novaSell'), 'is')], [c(k('novaBuy'), 'is')], {sl: a(2.5), tp: rr(2)}));
  S.push(mk('Nova+EMA200 ' + tf, tf, 0, [c(k('novaBuy'), 'is'), c(cl, 'gt', ema(200))], [c(k('novaSell'), 'is'), c(cl, 'lt', ema(200))], [], [], {sl: a(3), tp: null, trail: a(4)}));
  S.push(mk('MACD ' + tf, tf, 1, [c(k('macd', {f: 12, s: 26, g: 9}), 'crossUp', k('macdSignal', {f: 12, s: 26, g: 9})), c(cl, 'gt', ema(200)), c(adx, 'gt', n(25))], [], [], [], {sl: a(2), tp: null, trail: a(3)})); }
for (const [q, f] of Object.entries(B.PRESETS)) if (!/dca|grid/.test(q)) { try { const s = f(); s.name = 'P ' + q; S.push(B.normalizeSpec(s)); } catch {} }
(async () => {
  const docs = {}; L.getDoc = async x => docs[x] || null; L.setDoc = async (x, o) => { docs[x] = JSON.parse(JSON.stringify(o)); }; L.push = async m => console.log('AVISO', JSON.stringify(m));
  const real = Date.now; const liga = await G.deVerdad(L), g = liga.estado(); let pasan = [];
  for (const sp of S) { const t = Date.now(); try { const r = await liga.laboratorio(sp); if (!r.no.length) pasan.push(sp); const x = r.lab; console.log(`LAB ${r.no.length ? 'no' : 'SI'} ${sp.name} ${((Date.now() - t) / 1000).toFixed(0)}s ops${x.n} ret${x.ret} dd${x.dd} pf${x.pf} test${x.test} c2${x.cost2} jit${x.jit} mc${x.mc} dd95_${x.dd95} reg${JSON.stringify(x.reg)} ${x.pasa}/${x.de} :: ${r.no.join('; ')}`); } catch (e) { console.log('ERR', sp.name, e.message); } }
  const ent = (pasan.length >= 4 ? pasan : S.slice(0, 11)).slice(0, 12); for (const [i, sp] of ent.entries()) g.bots.push({id: 'b' + i, name: sp.name, spec: sp, at: real() - 25 * D, duel: {w: 0, l: 0, d: 0}, lab: {ret: 1, dias: 300}, live: {dias: 25, ret: 0}});
  const t = Date.now(); await liga.vuelta(25); console.log('vuelta', Date.now() - t, 'ms'); for (const b of g.bots) console.log('LIGA', b.name, JSON.stringify(b.live).slice(0, 170), JSON.stringify(b.duel), b.listo, b.req.map(r => r.k + ':' + r.ok).join(' ')); for (const f of g.fin) console.log('FIN', f.name, f.st, f.why);
  await liga.guarda(); console.log('peso doc', JSON.stringify(docs.sala_liga).length); process.exit(0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(1); });

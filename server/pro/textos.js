/* Editor Pro · TEXTOS: gancho, etiquetas, subtítulos con la voz, stickers y cierre. Los tiempos vienen de InkBot; aquí se diseñan y se animan. */
'use strict';
const T = require('./letra'), {esc, css, ancho, palabras, acomoda} = T;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const TOPE = {anton: 215, bebas: 250, oswald: 175, serif: 122, montl: 112, mont: 136, mont8: 128, marker: 142}; // tamaño máximo por letra
const POSTER = {anton: 1, bebas: 1, oswald: 1}; // cada renglón se estira hasta llenar el ancho

function textos(c) {
  const {d, L, tit, body, acc, r, K, sty, exact, fin, ft, set, oculto, nid, n, dim, tomas, foto, B, falla, W, H, ORO, PAPEL} = c, h = [], O = d.overlays || [];
  const claro = acc === '#C8102E' ? PAPEL : acc, trazo = ['anton', 'marker', 'mont', 'bebas', 'oswald'].includes(tit) && !L.suave, fuerte = ['viral', 'oscuro', 'manga'].includes(sty.key);
  const ver = (s, a, b) => { if (a > .001) set(s, {visibility: 'visible'}, a); if (b < fin - .001) set(s, {visibility: 'hidden'}, b); };
  const caja = (a, b, st, dentro, cls) => { const i = nid('t'); ver('#' + i, a, b); h.push(`<div id="${i}" class="tx ${cls || ''}" style="${oculto(a)}${st}">${dentro}</div>`); return i; };
  const sal = (s, b, v) => ft(s, {opacity: 1, y: 0}, Object.assign({opacity: 0, y: -46}, v || {}), b - .24, .23, 'power2.in');

  /* marca de la palabra importante, según el look */
  function marca(w, i, px, modo) {
    const m = modo || L.marca, W0 = esc(w);
    if (m === 'caja') return `<span class="cj" style="padding:0 .14em;margin:0 -.02em"><b id="${i}m" style="position:absolute;inset:.05em 0 .0em;background:${acc};transform-origin:0 50%;transform:skewX(-6deg)"></b><span style="position:relative;color:#0b0b0b;-webkit-text-stroke:0;text-shadow:none">${W0}</span></span>`;
    if (m === 'pincel') return `<span class="cj" style="padding:0 .16em;margin:0 -.03em"><b id="${i}m" style="position:absolute;inset:-.1em -.22em -.08em -.2em;background:${acc};-webkit-mask:url(r/pincel.webp) 0 0/100% 100%"></b><span style="position:relative;color:#fff;-webkit-text-stroke:0;text-shadow:0 2px 10px rgba(60,0,8,.5)">${W0}</span></span>`;
    if (m === 'raya') return `<span class="cj"><b id="${i}m" style="position:absolute;left:0;right:0;bottom:-.06em;height:.07em;background:${acc};transform-origin:0 50%"></b><span style="position:relative">${W0}</span></span>`;
    if (m === 'neon') return `<span style="color:#fff;text-shadow:0 0 .06em #fff,0 0 .2em ${acc},0 0 .5em ${acc},0 0 1em ${acc}">${W0}</span>`;
    if (sty.key === 'lujo') return `<span style="background:linear-gradient(100deg,#B97F23,#FFE9AE 42%,#E8B64A 58%,#A86E17);-webkit-background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 4px 14px rgba(0,0,0,.6))">${W0}</span>`;
    return `<span style="color:${acc}">${W0}</span>`;
  }
  const entraMarca = (i, t, modo) => { const m = modo || L.marca; if (m === 'caja' || m === 'raya') ft(`#${i}m`, {scaleX: 0}, {scaleX: 1}, t, .32, 'expo.out'); else if (m === 'pincel') ft(`#${i}m`, {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)'}, t, .4, 'power2.out'); };

  /* título grande: renglones acomodados, cada palabra entra por su lado */
  function titulo(txt, {a, b, y, w = 940, alto = 560, max, desde0, lineas = 3, f = tit, al = 'center'}) {
    const ws = palabras(txt, f); if (!ws.length) return; const alt = f === 'anton' || f === 'oswald' ? 1.13 : f === 'marker' ? 1.12 : 1.02, F = acomoda(ws, f, {w, max: max || TOPE[f] || 130, min: 46, lineas, alto, lh: 1}), tope = (max || TOPE[f] || 130) * 1.12, ls = [];
    let totalH = 0; F.L.forEach(l => { const u = l.reduce((x, q) => x + ancho(q.w, f, 1) + (q.k ? .26 : 0), 0) + ancho(' ', f, 1) * (l.length - 1), px = POSTER[f] ? Math.min(tope, w / u, F.px * 1.9) : F.px; ls.push({l, px}); totalH += px * alt; });
    if (totalH > alto) ls.forEach(q => { q.px *= alto / totalH; }); const ids = []; let k = 0;
    const cuerpo = ls.map(q => `<div class="rg" style="font-size:${n(q.px)}px;line-height:${alt};justify-content:${al === 'center' ? 'center' : 'flex-start'}">${q.l.map(x => { const i = nid('p'); ids.push([i, x.k, k++]); return `<span class="pa" id="${i}">${x.k ? marca(x.w, i, q.px) : esc(x.w)}</span>`; }).join('')}</div>`).join('');
    const i = caja(a, b, `left:${al === 'center' ? (W - w) / 2 : 64}px;width:${w}px;top:${Math.round(y)}px;${al === 'center' ? 'transform:translateY(-50%);' : ''}`, `<div id="${nid('q')}" class="tit" style="${css(f)}${trazo && L.marca !== 'neon' ? '-webkit-text-stroke:.085em rgba(0,0,0,.92);paint-order:stroke fill;' : ''}">${cuerpo}</div>`);
    const anim = (sty.hook || {}).anim, st = L.suave ? .09 : .05;
    ids.forEach(([p, key, q]) => { const t = a + (desde0 ? 0 : .02) + q * (desde0 ? .02 : st), s = '#' + p;
      if (desde0) ft(s, L.suave ? {y: 14} : {scale: 1.03, y: 10}, L.suave ? {y: 0} : {scale: 1, y: 0}, t, L.suave ? .7 : .3, 'expo.out'); // el primer cuadro ya se lee
      else if (L.suave) ft(s, {y: 40, opacity: 0, filter: 'blur(10px)'}, {y: 0, opacity: 1, filter: 'blur(0px)'}, t, .6, 'power3.out');
      else if (anim === 'stamp') ft(s, {scale: 2, opacity: 0}, {scale: 1, opacity: 1}, t, .22, 'power4.in');
      else ft(s, {y: '60%', opacity: 0, scale: .8, rotation: q % 2 ? 5 : -5}, {y: '0%', opacity: 1, scale: 1, rotation: 0}, t, .42, 'back.out(1.8)');
      if (key && !desde0) entraMarca(p, t + .16); });
    if (b < fin - .05) sal(`#${i} .tit`, b); if (['oscuro'].includes(sty.key)) falla(`#${i}`, a + (desde0 ? .5 : .25), .2); return i;
  }
  const sombra = (a, b, abajo) => { const i = nid('u'); h.unshift(`<div id="${i}" class="sh" style="opacity:0;background:linear-gradient(${abajo ? 0 : 180}deg,rgba(0,0,0,.62),rgba(0,0,0,.3) 26%,transparent 46%)"></div>`); ft('#' + i, {opacity: a < .05 ? 1 : 0}, {opacity: 1}, a, .3); ft('#' + i, {opacity: 1}, {opacity: 0}, b - .3, .3); };
  const sello = (x, y, px, a, b) => { const i = caja(a, b, `left:${x}px;top:${y}px;width:${px}px;height:${px}px;background:#C8102E;border-radius:${px * .14}px;color:#FFF3E2;font:${px * .74}px/${px * .98}px Sello;text-align:center;box-shadow:inset 0 0 0 ${px * .05}px rgba(255,240,220,.8),0 8px 24px rgba(0,0,0,.4)`, '彫'); ft('#' + i, {scale: 2.2, opacity: 0, rotation: -14}, {scale: 1, opacity: 1, rotation: 6}, a, .2, 'power4.in'); if (b < fin - .05) ft('#' + i, {opacity: 1}, {opacity: 0}, b - .2, .2); };
  const enPasos = o => B.some(b => b.m === 'pasos' && o.from < b.b - .4 && o.to > b.a + .2);
  const FINAL = O.find(o => o.type === 'end') || (O.some(o => o.type === 'mark') ? O.find(o => o.type === 'cta') : null), t9 = FINAL && !exact ? FINAL.from : fin;

  O.forEach(o => {
    const a = o.from, b = Math.min(o.to, fin), t = o.type;
    if (t === 'hook') { sombra(a, b); const y = H * cl(o.y || .24, .2, .3); titulo(o.text, {a, b, y, desde0: a < .1, alto: 540}); if (sty.hanko && b - a > 1) sello(W - 168, y + 210, 96, a + .45, b); }
    else if (t === 'big') { sombra(a, b); titulo(o.text, {a, b, y: H * .34, alto: 640}); }
    else if (t === 'pill' || t === 'label') {
      if (t === 'label' && enPasos(o)) return; const b1 = Math.min(b, t9), corto = String(o.text).length <= 18; if (b1 - a < .7) return; const y = t === 'pill' ? H * .32 : sty.bars ? 250 : 190;
      const f = corto ? tit : body, ws = palabras(o.text, f), F = acomoda(ws, f, {w: 800, max: corto ? Math.min(132, (TOPE[f] || 120) * .62) : 66, min: 42, lineas: 3}), i = nid('e'); sombra(a, b1);
      const id = caja(a, b1, `left:64px;top:${Math.round(y)}px;width:860px`, `<div id="${i}" class="tit" style="${css(f)}font-size:${F.px}px;line-height:1.08;${trazo ? '-webkit-text-stroke:.07em rgba(0,0,0,.85);paint-order:stroke fill;' : ''}">${F.L.map((l, q) => `<div class="tapa"><div class="ren" id="${i}r${q}">${l.map(x => x.k ? marca(x.w, i + 'k', F.px, 'color') : esc(x.w)).join(' ')}</div></div>`).join('')}</div><div id="${i}s" class="subra" style="background:${acc}${L.marca === 'pincel' ? ';height:22px;width:260px;-webkit-mask:url(r/pincel.webp) 0 0/100% 100%' : ''}"></div>`);
      F.L.forEach((l, q) => ft(`#${i}r${q}`, {yPercent: 115}, {yPercent: 0}, a + q * .07, .5, 'expo.out')); ft(`#${i}s`, {scaleX: 0}, {scaleX: 1}, a + .2, .5, 'expo.out'); ft('#' + id, {opacity: 1, x: 0}, {opacity: 0, x: -40}, b1 - .24, .23, 'power2.in');
      if (t === 'label' && o.of > 1) { h.push(''); const p = nid('e'); caja(a, b1, `left:64px;top:${Math.round(y + F.px * 1.08 * F.L.length + 44)}px;display:flex;gap:10px`, Array.from({length: o.of}, (_, q) => `<i style="width:54px;height:8px;border-radius:4px;background:${q < o.n ? claro : 'rgba(255,255,255,.35)'}"></i>`).join(''), p); }
    }
    else if (t === 'title') { sombra(a, b); const y = H * cl(o.y || .3, .2, .7), i = titulo(o.text, {a, b, y, w: 900, alto: 420, lineas: 2, f: tit}); if (o.sub) { const j = caja(a + .35, b, `left:0;width:${W}px;top:${Math.round(y + 235)}px;text-align:center;${css('montl')}font-size:34px;letter-spacing:.04em`, esc(o.sub)); ft('#' + j, {opacity: 0, y: 18}, {opacity: .92, y: 0}, a + .35, .45); ft('#' + j, {opacity: .92}, {opacity: 0}, b - .24, .23); } }
    else if (t === 'subs') subtitulos(o);
    else if (t === 'mark' && d.cfg.handle) { const i = caja(0, t9, `left:0;width:${W}px;top:${Math.round(H * (sty.bars ? .865 : .81))}px;text-align:center;${css('mont8')}font-size:31px;opacity:.62;text-shadow:0 2px 10px rgba(0,0,0,.8)`, esc(d.cfg.handle)); void i; }
    else if (t === 'logo' && d.logo) caja(o.from, t9, `right:34px;top:${sty.bars ? 36 : 120}px;width:118px;filter:drop-shadow(0 4px 12px rgba(0,0,0,.5))`, `<img src="m/logo.png" style="width:100%">`);
    else if (t === 'progress') { const i = nid('e'); h.push(`<div class="tx" style="left:0;top:0;width:${W}px;height:9px;background:rgba(255,255,255,.2)"><div id="${i}" style="height:9px;background:${acc};transform-origin:0 0"></div></div>`); ft('#' + i, {scaleX: 0}, {scaleX: 1}, 0, fin, 'none'); }
    else sticker(o, a, b);
  });
  if (FINAL && !exact) cierre(FINAL.from, (O.find(o => o.type === 'cta') || {}).text);
  else O.filter(o => o.type === 'cta').forEach(o => titulo(o.text, {a: o.from, b: fin, y: H * .22, alto: 300, lineas: 2}));

  /* ── subtítulos: aparecen al ritmo de la voz y la palabra clave va más grande, en la letra del look ── */
  function subtitulos(o) {
    const G = o.groups || [], modo = o.mode || 'karaoke', COMUN = /^(cuando|porque|entonces|despu[eé]s|todav[ií]a|primero|tambi[eé]n|siempre|nunca|quer[ií]a|estaba|tiene[ns]?|puede[ns]?|quedar?|hacer|donde|desde|hasta|sobre|entre|ellos|ustedes|nosotros|pidieron|mientras|aunque)$/i;
    // sin palabra marcada: resalta la de más peso, un grupo sí y uno no (que tenga ritmo y no canse)
    if (modo === 'karaoke' || modo === 'neon') { let ult = -9; G.forEach((g, i) => { if (g.some(x => x.key)) { ult = i; return; } if (i - ult < 2) return; const q = g.map(x => ({x, p: x.w.replace(/[^\p{L}\d]/gu, '')})).filter(z => (z.p.length >= 6 || /\d/.test(z.p)) && !COMUN.test(z.p)).sort((m, z) => z.p.length - m.p.length)[0]; if (q) { q.x.key = true; ult = i; } }); }
    const y = H * (o.y || (modo === 'clean' ? .755 : modo === 'word' ? .62 : .635));
    G.forEach((g, gi) => {
      const a = Math.max(0, g[0].a - .05), u = g[g.length - 1], sig = G[gi + 1], b = Math.min(t9 < fin ? Math.max(t9, a + .2) : fin, sig ? Math.min(sig[0].a - .055, u.b + .45) : u.b + .5); if (b - a < .08 || a >= fin - .1) return;
      if (modo === 'word') { // palabra grande, una por una
        const tx = g.map(x => x.w).join(' ').toUpperCase(), key = g.some(x => x.key), px = Math.min(178, 900 / ancho(tx, 'anton', 1)), i = nid('e'); caja(a, b, `left:0;width:${W}px;top:${Math.round(y)}px;transform:translateY(-50%);text-align:center`, `<div id="${i}" class="gr" style="font:400 ${n(px)}px/1.05 Anton;color:${key ? claro : '#fff'}">${esc(tx)}</div>`); ft('#' + i, {scale: .72, rotation: gi % 2 ? 4 : -4}, {scale: 1, rotation: gi % 2 ? 1.2 : -1.2}, a, .2, 'back.out(2.6)'); return;
      }
      const limpio = modo === 'clean', cajaB = modo === 'box', base = limpio ? 63 : cajaB ? 62 : 76, ff = limpio || cajaB ? (cajaB ? 'mont8' : 'montl') : body === 'montl' ? 'montl' : 'mont8', fk = limpio || cajaB ? ff : tit, sube = limpio || cajaB ? 1 : ({bebas: 1.95, anton: 1.55, oswald: 1.5, serif: 1.3, marker: 1.45, montl: 1.18, mont: 1.35, mont8: 1.3}[tit] || 1.3);
      const it = g.map(x => { const t0 = x.key && !limpio && !cajaB && T.MAY[fk] ? x.w.toUpperCase() : x.w, f = x.key ? fk : ff; let px = x.key ? base * sube : base; const w0 = ancho(t0, f, 1) + (x.key && L.marca === 'pincel' ? .3 : 0); px = Math.min(px, 860 / w0); return {t0, f, px, w: w0 * px, x}; }), ren = [[]]; let c0 = 0;
      it.forEach(q => { if (c0 + q.w > 880 && ren[ren.length - 1].length) { ren.push([]); c0 = 0; } ren[ren.length - 1].push(q); c0 += q.w + base * .3; });
      const cuerpo = ren.map(l => `<div class="rs">${l.map(q => { const i = nid('e'), t0 = Math.max(a, q.x.a - .05), marcada = q.x.key && !limpio && !cajaB;
        if (limpio) { ft('#' + i, {opacity: .5}, {opacity: 1}, t0, .12); }
        else if (cajaB) { set('#' + i, {backgroundColor: acc, color: '#fff'}, t0); set('#' + i, {backgroundColor: 'rgba(0,0,0,0)', color: '#111'}, Math.max(t0 + .1, q.x.b)); }
        else { ft('#' + i, marcada ? {opacity: L.marca === 'caja' ? 0 : .34, scale: .9} : {opacity: .34}, marcada ? {opacity: 1, scale: 1} : {opacity: 1}, t0, marcada ? .26 : .12, marcada ? 'back.out(2.4)' : 'power2.out'); if (marcada) entraMarca(i, t0 + .02, L.marca === 'raya' ? 'raya' : L.marca); }
        return `<span class="ps${cajaB ? ' cb' : ''}" id="${i}" style="${css(q.f).replace('text-transform:uppercase;', '')}font-size:${n(q.px)}px">${marcada ? marca(q.t0, i, q.px) : limpio && q.x.key ? `<span style="color:${claro}">${esc(q.t0)}</span>` : esc(q.t0)}</span>`; }).join('')}</div>`).join('');
      caja(a, b, `left:0;width:${W}px;top:${Math.round(y)}px;transform:translateY(-50%)`, cajaB ? `<div class="bl">${cuerpo}</div>` : cuerpo, limpio || cajaB ? 'sb lm' : 'sb');
      const em = g.find(x => x.e); if (em) { const i = caja(em.a, b, `left:${gi % 2 ? 790 : 150}px;top:${Math.round(y - 260)}px;font-size:128px;line-height:1.1`, esc(em.e)); ft('#' + i, {scale: 0, rotation: -30}, {scale: 1, rotation: gi % 2 ? 8 : -8}, em.a, .34, 'back.out(2.4)'); }
    });
  }

  /* ── cierre: el tatuaje se vuelve una pieza enmarcada y abajo queda cómo agendar ── */
  function cierre(a, cta) {
    ft('#golpe', {borderRadius: '0px'}, {borderRadius: '44px'}, a, .3); ft('#cuadro', {scale: 1, y: 0}, {scale: .665, y: -190}, a, .62, 'expo.inOut'); if (sty.bars) { ft('#b1', {yPercent: 0}, {yPercent: -101}, a, .5, 'expo.inOut'); ft('#b2', {yPercent: 0}, {yPercent: 101}, a, .5, 'expo.inOut'); } const t = a + .3;
    if (d.logo) { const i = caja(t, fin, `left:${W / 2 - 124}px;top:1262px;width:248px;filter:drop-shadow(0 16px 40px rgba(0,0,0,.65))`, '<img src="m/logo.png" style="width:100%;display:block">'); ft('#' + i, {scale: 2.1, opacity: 0, rotation: -16}, {scale: 1, opacity: 1, rotation: 0}, t, .3, 'power4.in'); }
    const tx = String(cta || '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').trim(); if (tx) { const F = acomoda(palabras(tx, tit), tit, {w: 900, max: Math.min(118, (TOPE[tit] || 120) * .6), min: 44, lineas: 2, alto: 200}), i = caja(t + .16, fin, `left:0;width:${W}px;top:${d.logo ? 1536 : 1440}px;text-align:center;${css(tit)}font-size:${F.px}px;line-height:1.04`, F.L.map(l => `<div>${l.map(x => esc(x.w)).join(' ')}</div>`).join('')); ft('#' + i, {y: 50, opacity: 0}, {y: 0, opacity: 1}, t + .16, .5, 'expo.out'); }
    if (d.cfg.handle) { const i = caja(t + .32, fin, `left:0;width:${W}px;top:${d.logo ? 1668 : 1590}px;text-align:center`, `<span style="${css('mont8')}display:inline-block;font-size:44px;line-height:1;padding:19px 34px 21px;border-radius:50px;background:${acc};color:${acc === '#C8102E' ? '#fff' : '#0b0b0b'}">${esc(d.cfg.handle)}</span>`); ft('#' + i, {scale: .6, opacity: 0}, {scale: 1, opacity: 1}, t + .32, .4, 'back.out(1.8)'); }
  }

  /* ── stickers y herramientas ── */
  function sticker(o, a, b) {
    const t = o.type, pop = (i, rot) => { ft('#' + i, {scale: .5, opacity: 0, rotation: (rot || 0) - 5}, {scale: 1, opacity: 1, rotation: rot || 0}, a, .4, 'back.out(1.9)'); ft('#' + i, {opacity: 1}, {opacity: 0}, b - .22, .22); }, arr = sty.bars ? 230 : 150, tinta = acc === '#C8102E' ? '#fff' : '#111';
    if (t === 'loc') { const i = caja(a, b, `left:64px;top:${arr + 60}px;padding:22px 40px 24px 34px;border-left:12px solid ${acc};background:rgba(10,9,9,.84)`, `<div style="${css(tit)}font-size:${Math.min(96, 760 / ancho(o.text.toUpperCase(), tit, 1))}px;line-height:1.04">${esc(o.text)}</div><div style="${css('montl')}font-size:32px;opacity:.8;margin-top:6px">${esc(o.sub)}</div>`); ft('#' + i, {xPercent: -120}, {xPercent: 0}, a, .5, 'expo.out'); ft('#' + i, {opacity: 1, x: 0}, {opacity: 0, x: -80}, b - .24, .24, 'power2.in'); }
    else if (t === 'comment') { const i = caja(a, b, `left:130px;top:${H * .36}px;width:820px;background:#fff;color:#111;border-radius:34px;padding:34px 40px 40px;box-shadow:0 30px 80px rgba(0,0,0,.45)`, `<div style="display:flex;align-items:center;gap:18px;${css('montl')}font-size:29px;color:#777"><i style="width:56px;height:56px;border-radius:50%;background:${acc}"></i>Respondiendo a ${esc(o.user || '@cliente')}</div><div style="${css('mont8')}font-size:52px;line-height:1.16;margin-top:20px">${esc(o.text)}</div>`); pop(i, -1.5); }
    else if (t === 'question') { const i = caja(a, b, `left:140px;top:${H * .3}px;width:800px;background:#fff;color:#fff;border-radius:38px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.45);text-align:center`, `<div style="background:${acc};color:${tinta};${css('mont8')}font-size:54px;line-height:1.14;padding:40px 44px">${esc(o.text)}</div><div style="margin:30px;padding:24px;border-radius:22px;background:#efefef;color:#8b8b8b;${css('montl')}font-size:34px">Escribe tu respuesta</div>`); pop(i, -2); }
    else if (t === 'circle') { const i = nid('e'); h.push(`<svg id="${i}" class="sh" style="${oculto(a)}" viewBox="0 96 ${W} ${H}" fill="none" stroke="${claro}" stroke-width="13" stroke-linecap="round"><path id="${i}a" d="M548 542C262 520 128 690 140 906s196 376 420 366 398-196 384-404S756 524 470 566" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path id="${i}b" d="M968 356C940 440 900 500 836 566m-6-92 4 96 92-14" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`); ver('#' + i, a, b); ft(`#${i}a`, {strokeDashoffset: 1}, {strokeDashoffset: 0}, a + .15, .75, 'power2.inOut'); ft(`#${i}b`, {strokeDashoffset: 1}, {strokeDashoffset: 0}, a + .85, .4, 'power2.out'); ft('#' + i, {opacity: 1}, {opacity: 0}, b - .25, .25); }
    else if (t === 'countdown') { const q = (b - a) / 3; [3, 2, 1].forEach((x, k) => { const i = caja(a + k * q, a + (k + 1) * q, `left:0;width:${W}px;top:${H * .32}px;text-align:center;font:400 460px/1 Anton;color:${claro};-webkit-text-stroke:26px #000;paint-order:stroke fill`, String(x)); ft('#' + i, {scale: 1.7, opacity: 1}, {scale: .9, opacity: .5}, a + k * q, q, 'expo.out'); }); }
    else if (t === 'part') { const i = caja(a, Math.min(b, t9), `right:54px;top:${arr}px;padding:12px 26px;background:${acc};color:${tinta};font:400 52px/1.1 Anton`, esc(o.text)); ft('#' + i, {scale: 0, rotation: 20}, {scale: 1, rotation: 4}, a, .4, 'back.out(2)'); }
    else if (t === 'counter') { const N = 16, i = caja(a, b, `left:54px;top:${arr}px;display:flex;align-items:center;gap:22px;padding:16px 38px 16px 20px;border-radius:70px;background:rgba(10,9,9,.84)`, `<svg width="68" height="68" viewBox="0 0 68 68" fill="none" stroke="${claro}" stroke-width="6" stroke-linecap="round"><circle cx="34" cy="34" r="28"/><path id="${nid('e')}h" d="M34 34V15"/></svg><div style="position:relative;width:230px;height:92px">${Array.from({length: N + 1}, (_, k) => { const m = Math.round(o.hours * 60 * k / N), j = nid('e'), t0 = o.a + (o.b - o.a) * k / N, t1 = k < N ? o.a + (o.b - o.a) * (k + 1) / N : b; if (k) set('#' + j, {visibility: 'visible'}, t0); set('#' + j, {visibility: 'hidden'}, t1); return `<div id="${j}" style="position:absolute;left:0;top:-4px;font:400 60px/1.1 Anton;white-space:nowrap;${k ? 'visibility:hidden' : ''}">${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m</div>`; }).join('')}<div style="${css('montl')}position:absolute;left:2px;top:62px;font-size:24px;opacity:.75">de trabajo</div></div>`); ft('#' + i, {opacity: 0, y: -40}, {opacity: 1, y: 0}, a, .4); ft('#' + i, {opacity: 1}, {opacity: 0}, b - .24, .24); }
    else if (t === 'slider' && o.src) { const g = dim(o.src.file), i = nid('e'), s = {file: o.src.file, still: o.src.t, zoomA: 1.02, zoomB: 1.02, cx: .5, cy: .5, role: 'reveal'}; void g; h.unshift(`<div id="${i}" class="sh" style="${oculto(a)}">${foto(s, a, b, {w: W, h: H}, ';filter:grayscale(.35)')}</div>`); ver('#' + i, a, b); ft('#' + i, {clipPath: 'inset(0 0% 0 0)'}, {clipPath: 'inset(0 100% 0 0)'}, a + .35, 1.5, 'power2.inOut');
      const j = caja(a, a + 1.86, `left:${W - 5}px;top:0;width:10px;height:${H}px;background:#fff;box-shadow:0 0 30px rgba(0,0,0,.6)`, ''); ft('#' + j, {x: 0}, {x: -W}, a + .35, 1.5, 'power2.inOut'); const q = (tx, st, a1, b1) => { const m = caja(a1, b1, `${st};top:1400px;padding:12px 28px;font:400 56px/1.1 Anton`, tx); ft('#' + m, {opacity: 0}, {opacity: 1}, a1, .18); }; q('ANTES', 'left:44px;background:rgba(0,0,0,.72)', a, a + 1.25); q('DESPUÉS', `right:44px;background:${acc};color:${tinta}`, a + 1.15, b); }
    else if (t === 'ablabel') { const i = caja(a, b, `right:52px;top:${H * .24}px;width:210px;height:210px;border-radius:50%;text-align:center;font:400 150px/204px Anton;background:${o.text === 'A' ? '#CC0000' : ORO};color:${o.text === 'A' ? '#fff' : '#111'}`, esc(o.text)); pop(i, 5); }
    else if (t === 'split' && o.srcA && o.srcB) { const ne = nid('e'); h.push(`<div id="${ne}" class="sh" style="${oculto(a)}background:#050505"></div>`); ver('#' + ne, a + .1, b); const m = (s, x) => { const i = nid('e'); h.push(`<div id="${i}" class="sh" style="left:${x ? W / 2 + 4 : 0}px;width:${W / 2 - 4}px;${oculto(a)}">${foto({file: s.file, still: s.t, zoomA: 1.02, zoomB: 1.08, cx: .5, cy: .5, role: 'reveal'}, a, b, {w: W / 2 - 4, h: H})}<span class="ab" style="background:${x ? ORO : '#CC0000'};color:${x ? '#111' : '#fff'}">${x ? 'B' : 'A'}</span></div>`); ver('#' + i, a, b); ft('#' + i, {xPercent: x ? 101 : -101}, {xPercent: 0}, a, .5, 'expo.out'); }; m(o.srcA, 0); m(o.srcB, 1); titulo(o.q, {a: a + .45, b, y: H * .76, alto: 330, lineas: 2, max: 150}); const v = caja(a + .35, b, `left:${W / 2 - 78}px;top:${H / 2 - 78}px;width:156px;height:156px;border-radius:50%;background:#111;border:7px solid #fff;text-align:center;font:400 74px/140px Anton`, 'VS'); ft('#' + v, {scale: 0}, {scale: 1}, a + .35, .4, 'back.out(2.2)'); }
  }
  const sm = '0 .04em .02em rgba(0,0,0,.35),0 .06em .32em rgba(0,0,0,.72)';
  return {html: h.join('\n'), css: `.tx{position:absolute;color:#fff}.tit{text-shadow:${trazo ? '0 .05em .22em rgba(0,0,0,.55)' : sm}}.rg{display:flex;gap:.24em;line-height:1.02;white-space:nowrap}.pa,.ps{display:inline-block;transform-origin:50% 60%}.cj{position:relative;display:inline-block}.tapa{overflow:hidden;padding:.04em .08em .1em 0;margin-bottom:-.06em}.subra{width:190px;height:9px;margin-top:16px;transform-origin:0 50%}
.sb{text-align:center}.rs{display:flex;justify-content:center;align-items:center;gap:${n(17)}px;line-height:1.06;white-space:nowrap;margin:3px 0}.sb .ps,.gr{${fuerte ? '-webkit-text-stroke:.15em #000;paint-order:stroke fill;text-shadow:0 .06em .2em rgba(0,0,0,.5)' : `-webkit-text-stroke:.05em rgba(0,0,0,.5);paint-order:stroke fill;text-shadow:${sm}`}}.gr{display:inline-block}.lm .ps{-webkit-text-stroke:0}.bl{display:inline-block;background:#fff;color:#111;padding:20px 30px;border-radius:24px;box-shadow:0 20px 60px rgba(0,0,0,.4)}.bl .ps{text-shadow:none;padding:2px 12px;border-radius:12px}.bl .rs{gap:2px}
.ab{position:absolute;left:50%;top:32%;margin-left:-74px;width:148px;height:148px;border-radius:50%;text-align:center;font:400 100px/144px Anton}`};
}
module.exports = {textos};

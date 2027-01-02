/* SALA DE AGENTES · «Ojos de Dios» — radar de cambios de mercado (cripto + bolsa).
   El trabajo lo hacen los agentes en el servidor cada 30 min (server/radar.js); esta pantalla muestra lo que ven:
   el veredicto del Oráculo, lo que encontró cada agente y los avisos que te mandó (y si acertaron).
   Documentos: users/<tú>/data/radar_srv (solo el servidor) · radar (tus ajustes: sensibilidad y avisos). */
(function () {
  'use strict';
  const C = window.SalaCloud, TZ = 'America/Mexico_City';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ago = t => { if (!t) return 'aún no corre'; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
  const when = t => new Date(t).toLocaleString('es-MX', {timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const money = (x, d = 0) => x == null ? '—' : '$' + Number(x).toLocaleString('en-US', {maximumFractionDigits: d});
  const AG = [
    {id: 'orion', name: 'Orión', role: 'Estructura 4 h', icon: 'saturno', c: '#38bdf8', what: 'BTC, ETH, S&P 500 y Nasdaq: nube de 100, rupturas, money flow y volumen'},
    {id: 'leviatan', name: 'Leviatán', role: 'Ballenas y flujos', icon: 'agujero', c: '#a78bfa', what: 'Compras/ventas agresivas, prima de Coinbase, open interest, funding, liquidaciones y stablecoins'},
    {id: 'pulso', name: 'Pulso', role: 'Sentimiento', icon: 'nebulosa', c: '#fb923c', what: 'Miedo y codicia, VIX, dólar (DXY) y bonos'},
    {id: 'heraldo', name: 'Heraldo', role: 'Noticias cripto', icon: 'satelite', c: '#20bf9f', what: 'CoinDesk, Cointelegraph, Decrypt, The Block y más, leídas por la IA'},
    {id: 'atlas', name: 'Atlas', role: 'Noticias globales', icon: 'astronauta', c: '#548fff', what: 'Fed, inflación, aranceles, guerras, regulación y bolsa'},
    {id: 'cronos', name: 'Cronos', role: 'Calendario', icon: 'capsula', c: '#facc15', what: 'Eventos económicos fuertes de EE. UU. que mueven todo'}
  ];
  const SENS = [['fuertes', 'Pocas y fuertes'], ['medio', 'Medio'], ['muchas', 'Muchas']];
  let data = null, cfg = {sens: 'fuertes', on: true}, loading = null;

  async function load() {
    if (loading) return loading;
    loading = (async () => { try { await C.init(); const [s, c] = await Promise.all([C.get('radar_srv'), C.get('radar')]); data = s && s.s ? JSON.parse(s.s) : null; if (c) cfg = Object.assign(cfg, c); } catch (e) { console.warn('radar', e); } finally { loading = null; } })();
    return loading;
  }
  const av = (a, n = 78) => `<span class="av" style="--c:${a.c};width:${n}px;height:${n}px">${window.NovaBots.html(a.icon, n, {k: 'rd-' + (a.id || a.icon)})}</span>`;
  function verdictText(v) {
    if (!v) return ['Esperando la primera revisión', 'neu'];
    const side = v.dir > 0 ? 'alcista' : 'bajista';
    if (v.strong && v.kind === 'giro') return [`¡Posible giro ${side}!`, v.dir > 0 ? 'up' : 'dn'];
    if (v.strong && v.kind === 'inicio') return [`Posible inicio ${side}`, v.dir > 0 ? 'up' : 'dn'];
    if (v.strong) return [`Tendencia ${side} fuerte`, v.dir > 0 ? 'up' : 'dn'];
    if (Math.abs(v.S) >= 1.8) return [`Presión ${side}`, v.dir > 0 ? 'up' : 'dn'];
    return ['Sin confluencias', 'neu'];
  }
  function gauge(S) { // semicírculo de -7 (bajista) a +7 (alcista)
    const x = Math.max(-7, Math.min(7, S || 0)), a = Math.PI * (1 - (x + 7) / 14), cx = 120, cy = 112, r = 92, nx = cx + Math.cos(a) * (r - 14), ny = cy - Math.sin(a) * (r - 14);
    return `<svg viewBox="0 0 240 128" class="rd-g" aria-label="Fuerza ${x.toFixed(1)}"><defs><linearGradient id="rdg" x1="0" x2="1"><stop offset="0" stop-color="#f06b79"/><stop offset=".5" stop-color="#5b6478"/><stop offset="1" stop-color="#20bf9f"/></linearGradient></defs>
      <path d="M28 112 A92 92 0 0 1 212 112" fill="none" stroke="url(#rdg)" stroke-width="12" stroke-linecap="round" opacity=".9"/>
      <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="7" fill="#fff"/>
      <text x="22" y="127" class="rd-gl">Bajista</text><text x="218" y="127" text-anchor="end" class="rd-gl">Alcista</text></svg>`;
  }
  function spark(hist) {
    if (!hist || hist.length < 3) return '';
    const h = hist.slice(-144), w = 600, ht = 90, xs = i => i / (h.length - 1) * w, ys = v => ht / 2 - Math.max(-7, Math.min(7, v)) / 7 * (ht / 2 - 6);
    const px = h.map(x => x[2]).filter(Boolean), pmin = Math.min(...px), pmax = Math.max(...px), yp = p => ht - 6 - (p - pmin) / Math.max(1, pmax - pmin) * (ht - 12);
    const sl = h.map((x, i) => `${xs(i).toFixed(1)},${ys(x[1]).toFixed(1)}`).join(' '), pl = h.map((x, i) => x[2] ? `${xs(i).toFixed(1)},${yp(x[2]).toFixed(1)}` : '').filter(Boolean).join(' ');
    return `<div class="rd-sp"><svg viewBox="0 0 ${w} ${ht}" preserveAspectRatio="none"><line x1="0" x2="${w}" y1="${ht / 2}" y2="${ht / 2}" stroke="rgba(255,255,255,.12)" stroke-dasharray="4 6"/>
      ${pl ? `<polyline points="${pl}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.4"/>` : ''}<polyline points="${sl}" fill="none" stroke="#b9a8ff" stroke-width="2.2" stroke-linejoin="round"/></svg>
      <div class="rd-leg"><span><i style="background:#b9a8ff"></i>Fuerza de las señales</span><span><i style="background:rgba(255,255,255,.4)"></i>Precio de BTC</span><span>últimos ${Math.round((h[h.length - 1][0] - h[0][0]) / 36e5)} h</span></div></div>`;
  }
  const bar = s => { const p = Math.max(-2, Math.min(2, s || 0)) / 2 * 50; return `<div class="rd-bar"><i style="${p >= 0 ? `left:50%;width:${p}%` : `left:${50 + p}%;width:${-p}%`};background:${p >= 0 ? 'var(--ok)' : 'var(--bad)'}"></i></div>`; };
  const arrow = r => r > 0 ? '<b class="up">▲</b>' : r < 0 ? '<b class="dn">▼</b>' : '<b>▶</b>';
  function agentBody(a, r) {
    if (!r) return '<p class="rd-mut">Sin datos todavía</p>';
    let x = '';
    if (a.id === 'orion' && r.assets) x += `<div class="rd-assets">${[['BTC', 'Bitcoin'], ['ETH', 'Ethereum'], ['SPX', 'S&P 500'], ['NDX', 'Nasdaq']].map(([k, n]) => { const s = r.assets[k]; return s ? `<span title="Nube de 100: ${money(s.ema100)}">${arrow(s.regime)} ${n} <small>${money(s.price, k === 'BTC' || k === 'ETH' ? 0 : 0)}</small></span>` : ''; }).join('')}</div>`;
    if (a.id === 'leviatan' && r.data) { const d = r.data, kv = [['Prima Coinbase', d.coinbasePrem != null ? (d.coinbasePrem > 0 ? '+' : '') + d.coinbasePrem + '%' : null], ['Compras agresivas', d.taker != null ? (d.taker * 100).toFixed(1) + '%' : null], ['Open interest 12 h', d.oi12h != null ? (d.oi12h > 0 ? '+' : '') + d.oi12h + '%' : null], ['Funding', d.funding != null ? d.funding + '%' : null], ['Long/short', d.longShort], ['Stablecoins 7 d', d.stable7d != null ? (d.stable7d > 0 ? '+' : '') + d.stable7d + '%' : null]].filter(z => z[1] != null);
      x += `<div class="rd-kv">${kv.map(([k, v]) => `<span><small>${k}</small><b>${esc(v)}</b></span>`).join('')}</div>`; }
    if (a.id === 'pulso' && r.data) { const d = r.data; x += `<div class="rd-kv">${[['Miedo/codicia', d.fng], ['VIX', d.vix], ['Dólar DXY', d.dxy], ['Bono 10 a.', d.us10y != null ? d.us10y + '%' : null]].filter(z => z[1] != null).map(([k, v]) => `<span><small>${k}</small><b>${esc(v)}</b></span>`).join('')}</div>`; }
    if ((a.id === 'heraldo' || a.id === 'atlas') && r.items && r.items.length) x += `<ul class="rd-news">${r.items.slice(0, 5).map(n => `<li class="${n.dir > 0 ? 'up' : n.dir < 0 ? 'dn' : ''}"><span>${'●'.repeat(n.imp)}</span><div>${esc(n.es || n.title)}<small>${esc(n.src)} · ${ago(n.t)}</small></div></li>`).join('')}</ul>`;
    else if (a.id === 'cronos' && r.events && r.events.length) x += `<ul class="rd-news">${r.events.slice(0, 5).map(e => `<li><span>${e.t > Date.now() ? '⏳' : '✅'}</span><div>${esc(e.title)}<small>${when(e.t)}${e.forecast ? ' · esperado ' + esc(e.forecast) : ''}</small></div></li>`).join('')}</ul>`;
    if (!((a.id === 'heraldo' || a.id === 'atlas') && r.items && r.items.length) && !(a.id === 'cronos' && r.events && r.events.length)) x += `<ul class="rd-notes">${(r.notes || []).slice(0, 4).map(n => `<li>${esc(n)}</li>`).join('')}</ul>`;
    if (r.errs && r.errs.length && !r.ok) x += `<p class="rd-mut">⚠ ${esc(r.errs.join(' · '))}</p>`;
    return x;
  }
  function render(view) {
    const n = data && data.now, v = n && n.verdict, [vt, cls] = verdictText(v), acc = data && data.acc, al = (data && data.alerts) || [];
    if (!view || !view.isConnected) return; const pz = view.id === 'pzP'; if (pz && window.SalaPanel.cuerpo('radar') !== view) return;
    view.innerHTML = `<section class="radar">
      ${pz ? '' : `<div class="rd-head"><a class="ib" href="#/" aria-label="Volver">‹</a><div><h1>Ojos de Dios</h1><p>Seis agentes vigilan cripto y bolsa 24/7. Cuando varias señales independientes apuntan al mismo lado, te avisan de un posible cambio de tendencia en 4 h.</p></div></div>`}
      ${!C.user() ? '<div class="glass rd-box"><p>Inicia sesión para ver lo que están viendo tus agentes.</p><button class="btn pri" data-rd="login">Iniciar sesión</button></div>' : ''}
      <div class="rd-top">
        <div class="glass rd-box rd-ver ${cls}">${gauge(v && v.S)}<h2>${esc(vt)}</h2>
          <p>${v ? `Fuerza ${v.pct}% · ${v.agree.length ? 'coinciden ' + v.agree.map(id => (AG.find(a => a.id === id) || {}).name).join(', ') : 'nadie coincide'} · BTC en 4 h: ${v.regime > 0 ? 'alcista' : v.regime < 0 ? 'bajista' : 'lateral'}` : 'Los agentes corren cada 30 min en el servidor.'}</p>
          <small>Última revisión: ${ago(n && n.at)}${v && v.streak > 1 && v.strong ? ` · confirmada ${v.streak} veces seguidas` : v && v.strong ? ' · esperando confirmación' : ''}</small></div>
        <div class="glass rd-box"><h3>Fuerza en el tiempo</h3>${spark(data && data.hist) || '<p class="rd-mut">Se dibuja con las revisiones de las próximas horas.</p>'}
          ${pz ? '' : `<div class="rd-set"><span>Avisos al celular</span><div class="pills">${SENS.map(([k, l]) => `<button class="pl ${cfg.sens === k ? 'on' : ''}" data-rd="sens" data-k="${k}">${l}</button>`).join('')}</div>
          <button class="btn sm ${cfg.on === false ? '' : 'ghost'}" data-rd="onoff">${cfg.on === false ? 'Reanudar avisos' : 'Pausar avisos'}</button></div>`}</div>
      </div>
      <div class="rd-grid">${AG.map(a => { const r = n && n.read && n.read[a.id]; return `<article class="glass rd-ag" style="--c:${a.c}">
        <div class="rd-agh">${av(a)}<div><b>${a.name}</b><small>${a.role}</small></div>${a.id === 'cronos' ? (r && r.events && r.events.some(e => Math.abs(e.t - Date.now()) < 6 * 36e5) ? '<em class="hot">Evento cerca</em>' : '') : r && r.ok ? `<em class="${r.score > .3 ? 'up' : r.score < -.3 ? 'dn' : ''}">${r.score > 0 ? '+' : ''}${(+r.score).toFixed(1)}</em>` : ''}</div>
        ${a.id === 'cronos' ? '' : bar(r && r.score)}<p class="rd-what">${a.what}</p>${agentBody(a, r)}</article>`; }).join('')}
        <article class="glass rd-ag" style="--c:#e879f9"><div class="rd-agh">${av({icon: 'vortice', c: '#e879f9'})}<div><b>Oráculo</b><small>Juez de confluencias</small></div></div>
          <p class="rd-what">Solo avisa si al menos ${cfg.sens === 'fuertes' ? '4' : '3'} agentes coinciden (incluyendo estructura o ballenas), la señal va contra la tendencia de 4 h y se confirma ${cfg.sens === 'muchas' ? '1 vez' : '2 revisiones seguidas'}. Con un evento fuerte cerca, las señales pesan más.</p>
          ${acc && acc.n ? `<p class="rd-acc"><b>${Math.round(acc.hits / acc.n * 100)}%</b> de sus avisos acertaron la dirección a 24 h (${acc.hits} de ${acc.n})</p>` : '<p class="rd-mut">Aquí verás cuántos avisos aciertan.</p>'}</article>
      </div>
      <div class="glass rd-box"><h3>Avisos que te mandó</h3>${al.length ? `<ul class="rd-alerts">${al.slice(0, 12).map(x => `<li class="${x.dir > 0 ? 'up' : 'dn'}"><div><b>${esc(x.title)}</b><p>${esc(x.body)}</p><small>${when(x.at)} · BTC ${money(x.p0)}${x.r24 != null ? ` · a 24 h: <span class="${x.r24 > 0 ? 'ok' : 'ko'}">${x.r24 > 0 ? 'acertó' : 'falló'} (${x.r24 > 0 ? '+' : ''}${x.r24}%)</span>` : ''}${x.r72 != null ? ` · a 72 h: ${x.r72 > 0 ? '+' : ''}${x.r72}%` : ''}</small></div></li>`).join('')}</ul>` : '<p class="rd-mut">Todavía ninguno. Con «Pocas y fuertes» espera 1 a 3 por semana, solo cuando de verdad se junten las señales.</p>'}</div>
      <p class="foot">Es un radar de confluencias, no un consejo de inversión: ninguna señal es segura. Fuentes gratis: Binance, Coinbase, OKX, DefiLlama, alternative.me, Yahoo Finance, Forex Factory y medios de noticias.</p></section>`;
  }
  async function show(view) { render(view); await load(); if (location.hash.startsWith('#/radar')) { render(view); if (window.SalaPanel) window.SalaPanel.refresca('radar'); } }
  const ajustes = () => `<section class="aj"><h2>Avisos al celular</h2><div class="aj-c"><div><b>Qué tan seguido te avisan</b><small>Con «Pocas y fuertes» esperas de 1 a 3 por semana, solo cuando de verdad se juntan las señales.</small></div><div class="pills">${SENS.map(([k, l]) => `<button type="button" class="pl ${cfg.sens === k ? 'on' : ''}" data-rd="sens" data-k="${k}">${l}</button>`).join('')}</div></div><div class="aj-c"><div><b>${cfg.on === false ? 'Avisos en pausa' : 'Avisos encendidos'}</b><small>El equipo sigue vigilando aunque los pauses.</small></div><button type="button" class="btn sm" data-rd="onoff">${cfg.on === false ? 'Reanudar avisos' : 'Pausar avisos'}</button></div></section>`;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-rd]'); if (!b) return; e.preventDefault();
    const a = b.dataset.rd, view = document.getElementById('pzP') || document.getElementById('view');
    if (a === 'login') { try { await C.signIn(); } catch {} return show(view); }
    if (!C.user()) { try { await C.signIn(); } catch { return; } }
    if (a === 'sens') cfg.sens = b.dataset.k; if (a === 'onoff') cfg.on = cfg.on === false;
    try { await C.set('radar', {sens: cfg.sens, on: cfg.on !== false, at: Date.now()}); } catch (err) { console.warn(err); }
    if (view.id === 'pzP') window.SalaPanel.pinta(); else render(view);
  });
  function card() {
    const v = data && data.now && data.now.verdict, [vt] = verdictText(v);
    if (!data && C.user && C.user()) load().then(() => { const el = document.querySelector('[data-radar-card]'); if (el) el.outerHTML = card(); });
    return `<a class="card glass" data-radar-card href="#/radar" style="--c:#e879f9"><div class="card-top"><div class="stack">${AG.slice(0, 5).map(a => av(a, 38)).join('')}</div></div>
      <h2>Ojos de Dios</h2><p>Radar de mercado: noticias, ballenas, sentimiento, calendario y estructura de 4 h. Te avisa al celular cuando se juntan señales de un posible cambio de tendencia.</p>
      <div class="chips"><span class="on247">Funciona solo · cada 30 min</span><span>7 agentes</span><span>${esc(vt)}</span></div><span class="btn pri">Abrir radar</span></a>`;
  }
  /* lo que vio cada uno en la última revisión, para verlos trabajar en el refugio */
  const refugio = () => { const n = data && data.now; if (!C.user() || !n) return {nota: C.user() ? 'Esperando la primera revisión' : 'Inicia sesión para verlos trabajar'}; const ag = {}; for (const a of AG) { const r = n.read && n.read[a.id], ev = r && a.id === 'cronos' && (r.events || []).filter(e => e.t > Date.now())[0]; if (r) ag[a.id] = r.ok === false && !(r.notes || []).length && !ev ? {txt: 'No pudo leer sus fuentes', mal: true} : {txt: ev ? 'Sigue: ' + ev.title : a.id === 'cronos' ? 'Sin eventos fuertes cerca' : r.score > .3 ? 'Lo ve alcista' : r.score < -.3 ? 'Lo ve bajista' : 'Lo ve neutral'}; } ag.oraculo = {txt: verdictText(n.verdict)[0]}; return {at: n.at, ag}; };
  window.SalaRadar = {refugio, ajustes, resumen: () => data && data.now ? verdictText(data.now.verdict)[0] : 'Vigilan cripto y bolsa todo el día', agents: AG.map(a => Object.assign({color: a.c}, a)), render: show, card, load};
})();

/* NOVA AGENTS · pantalla de LA LIGA (#/liga). El trabajo lo hace server/liga.js; aquí solo se ve:
   quién va ganando, qué le falta a cada uno para coronarse y por qué se quedaron fuera los demás. Documento: users/<tú>/data/sala_liga. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const TF = {'15m': '15 min', '1h': '1 hora', '4h': '4 horas', '1d': '1 día'}, BOT = ['robot', 'astronauta', 'alien', 'cohete', 'planeta', 'estrella', 'ovni', 'luna', 'cometa', 'pulpo', 'satelite', 'vortice'];
  const n1 = x => (Math.round(x * 10) / 10).toLocaleString('es-MX'), pct = x => (x > 0 ? '+' : x < 0 ? '−' : '') + n1(Math.abs(x)) + ' %', cl = x => x > 0 ? 'pos' : x < 0 ? 'neg' : '';
  const pd = u => u && u.w + u.l ? Math.round(u.w / (u.w + u.l) * 100) : null, coins = b => (b.spec ? (b.spec.basket || [b.spec.symbol]) : b.coins || []).map(c => String(c).replace(/USDT$/, ''));
  const fig = b => { const k = b.look && BOT.includes(b.look.icon) ? b.look.icon : 'robot'; return `<span class="lg-f" style="--c:${/^#[0-9a-f]{6}$/i.test((b.look || {}).color || '') ? b.look.color : '#7c5cff'}"><img src="icons/bots/${k}.png" alt="" width="46" height="46"></span>`; };
  const faltan = t => { const h = Math.max(0, Math.round((t - Date.now()) / 36e5)); return h < 1 ? 'en menos de una hora' : h < 48 ? `en ${h} h` : `en ${Math.round(h / 24)} días`; };
  function linea(v) { if (!v || v.length < 3) return '<span class="lg-s"></span>'; const mn = Math.min(...v), mx = Math.max(...v), k = mx - mn || 1; return `<svg class="lg-s ${cl(v[v.length - 1] - v[0])}" viewBox="0 0 90 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${v.map((x, i) => `${(i / (v.length - 1) * 90).toFixed(1)},${(28 - (x - mn) / k * 26).toFixed(1)}`).join(' ')}"/></svg>`; }
  const puesto = (a, b) => { const f = x => { const u = x.duel || {w: 0, l: 0}, t = u.w + u.l; return t ? u.w / t * Math.min(1, t / 10) : 0; }; return f(b) - f(a) || b.live.ret - a.live.ret; }; // el mismo orden que server/liga.js

  function fila(b, i, ic) {
    const u = pd(b.duel), v = b.live, R = b.req || [], ok = R.filter(r => r.ok === true).length;
    const datos = `<span class="lg-n">${i + 1}</span>${fig(b)}<span class="lg-t"><b>${esc(b.name)}</b><small>${b.tuyo ? '<em class="lg-tu">Tuyo</em>En Nova Bot Lab' : `${esc(TF[b.spec.interval] || b.spec.interval)} · ${coins(b).length} moneda${coins(b).length > 1 ? 's' : ''} · día ${Math.max(1, Math.floor(v.dias) + 1)}`}</small></span>${b.tuyo ? '<span class="lg-s"></span>' : linea(v.curva)}
      <span class="lg-k"><b class="${cl(v.ret)}">${pct(v.ret)}</b><small>rendimiento</small></span><span class="lg-k"><b>${u == null ? '—' : u + ' %'}</b><small>duelos ganados</small></span>
      <span class="lg-r">${b.tuyo ? '' : `<span class="lg-d" aria-hidden="true">${R.map(r => `<i class="${r.ok === true ? 'ok' : r.ok === false ? 'no' : ''}"></i>`).join('')}</span><small>${b.listo ? 'Listo para coronarse' : R.length ? `${ok} de ${R.length} requisitos` : 'Acaba de entrar'}</small>`}</span>`;
    if (b.tuyo) return `<div class="lg-b tuyo"><div class="lg-c">${datos}</div></div>`;
    const l = b.lab || {};
    return `<details class="lg-b" name="liga"><summary class="lg-c">${datos}</summary><div class="lg-x"><div><h4>Para coronarse debe cumplir todo esto</h4><ul class="lg-q">${R.map(r => `<li class="${r.ok === true ? 'ok' : r.ok === false ? 'no' : ''}">${ic(r.ok === true ? 'check' : r.ok === false ? 'x' : 'clock', 15)}<span><b>${esc(r.t)}</b><small>${esc(r.d)}</small></span></li>`).join('') || '<li><span><small>Se revisa en la siguiente vuelta.</small></span></li>'}</ul></div>
      <div><h4>Su laboratorio</h4><ul class="lg-l"><li><span>Velas reales</span><b>${Math.round((l.dias || 0) / 30)} meses</b></li><li><span>Ganó en total</span><b class="${cl(l.ret)}">${pct(l.ret || 0)}</b></li><li><span>Peor caída</span><b>${n1(l.dd || 0)} %</b></li><li><span>Con costos al doble</span><b class="${cl(l.cost2)}">${pct(l.cost2 || 0)}</b></li>${l.jit ? `<li><span>Versiones parecidas que ganan</span><b>${l.jit[0]} de ${l.jit[1]}</b></li>` : ''}${l.mc != null ? `<li><span>Gana en historias al azar</span><b>${l.mc} de 100</b></li>` : ''}</ul>
      <p class="lg-m">${esc(coins(b).join(', '))}</p><button type="button" class="btn sm" data-a="ligaYa" data-id="${esc(b.id)}">${ic('send', 14)}Mandarlo ya a Nova Bot Lab</button></div></div></details>`;
  }

  function render(view, d, x) { // x: {ic, ago, user}
    const {ic, ago} = x, head = `<div class="room-bar"><a class="ib" href="#/sala/taller-bots" aria-label="Volver al Taller">${ic('back')}</a><div><h1>La Liga</h1><small>Los bots del Taller compiten y solo te llega el campeón</small></div></div>`, pon = h => { view.innerHTML = `<section class="hist lg">${head}${h}</section>`; };
    if (!x.user) return pon('<p class="empty glass">Inicia sesión para ver a tus bots competir. <a href="#" data-a="login">Iniciar sesión</a></p>');
    if (!d || !d.at) return pon(`<p class="empty glass">${x.leido ? 'La Liga empieza en la siguiente vuelta del Taller (trabaja cada 3 horas).' : 'Cargando la Liga…'}</p>`);
    const T = d.tot || {}, L = (d.bots || []).concat((d.tuyos || []).map(t => Object.assign({tuyo: true}, t))).filter(b => b.live).sort(puesto), camp = (d.fin || []).filter(f => f.st === 'campeon'), out = (d.fin || []).filter(f => f.st !== 'campeon');
    pon(`<ol class="lg-p"><li><b>${T.lab || 0}</b><span>Laboratorio<small>años de velas reales</small></span></li><li><b>${(d.bots || []).length}</b><span>Compitiendo<small>en vivo, con dinero de prueba</small></span></li><li class="${T.campeones ? 'on' : ''}"><b>${T.campeones || 0}</b><span>Campeones<small>llegaron a Nova Bot Lab</small></span></li></ol>
      <h3 class="mt rv-h">${ic('chart', 17)}Posiciones <small>${L.length ? `siguiente jornada ${faltan(d.sigue)}` : ''}</small></h3>
      ${(d.bots || []).length ? `<div class="lg-w">${L.map((b, i) => fila(b, i, ic)).join('')}</div><p class="foot">Cada 3 días se juegan los duelos, todos contra todos: gana el que más ganó y menos cayó. Nadie se corona antes de 21 días (30 los de 4 horas).</p>` : '<p class="empty glass">Todavía ningún bot pasó el laboratorio. El Taller sigue diseñando y aprende de los que fallan.</p>'}
      ${camp.length ? `<h3 class="mt rv-h">${ic('check', 17)}Campeones</h3><div class="lg-o">${camp.map(f => `<div class="glass">${fig(f)}<span><b>${esc(f.name)}</b><small>${esc(f.why)}</small><small>${ago(f.at)}</small></span></div>`).join('')}</div>` : ''}
      ${out.length ? `<details class="mt rv-more"><summary>${ic('x', 15)}Se quedaron fuera (${out.length})</summary><div class="lg-o">${out.map(f => `<div class="glass">${fig(f)}<span><b>${esc(f.name)}</b><small>${f.st === 'lab' ? 'No pasó el laboratorio: ' : 'Salió de la Liga: '}${esc(f.why)}</small><small>${esc(TF[f.interval] || f.interval)} · ${ago(f.at)}</small></span></div>`).join('')}</div></details>` : ''}
      <p class="foot">Todo es simulación: ganar aquí no asegura ganar con dinero real. Última vuelta ${ago(d.at)}.</p>`);
  }
  /* Una línea para el inicio y para la sala */
  function resumen(d) { const b = d && d.bots || []; if (!b.length) return ''; const c = b.slice().sort(puesto)[0]; return `${b.length} ${b.length > 1 ? 'bots compiten' : 'bot compite'} en la Liga. Va primero ${c.name} (${pct(c.live.ret)}).`; }
  /* Lo que se manda a Nova Bot Lab si no quieres esperar */
  const propuesta = b => ({id: b.id, room: 'Liga de Nova Agents', name: b.name, look: b.look, spec: b.spec, metrics: b.metrics, rounds: b.rounds || 1, desc: `Lo pediste antes de que terminara la Liga: llevaba ${Math.floor(b.live.dias)} días, ${pct(b.live.ret)}. ${b.desc || ''}`.slice(0, 600)});
  window.SalaLiga = {render, resumen, propuesta};
})();

/* NOVA AGENTS · CREAR UNA SALA CON UN PROMPT: escribes tu idea o pegas el texto que te dio otra IA y la sala se arma sola frente a ti.
   Zelda la diseña (SalaArqui.disena), cada agente cae sobre el anterior formando una torre, se prueba de verdad (SalaEncender.revisa) y se enciende.
   Si algo falla lo intenta arreglar una vez; lo que no se pudo queda dicho al final. Al terminar, la sala ya está guardada.
   receta(): el texto para pedirle la sala a otra IA; lo que conteste se pega y se usa tal cual. */
(function () {
  'use strict';
  const O = window.SalaOpciones, EC = window.SalaEncender, NB = window.NovaBots, A = () => window.SalaArqui;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])), dormir = ms => new Promise(r => setTimeout(r, ms)), quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const IC = {clock: 'M12 7v5l3.5 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', send: 'M4 12l16-8-6 17-3-7z', tri: 'M12 8v5M12 16.5v.5M12 3l9.5 17h-19z', ok: 'M5 12.5l4.5 4.5L19 7.5'}, ic = (k, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
  let vivo = null;

  const receta = () => `Ayúdame a crear una sala de agentes de IA para mi app. Primero pregúntame qué quiero lograr. Cuando lo tengas claro, contéstame SOLO con un JSON con esta forma, sin explicaciones:
${A().FORMATO}
En "prompt" escribe las instrucciones completas de cada agente, de 3 a 6 frases que empiecen con «Eres …»: qué recibe, qué hace, con qué criterio y qué entrega.
Una sala no puede publicar en Instagram ni TikTok, mandar correos o mensajes, comprar o vender, ni hacer imágenes.`;

  async function abre(texto) {
    texto = String(texto || '').trim().slice(0, 12000); if (!texto || vivo) return; const yo = vivo = {}, sigue = () => vivo === yo, foco = document.activeElement, C = window.SalaCloud, SV = window.SalaServidor;
    const el = document.createElement('div'); el.id = 'fabrica'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Creando tu sala');
    const idea = NB.IDS ? NB.IDS.slice() : window.SalaRooms.ICONS.slice(), giran = idea.sort(() => Math.random() - .5).slice(0, 5);
    el.innerHTML = `<div class="fb-cielo"></div><button type="button" class="ib fb-x" data-x="sal" aria-label="Cancelar">✕</button>
      <div class="fb-esc"><div class="fb-idea">${giran.map((k, i) => `<span style="--i:${i}">${NB.html(k, 92, {k: 'fb' + i, mood: 'think'})}</span>`).join('')}</div><i class="fb-piso"></i><div class="fb-torre"></div></div>
      <div class="fb-txt"><h2 aria-live="polite">Entendiendo tu idea</h2><p></p><div class="fb-puntos"></div><div class="fb-fin"></div></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('fb-on'); el.querySelector('.fb-x').focus({preventScroll: true});
    const $ = s => el.querySelector(s), di = (t, p) => { const h = $('h2'); if (h.textContent !== t) { h.textContent = t; h.classList.remove('n'); void h.offsetWidth; h.classList.add('n'); } $('.fb-txt p').textContent = p || ''; }, torre = $('.fb-torre'), piezas = {}, R = {};
    let suelta = null; el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'sal') return cierra(); if (suelta) suelta(b.dataset.x); }); el.addEventListener('keydown', e => { if (e.key === 'Escape') cierra(); if (e.key === 'Tab') { const L = [...el.querySelectorAll('button,a')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } } });
    const con = SV && C.user() ? SV.conexiones().catch(() => {}) : null; let sala = null;
    const falta = t => SV ? SV.falta(t, sala.salidas.find(s => s.tipo === t)) : '';
    const revisa = async a => { // si falla algo pasajero se repite; si pide algo imposible se ajusta y se vuelve a probar
      const una = () => EC.revisa({agente: a, sala, tools: window.SalaTools.fuentes, ai: window.SalaAI.chat, falta}); let r = await una(); if (!sigue()) return r;
      if (r.st === 'mal' && r.pasos[0].st === 'mal') { const m = r.pasos[0].m; di(`Ajustando a ${a.name}`, m); if (await A().ajusta(a, m) && sigue()) { r = await una(); if (r.st !== 'mal') { r.st = 'ojo'; r.pasos.push({t: 'Algo que no puede hacer', st: 'ojo', m, tab: 'tarea'}); } } }
      else if (r.st !== 'ok' && (r.ia === false || r.pasos.some(p => p.otra))) { await dormir(2500); if (sigue()) r = await una(); }
      return r;
    };
    const pinta = (a, st) => { const p = piezas[a.id]; if (p) p.dataset.st = st; const i = $(`.fb-puntos [data-id="${a.id}"]`); if (i) i.className = st; };
    const prueba = async a => { pinta(a, 'va'); di(`Probando a ${a.name}`, a.role); const r = R[a.id] = await revisa(a); if (!sigue()) return; EC.prende(a, r); pinta(a, r.ia === false ? 'no' : r.st); const b = piezas[a.id].querySelector('nova-bot'); b.mood = r.st === 'mal' ? 'sad' : 'happy'; setTimeout(() => { if (b.isConnected && sigue()) b.mood = 'idle'; }, 1800); await dormir(quieto() ? 200 : 650); };
    try {
      const paso2 = setTimeout(() => { if (sigue() && !sala) di('Pensando el equipo', 'Puede tardar unos segundos'); }, 2600);
      if (window.SalaAI.boot) await window.SalaAI.boot().catch(() => {});
      const res = await A().disena(texto, null, {sigue,
        equipo(d) { clearTimeout(paso2); sala = d; el.style.setProperty('--n', d.agents.length); $('.fb-idea').classList.add('fuera'); di(d.name, d.desc); $('.fb-puntos').innerHTML = d.agents.map(a => `<i data-id="${esc(a.id)}"></i>`).join(''); },
        async empieza(a, i) {
          if (!i) await dormir(quieto() ? 200 : 1500); if (con && !i) await Promise.race([con, dormir(4000)]); if (!sigue()) return; di(`Creando a ${a.name}`, a.role);
          const s = document.createElement('span'); s.className = 'fb-bot'; s.dataset.st = 'va'; s.style.cssText = `--i:${i};--x:${i ? (i % 2 ? 1 : -1) * 7 : 0}%;--c:${a.color}`; s.innerHTML = `<b>${NB.html(a.icon, 'var(--t)', {k: 'fb-' + a.id, mood: 'think'})}</b><em>${esc(a.name)}</em>`; torre.appendChild(s); piezas[a.id] = s; pinta(a, 'va');
          if (i) { torre.classList.remove('bote'); void torre.offsetWidth; setTimeout(() => torre.classList.add('bote'), 430); } await dormir(quieto() ? 100 : 900);
        },
        agente: prueba});
      if (!res || !sigue()) return; await final(res);
    } catch (e) { if (!sigue()) return; console.warn('fabrica', e && e.message); di('No se pudo crear la sala', 'Tu texto sigue guardado. Inténtalo otra vez.'); $('.fb-fin').innerHTML = '<div class="fb-bt"><button type="button" class="btn" data-x="sal">Cerrar</button><button type="button" class="btn pri" data-x="otra">Intentar otra vez</button></div>'; if (await new Promise(r => { suelta = r; }) === 'otra' && sigue()) { cierra(); abre(texto); } }

    async function final({d, used}) {
      let id = window.SalaApp.guarda(d);
      for (;;) {
        const L = d.agents, sin = L.filter(a => R[a.id].ia === false), mal = L.filter(a => !sin.includes(a) && R[a.id].st === 'mal'), bien = L.length - sin.length - mal.length;
        const ya = new Set(), X = L.flatMap(a => sin.includes(a) ? [] : R[a.id].pasos.filter(p => p.m).map(p => ({a, p}))).filter(x => !ya.has(x.p.m) && ya.add(x.p.m)); for (const s of d.salidas) { const f = falta(s.tipo); if (f && !ya.has(f[0])) { ya.add(f[0]); X.push({p: {m: f[0], ir: f[1]}}); } }
        el.dataset.fin = sin.length || mal.length ? 'ojo' : 'ok'; const s = d.salidas.find(x => x.tipo === 'redes');
        di(sin.length ? `${d.name}: falta probarla` : `${d.name} está lista`, sin.length ? 'La IA gratis está ocupada. La sala ya quedó guardada; pruébala otra vez en un minuto.' : used === 'local' ? 'La IA gratis no contestó al diseñarla, así que usé papeles de la app. Revísala.' : `${bien === L.length ? L.length === 1 ? 'Su agente está encendido' : `Sus ${L.length} agentes están encendidos` : `${bien} de ${L.length} agentes encendidos`}`);
        $('.fb-fin').innerHTML = `<ul>${`<li>${ic('clock', 18)}${esc(O.horarioTxt(d.auto))}</li>`}${d.salidas.length ? `<li>${ic('send', 18)}${esc(O.lista(d.salidas.map(x => O.SALIDAS[x.tipo].n)))}${s ? s.modo === 'solo' ? '. Sale sola' : '. Tú la apruebas antes' : ''}</li>` : ''}${X.slice(0, 4).map(({a, p}) => `<li class="ojo">${ic('tri', 18)}<span>${a ? `<b>${esc(a.name)}:</b> ` : ''}${esc(p.m)}</span>${p.ir ? `<a href="${esc(p.ir)}">Abrir</a>` : ''}</li>`).join('')}</ul>
          <div class="fb-bt"><button type="button" class="btn" data-x="${sin.length ? 'prueba' : 'cambia'}">${sin.length ? 'Probar otra vez' : 'Cambiar algo'}</button><button type="button" class="btn pri" data-x="entra">Entrar a la sala</button></div>`;
        if (!sin.length && !mal.length) for (const a of L) { const b = piezas[a.id].querySelector('nova-bot'); b.mood = 'happy'; } $('[data-x=entra]').focus({preventScroll: true});
        const x = await new Promise(r => { suelta = r; }); suelta = null; if (!sigue()) return;
        if (x === 'prueba') { delete el.dataset.fin; $('.fb-fin').innerHTML = ''; for (const a of sin) { await prueba(a); if (!sigue()) return; } id = window.SalaApp.guarda(d); continue; }
        cierra(); location.hash = (x === 'cambia' ? '#/editor/' : '#/sala/') + encodeURIComponent(id); return;
      }
    }
    function cierra() { fuera(); if (foco && foco.isConnected) foco.focus({preventScroll: true}); }
  }
  function fuera() { vivo = null; const e = document.getElementById('fabrica'); if (e) e.remove(); document.documentElement.classList.remove('fb-on'); }
  addEventListener('hashchange', fuera);
  window.SalaFabrica = {abre, receta, cierra: fuera};
})();

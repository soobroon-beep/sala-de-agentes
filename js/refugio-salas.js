/* NOVA AGENTS · El refugio en las salas que trabajan en el servidor (Tareas y Pendientes, Cripto Nahual, Vortex, Ojos de Dios y Agentes del Éxito).
   Vive en #refugio, arriba de la pantalla de cada sala, y solo en su primera pestaña: así la sala se puede repintar sin reiniciar a los agentes.
   Cada sala dice lo que de verdad pasó en su última vuelta con window.Sala….refugio(): {at, ag: {id: {txt, mal}}}. Lo que no se sabe no se cuenta. */
(function () {
  'use strict';
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
  /* quién le pasa a quién en cada sala (el orden real de su servidor) */
  const SALAS = {
    zelda: {mod: 'SalaDia', name: 'Tareas y Pendientes', pasos: [['juan', 'bere'], ['pedro', 'bere'], ['ernesto', 'bere'], ['sofia', 'bere'], ['nico', 'bere'], ['bere', '']]},
    nahual: {mod: 'SalaNahual', name: 'Cripto Nahual', pasos: [['rafa', 'memo'], ['memo', 'tere'], ['tere', 'tono'], ['tono', 'chava'], ['chava', ''], ['lupe', '']]},
    vortex: {mod: 'SalaVortex', name: 'Vortex', pasos: [['vera', 'beto'], ['beto', 'xime'], ['xime', 'nacho'], ['nacho', 'paco'], ['paco', ''], ['lola', '']]},
    radar: {mod: 'SalaRadar', name: 'Ojos de Dios', lista: 'agents', mas: [{id: 'oraculo', name: 'Oráculo', role: 'Juez de confluencias', icon: 'vortice', color: '#e879f9', what: 'Solo avisa cuando varios coinciden'}], pasos: [['orion', 'oraculo'], ['leviatan', 'oraculo'], ['pulso', 'oraculo'], ['heraldo', 'oraculo'], ['atlas', 'oraculo'], ['cronos', 'oraculo'], ['oraculo', '']]},
    exito: {mod: 'SalaExito', name: 'Agentes del Éxito', pasos: null}
  };
  let S = null, clave = '', firma = '', reloj = 0; const caja = () => document.getElementById('refugio');
  const dato = k => { const m = window[SALAS[k].mod]; try { return (m && m.refugio && m.refugio()) || {}; } catch (e) { return {}; } };
  function quita() { clearInterval(reloj); if (S) S.destroy(); S = null; clave = firma = ''; const c = caja(); if (c) c.innerHTML = ''; }
  function refresca() {
    if (!S || !clave) return; const c = SALAS[clave], d = dato(clave), f = JSON.stringify(d); if (f === firma) return; firma = f;
    S.estado('', c.name, d.at ? (innerWidth < 640 ? '' : 'Última vuelta ') + ago(d.at) : d.nota || 'Listos');
    const ag = d.ag || {}, P = (c.pasos || []).filter(p => ag[p[0]] && ag[p[0]].txt).map(([de, a]) => ({de, a: ag[de].mal ? '' : a, txt: ag[de].txt, mal: ag[de].mal})); if (d.at && P.length > 1) S.cuenta({pasos: P}); else S.calla();
  }
  function ruta(h) {
    const k = h[0], sub = (h[1] || '').split('?')[0], c = SALAS[k], m = c && window[c.mod]; if (!c || sub || !m || !window.SalaRefugio || !caja()) { if (clave) quita(); return; } if (clave === k) return refresca();
    quita(); const L = ((m[c.lista || 'team']) || []).filter(a => k !== 'exito' || a.g === 'v').map(a => Object.assign({}, a, {color: a.color || a.c})).concat(c.mas || []); if (!L.length) return; clave = k;
    const el = document.createElement('div'); caja().appendChild(el); S = window.SalaRefugio.Scene(el, {id: k, name: c.name, agents: L, flow: L.map(a => a.id)}, {what: a => a.what, datos: a => { const x = (dato(k).ag || {})[a.id]; return x && x.txt ? `${a.what}. En la última vuelta: ${x.txt.charAt(0).toLowerCase() + x.txt.slice(1)}` : ''; }, sub: 'Cargando…'});
    refresca(); reloj = setInterval(refresca, 4000);
  }
  /* la última sesión de una sala, contada con sus agentes */
  const pasosDe = ev => { const P = []; let t = {}; for (const e of ev || []) { if (e.type === 'tool' && e.state === 'run') t[e.agent] = e.tool; else if (e.type === 'msg') { P.push({de: e.agent, a: e.to === 'user' ? '' : e.to, txt: e.verdict === 'aprobado' ? 'Aprobó' : e.verdict === 'cambios' ? 'Pidió cambios' : 'Hizo su parte', fin: 'Entregó el resultado'}); } } return P.slice(-14); };
  window.SalaEnRefugio = {ruta, pasosDe, ago};
})();

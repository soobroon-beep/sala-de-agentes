/* Redactor de Cripto Nahual: escribe ganchos, textos por red, posts del día y guiones nuevos. Todo pasa por las mismas reglas que el publicador
   (sin órdenes de compra, sin promesas) y las cifras solo pueden salir de los datos reales que se le dan. */
'use strict';
const SIS = `Escribes para Cripto Nahual, un jaguar negro con gafas futuristas que enseña trading junto a Nexus Pixel, un robot novato que se equivoca. Español de México, como se habla: directo, con chispa, frases cortas. Sin emojis en exceso (máximo uno), sin guiones largos, sin sonar a anuncio ni a IA. Enseñas: NUNCA dices qué comprar o vender, no predices el precio y no prometes ganancias. No inventas datos, noticias ni cifras. Responde solo JSON.`;
const num = s => (String(s).match(/\d[\d,.]*/g) || []).map(x => x.replace(/[.,]+$/, '').replace(/,/g, '')).filter(x => +x > 12 || /\./.test(x));
/* cifras del texto que no están en los datos = inventadas */
function inventa(texto, datos) { const d = new Set(num(typeof datos === 'string' ? datos : JSON.stringify(datos))); return num(texto).filter(x => !d.has(x) && ![...d].some(y => +y && Math.abs(+y - +x) / Math.abs(+y) < .006)); }
const limpia = t => String(t || '').replace(/\s*[—–]\s*/g, ', ').replace(/\n{3,}/g, '\n\n').trim();

async function mercado(f = (...a) => fetch(...a)) { // datos públicos y gratis, sin llave
  const j = async u => { const r = await f(u, {signal: AbortSignal.timeout(20e3)}); if (!r.ok) throw new Error(u.split('/')[2] + ' ' + r.status); return r.json(); }, out = {monedas: []};
  for (const s of ['BTC', 'ETH', 'SOL']) { const t = await j(`https://data-api.binance.vision/api/v3/ticker/24hr?symbol=${s}USDT`); out.monedas.push({m: s, precio: +t.lastPrice, cambio24h: +(+t.priceChangePercent).toFixed(2), alto24h: +t.highPrice, bajo24h: +t.lowPrice}); }
  try { const g = await j('https://api.alternative.me/fng/?limit=2'); out.miedo = {valor: +g.data[0].value, ayer: +g.data[1].value}; } catch {}
  const now = Date.now(); try { const c = await j('https://vortex-nexus.pages.dev/calendar-data.json'); out.eventos = (c.events || []).filter(e => e.country === 'USD' && e.impact === 'High' && e.t > now && e.t < now + 36 * 36e5).slice(0, 4).map(e => ({hora: new Date(e.t).toLocaleString('es-MX', {timeZone: 'America/Mexico_City', weekday: 'long', hour: 'numeric', minute: '2-digit'}), que: e.title, previsto: e.forecast || ''})); } catch {}
  try { const n = await j('https://vortex-nexus.pages.dev/news-data.json'); out.noticias = (n.items || []).filter(x => now - x.t < 18 * 36e5 && /bitcoin|btc|ethereum|cripto|etf|solana|fed\b|stablecoin/i.test(x.title)).slice(0, 6).map(x => x.title); } catch {}
  return out;
}
async function velas(n = 150, f = (...a) => fetch(...a)) { const r = await f(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=${n + 1}`, {signal: AbortSignal.timeout(20e3)}); if (!r.ok) throw new Error('velas ' + r.status); return (await r.json()).slice(0, -1).map(k => ({t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5]})); } // solo velas ya cerradas

const PLAN = [['leccion', 'mercado'], ['pregunta', 'vortex'], ['leccion', 'noticia'], ['error', 'mercado'], ['leccion', 'pregunta'], ['vortex', 'noticia'], ['error', 'leccion']];
const TIPOS = {
  leccion: 'Un consejo de trading que se entiende en 10 segundos, con un ejemplo concreto. Tema: %T.',
  mercado: 'Cómo amaneció el mercado, usando SOLO los datos. Di qué estás mirando, sin decir hacia dónde va.',
  pregunta: 'Una pregunta corta que dé ganas de contestar, sobre cómo opera la gente. Tema: %T.',
  vortex: 'Una función de VORTEX que resuelve un problema real. Cuenta el problema primero. Solo funciones de «LO QUE SABES». Al final: vortex-nexus.pages.dev',
  noticia: 'Escoge UNA noticia de la lista y explica en palabras simples por qué le importa a alguien que opera. No agregues datos que no estén en el titular.',
  error: 'Un error típico de Nexus Pixel contado en una mini historia de 2 o 3 renglones, y la lección del Nahual. Tema: %T.'
};
async function posts({ai, reglas, saber, n, dia, temas, hoy, recientes}) {
  const d = await mercado().catch(() => ({})), dow = new Date(dia + 'T12:00:00Z').getUTCDay(), out = [], tipos = PLAN[dow].slice(0, n); while (tipos.length < n) tipos.push('leccion');
  for (const [i, tp0] of tipos.entries()) {
    let tp = tp0; if (tp === 'mercado' && !(d.monedas || []).length || tp === 'noticia' && !(d.noticias || []).length) tp = 'leccion';
    const tema = temas[(Math.floor(Date.parse(dia) / 864e5) * 3 + i) % temas.length], datos = tp === 'mercado' ? {monedas: d.monedas, miedo_y_codicia: d.miedo, eventos: d.eventos} : tp === 'noticia' ? {noticias: d.noticias} : {};
    for (let k = 0; k < 3; k++) {
      const j = await ai(SIS + (tp === 'vortex' ? '\n\nLO QUE SABES:\n' + saber : ''), `${TIPOS[tp].replace('%T', tema)}\nHOY: ${hoy}\n${Object.keys(datos).length ? 'DATOS (los únicos que puedes usar): ' + JSON.stringify(datos) : 'No uses cifras del mercado.'}\nNo repitas ideas ni arranques de estos: ${JSON.stringify(recientes.slice(0, 8))}\nEscribe: "titulo" (máximo 6 palabras, para que el dueño lo identifique), "x" (máximo 250 caracteres; la primera línea debe detener el dedo; máximo 1 hashtag) y "dc" (la versión para la comunidad de Discord, un poco más larga, que invite a comentar). {"titulo":"","x":"","dc":""}`).catch(() => null); if (!j) continue;
      const x = limpia(j.x), t = limpia(j.dc), mal = reglas.insegura(x) || reglas.insegura(t) || (inventa(x + ' ' + t, JSON.stringify(datos) + tema + (tp === 'vortex' ? saber : '')).length ? 'cifra inventada' : '') || (x.length < 30 || reglas.largoX(x) > 280 ? 'largo' : ''); if (mal) continue;
      out.push({kind: 'post', tipo: tp, titulo: limpia(j.titulo).slice(0, 60) || tema, nets: ['x', 'dc'], txt: {x, dc: t.slice(0, 1500)}}); recientes.unshift(x.slice(0, 80)); break;
    }
  }
  return out;
}
/* Ganchos y textos de un video para cada red */
async function textos({ai, reglas, titulo, gancho, guion}) {
  const base = {yt: `${gancho || titulo}\n\nCripto Nahual y Nexus Pixel te enseñan trading con gráficos de VORTEX. Contenido educativo, no es asesoría financiera.\n\n#trading #bitcoin #shorts`, tt: `${gancho || titulo} #trading #bitcoin #cripto #aprendetrading`, x: `${gancho || titulo}\n\nLo explica Cripto Nahual en menos de un minuto.`, dc: `Nuevo video: **${titulo}**\n${gancho || ''}\n¿Te ha pasado? Cuéntanos.`}, r = {titulo, txt: base};
  for (let k = 0; k < 2; k++) {
    const j = await ai(SIS, `Este es un video vertical de menos de un minuto.\nTÍTULO: ${titulo}\nLO QUE SE DICE:\n"""${guion.slice(0, 2500)}"""\nEscribe lo que va con él:\n"yt_titulo": título para Shorts, máximo 60 caracteres, con una duda o un golpe; que no prometa lo que el video no da.\n"yt": descripción de 2 renglones y 3 hashtags.\n"tt": texto para TikTok, máximo 150 caracteres más 4 hashtags.\n"x": máximo 200 caracteres.\n"dc": mensaje para la comunidad que termine con una pregunta.\nNo uses cifras que no se digan en el video. {"yt_titulo":"","yt":"","tt":"","x":"","dc":""}`).catch(() => null); if (!j) continue;
    const ok = ['yt_titulo', 'yt', 'tt', 'x', 'dc'].every(c => typeof j[c] === 'string' && j[c].trim().length > 8 && !reglas.insegura(j[c]) && !inventa(j[c], guion + titulo).length); if (!ok) continue;
    const pie = /asesor[ií]a/i.test(j.yt) ? '' : '\n\nContenido educativo, no es asesoría financiera.'; return {titulo: limpia(j.yt_titulo).slice(0, 90), txt: {yt: limpia(j.yt) + pie, tt: limpia(j.tt).slice(0, 2000), x: reglas.cabeX(limpia(j.x), 270), dc: limpia(j.dc)}};
  }
  return r;
}
/* Guion nuevo para la miniserie: la IA escribe, estas reglas lo revisan */
const EX = ['neutral', 'happy', 'excited', 'wink', 'surprised', 'thinking', 'analyzing', 'focused', 'sleep'], PO = ['idle', 'wave', 'point', 'draw', 'think', 'celebrate', 'thumbs', 'fly'], COLS = ['verde', 'rojo', 'violeta', 'cian', 'oro', 'blanco'];
const N = x => typeof x === 'number' && isFinite(x), p100 = x => N(x) && x >= 5 && x <= 95, S = x => typeof x === 'string' && x.length > 0 && x.length <= 46;
const FORMA = {velas: a => Array.isArray(a[0]) && a[0].length >= 1 && a[0].length <= 8 && a[0].every(p100) && N(a[1]) && a[1] >= 3 && a[1] <= 50 && N(a[2]) && a[2] >= .5 && a[2] <= 3.5, giros: a => S(a[0]) && ['pisos', 'techos'].includes(a[1]), tendencia: a => S(a[0]) && ['alcista', 'bajista'].includes(a[1]) && S(a[2]), banda: a => S(a[0]) && ['pisos', 'techos'].includes(a[1]) && S(a[2]), fibauto: a => S(a[0]), nube: a => S(a[0]), perfil: a => S(a[0]), volumen: a => S(a[0]) && S(a[1]), pos: a => S(a[0]) && ['long', 'short'].includes(a[1]) && [a[2], a[3], a[4]].every(p100) && (a[1] === 'long' ? a[3] < a[2] && a[2] < a[4] : a[3] > a[2] && a[2] > a[4]), carta: a => a[0] === 'numero' ? N(a[1]) && S(a[2]) && S(a[3]) && COLS.includes(a[4]) : a[0] === 'cuenta' && N(a[1]) && N(a[2]) && a[1] > 0 && a[2] >= 0 && S(a[3]) && COLS.includes(a[4]), sincarta: () => true, quita: a => a.length > 0 && a.every(S), pixel: a => ['flota', 'cae', 'sube', 'brinca', 'tiembla'].includes(a[0])};
function revisaGuion(g, reglas) {
  const e = [], L = g && g.lineas; if (!g || !S(g.titulo) || !S(g.gancho)) return ['falta título o gancho']; if (!Array.isArray(L) || L.length < 7 || L.length > 13) return ['deben ser de 7 a 13 líneas']; if (!Array.isArray(g.previa) || g.previa.length < 4 || g.previa.length > 9 || !g.previa.every(p100)) e.push('previa inválida');
  let pal = 0; L.forEach((l, i) => { if (!['C', 'P'].includes(l.w) || typeof l.t !== 'string' || l.t.length < 4 || l.t.length > 115) e.push('línea ' + (i + 1)); else { pal += l.t.split(/\s+/).length; const m = reglas.insegura(l.t); if (m && l.w === 'C') e.push(`línea ${i + 1} ${m}`); } if (l.ex && !EX.includes(l.ex)) delete l.ex; if (l.po && !PO.includes(l.po)) delete l.po; if (l.px && !EX.includes(l.px)) delete l.px; delete l.d; delete l.v; l.a = (Array.isArray(l.a) ? l.a : []).filter(a => Array.isArray(a) && N(a[0]) && a[0] >= 0 && a[0] <= 6 && FORMA[a[1]] && FORMA[a[1]](a.slice(2))); });
  if (pal < 60 || pal > 150) e.push('debe durar entre 35 y 60 segundos'); if (L.filter(l => l.w === 'P').length < 3 || L.filter(l => l.w === 'C').length < 4) e.push('faltan diálogos'); if (L[L.length - 1] && L[L.length - 1].w !== 'C') e.push('cierra el Nahual'); if (!L.some(l => (l.a || []).some(a => !['pixel', 'quita', 'sincarta'].includes(a[1])))) e.push('no pasa nada en el gráfico'); return e;
}
async function guionNuevo({ai, reglas, tema, nota = '', hechos, ejemplos}) {
  let err = ''; for (let k = 0; k < 4; k++) {
    const g = await ai(SIS, `Escribe un episodio nuevo de la miniserie sobre: ${tema}.${nota ? ' Indicación del dueño: ' + nota : ''}\nESTRUCTURA: Pixel (P) comete el error en los primeros 3 segundos; el Nahual (C) le explica con el gráfico, paso a paso; Pixel saca una conclusión graciosa; cierra el Nahual con una frase para recordar. De 9 a 11 líneas, cada una de máximo 14 palabras.\nTemas que ya hicimos (no los repitas): ${hechos.join(', ')}.\nLo que enseñes debe ser correcto y aceptado; si algo puede fallar, dilo.\nPrecios de 0 a 100. Acciones [segundo, nombre, datos…]: velas [puntos por donde pasa el precio], cuántas, segundos · giros id "pisos|techos" etiqueta · tendencia id "alcista|bajista" etiqueta · banda id "pisos|techos" etiqueta · fibauto id · nube id · perfil id · volumen id etiqueta (después de perfil) · pos id "long|short" entrada stop objetivo · carta "numero" n "#" texto color · carta "cuenta" de a texto color · sincarta · quita ids · pixel "flota|cae|sube|brinca|tiembla". Quita lo anterior antes de poner otra cosa encima. Colores: ${COLS.join(', ')}. ex: ${EX.join(', ')}. po: ${PO.join(', ')}.\nEJEMPLO DEL FORMATO Y DEL TONO:\n${JSON.stringify(ejemplos[k % ejemplos.length])}\n${err ? 'TU INTENTO ANTERIOR FALLÓ: ' + err + '\n' : ''}Devuelve el mismo formato: {"titulo":"","gancho":"","previa":[],"lineas":[]}`).catch(e => { err = ''; return null; });
    if (!g) continue; const e = revisaGuion(g, reglas); if (!e.length) return {id: 'g' + Date.now().toString(36), titulo: g.titulo, gancho: g.gancho, previa: g.previa, lineas: g.lineas}; err = e.slice(0, 4).join('; ');
  }
  throw new Error('No salió un guion bueno' + (err ? ': ' + err : ''));
}
/* «El mercado hoy»: el gráfico real de BTC en 1 h. Los niveles los calcula el código; la IA solo lo platica. */
function lectura(v) {
  const n = v.length, c = v[n - 1].c, em = k => { let e = v[0].c; for (const x of v) e += (x.c - e) * 2 / (k + 1); return e; }, a = em(21), b = em(55), r = x => Math.round(x / 10) * 10, piv = lo => { const o = []; for (let i = n - 52; i < n - 3; i++) { let ok = true; for (let j = i - 4; j <= Math.min(n - 1, i + 4); j++) if (j !== i && (lo ? v[j].l < v[i].l : v[j].h > v[i].h)) ok = false; if (ok) o.push(lo ? v[i].l : v[i].h); } return o; };
  const pisos = piv(true).filter(x => x < c), techos = piv(false).filter(x => x > c), v24 = v.slice(-24); return {precio: r(c), hace24h: +((c / v[n - 25].c - 1) * 100).toFixed(1), piso: pisos.length ? r(Math.max(...pisos)) : r(Math.min(...v24.map(x => x.l))), techo: techos.length ? r(Math.min(...techos)) : r(Math.max(...v24.map(x => x.h))), nube: c > Math.max(a, b) ? 'arriba' : c < Math.min(a, b) ? 'abajo' : 'adentro'};
}
async function guionMercado({ai, reglas, hoy}) {
  const v = await velas(150), L = lectura(v), m = await mercado().catch(() => ({})), ev = (m.eventos || [])[0], f = x => x.toLocaleString('en-US'), sube = L.hace24h >= 0, NUBE = {arriba: 'Va por arriba de la nube: mandan los compradores.', abajo: 'Va por abajo de la nube: mandan los vendedores.', adentro: 'Está dentro de la nube: no manda nadie.'};
  let frases = {pixel1: sube ? '¡Amaneció verde! ¿Ya me subo?' : '¡Amaneció rojo! ¿Ya me asusto?', pixel2: '¿Y entonces qué hago?', final: 'Yo no adivino. Espero a que el precio llegue a mi zona y me dé una señal.'};
  const j = await ai(SIS, `Escribe 3 frases para «El mercado hoy» (${hoy}). DATOS: ${JSON.stringify({cambio24h: L.hace24h, nube: L.nube})}\n"pixel1": reacción chistosa del robot novato al ver el mercado (máximo 9 palabras, sin cifras). "pixel2": su pregunta impulsiva (máximo 9 palabras, sin cifras). "final": consejo del Nahual sobre paciencia o riesgo que sirva hoy (máximo 18 palabras, sin cifras, sin decir hacia dónde va el precio). {"pixel1":"","pixel2":"","final":""}`).catch(() => null);
  if (j) for (const k of Object.keys(frases)) { const t = limpia(j[k]); if (t.length > 8 && t.length < 130 && !/\d/.test(t) && !reglas.insegura(t)) frases[k] = t; }
  const P = (t, ex, po) => ({w: 'P', t, ex, po}), C = (t, a, d) => Object.assign({w: 'C', t, a: a || []}, d ? {d} : {}), dice = x => f(x).replace(/,/g, '') ;
  const lineas = [P(frases.pixel1, sube ? 'excited' : 'surprised', 'wave'), C(`Bitcoin está en ${f(L.precio)}. En 24 horas ${Math.abs(L.hace24h) < .3 ? 'casi no se movió' : `${sube ? 'subió' : 'bajó'} ${Math.abs(L.hace24h)} %`}.`, [], `Bitcoin está en ${dice(L.precio)}. En 24 horas ${Math.abs(L.hace24h) < .3 ? 'casi no se movió' : `${sube ? 'subió' : 'bajó'} ${String(Math.abs(L.hace24h)).replace('.', ' punto ')} por ciento`}.`),
    C(NUBE[L.nube], [[.1, 'nube', 'n']]), C(`Abajo, el piso que estoy mirando: ${f(L.piso)}.`, [[.2, 'nivel', 'p', L.piso, 'verde', 'Piso ' + f(L.piso)]], `Abajo, el piso que estoy mirando: ${dice(L.piso)}.`), C(`Arriba, el techo: ${f(L.techo)}.`, [[.2, 'nivel', 't', L.techo, 'rojo', 'Techo ' + f(L.techo)]], `Arriba, el techo: ${dice(L.techo)}.`)];
  if (ev) lineas.push(C(`Ojo: ${ev.hora}, dato importante de Estados Unidos. Puede moverse fuerte.`)); lineas.push(P(frases.pixel2, 'thinking', 'think'), C(frases.final));
  return {id: 'm' + Date.now().toString(36), real: true, titulo: 'El mercado hoy', sub: `BTC/USDT, 1 hora, ${hoy}`, gancho: sube ? '¿Le crees a esta subida?' : '¿Qué hago con esta caída?', velas: v, lineas, datos: L};
}
module.exports = {posts, textos, guionNuevo, guionMercado, revisaGuion, inventa, lectura, mercado, SIS};

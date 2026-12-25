/* Redactor de Cripto Nahual: escribe ganchos, textos por red, posts del día y guiones nuevos. Todo pasa por las mismas reglas que el publicador
   (sin órdenes de compra, sin promesas) y las cifras solo pueden salir de los datos reales que se le dan. */
'use strict';
const BANCO = require('./banco.js');
const SIS = `Escribes para Cripto Nahual, un jaguar negro con gafas futuristas que enseña trading junto a Nexus Pixel, un robot novato que se equivoca. Español de México, como se habla: directo, con chispa, frases cortas. Sin emojis en exceso (máximo uno), sin guiones largos, sin sonar a anuncio ni a IA. Enseñas: NUNCA dices qué comprar o vender, no predices el precio y no prometes ganancias. No inventas datos, noticias ni cifras. Responde solo JSON.`;
const num = s => (String(s).match(/\d[\d,.]*/g) || []).map(x => x.replace(/[.,]+$/, '').replace(/,/g, '')).filter(x => +x > 12 || /\./.test(x));
/* frases que delatan a una IA o a un vendedor: se rechazan y se vuelve a escribir */
function suena(t) {
  t = String(t || ''); const raro = /[^\p{Script=Latin}\p{N}\p{P}\p{S}\s]/u.exec(t); if (raro) return 'trae letras de otro idioma: ' + raro[0]; const m = /¡?(hola|chicos|amigos|gente|comunidad|traders?)\b[^.\n]{0,24}[!,:]|sab[ií]as que|\balerta\b[!:]|mantente (atento|informado)|descubre|potencia|lleva tu|al siguiente nivel|en el (din[aá]mico )?mundo|es crucial|es fundamental|clave del [eé]xito|no se trata (solo )?de|no te lo pierdas|pru[eé]balo ya|sumérgete|desbloquea|imagina (que|un)/i.exec(t); if (m) return 'suena a anuncio: «' + m[0] + '»';
  if ((t.match(/\p{Extended_Pictographic}/gu) || []).length) return 'lleva emojis'; if ((t.match(/!/g) || []).length > 1) return 'demasiados signos de exclamación'; return '';
}
const dictamen = j => !j || !Array.isArray(j.fallas) ? 'sin revisar' : j.fallas.length ? j.fallas.slice(0, 3).map(f => typeof f === 'string' ? f : Object.entries(f || {}).map(([k, v]) => /^l[ií]nea$/i.test(k) ? 'línea ' + v : String(v)).join(': ')).join('; ').slice(0, 420) : '';
/* segundo par de ojos: otro turno de la IA que solo juzga */
async function juez(ai, x, dc, datos) {
  const j = await ai('Eres corrector de estilo mexicano y editor de un canal de trading. Buscas fallas con lupa. Responde solo JSON.', `Lee palabra por palabra.\nX: «${x}»\nDISCORD: «${dc}»\nDATOS PERMITIDOS: ${datos}\nHaz la lista de "fallas" que encuentres: palabras mal escritas, verbos mal conjugados o que faltan, palabras de otro idioma, algo falso o que no está en los datos, o decir hacia dónde va a ir el precio. No opines de estilo. Copia la parte exacta. Máximo 3, solo las que de verdad harían quedar mal al canal. Si no hay ninguna, lista vacía. {"fallas":[]}`, {temperature: .1, max: 500}).catch(() => null);
  return dictamen(j);
}
/* cifras del texto que no están en los datos = inventadas */
function inventa(texto, datos) { const d = new Set(num(typeof datos === 'string' ? datos : JSON.stringify(datos))); return num(texto).filter(x => !d.has(x) && ![...d].some(y => +y && Math.abs(+y - +x) / Math.abs(+y) < .006)); }
const limpia = t => String(t || '').replace(/\s*[—–]\s*/g, ', ').replace(/\n{3,}/g, '\n\n').trim();

async function mercado(f = (...a) => fetch(...a)) { // datos públicos y gratis, sin llave
  const j = async u => { const r = await f(u, {signal: AbortSignal.timeout(20e3)}); if (!r.ok) throw new Error(u.split('/')[2] + ' ' + r.status); return r.json(); }, out = {monedas: []};
  for (const s of ['BTC', 'ETH', 'SOL']) { const t = await j(`https://data-api.binance.vision/api/v3/ticker/24hr?symbol=${s}USDT`); out.monedas.push({m: s, precio: +t.lastPrice, cambio24h: +(+t.priceChangePercent).toFixed(2), alto24h: +t.highPrice, bajo24h: +t.lowPrice}); }
  try { const g = await j('https://api.alternative.me/fng/?limit=2'); out.miedo = {valor: +g.data[0].value, ayer: +g.data[1].value}; } catch {}
  const now = Date.now(); try { const c = await j('https://vortex-nexus.pages.dev/calendar-data.json'); out.eventos = (c.events || []).filter(e => e.country === 'USD' && e.impact === 'High' && e.t > now && e.t < now + 36 * 36e5).slice(0, 4).map(e => ({hora: new Date(e.t).toLocaleString('es-MX', {timeZone: 'America/Mexico_City', weekday: 'long', hour: 'numeric', minute: '2-digit'}), que: e.title, previsto: e.forecast || ''})); } catch {}
  try { const n = await j('https://vortex-nexus.pages.dev/news-data.json'); out.noticias = (n.items || []).filter(x => now - x.t < 18 * 36e5 && /bitcoin|\bbtc\b|ethereum|cripto|solana|\bfed\b|reserva federal|stablecoin/i.test(x.title) && !/argentin|milei|satoshi|paradoja|misteri|d[oó]lar (blue|hoy)|cepo|predic|podr[ií]a (llegar|subir|caer)|se disparar|mejores (cripto|memecoin)|preventa|presale|patrocinad/i.test(x.title)).slice(0, 6).map(x => x.title); } catch {}
  return out;
}
async function velas(n = 150, f = (...a) => fetch(...a)) { const r = await f(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=${n + 1}`, {signal: AbortSignal.timeout(20e3)}); if (!r.ok) throw new Error('velas ' + r.status); return (await r.json()).slice(0, -1).map(k => ({t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5]})); } // solo velas ya cerradas

const PLAN = [['leccion', 'mercado'], ['pregunta', 'vortex'], ['leccion', 'noticia'], ['error', 'mercado'], ['leccion', 'pregunta'], ['vortex', 'noticia'], ['error', 'leccion']];
const TIPOS = {
  mercado: 'Cómo está el mercado ahorita, usando SOLO los datos. Una observación concreta y qué vas a mirar hoy. No digas hacia dónde va.',
  noticia: 'Escoge UNA noticia que de verdad le importe a quien opera cripto (si ninguna, devuelve x vacío). Di qué pasó y por qué importa, en palabras simples. Solo sabes el titular: no agregues detalles, fechas ni consecuencias que no estén ahí.',
  leccion: 'Un consejo de trading correcto y aceptado, que se entiende en 10 segundos. Tema: %T. Sin inventar reglas con cifras o minutos.'
};
/* Lo de siempre sale del banco escrito a mano; la IA solo escribe lo del día (mercado y noticias) y lo que tú pidas */
async function posts({ai, reglas, n, dia, temas, hoy, recientes, usados = [], pedido = false, log = () => {}}) {
  const dow = new Date(dia + 'T12:00:00Z').getUTCDay(), out = [], tipos = pedido ? ['leccion'] : PLAN[dow].slice(0, n); while (tipos.length < n) tipos.push('leccion');
  const ya = new Set(usados), libres = BANCO.filter(b => !ya.has(b[1])), d = tipos.some(t => TIPOS[t] && t !== 'leccion') ? await mercado().catch(() => ({})) : {};
  const mano = tp => { let k = libres.findIndex(b => b[0] === tp); if (k < 0) k = 0; const b = libres.splice(k, 1)[0]; if (b) out.push({kind: 'post', tipo: b[0], titulo: b[1], banco: b[1], nets: ['x', 'dc'], txt: {x: b[2], dc: b[3]}}); return !!b; };
  for (const [i, tp0] of tipos.entries()) {
    let tp = tp0; if (!pedido && tp !== 'mercado' && tp !== 'noticia' && mano(tp)) continue; if (tp === 'mercado' && !(d.monedas || []).length || tp === 'noticia' && !(d.noticias || []).length) { if (mano('leccion')) continue; tp = 'leccion'; } if (!TIPOS[tp]) tp = 'leccion';
    const tema = temas[(Math.floor(Date.parse(dia) / 864e5) * 3 + i) % temas.length], datos = tp === 'mercado' ? {monedas: d.monedas, miedo_y_codicia: d.miedo, eventos: d.eventos} : tp === 'noticia' ? {noticias: d.noticias} : {}, DT = JSON.stringify(datos) + ' ' + tema, hay = Object.keys(datos).length; let listo = false, err = '', critica = ''; // lo que tú pides se corrige una vez con las notas del editor; una noticia tiene que salir limpia o se usa el banco
    const ej = BANCO.filter((_, k) => k % 7 === i % 7).slice(0, 4).map(b => ({x: b[2], dc: b[3]}));
    for (let k = 0; k < 3 && !listo; k++) {
      const j = await ai(SIS, `${TIPOS[tp].replace('%T', tema)}\nHOY: ${hoy}\n${hay ? 'DATOS (lo único que puedes usar): ' + JSON.stringify(datos) : 'No uses cifras.'}\nASÍ ESCRIBE EL NAHUAL (imita el tono, no el tema):\n${JSON.stringify(ej)}\nNo repitas: ${JSON.stringify(recientes.slice(0, 5))}\nSin emojis, sin saludar, sin hashtags, máximo un signo de exclamación. Renglones cortos separados por una línea en blanco.\n${err ? 'TU VERSIÓN ANTERIOR SE RECHAZÓ: ' + err + '\n' : ''}"titulo" máximo 5 palabras, "x" máximo 240 caracteres, "dc" máximo 60 palabras y termina con una pregunta concreta. {"titulo":"","x":"","dc":""}`, {max: 1800, temperature: .6}).catch(e => { log('  IA: ' + String(e.message).slice(0, 160)); return null; }); if (!j) continue;
      const x = limpia(j.x), t = limpia(j.dc), nums = hay ? inventa(x + ' ' + t, DT) : ((x + ' ' + t).match(/\d+/g) || []).filter(q => !tema.includes(q));
      err = reglas.insegura(x) || reglas.insegura(t) || suena(x) || suena(t) || (nums.length ? 'cifras que no te di: ' + nums.slice(0, 3).join(', ') : '') || (x.length < 40 || reglas.largoX(x) > 280 ? 'largo incorrecto' : '') || (pedido && critica ? '' : await juez(ai, x, t, DT)); if (pedido && err && !critica) critica = err; if (err) { log('  rechazado: ' + err); continue; }
      out.push({kind: 'post', tipo: tp, titulo: limpia(j.titulo).slice(0, 60) || tema, nets: ['x', 'dc'], txt: {x, dc: t.slice(0, 1500)}}); out[out.length - 1].ia = true; recientes.unshift(x.slice(0, 80)); listo = true;
    }
    if (!listo && !pedido) mano('leccion');
  }
  return out;
}
/* Ganchos y textos de un video para cada red */
async function textos({ai, reglas, titulo, gancho, guion}) {
  const base = {yt: `${gancho || titulo}\n\nCripto Nahual y Nexus Pixel te enseñan trading con gráficos de VORTEX. Contenido educativo, no es asesoría financiera.\n\n#trading #bitcoin #shorts`, tt: `${gancho || titulo} #trading #bitcoin #cripto #aprendetrading`, x: `${gancho || titulo}\n\nLo explica Cripto Nahual en menos de un minuto.`, dc: `Nuevo video: **${titulo}**\n${gancho || ''}\n¿Te ha pasado? Cuéntanos.`}, r = {titulo, txt: base};
  for (let k = 0; k < 2; k++) {
    const j = await ai(SIS, `Este es un video vertical de menos de un minuto.\nTÍTULO: ${titulo}\nLO QUE SE DICE:\n"""${guion.slice(0, 2500)}"""\nEscribe lo que va con él:\n"yt_titulo": título para Shorts, máximo 60 caracteres, con una duda o un golpe; que no prometa lo que el video no da.\n"yt": descripción de 2 renglones y 3 hashtags.\n"tt": texto para TikTok, máximo 150 caracteres más 4 hashtags.\n"x": máximo 200 caracteres.\n"dc": mensaje para la comunidad que termine con una pregunta.\nNo uses cifras que no se digan en el video. {"yt_titulo":"","yt":"","tt":"","x":"","dc":""}`).catch(() => null); if (!j) continue;
    const ok = ['yt_titulo', 'yt', 'tt', 'x', 'dc'].every(c => typeof j[c] === 'string' && j[c].trim().length > 8 && !reglas.insegura(j[c]) && !inventa(j[c], guion + titulo).length && !suena(j[c].replace(/#\S+/g, ''))); if (!ok) continue;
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
  let pal = 0; L.forEach((l, i) => { if (!['C', 'P'].includes(l.w) || typeof l.t !== 'string' || l.t.length < 4 || l.t.length > 115) e.push('línea ' + (i + 1)); else { pal += l.t.split(/\s+/).length; const m = suena(l.t.replace(/!/g, '')) || l.w === 'C' && reglas.insegura(l.t); if (m) e.push(`línea ${i + 1} ${m}`); } if (l.ex && !EX.includes(l.ex)) delete l.ex; if (l.po && !PO.includes(l.po)) delete l.po; if (l.px && !EX.includes(l.px)) delete l.px; delete l.d; delete l.v; l.a = (Array.isArray(l.a) ? l.a : []).filter(a => Array.isArray(a) && N(a[0]) && a[0] >= 0 && a[0] <= 6 && FORMA[a[1]] && FORMA[a[1]](a.slice(2))); });
  if (pal < 60 || pal > 150) e.push('debe durar entre 35 y 60 segundos'); if (L.filter(l => l.w === 'P').length < 3 || L.filter(l => l.w === 'C').length < 4) e.push('faltan diálogos'); if (!L.some(l => (l.a || []).some(a => !['pixel', 'quita', 'sincarta'].includes(a[1])))) e.push('no pasa nada en el gráfico'); return e;
}
/* un guion de la IA pasa por otro turno que solo busca errores de enseñanza y diálogos sin sentido */
async function maestro(ai, g, tema) {
  const j = await ai('Eres maestro de trading y director de diálogos en español de México. Buscas fallas con lupa. Responde solo JSON.', `Tema: ${tema}\nTÍTULO: ${g.titulo}\nDIÁLOGO:\n${g.lineas.map((l, i) => (i + 1) + '. ' + (l.w === 'C' ? 'Nahual: ' : 'Pixel: ') + l.t).join('\n')}\nPixel es novato y SÍ puede decir tonterías; el Nahual no. Primero resume en "historia" qué le pasa a Pixel y por qué (una frase). Luego lista las "fallas" graves: el error de Pixel no causa lo que le pasa después, una línea no sigue a la anterior, el Nahual enseña algo falso, palabras mal escritas o frases que no diría un mexicano, o al final no queda claro el tema. Di el número de línea y cómo arreglarla. Máximo 3. Si no hay fallas graves, lista vacía. {"historia":"","fallas":[]}`, {temperature: .1, max: 600}).catch(() => null);
  return dictamen(j);
}
async function pule(ai, g, notas, reglas) {
  const j = await ai(SIS, `Corrige los diálogos de este episodio con las notas del maestro. Mismo número de líneas (${g.lineas.length}), mismo orden y mismo personaje en cada una; cambia solo lo necesario. Cada línea, máximo 14 palabras.\nTÍTULO: ${g.titulo}\nGANCHO: ${g.gancho}\n${g.lineas.map((l, i) => (i + 1) + '. ' + (l.w === 'C' ? 'Nahual: ' : 'Pixel: ') + l.t).join('\n')}\nNOTAS: ${notas}\n{"titulo":"","gancho":"","lineas":["texto de la línea 1, sin el nombre del personaje"]}`, {temperature: .5, max: 900}).catch(() => null);
  if (!j || !Array.isArray(j.lineas) || j.lineas.length !== g.lineas.length) return null; const t = x => String(x && x.t || x || '').replace(/^\s*(\d+\.\s*)?((nahual|pixel)\s*:\s*)?/i, '').trim();
  const q = {titulo: S(j.titulo) ? j.titulo : g.titulo, gancho: S(j.gancho) ? j.gancho : g.gancho, previa: g.previa, lineas: g.lineas.map((l, i) => Object.assign({}, l, {t: t(j.lineas[i]) || l.t}))}; return revisaGuion(q, reglas).length ? null : q;
}
async function guionNuevo({ai, reglas, tema, nota = '', hechos, ejemplos, log = console.log}) {
  let err = '', caida = ''; for (let k = 0; k < 4; k++) { // escribe → el maestro lo critica una vez → se corrigen solo los diálogos (el gráfico no se toca)
    const g = await ai(SIS, `Escribe un episodio nuevo de la miniserie sobre: ${tema}.${nota ? ' Indicación del dueño: ' + nota : ''}\nESTRUCTURA: Pixel (P) comete UN error claro en los primeros 3 segundos y ese mismo error causa su problema (causa y efecto, que se entienda sin explicación); el Nahual (C) le explica con el gráfico, paso a paso; Pixel saca una conclusión graciosa; cierra el Nahual con una frase para recordar. De 9 a 11 líneas, cada una de máximo 14 palabras.\nTemas que ya hicimos (no los repitas): ${hechos.join(', ')}.\nLo que enseñes debe ser correcto y aceptado; si algo puede fallar, dilo.\nPrecios de 0 a 100. Acciones [segundo, nombre, datos…]: velas [puntos por donde pasa el precio], cuántas, segundos · giros id "pisos|techos" etiqueta · tendencia id "alcista|bajista" etiqueta · banda id "pisos|techos" etiqueta · fibauto id · nube id · perfil id · volumen id etiqueta (después de perfil) · pos id "long|short" entrada stop objetivo · carta "numero" n "#" texto color · carta "cuenta" de a texto color · sincarta · quita ids · pixel "flota|cae|sube|brinca|tiembla". Quita lo anterior antes de poner otra cosa encima. Colores: ${COLS.join(', ')}. ex: ${EX.join(', ')}. po: ${PO.join(', ')}.\nEJEMPLO DEL FORMATO Y DEL TONO:\n${JSON.stringify(Object.assign({}, ejemplos[k % ejemplos.length], {publica: undefined, id: undefined}))}\n${err ? 'TU INTENTO ANTERIOR FALLÓ: ' + err + '\n' : ''}Devuelve el mismo formato: {"titulo":"","gancho":"","previa":[],"lineas":[]}`, {max: 3000, maxWaitMs: 150e3}).catch(e => { caida = String(e.message).slice(0, 200); return null; });
    if (!g) continue; const e = revisaGuion(g, reglas); if (e.length) { err = e.slice(0, 4).join('; '); log('  guion rechazado: ' + err); continue; }
    const m = await maestro(ai, g, tema), f = m && m !== 'sin revisar' ? await pule(ai, g, m, reglas) : null; if (m) log('  maestro: ' + m + (f ? ' → corregido' : '')); const q = f || g;
    return {id: 'g' + Date.now().toString(36), titulo: q.titulo, gancho: q.gancho, previa: q.previa, lineas: q.lineas, ia: true};
  }
  throw new Error('No salió un guion bueno' + (err || caida ? ': ' + (err || caida) : ''));
}
/* «El mercado hoy»: el gráfico real de BTC en 1 h. Los niveles los calcula el código; la IA solo lo platica. */
function lectura(v) {
  const n = v.length, c = v[n - 1].c, em = k => { let e = v[0].c; for (const x of v) e += (x.c - e) * 2 / (k + 1); return e; }, a = em(21), b = em(55), r = x => Math.round(x / 10) * 10, piv = lo => { const o = []; for (let i = n - 52; i < n - 3; i++) { let ok = true; for (let j = i - 4; j <= Math.min(n - 1, i + 4); j++) if (j !== i && (lo ? v[j].l < v[i].l : v[j].h > v[i].h)) ok = false; if (ok) o.push(lo ? v[i].l : v[i].h); } return o; };
  const pisos = piv(true).filter(x => x < c), techos = piv(false).filter(x => x > c), v24 = v.slice(-24); return {precio: r(c), hace24h: +((c / v[n - 25].c - 1) * 100).toFixed(1), piso: pisos.length ? r(Math.max(...pisos)) : r(Math.min(...v24.map(x => x.l))), techo: techos.length ? r(Math.min(...techos)) : r(Math.max(...v24.map(x => x.h))), nube: c > Math.max(a, b) ? 'arriba' : c < Math.min(a, b) ? 'abajo' : 'adentro'};
}
/* escritas a mano: cambian cada día y no dependen de la IA (listas de distinto largo para que no se repita la combinación) */
const MERCADO = {
  sube: ['¡Amaneció verde! ¿Ya me subo?', '¡Todo verde! Ya me vi en la playa.', '¡Está subiendo! ¡Se me va, se me va!', 'Verde otra vez. Hoy sí meto todo.', '¡Mira cuánto subió! ¿Por qué no me avisaste?'],
  baja: ['¡Amaneció rojo! ¿Ya me asusto?', '¡Está cayendo! ¿Vendo mi casco?', 'Todo rojo. Mejor apago el gráfico y lloro.', '¡Se cayó! ¿Es el fin del mundo?', 'Rojo, rojo y más rojo. ¿Qué hago?'],
  quieto: ['¿Se congeló el gráfico?', 'No pasa nada. ¿Entro para que pase algo?', '¿Ya se descompuso Bitcoin?', 'Qué aburrido. ¿Le pico a algo?'],
  pregunta: ['¿Y entonces qué hago?', '¿Y si le entro aquí, a la mitad?', '¿O sea que hoy no aprieto nada?', '¿Entonces entro ya o entro ya?', '¿Y si se va sin mí?', '¿Puedo tocar aunque sea un botón?', 'Pero tengo muchas ganas de entrar.'],
  final: ['Yo no adivino. Espero a que el precio llegue a mi zona y me dé una señal.', 'A media nada no hay ventaja. Que venga a tu zona, no tú a él.', 'Primero decide dónde te sales si te equivocas. Luego piensas en entrar.', 'Si se va sin ti, no perdiste nada. Mañana hay otro gráfico.', 'Pon tu alerta, cierra la pantalla y deja que el precio trabaje.', 'Tener ganas no es una señal. Llegar a tu zona, sí.', 'Hoy tu trabajo es esperar. Es más difícil de lo que parece.', 'Arriesga poquito y vas a poder jugar mañana también.', 'No tienes que atinarle al día. Tienes que seguir aquí el año que entra.', 'Una zona clara, un stop claro y un tamaño chico. Si falta uno, no entres.', 'El gráfico no tiene prisa. Tú tampoco deberías.']
};
async function guionMercado({hoy}) {
  const v = await velas(150), L = lectura(v), m = await mercado().catch(() => ({})), ev = (m.eventos || [])[0], f = x => x.toLocaleString('en-US'), sube = L.hace24h >= 0, quieto = Math.abs(L.hace24h) < .3, NUBE = {arriba: 'Va por arriba de la nube: mandan los compradores.', abajo: 'Va por abajo de la nube: mandan los vendedores.', adentro: 'Está dentro de la nube: no manda nadie.'};
  const dn = Math.floor(Date.now() / 864e5), de = (l, k) => l[(dn + k) % l.length], frases = {pixel1: de(quieto ? MERCADO.quieto : sube ? MERCADO.sube : MERCADO.baja, 0), pixel2: de(MERCADO.pregunta, 0), final: de(MERCADO.final, 0)};
  const P = (t, ex, po) => ({w: 'P', t, ex, po}), C = (t, a, d) => Object.assign({w: 'C', t, a: a || []}, d ? {d} : {}), dice = x => f(x).replace(/,/g, '') ;
  const lineas = [P(frases.pixel1, sube ? 'excited' : 'surprised', 'wave'), C(`Bitcoin está en ${f(L.precio)}. En 24 horas ${Math.abs(L.hace24h) < .3 ? 'casi no se movió' : `${sube ? 'subió' : 'bajó'} ${Math.abs(L.hace24h)} %`}.`, [], `Bitcoin está en ${dice(L.precio)}. En 24 horas ${Math.abs(L.hace24h) < .3 ? 'casi no se movió' : `${sube ? 'subió' : 'bajó'} ${String(Math.abs(L.hace24h)).replace('.', ' punto ')} por ciento`}.`),
    C(NUBE[L.nube], [[.1, 'nube', 'n']]), C(`Abajo, el piso que estoy mirando: ${f(L.piso)}.`, [[.2, 'nivel', 'p', L.piso, 'verde', 'Piso ' + f(L.piso)]], `Abajo, el piso que estoy mirando: ${dice(L.piso)}.`), C(`Arriba, el techo: ${f(L.techo)}.`, [[.2, 'nivel', 't', L.techo, 'rojo', 'Techo ' + f(L.techo)]], `Arriba, el techo: ${dice(L.techo)}.`)];
  if (ev) lineas.push(C(`Ojo: ${ev.hora}, dato importante de Estados Unidos. Puede moverse fuerte.`)); lineas.push(P(frases.pixel2, 'thinking', 'think'), C(frases.final));
  return {id: 'm' + Date.now().toString(36), real: true, titulo: 'El mercado hoy', sub: `BTC/USDT, 1 hora, ${hoy}`, gancho: quieto ? '¿Y si hoy no hago nada?' : sube ? '¿Le crees a esta subida?' : '¿Qué hago con esta caída?', velas: v, lineas, datos: L, publica: {titulo: quieto ? 'Bitcoin casi no se mueve. ¿Y ahora?' : sube ? 'Bitcoin amaneció verde. ¿Y ahora?' : 'Bitcoin amaneció rojo. ¿Y ahora?', txt: { // con los números reales, sin IA
    yt: `Bitcoin está en ${f(L.precio)}. El piso que estoy mirando es ${f(L.piso)} y el techo, ${f(L.techo)}.\n\nDatos del ${hoy}. Contenido educativo, no es asesoría financiera.\n\n#bitcoin #trading #shorts`,
    tt: `Bitcoin hoy: piso en ${f(L.piso)} y techo en ${f(L.techo)} #bitcoin #trading #cripto #btc`,
    x: `Bitcoin, ${hoy}:\n\nPrecio: ${f(L.precio)}\nPiso que estoy mirando: ${f(L.piso)}\nTecho: ${f(L.techo)}\n\nYo espero a que llegue a una zona. A media nada no hay prisa.`,
    dc: `El mercado hoy, ${hoy}. Bitcoin en ${f(L.precio)}, piso en ${f(L.piso)} y techo en ${f(L.techo)}.\n\n¿Ustedes qué zona están mirando?`}}};
}
module.exports = {MERCADO, suena, BANCO, posts, textos, guionNuevo, guionMercado, revisaGuion, inventa, lectura, mercado, SIS};

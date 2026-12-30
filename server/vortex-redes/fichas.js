/* El banco de la sala Vortex: de qué habla cada publicación. SOLO de la app: funciones, novedades y lo que viene. Nada de análisis de gráficos ni de Cripto Nahual.
   Cada ficha: id, medio (video: id de guiones.js · foto: lámina de foto.js), t: textos distintos (se usan uno por vuelta, para no repetir), plan que la incluye y, si todavía no está en la oficial, pronto: el archivo de VORTEX que
   lleva su candado (cuando ya salió, la ficha deja de decir «muy pronto» y descansa hasta que se le escriba otro texto).
   Reglas: hechos comprobables en la app, sin emojis, sin promesas de ganancia y sin precios de los planes. */
'use strict';
const WEB = 'https://vortex-nexus.pages.dev', DE = {gratis: 'Gratis.', plus: 'En el plan Plus.', infinity: 'En el plan Infinity.'};
const F = [
  {id: 'gravedad', titulo: 'Gravedad Cero, el simulador', video: 'gravedad', plan: 'gratis', tag: 'simulador', t: [
    'Opera esta vela sin arriesgar un peso.\n\nGravedad Cero es el simulador que vive dentro de tu gráfico en VORTEX: precio real, dinero simulado, stop y objetivo que mueves con el dedo.',
    'Antes de poner tu dinero, pon a prueba tu idea.\n\nEn VORTEX abres el simulador desde el gráfico, eliges con cuánto empezar y operas con el precio real.',
    'Órdenes a mercado, límite y stop. Hasta tres objetivos. Comisiones incluidas.\n\nTodo como en un exchange, pero con dinero simulado. Se llama Gravedad Cero y está en VORTEX.']},
  {id: 'comunidad', titulo: 'Más de mil indicadores', plan: 'gratis', tag: 'indicadores', foto: {tipo: 'lista', nota: '', titulo: '{ind}', texto: 'indicadores de código abierto, listos para tu gráfico'}, t: [
    '{ind} indicadores de código abierto, hechos por {dev} desarrolladores.\n\nEstán en VORTEX, en Indicadores › Comunidad. Tocas uno y ya está en tu gráfico.',
    'Cada indicador de la sección Comunidad lleva el nombre de quien lo hizo, su licencia y su código a la vista.\n\nVan {ind} en VORTEX.',
    '¿Buscas un indicador raro? Seguro ya está.\n\nVORTEX tiene {ind} de código abierto, ordenados por tendencia, osciladores, volumen, volatilidad y estructura.']},
  {id: 'dia', titulo: 'Día, noche y tres estilos', video: 'dia', plan: 'gratis', tag: 'diseño', t: [
    'Un toque y sale el sol. Otro toque y cae la noche.\n\nVORTEX cambia contigo, en el celular y en la computadora.',
    'Clásico, Minimal o Espacial.\n\nTres estilos para que VORTEX se vea como a ti te gusta, de día y de noche. Se cambian en Configuración.',
    'Pasas horas viendo tu gráfico. Que por lo menos se vea bonito.\n\nVORTEX tiene tres estilos y modo claro y oscuro.']},
  {id: 'radar', titulo: 'Radar del mercado', plan: 'gratis', tag: 'mercado', foto: {tipo: 'panel', vista: 'radar', titulo: 'Todo el mercado en una pantalla', texto: 'Radar te enseña qué sube y qué baja. Toca una moneda y se abre su gráfico.'}, t: [
    'Todo el mercado en una pantalla.\n\nRadar te enseña qué sube y qué baja de un vistazo. Tocas una moneda y se abre su gráfico.',
    'En vez de revisar moneda por moneda, abre Radar.\n\nCada cuadro es una cripto, y su tamaño es su capitalización o su volumen. Tú eliges.',
    'Las 50, las 100 o las 200 más grandes. En 1 hora, 24 horas o 7 días.\n\nAsí se ve Radar en VORTEX.']},
  {id: 'ecos', titulo: 'Ecos, muy pronto', video: 'ecos', plan: 'plus', pronto: 'eco.js', tag: 'novedades', t: [
    '¿Este momento ya pasó antes?\n\nEcos busca en la historia los tramos que se parecen al de hoy, los pone sobre tu gráfico y te lleva a esa fecha. Muy pronto en VORTEX.\n\nEs historia, no una señal.',
    'Estamos terminando algo que nos emociona.\n\nSe llama Ecos: compara la forma del precio con años de historia y te enseña qué pasó después. Muy pronto en VORTEX. Es historia, no una señal.']},
  {id: 'editor', titulo: 'Editor de indicadores', plan: 'gratis', tag: 'pinescript', foto: {tipo: 'ventana', nota: 'Precios de ejemplo', titulo: 'Escribe tu indicador junto al gráfico', texto: 'Editor de Pine Script dentro de VORTEX.', editor: true}, t: [
    'Tu código de un lado y tu gráfico del otro.\n\nVORTEX tiene su propio editor de Pine Script: escribes, revisa que funcione y lo ves en el gráfico.',
    '¿Tienes un indicador en Pine Script?\n\nPégalo en VORTEX, revisa que funcione y úsalo en tu gráfico. Sin salir de la app.',
    'Un indicador tuyo empieza con una línea de código.\n\nÁbrela en el editor de VORTEX, con el gráfico a un lado.']},
  {id: 'repeticion', titulo: 'Repetición del mercado', video: 'repeticion', plan: 'gratis', tag: 'practica', t: [
    '¿Y si pudieras regresar esta vela?\n\nCon Repetición eliges un momento del pasado y el mercado avanza otra vez, vela por vela. Está en VORTEX.',
    'Practicar un mes de mercado en una tarde.\n\nRepetición te regresa en el tiempo y tú decides a qué velocidad avanza.',
    'Repetición y el simulador juntos: regresas al pasado y operas como si fuera hoy, con dinero simulado.\n\nLas dos cosas están en VORTEX.']},
  {id: 'aparatos', titulo: 'En compu y celular', plan: 'gratis', tag: 'app', foto: {tipo: 'aparatos', titulo: 'El mismo VORTEX<br>en compu y celular'}, t: [
    'Tu gráfico en la compu y en el celular.\n\nInicia sesión con Google y tus indicadores, dibujos y listas te siguen a donde vayas.',
    'Dibujas en la computadora y lo ves en el celular.\n\nVORTEX guarda todo en tu cuenta y no tienes que instalar nada: abre desde el navegador.',
    'VORTEX se puede instalar como app desde tu navegador, en computadora, tablet y celular.\n\nEs la misma cuenta y el mismo gráfico.']},
  {id: 'bots', titulo: 'Nova Bot Lab', plan: 'infinity', tag: 'bots', foto: {tipo: 'panel', vista: 'bots', alto: 640, titulo: 'Crea un bot con tus palabras', texto: 'Descríbelo, pruébalo con datos del pasado y enciéndelo con dinero de prueba.'}, t: [
    'Describe tu idea y conviértela en un bot.\n\nEn Nova Bot Lab lo creas, miras cómo le habría ido con datos del pasado y lo enciendes con dinero de prueba.',
    'Compra cuando el RSI baje de 30.\n\nCon una frase así empieza un bot en Nova Bot Lab. Tú pones la regla y ahí mismo la pones a prueba.',
    'Varios bots, varias ideas, una sola tabla.\n\nEn Nova Bot Lab los comparas lado a lado para ver cuál vale la pena. Siempre en simulación.']},
  {id: 'tresestilos', titulo: 'Tres estilos', plan: 'gratis', tag: 'diseño', foto: {tipo: 'estilos', titulo: 'Tres estilos, el mismo VORTEX', texto: 'Minimal, Clásico y Espacial.'}, t: [
    'Minimal, Clásico o Espacial.\n\n¿Con cuál te quedas?',
    'El mismo VORTEX, tres personalidades.\n\nMinimal si quieres silencio, Clásico si quieres lo de siempre y Espacial si te gustan las estrellas.',
    'Tu estilo se guarda en tu cuenta.\n\nLo eliges una vez en VORTEX y lo ves igual en todos tus dispositivos.']},
  {id: 'radarvideo', titulo: 'Radar en movimiento', video: 'radar', plan: 'gratis', tag: 'mercado', t: [
    'Esto es una moneda. VORTEX te enseña todas.\n\nSe llama Radar y te ahorra revisar el mercado una por una.',
    'Verde sube, rojo baja.\n\nAsí de fácil se lee el mercado completo en Radar, dentro de VORTEX.',
    'Empieza tu día viendo el mercado completo y luego entra al gráfico que te interese.\n\nCon Radar es un toque.']},
  {id: 'ia', titulo: 'La IA de VORTEX', plan: 'infinity', tag: 'ia', foto: {tipo: 'panel', vista: 'ia', alto: 620, titulo: 'Una IA que ve tu gráfico', texto: 'Pregúntale, mándale capturas o pídele el resumen del día.'}, t: [
    'Pregúntale a tu gráfico.\n\nLa IA de VORTEX lee lo que tienes en pantalla, platica contigo y te prepara un resumen del día.',
    'Nexus Pixel vive dentro de tu gráfico.\n\nLe pides un canal, un rango o un soporte y lo dibuja por ti. Está en VORTEX.',
    'Describe un indicador con tus palabras.\n\nEl laboratorio de VORTEX lo programa y te deja probarlo en tu gráfico.']},
  {id: 'comunidadvideo', titulo: 'Indicadores de la comunidad', video: 'comunidad', plan: 'gratis', tag: 'indicadores', t: [
    'Tu gráfico puede decirte más.\n\nEn VORTEX hay más de mil indicadores de código abierto hechos por la comunidad. Tocas y listo.',
    'De la media móvil de siempre a cosas que no habías visto.\n\nBusca, enciende y compara indicadores sin salir de VORTEX.',
    'El código abierto también es para traders.\n\nEn la sección Comunidad de VORTEX cada indicador dice quién lo hizo.']},
  {id: 'lens', titulo: 'Nexus Lens', plan: 'infinity', tag: 'trading', foto: {tipo: 'panel', vista: 'lens', alto: 700, nota: 'Cuenta de ejemplo', titulo: 'Conoce cómo operas de verdad', texto: 'Nexus Lens lee tu cuenta del exchange y la explica.', lens: true}, t: [
    'Tu exchange te da números. Nexus Lens te los explica.\n\nConectas tu cuenta en modo de solo lectura y ves tu historial, tu curva de capital y tus errores más comunes.',
    '¿Operas mejor en la mañana o en la noche? ¿En qué moneda pierdes más?\n\nNexus Lens lo saca de tus propias operaciones.',
    'Un diario de trading que se llena solo.\n\nNexus Lens lee tus operaciones de futuros y te enseña qué te está funcionando.']},
  {id: 'cuatro', titulo: 'Varios gráficos a la vez', plan: 'plus', tag: 'graficos', foto: {tipo: 'ventana', titulo: 'Varios gráficos, una sola pantalla', texto: 'Compara monedas o temporalidades sin cambiar de pestaña.', cuatro: true}, t: [
    'Bitcoin, Ethereum y Solana en la misma pantalla.\n\nVORTEX divide tu gráfico para que compares sin cambiar de pestaña.',
    'La misma moneda en cuatro temporalidades.\n\nDivide la pantalla en VORTEX y mira lo grande y lo chico al mismo tiempo.',
    'Menos pestañas abiertas, más orden.\n\nVarios gráficos a la vez, cada uno con su moneda y su temporalidad.']},
  {id: 'claro', titulo: 'Modo claro', plan: 'gratis', tag: 'diseño', foto: {tipo: 'ventana', titulo: 'De día también se ve increíble', texto: 'Modo claro en toda la app.', claro: true}, t: [
    'No todo tiene que ser oscuro.\n\nEl modo claro de VORTEX está cuidado igual que el oscuro: gráficos, menús y ventanas.',
    'Afuera, con sol, el modo claro se lee mucho mejor.\n\nEn VORTEX lo cambias con un toque.',
    '¿Equipo claro o equipo oscuro?\n\nEn VORTEX no tienes que escoger para siempre.']}
];
/* cómo se escribe para cada red: X con el enlace que se puede tocar; Instagram y TikTok no dejan tocar enlaces en el texto, así que lo mandan al perfil */
function textos(f, k, vars = {}) {
  const b = f.t[k % f.t.length].replace(/\{(\w+)\}/g, (_, x) => { if (vars[x] == null) throw new Error('faltó un dato en ' + f.id); return vars[x]; }), plan = f.pronto ? '' : ' ' + DE[f.plan], tags = `#vortex #trading #criptomonedas #${f.tag}`;
  return {x: `${b}${plan}\n\n${WEB}`, fb: `${b}${plan}\n\nPruébalo aquí: ${WEB}`, ig: `${b}${plan}\n\nEntra desde el enlace del perfil o en vortex-nexus.pages.dev\n\n${tags} #bitcoin`, tt: `${b.split('\n\n')[0]}${plan} Enlace en el perfil. ${tags}`};
}
/* La siguiente: la que lleva más tiempo sin salir, sin dos seguidas del mismo medio cuando se puede. usadas = [{ficha, k, at}] de la más vieja a la más nueva */
function sigue(usadas, {L = F, hay = () => true} = {}) {
  const cu = id => usadas.filter(u => u.ficha === id).length, ult = id => Math.max(0, ...usadas.filter(u => u.ficha === id).map(u => u.at)), pasada = usadas[usadas.length - 1], medio = pasada && (L.find(f => f.id === pasada.ficha) || {}).video ? 'video' : 'foto';
  const c = L.filter(f => hay(f) && !(f.pronto && cu(f.id) >= f.t.length)).map((f, i) => ({f, n: cu(f.id), u: ult(f.id), i})).sort((a, b) => a.n - b.n || a.u - b.u || a.i - b.i); if (!c.length) return null;
  const otra = usadas.length && c.find(x => x.n === c[0].n && (x.f.video ? 'video' : 'foto') !== medio), g = otra || c[0]; return {f: g.f, k: g.n};
}
module.exports = {F, textos, sigue, WEB};

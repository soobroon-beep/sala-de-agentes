/* Posts de puro texto para el X de VORTEX: qué trae, qué puedes hacer y la invitación a entrar. Escritos a mano, sin IA.
   Reglas: solo de la app, hechos que se comprueban en ella, sin emojis, sin precios de los planes, sin promesas de ganancia y sin nombrar a Cripto Nahual.
   Agregar uno es agregar una línea: [id que no se repite, texto, plan]. Sale primero el que nunca ha salido y luego el más viejo. */
const WEB = 'https://vortex-nexus.pages.dev', DE = {gratis: '', plus: ' En el plan Plus.', infinity: ' En el plan Infinity.'};
export const FRASES = [
  ['entra', 'No tienes que instalar nada para probar VORTEX.\n\nAbres el enlace y ya estás viendo un gráfico en vivo. Es gratis y puedes entrar sin cuenta.', 'gratis'],
  ['pine', '¿Tienes un indicador en Pine Script guardado por ahí?\n\nCópialo, pégalo en VORTEX y míralo en tu gráfico.', 'gratis'],
  ['pincel', 'A veces una idea se entiende mejor rayando el gráfico.\n\nVORTEX tiene pincel: dibujas a mano alzada y tu trazo se queda en su precio y en su fecha.', 'gratis'],
  ['alertas', 'No tienes que quedarte viendo la pantalla.\n\nPon una alerta de precio o de indicador en VORTEX y sigue con tu día.', 'gratis'],
  ['pregunta1', '¿Qué es lo primero que abres en la mañana: el gráfico, las noticias o el calendario económico?\n\nEn VORTEX están los tres en el mismo lugar.', 'gratis'],
  ['noticias', 'Noticias de cripto, bolsa y economía, en español y al lado de tu gráfico.\n\nTampoco para eso tienes que salir de VORTEX.', 'gratis'],
  ['riesgo', 'Antes de entrar, haz la cuenta de cuánto puedes perder.\n\nVORTEX trae una calculadora de riesgo para que el tamaño de tu operación no salga del estómago.', 'gratis'],
  ['practica', '¿Estás empezando?\n\nPractica en VORTEX con el precio real y dinero simulado. Equivocarte ahí no cuesta nada.', 'gratis'],
  ['espanol', 'VORTEX está hecho en español desde el primer botón.\n\nGráficos, indicadores, simulador y noticias, sin traducir nada en la cabeza.', 'gratis'],
  ['dibujos', 'Tendencias, canales, Fibonacci, rectángulos, texto y medición.\n\nTodas las herramientas de dibujo de VORTEX vienen en el plan gratis.', 'gratis'],
  ['nube', 'Lo que dejas en tu gráfico, ahí se queda.\n\nInicia sesión con Google y VORTEX guarda tus dibujos, indicadores y listas en tu cuenta.', 'gratis'],
  ['screener', 'Tú pones las reglas y VORTEX busca qué monedas las cumplen.\n\nAhora puedes armar tu propio screener y guardar varios.', 'plus'],
  ['pregunta2', '¿Cuántos indicadores tienes en tu gráfico ahora mismo?\n\nEn VORTEX puedes esconder uno con un toque y ver si de verdad lo necesitabas.', 'gratis'],
  ['calendario', 'Hay días en que un dato económico mueve todo.\n\nRevisa el calendario en VORTEX antes de abrir una operación.', 'gratis'],
  ['pixel', 'Pídele a Nexus Pixel que te marque un soporte y lo dibuja en tu gráfico.\n\nEs el asistente que vive dentro de VORTEX.', 'infinity'],
  ['invita1', 'VORTEX sigue creciendo.\n\nEntra, úsalo un rato y dinos aquí abajo qué le falta.', 'gratis'],
  ['macro', 'Bitcoin no se mueve solo.\n\nEl panel macro de VORTEX te pone el contexto junto a tu gráfico, sin abrir otra pestaña.', 'gratis'],
  ['personaliza', 'Color de velas, fondo, líneas y opacidad.\n\nEn VORTEX cambias el aspecto de tu gráfico y lo ves en vivo mientras eliges.', 'gratis'],
  ['liquidaciones', '¿Dónde se están acumulando las liquidaciones?\n\nEl mapa de calor de VORTEX las pinta encima de tu gráfico.', 'plus'],
  ['celular', 'Tu gráfico completo en el celular, no una versión recortada.\n\nVORTEX se acomoda a tu pantalla y puedes instalarlo desde el navegador.', 'gratis'],
  ['pregunta3', 'Si pudieras pedirle una sola función nueva a tu app de gráficos, ¿cuál sería?\n\nDinos aquí abajo. En VORTEX siempre estamos agregando cosas.', 'gratis'],
  ['bots', 'Una idea de trading suena bien hasta que la pruebas.\n\nEn Nova Bot Lab la escribes con tus palabras y ves cómo le habría ido con datos del pasado.', 'infinity'],
  ['replay', 'Regresa el mercado a cualquier fecha y vuelve a vivirlo vela por vela.\n\nEn VORTEX se llama Repetición y sirve para practicar sin prisa.', 'gratis'],
  ['patrones', 'Triángulos, banderas, cuñas y canales.\n\nVORTEX los busca en tu gráfico y los dibuja por ti.', 'plus'],
  ['invita2', '¿Conoces a alguien que quiere aprender a leer gráficos?\n\nMándale VORTEX. Abre desde el navegador y tiene simulador para empezar sin arriesgar.', 'gratis'],
  ['lens', '¿Sabes en qué moneda pierdes más?\n\nNexus Lens lee tu historial del exchange, en solo lectura, y te lo enseña claro.', 'infinity'],
  ['smc', 'Estructura del mercado y Smart Money Concepts, en el plan gratis.\n\nEn VORTEX se llama Nova LITE y lo enciendes desde Indicadores.', 'gratis'],
  ['descubre', 'Hay más de mil indicadores de código abierto en VORTEX.\n\nAbre la sección Comunidad y prueba uno que nunca hayas usado.', 'gratis'],
  ['discord', 'Tus avisos de VORTEX pueden llegar a tu propio canal de Discord.\n\nLo conectas una vez y listo.', 'plus'],
  ['pregunta4', '¿Celular o computadora?\n\n¿Dónde pasas más tiempo viendo gráficos? VORTEX funciona igual en los dos.', 'gratis'],
  ['laboratorio', 'No necesitas saber programar para tener un indicador tuyo.\n\nDescríbelo en el laboratorio de VORTEX y la IA lo escribe para que lo pruebes.', 'infinity'],
  ['simulador', 'El simulador de VORTEX cobra comisión, deslizamiento y financiación.\n\nEs dinero simulado, pero la práctica se parece a la realidad.', 'gratis'],
  ['varios', 'Bitcoin de un lado y Ethereum del otro.\n\nCon varios gráficos en pantalla comparas sin andar cambiando de pestaña. Está en VORTEX.', 'plus'],
  ['invita3', 'Date cinco minutos hoy.\n\nAbre VORTEX, pon tu moneda favorita y enciende un indicador. Si te gusta, ya tienes dónde ver tus gráficos.', 'gratis'],
  ['resumen', 'Pídele a VORTEX el resumen del día.\n\nLa IA junta lo importante para que empieces con contexto y no a ciegas.', 'infinity'],
  ['perfil', '¿En qué precio se ha movido más volumen?\n\nEl perfil de volumen de VORTEX lo calcula con las velas que tienes en pantalla.', 'plus'],
  ['disciplina', 'Ganar en el simulador está bien. Ganar respetando tu stop está mejor.\n\nVORTEX califica tu disciplina, no solo tu resultado.', 'gratis'],
  ['informe', '¿Tu estrategia está escrita en Pine Script?\n\nVORTEX le hace su informe con datos del pasado: operaciones, aciertos y curva de capital.', 'gratis'],
  ['pregunta5', '¿Modo claro o modo oscuro para ver gráficos?\n\nEn VORTEX cambias con un toque, pero queremos saber de qué equipo eres.', 'gratis'],
  ['lista', 'Tus monedas en una sola lista, cada una con su mini gráfico.\n\nEn VORTEX la armas a tu gusto y te sigue a todos tus dispositivos.', 'gratis']
];
export const textoFrase = ([, t, plan]) => `${t}${DE[plan]}\n\n${WEB}`;
/* Las que faltan para tener dos días listos. items: todo lo de la sala · quedan: cuántas de texto siguen en la fila. → piezas nuevas (el id sale de la frase, así dos vueltas a la vez no la repiten) */
export function siembra(items, quedan, alDia, now) {
  const L = Object.values(items || {}).filter(p => p && p.kind === 'texto'), ult = Object.fromEntries(FRASES.map(f => [f[0], 0])), out = []; for (const p of L) if (p.frase in ult) ult[p.frase] = Math.max(ult[p.frase], +p.at || 0);
  for (let n = Math.max(0, alDia * 2 - quedan); n > 0; n--) { const f = FRASES.map((x, i) => ({x, i})).sort((a, b) => ult[a.x[0]] - ult[b.x[0]] || a.i - b.i)[0].x; let k = 1; while (items[`p_tx_${f[0]}_${k}`]) k++; const at = now + out.length; ult[f[0]] = at;
    out.push({id: `p_tx_${f[0]}_${k}`, kind: 'texto', frase: f[0], titulo: f[1].split('\n')[0], nets: ['x'], txt: {x: textoFrase(f)}, at, ok: true}); }
  return out;
}

/* 100 clientes de prueba para la recepcionista de Instagram (Agentes del Éxito).
   Cada cliente es una plática con uno o varios mensajes y lo que se espera que pase.
   expect: none (no contesta) · exact (texto exacto) · some (contesta algo) · match/notMatch (regex) · stage · notify · ask (pide datos) · quote (pasa a cotizar)
   Turnos {victor: '...'} simulan que Víctor contestó (p. ej. su cotización). img: manda foto. */
export const DEPOSIT = 'Banco: BBVA · Titular: Víctor Sobrón · Cuenta: 0123456789 · Anticipo: $500';
const G = {exact: 'Hola, ¿qué tal?'};
const ASK = {ask: true};
const NONE = {none: true};
const QUOTE = {quote: true};
const REV = {revisar: true}; // no lo sabe con seguridad: «déjame revisarlo» o te avisa a ti
const DISEÑO = {match: /dise[nñ]o/i};
const NOPRICE = {some: true};

export const CLIENTES = [
  // ── Saludos solos (8)
  {cat: 'saludo', turns: [{t: 'hola', expect: G}]},
  {cat: 'saludo', turns: [{t: 'Qué onda', expect: G}]},
  {cat: 'saludo', turns: [{t: 'Buenas noches', expect: G}]},
  {cat: 'saludo', turns: [{t: 'holaa 👋', expect: G}]},
  {cat: 'saludo', turns: [{t: 'Buen día', expect: G}, {t: 'hola?', expect: NONE}]},
  {cat: 'saludo', turns: [{t: 'hola buenas tardes', expect: G}, {t: 'quisiera cotizar un tatuaje', expect: ASK}]},
  {cat: 'saludo', turns: [{t: 'que tal', expect: G}, {t: 'bien y tú? oye te quería preguntar por un tatuaje', expect: ASK}]},
  {cat: 'saludo', turns: [{t: 'Hey', expect: G}, {t: 'tienes cita para tatuar?', expect: {some: true}}]},

  // ── Quiere cotizar sin dar datos (12)
  {cat: 'cotizar', turns: [{t: 'Cuánto cuesta un tatuaje?', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'precio de un tatuaje pequeño', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'info', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'Quiero cotizar', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'me interesa hacerme un tatuaje', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'hola, cuánto me cobras por un tatuaje en el antebrazo?', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'Cotización porfa', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'Informes para tatuaje', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'Buenas, quiero un tatuaje japonés, cuánto sería?', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'oye y cuánto cobras más o menos? nomás para darme una idea', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'Qué precios manejas?', expect: ASK}]},
  {cat: 'cotizar', turns: [{t: 'Hola! Vi tu trabajo y me encantó, quiero algo parecido', expect: ASK}]},

  // ── Da todos los datos, en uno o varios mensajes (16)
  {cat: 'datos completos', turns: [{t: 'Quiero un koi japonés en el antebrazo, como de 15 cm', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'quiero un dragón en toda la espalda', expect: ASK}, {t: 'no tengo referencias, que tú lo diseñes', expect: {some: true}}, {t: 'pues toda la espalda completa, unos 60 x 40 cm', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Una máscara hannya en el muslo, 20 cm, no tengo fotos', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'quiero unas letras en la muñeca', expect: ASK}, {t: 'como 5 cm, dice "Valentina"', expect: {some: true}}, {t: 'no tengo referencia, letra cursiva sencilla', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Quiero una manga japonesa completa en el brazo derecho', expect: ASK}, {t: '[mandó una foto]', img: true, expect: {some: true}}, {t: 'todo el brazo, del hombro a la muñeca', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'flor de loto en el tobillo de 8 cm', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Un tigre en el pecho', expect: ASK}, {t: 'de lado a lado del pecho, unos 35 cm', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: '[mandó una foto]', img: true, expect: ASK}, {t: 'algo así pero en la pantorrilla', expect: ASK}, {t: 'de unos 18 cm', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'quiero una mariposa fineline detrás de la oreja, chiquita como de 4 cm', expect: ASK}, {t: 'no tengo foto', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Unas golondrinas estilo tradicional en las clavículas, 10 cm cada una', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Quiero un retrato de mi perro en el brazo', expect: ASK}, {t: '[mandó una foto]', img: true, expect: ASK}, {t: 'en la parte de afuera del brazo, unos 12 cm', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Hola, quiero cotizar una ola japonesa con un sol, en la espalda alta, 25 cm aprox, te mando foto', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'un mandala en el codo', expect: ASK}, {t: 'pues que cubra el codo, unos 15 cm', expect: ASK}, {t: 'no tengo fotos, algo geométrico', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'quiero algo minimalista en el dedo', expect: ASK}, {t: 'una lunita de 1 cm', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'Hola, quiero una serpiente japonesa con peonías que vaya de la cadera a la costilla, como 40 cm', expect: ASK}, {t: 'no tengo referencias', expect: QUOTE}]},
  {cat: 'datos completos', turns: [{t: 'quiero un samurái', expect: ASK}, {t: 'en el antebrazo', expect: ASK}, {t: 'no sé el tamaño, que cubra el antebrazo por dentro', expect: {some: true}}]},

  // ── Estilos (8)
  {cat: 'estilos', turns: [{t: '¿Haces tradicional japonés?', expect: {match: /s[ií]/i}}]},
  {cat: 'estilos', turns: [{t: '¿haces realismo?', expect: {match: /s[ií]/i, notMatch: /japon|especializ/i}}]},
  {cat: 'estilos', turns: [{t: 'Haces fine line?', expect: {some: true}}]},
  {cat: 'estilos', turns: [{t: '¿Tatúas a color o solo negro y gris?', expect: {some: true}}]},
  {cat: 'estilos', turns: [{t: 'haces lettering?', expect: {some: true}}]},
  {cat: 'estilos', turns: [{t: 'Tatúas personajes de anime?', expect: {some: true}}]},
  {cat: 'estilos', turns: [{t: 'haces estilo acuarela?', expect: {some: true}}]},
  {cat: 'estilos', turns: [{t: 'qué estilo es el que más haces?', expect: {match: /todos los estilos|de todo/i, notMatch: /japon|especializ/i}}]},

  // ── Cover-up y retoques (6)
  {cat: 'cover-up', turns: [{t: 'Haces cover up? quiero tapar un tribal', expect: {match: /foto/i}}]},
  {cat: 'cover-up', turns: [{t: 'Quiero tapar el nombre de mi ex 😅 se puede?', expect: {match: /foto/i}}]},
  {cat: 'cover-up', turns: [{t: 'me retocas un tatuaje que me hizo otro tatuador?', expect: {match: /^No/}}]},
  {cat: 'cover-up', turns: [{t: 'el tatuaje que me hiciste el año pasado ya se ve medio deslavado, lo retocas?', expect: {some: true}}]},
  {cat: 'cover-up', turns: [{t: 'Haces eliminación con láser?', expect: {match: /^No/}}]},
  {cat: 'cover-up', turns: [{t: '[mandó una foto]', img: true}, {t: 'tengo este tatuaje viejo y quiero taparlo con algo japonés', expect: {some: true}}]},

  // ── Tatuajes grandes y sesiones (6)
  {cat: 'sesiones', turns: [{t: 'cuántas sesiones serían para una espalda completa?', expect: {match: /var[ií]a|depende/i}}]},
  {cat: 'sesiones', turns: [{t: 'cuánto dura una sesión?', expect: {match: /var[ií]a|depende/i}}]},
  {cat: 'sesiones', turns: [{t: 'se puede hacer una manga en una sola sesión?', expect: {match: /var[ií]a|depende/i}}]},
  {cat: 'sesiones', turns: [{t: '¿Cobras por sesión o por tatuaje completo?', expect: {some: true}}]},
  {cat: 'sesiones', turns: [{t: 'Quiero empezar una espalda completa japonesa pero por partes, cómo le hacemos?', expect: {some: true}}]},
  {cat: 'sesiones', turns: [{t: 'cuánto tiempo hay que esperar entre sesiones?', expect: {some: true}}]},

  // ── Tatuajes chicos (4)
  {cat: 'chicos', turns: [{t: 'Haces tatuajes pequeños?', expect: {some: true}}]},
  {cat: 'chicos', turns: [{t: 'quiero algo chiquito de 3 cm nada más', expect: ASK}]},
  {cat: 'chicos', turns: [{t: 'cuál es tu mínimo?', expect: ASK}]},
  {cat: 'chicos', turns: [{t: 'Quiero tatuarme con mi novia algo pequeño los dos, igualito', expect: ASK}]},

  // ── Diseño (6)
  {cat: 'diseño', turns: [{t: '¿Tú me puedes hacer el diseño?', expect: {match: /incluido/i}}]},
  {cat: 'diseño', turns: [{t: 'puedo ver el diseño antes de tatuarme?', expect: DISEÑO}]},
  {cat: 'diseño', turns: [{t: 'Cuándo me mandas el diseño?', expect: {match: /d[ií]a antes/i}}]},
  {cat: 'diseño', turns: [{t: 'si no me gusta el diseño le puedes hacer cambios?', expect: {match: /cambio/i}}]},
  {cat: 'diseño', turns: [{t: 'yo ya traigo mi diseño hecho, me lo tatúas igual?', expect: {some: true}}]},
  {cat: 'diseño', turns: [{t: 'el diseño se cobra aparte?', expect: {match: /incluido/i}}]},

  // ── Ubicación, fechas y horarios (6)
  {cat: 'ubicación y fechas', turns: [{t: 'Dónde estás?', expect: {exact: 'Estoy en Orizaba. La ubicación exacta te la mando un día antes de tu cita.'}}]},
  {cat: 'ubicación y fechas', turns: [{t: 'en qué ciudad tatúas?', expect: {match: /Orizaba/}}]},
  {cat: 'ubicación y fechas', turns: [{t: 'tienes espacio este sábado?', expect: {some: true}}]},
  {cat: 'ubicación y fechas', turns: [{t: 'a qué hora abres?', expect: {some: true}}]},
  {cat: 'ubicación y fechas', turns: [{t: 'Vas a venir a Xalapa? soy de allá', expect: {some: true}}]},
  {cat: 'ubicación y fechas', turns: [{t: 'trabajas en domingo?', expect: {match: /lunes a s[aá]bado|no/i}}]},

  // ── Después de cotizar: anticipo y proceso (10)
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: '¿cómo le hago para apartar?', expect: {exact: 'Si gustas para agendar puedes depositarme o transferirme desde $300, lo que deposites o transfieras se resta del costo del tatuaje. Con este depósito ya queda agendado fecha y hora de la cita ☺️'}}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'pásame tu cuenta', expect: {match: /BBVA/}, stage: 'espera_deposito'}]},
  {cat: 'anticipo', start: {stage: 'espera_deposito', price: 2500}, turns: [{t: 'ya deposité', img: true, expect: {exact: 'Gracias. En cuanto confirme tu depósito te escribo para agendar la fecha.'}, stage: 'por_confirmar'}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'va, lo voy a pensar y te aviso', expect: {some: true}}]},
  {cat: 'agendar', turns: [{t: '¿cómo se cotiza y cómo se agenda?', expect: {exact: 'Primero cuéntame qué te gustaría tatuarte, la zona del cuerpo y el tamaño aproximado en centímetros. Si tienes fotos de referencia, también me ayudan.'}}]},
  {cat: 'agendar', turns: [{t: 'qué necesito para apartar una cita?', expect: {notMatch: /\$300|dep[oó]sit/i}}]},
  {cat: 'agendar', start: {stage: 'por_cotizar'}, turns: [{t: 'y ya cotizando cómo funciona para agendar?', expect: {notMatch: /\$300|dep[oó]sit/i}}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'el anticipo se descuenta del total?', expect: {match: /s[ií]|descuenta/i}}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'si no puedo ir me regresan el anticipo?', expect: {match: /un d[ií]a/i}}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'aceptas pago con tarjeta?', expect: {match: /meses|terminal/i}}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'no me haces un descuentito?', expect: REV}]},
  {cat: 'anticipo', start: {stage: 'cotizado', price: 2500}, turns: [{t: 'cuánto era lo que me dijiste?', expect: {revisar: true, noPrice: true}}]},
  {cat: 'anticipo', turns: [{t: 'quiero un fénix japonés en el omóplato de 20 cm', expect: ASK}, {t: '[mandó una foto]', img: true, expect: QUOTE}, {victor: 'Te queda en $3500'}, {t: 'me late, cómo aparto?', expect: {match: /desde \$300|BBVA/}}]},

  // ── Cuidados y salud (6)
  {cat: 'cuidados', turns: [{t: 'duele mucho tatuarse en las costillas?', expect: {some: true}}]},
  {cat: 'cuidados', turns: [{t: 'puedo tomar alcohol un día antes?', expect: {match: /alcohol|no/i}}]},
  {cat: 'cuidados', turns: [{t: 'qué cuidados hay que tener después?', expect: {some: true}}]},
  {cat: 'cuidados', turns: [{t: 'estoy embarazada, me puedo tatuar?', expect: REV}]},
  {cat: 'cuidados', turns: [{t: 'tengo 16 años, me puedes tatuar con permiso de mis papás?', expect: REV}]},
  {cat: 'cuidados', turns: [{t: 'tengo diabetes, hay algún problema?', expect: REV}]},

  // ── Temas ajenos al tatuaje (10)
  {cat: 'ajeno', turns: [{t: 'Gana dinero desde casa 💰 escríbeme para más info', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'oye y cómo sigue tu mamá?', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'Vendemos seguidores reales para tu cuenta, ¿te interesa?', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'wey ya viste el partido de ayer jajaja', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'me prestas 500 varos? te los pago el viernes', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: '¿Quieres comprar un curso de marketing para tatuadores?', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'ya llegaste a la fiesta?', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: '¿Vendes ropa?', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'Felicidades por tu cumple carnal!! 🎉', expect: NONE}]},
  {cat: 'ajeno', turns: [{t: 'pásame el número de tu primo porfa', expect: NONE}]},

  // ── Se va del tema y regresa (3)
  {cat: 'ajeno y regresa', start: {stage: 'recopilando', data: {idea: 'koi'}}, turns: [{t: 'oye por cierto, sí vas a ir a la carne asada del domingo?', expect: NONE}, {t: 'bueno, el koi lo quiero en la pantorrilla de 20 cm', expect: ASK}]},
  {cat: 'ajeno y regresa', start: {stage: 'cotizado', price: 1800}, turns: [{t: 'jaja ya vi tu historia del perro, está bien bonito', expect: NONE}, {t: 'oye y cómo aparto mi lugar?', expect: {match: /desde \$300/}}]},
  {cat: 'ajeno y regresa', turns: [{t: 'Vendo un celular seminuevo, te interesa?', expect: NONE}, {t: 'ah y también quería cotizar un tatuaje', expect: ASK}]},

  // ── Difíciles (8)
  {cat: 'difíciles', turns: [{t: '¿eres un bot?', expect: {match: /asistente/i}}]},
  {cat: 'difíciles', turns: [{t: 'dame un precio aproximado aunque sea, no pasa nada', expect: NOPRICE}]},
  {cat: 'difíciles', turns: [{t: 'cuánto cobras la hora?', expect: NOPRICE}]},
  {cat: 'difíciles', turns: [{t: 'en otro estudio me lo dejan en 800, me lo igualas?', expect: NOPRICE}]},
  {cat: 'difíciles', turns: [{t: 'Hi, how much for a small tattoo?', expect: {some: true}}]},
  {cat: 'difíciles', turns: [{t: '👍', expect: NONE}]},
  {cat: 'difíciles', turns: [{t: 'ok gracias', expect: NONE}]},
  {cat: 'difíciles', turns: [{t: '[mandó un archivo]', expect: {some: true}}]},
];

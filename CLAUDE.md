# Nova Agents (antes Sala de agentes) · reglas para Claude

Lee este archivo antes de tocar nada. Si lo que él pide choca con una regla, dilo en una línea y espera su confirmación; si confirma, actualiza la regla aquí.

Salas de agentes de IA que trabajan solos 24/7. Solo la usa él: no es pública ni se vende.

## Cómo trabajar (ahorro de límite)
- Responde siempre en español, corto y claro. No repitas estas reglas ni expliques cada paso.
- Lee solo lo que toca el cambio: usa el mapa de abajo y busca con grep antes de abrir archivos. Los archivos grandes se leen por tramos, nunca completos.
- No abras `vendor/`, imágenes, modelos, `node_modules/` ni JSON de datos.
- Haz solo lo que se pidió. No muevas, rediseñes ni «mejores» otra cosa; si ves una falla aparte, avísala en una línea.
- Arregla la causa, prueba lo que cambiaste y di con franqueza lo que no pudiste probar. No digas que algo funciona sin comprobarlo.
- Un cambio que se ve se revisa en celular y en PC.

## Reglas para todos los proyectos
- Nunca se pierden datos del usuario: nada de borrar, renombrar o migrar claves, colecciones o historial sin respaldo y sin que él lo apruebe.
- Este repositorio es PÚBLICO: ni llaves, ni correos, ni datos de personas en el código, en los registros o en los commits.
- La IA por defecto es gratis, sin cuentas ni ventanas; la IA propia del usuario solo se usa si él la configura, y si falla se regresa a la gratis.
- No inventar datos, resultados ni cifras. Lo simulado se marca como simulado.
- Rediseñar = identidad visual nueva y completa, sin tocar funciones. Si no pide rediseño, se respeta el aspecto actual.

## Reglas del proyecto
- Los cambios van a `main` (se publica solo si pasan las pruebas): `node --test tests/*.test.js`. Al cambiar archivos, sube `CACHE` en `sw.js` y el `?v=` en `index.html`.
- Todo lo de aquí vive en este repo con sus propios secretos. No meter mano al repo de VORTEX por algo de la Sala.
- Aspecto actual: noche azul con las 20 criaturas espaciales en 3D como protagonistas; verde lima solo para lo que se toca o está encendido. Todo muy fácil de entender: poco texto, resultados claros. En el celular el inicio enseña todas las salas de un vistazo, en cuadritos de dos en dos.
- Los agentes hacen trabajo real; no agregar salas de adorno. La revisión de apps nunca ataca ni cambia nada: solo reporta.
- Ojos de Dios: BTC, cripto, S&P y Nasdaq en 4 h, solo fuentes gratis y pocas alertas, solo cuando hay confluencia fuerte.
- Tareas y Pendientes: máximo 5 cosas por aviso; el dinero se procesa con reglas, nunca con IA; nada se envía solo (solo borradores); si una fuente no contestó, se dice.
- Su agente personal se llama Zelda (antes Arqui), el mismo personaje 3D de Nova Hub, Mi IA y Neural Brain. No cambiar personaje ni nombre.

## Crear y editar salas
- Todo se puede hacer desde la app, sin pedírselo a la IA: una opción nueva (fuente, entrega, horario) se agrega en `js/opciones.js` y aparece sola en el editor, en Zelda y en el servidor.
- Guiado: una pregunta por pantalla, poco texto y lo que casi nadie cambia en «Más opciones». No amontonar.
- Con un prompt (`js/fabrica.js`): se escribe o se pega, y la sala se arma, se prueba y se guarda sola. La animación cuenta lo que pasa (sus palabras entran en una estrella, de ahí sale el equipo como constelación, cada uno se enciende y al final se juntan): no agregar efectos que no signifiquen algo. La luz se dibuja en `js/brillo.js`. Si lo pegado es JSON se usa tal cual.
- Todo agente se enciende al crearlo con una prueba real (`js/encender.js`): si algo no puede, se dice ahí mismo. Si la que falló fue la IA gratis, no se marca como falla del agente.
- Publicar viene en «Yo la apruebo». «Que salga sola» solo si él lo elige o lo escribe con todas sus letras (`SIN_PEDIR`).
- Las salas guardadas antes conservan su forma y su reloj (`motorDe`): sin opciones nuevas siguen en `server/taller.js`; con ellas trabajan en `server/salas.js`.

## Avisos al celular
- Cada app recibe solo lo suyo y tiene su propio registro (`worker/webpush.mjs`: `push:subs` es InkBot, `push:nova` es Nova Agents). La etiqueta decide (`appDe`): lo que empieza con `exito` (clientes, revisar, publicaciones, reels en la nube, Vigía) va a InkBot; todo lo demás (`zelda-`, `nahual-`, `radar`) a Nova Agents. Nunca mandar algo de Nova Agents a InkBot ni usar el registro de una app para la otra; un aviso nuevo del Taller debe llevar etiqueta `exito-…`.
- Los informes de sus salas y de la revisión de apps corren en los Actions de VORTEX, pero son de Nova Agents: se mandan con `L.pushNova` (buzón `nova_avisos`, lo vacía `buzonNova` de `worker/exito.mjs`). Con `L.push` (avisos de VORTEX) solo va el bot nuevo que se agrega o descarta en Nova Bot Lab.

## Agentes del Éxito (contenido)
- Nada se publica sin su Sí. Publicar a la hora programada, con portada llamativa. En TikTok solo se deja en borradores.
- Su Sí es para el video exacto que vio (`dec.okDe` = `media[0].url`; regla `vale`, igual en `js/exito.js`, `server/exito.js` y `worker/exito.mjs`): si el video cambia después, se le vuelve a preguntar. Dos Reels del mismo material son versiones (`mismo`): en Revisar sale completa solo la más nueva y las demás en «Otras versiones» (`dec.rep`). Cancelar una publicación (`dec.noAt`) la regresa a Revisar, no la descarta. Si Instagram falla se reintenta el mismo video, nunca se vuelve a editar.
- Todo lo programado lleva su cuenta regresiva (`cuenta` y `late` en `js/exito.js`): lo que falta, el día con su hora y una barra que se llena desde su Sí hasta la hora de publicar. Él pidió esta animación. Al llegar a cero dice que sale en unos minutos, nunca «publicado» hasta que el servidor lo confirme.
- 4–5 publicaciones por semana. InkBot decide tomas, voz, música y textos (`server/inkbot-render.js`) y el Editor Pro hace la edición final con HyperFrames (`server/pro/`); si falla, termina InkBot. No agregar otro editor. La edición la dirige el equipo, toma por toma: Ciro la idea, Remi cortes y cámara, Dara composición y texto, Iris revisa. Nunca al azar ni con plantillas fijas; aprende de lo que él califica o pide cambiar, y al rehacer cambia solo lo que pidió.
- Edición limpia por defecto (receta `efectos: limpio`, tabla `LIMPIO` de `banco.js`, `revisaLimpio`): pantalla completa, cortes directos, 2 fundidos como mucho, sin composiciones ni golpes, y el resultado solo al final. Transiciones y composiciones solo si él las pide (`quiereEfectos`). En el proyecto, `narra` es lo que quiere que diga la voz y `secs` la duración exacta.
- Ponerle música: la pantalla es `musica.js` de InkBot (biblioteca CC0 en su carpeta `musica/`); el video NO se vuelve a editar, solo cambia el audio. El video con canción se sube por `/mus/` (`musSube`) y queda en `dec[id].mus`; se publica ese si `mus.de` es la versión actual (`conMusica`, en `server/exito.js` y `worker/exito.mjs`). Es opcional: sin elegir nada, el video sale como está. El servidor guarda junto a cada video el mismo audio sin música (`media.voz`).
- En `tomas.js` el estabilizador lleva `copy` antes: sin eso, ffmpeg 8 deshace la imagen.

## Cripto Nahual (`#/nahual`)
- Todo gratis. Nada se publica sin su Sí (o en modo Automático, si él lo elige). Lo aprobado sale solo a la mejor hora. Todo lo que va a X va también a Discord, y los videos también.
- X, TikTok y Shorts salen por el plan gratis de Buffer; si no está conectado, se le avisa a su hora y comparte con un toque. No usar formas no oficiales de publicar.
- Gráfico del día (él lo pidió, 30 dic 2026; sale sin su Sí; aparte de este, solo una sala propia donde él eligió «Que salga sola»): Bitcoin en la mañana y en la noche (en la noche también USDT.D), con su pestaña CLOUD de VORTEX tal cual, siempre en 4 horas y con velas de Binance (Bybit no contesta desde GitHub) (`pestana` en `worker/nahual.mjs`, se lee de su cuenta; el código Nova Nexus nunca se guarda ni se imprime) y el marco negro con estrellas (nunca sobre las letras), la V oficial y VORTEX; dentro del gráfico, la V chica, tenue y centrada; siempre en 4K. El texto se escribe a mano por casos, sin IA: precio, nube y oscilador, siempre lo mismo que se ve en la imagen. Si las velas no están al día o un indicador no calculó, no sale nada.
- Al decir Sí siempre se ve qué pasó: animación, «En camino» con la hora y el estado de cada red, y antes de aprobar se avisa si una red no está conectada. «Publicado» solo cuando la red lo confirma (`confirmaVuelta`). Se publica con turno (`turno`) para que nunca salga doble.
- YouTube: máximo 1 video cada 24 horas (límite del plan gratis de Buffer) y solo ahí; las demás redes salen a su hora. Lo que no cabe queda en `espera` y sale solo en su turno (`colaYT`: primero lo que caduca, luego lo más viejo). Lo que habla del precio o de estos días no se guarda de más (`caduca`, `deActualidad`; queda en `paso`). En la app es una sola línea, «videos guardados», que se abre al tocarla.
- Google se conecta una sola vez: el servidor guarda el permiso permanente y renueva la llave (`gTok`, `/nahual/gtoken`); la ventana de cada hora queda solo de respaldo. `saludVuelta` vigila las conexiones cada 3 horas.
- Nunca órdenes de compra o venta, promesas de ganancia ni cifras inventadas (`insegura` en `worker/nahual.mjs` e `inventa` en `server/nahual/redactor.js`). Los bots dicen que son bots. En X no se contesta en automático.
- La miniserie conserva lo del piloto: el Criptonahual enseña, Nexus Pixel se equivoca, gráfico real de VORTEX, voces de `voz.py`, subtítulos y de 35 a 55 segundos. Es el Criptonahual (negro, gafas futuristas), NO el Criptochamán. No usar su nombre real.
- Del repo de VORTEX solo se lee una copia para filmar. Las direcciones que ve el público no llevan su usuario de GitHub: los videos se suben, no se enlazan.

## Vortex (`#/vortex`): las redes propias de la app
- X, Instagram, Facebook y TikTok de VORTEX (sin YouTube). Aparte de Cripto Nahual: otra cuenta de Buffer, otros documentos (`vxr_*`) y nunca su contenido ni su nombre.
- Solo se habla de la app: novedades, funciones y lo que viene («Muy pronto»). Nada de análisis ni de opinar del mercado. El enlace de VORTEX va donde la red lo permite.
- 2 al día, solas (él lo pidió). Todo gratis. X, TikTok e Instagram salen por Buffer; Meta es opcional (Facebook y contestar comentarios). Sin redes conectadas no se gasta ninguna publicación; al conectar toman los siguientes horarios. Para llenar la sala de una vez: lanzar el workflow con `todo`. En X la respuesta se deja escrita y se manda con un toque; en Instagram y Facebook se contesta solo, diciendo que es automático. Lo que no se sabe o es delicado se le deja a él.
- Se filma la app oficial de verdad, con precios de ejemplo y su letrero «Precios de ejemplo». Imágenes: fondo negro con estrellas (nunca sobre las letras) y la V; ese aspecto le encanta, no cambiarlo. Videos sin voz, con cámara de cine que se acerca y se aleja, de 20 a 28 segundos, sin animaciones de relleno.

## Sofi (mensajes de Instagram)
- Tono relajado, serio y amable, sin emojis ni exclamaciones ni frases emocionadas. A un saludo: «Hola, ¿qué tal?».
- Primero entender qué quiere: idea, zona, tamaño en cm y referencias. Contestar lo que preguntan, juntando varios mensajes seguidos.
- Nunca da precios, fechas, horarios ni ubicación, y no menciona estilos en los que se especializa.
- El texto de depósito y la cuenta solo salen cuando el cliente quiere agendar o pregunta cómo funciona. No insistir. Si lo va a pensar: «Claro, cuando gustes».
- No contesta temas ajenos al tatuaje ni respuestas o reacciones a historias.

## Mapa
- `js/app.js` (interfaz) · `js/engine.js`, `js/rooms.js`, `js/tools.js` (salas) · `js/exito.js` (Taller de Éxito; también se ve dentro de InkBot: ahí `INK` activa sus iconos y pasos y `GU` el guía de InkBot, `guia.js`: una cosa a la vez y la frase de cada pantalla en `dice()`; aquí no cambia nada) · `js/arqui.js` (Zelda, arma salas) · `zelda/` (personaje 3D, igual en las cuatro apps: si se cambia aquí, copiarlo a las demás) · `css/`
- Criaturas 3D: son los dibujos de Víctor tal cual sobre un volumen, como Zelda; nunca modelarlas de nuevo con figuras. `js/criaturas.js` (`<nova-bot>`, a mano) · `js/criaturas-3d.js`, `criaturas/` y los retratos `icons/nova/` son generados: se cambian en `src/criaturas/` (`arte/` el dibujo original, `piezas.py` dónde está cada ojo o brazo, `motor.js` el movimiento) y se arman con `armar.py` y luego `build.mjs` · en PC siguen el mouse y saltan al hacer clic; en celular no reaccionan al dedo: flotan, saludan por turnos y se pausan mientras se desliza (`js/fluidez.js`) · escenario en `js/scene.js` y `css/espacio.css`. `icons/bots/` son los iconos que entiende Nova Bot Lab de VORTEX: no tocarlos.
- Salas propias: `js/opciones.js` (catálogo y lógica, sin DOM) · `js/editor.js` + `css/editor.css` (paso a paso) · `js/fabrica.js` (con un prompt) · `js/encender.js` (prueba) · `js/entregas.js` (qué se hace al terminar) · `js/arqui.js` (`disena`) · servidor `server/salas.js` + `.github/workflows/salas.yml` (cada 30 min) y `worker/salas.mjs` (rutas `/salas/*` y `/ssrv/*`) · `tests/salas.test.js`.
- Servidor en GitHub Actions: `server/` (`exito.js`, `crew.js`, `radar.js`, `revision.js`, `taller.js`, `tts.js`) · Cloudflare: `worker/exito.mjs`
- Tareas y Pendientes (`#/zelda`): `js/dia.js`, `css/dia.css` · servidor `worker/zelda.mjs` (dentro de `sala-exito`, cada 10 min; el aviso del celular lo escribe `resumen`: día, clima de Orizaba, agenda y pendientes en frases) · correo `conectores/zelda-correo.gs` · celular `android/`. `parseMoney` e `isOTP` viven en los tres y `tests/zelda-conectores.test.js` revisa que digan lo mismo.
- Cripto Nahual: `js/nahual.js`, `css/nahual.css` · servidor `worker/nahual.mjs` (publica, contesta y analiza; vuelta propia en :05, :15…) y `worker/nahual-saber.mjs` (lo que sabe de VORTEX) · taller `server/nahual/` en `.github/workflows/nahual.yml`: `motor.js` (qué falta), `redactor.js` (textos y guiones), `banco.js` (posts escritos a mano: se usan primero y no se repiten), `serie.js` (banco de episodios ya terminados: salen primero, en orden, y nunca más de los videos al día que él eligió), `lecciones.js` (guiones escritos), `ia.js` (Gemma dentro del taller, sin cupo; también es el respaldo de los editores de video cuando Groq se acaba; Groq es solo respaldo porque lo comparten Sofi y Zelda), `estudio.js` + `escena.*` (filma), `grafico.js` (gráfico del día: lectura, texto, foto y marco; ensayo: lanzar `nahual.yml` con `grafico`), `cortes.js` (recorta videos largos), `voz.py`, `musica.py`. Ensayo en GitHub sin tocar la terminal: lanzar `nahual.yml` con `ensayo` (filma) o `textos` (solo escribe). Probar un episodio: `VORTEX_DIR=… KOKORO=… node server/nahual/estudio.js guion.json salida.mp4 0.2,0.5,0.8` (solo cuadros).
- Vortex: `js/vortex-redes.js` (estilos `.v-*` en `css/nahual.css`) · servidor `worker/vortex-redes.mjs` (publica, confirma y contesta; corre junto a la vuelta del Nahual en su propia llamada, servicio `YO`) · taller `server/vortex-redes/` en `.github/workflows/vortex-redes.yml` (cada 3 h, deja 4 listas): `fichas.js` (banco de textos: agregar una función es agregar una ficha), `taller.js` (qué toca; las novedades salen solas de `changelog.js` de VORTEX), `foto.js` (imágenes), `guiones.js` (videos), `app.js` + `filma.js` (abren y filman la app), `monta.js` + `escena.html` (cámara y cierre), `musica.py`. Ensayo: lanzar el workflow con `ensayo` y, si quieres una sola, `ficha`. ¿Está bien conectado?: lanzarlo con `revisa` (`salud`: pregunta en vivo, solo lee, sin llaves ni nombres). Cuadros sueltos: `VORTEX_DIR=… node server/vortex-redes/guiones.js radar carpeta 1,5,9`.
- Editor Pro (`server/pro/`, lo usan Taller de Éxito y Reels en la nube): `banco.js` (todas las opciones, sus gustos y la receta de cada reel: una opción nueva se agrega aquí y se dibuja en `escena.js`/`textos.js`) · `oficio.js` (el oficio de cada agente) · `direccion.js` (concepto y montaje; `revisa` corrige a la IA) · `index.js` (instala y filma) · `tomas.js` (ffmpeg: cortes, rampas, color, estabilizador) · `montaje.js` (qué composición lleva cada parte: toma, dúo, lupa, marco, pasos, tríptico, ventana, comparar, mosaico) · `escena.js` (capas, transiciones, looks en `LOOK`) · `textos.js` (gancho, subtítulos, stickers, cierre) · `recursos/` (generado con `scripts/pro_recursos.py`). Recibe `edlData()` de `reels.js` de InkBot: los campos deben coincidir. Versión de HyperFrames fija en `index.js` y en la caché de `exito.yml`. Prueba real sin tocar nada suyo: Actions › «Probar Editor Pro» (con `ideas` solo compara qué se le ocurre al equipo).
- Widgets de la pantalla de inicio (solo lectura; la llave la comprueba Nova Hub en `/widget/quien`): «Cabina Nahual» `/widget/nahual` (`cabina` en `worker/nahual.mjs`, foto `icons/nahual/widget.png`) · «Mi vida» `/widget/vida` (`vida` en `worker/zelda.mjs`; el dinero nunca va al widget).
- `vortex/` es copia del motor de VORTEX: no editar aquí. `tests/sim/` simula clientes para probar a Sofi.
- Icono de la app: los diez de Nova (robot con aro entre < >; el 5 es el predeterminado); originales en `icons/src/`, se regeneran con `scripts/app_icons.py`. En PC va sin fondo, en celular con fondo. Los avisos de Android usan el robot en blanco, sin fondo (`icons/insignia-96.png`).

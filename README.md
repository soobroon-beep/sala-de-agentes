# Sala de agentes · Nova Nexus

App (PWA) con **salas de agentes de IA** que hablan entre ellos, usan datos reales y te entregan el trabajo terminado.
Publicada en https://soobroon-beep.github.io/sala-de-agentes/ (se instala en el celular como app).

## Salas incluidas
- **Taller de bots** — Nova (analista de mercado) → Orion (estratega) → Vega (backtester) → Atlas (riesgo) → Sirius (juez).
  Vega corre el **mismo motor de Nova Bot Lab** con velas reales; Atlas y Sirius aplican tus límites (riesgo por operación, apalancamiento, caída máxima).
  Si alguno pide cambios, el trabajo regresa a Orion (máx. 3 rondas). Si todos aprueban, el bot llega como **propuesta a Nova Bot Lab** (Agregar / Descartar).
- **Mesa de análisis** — Lyra (técnica) → Draco (abogado del diablo) → Polaris (jefe) → informe con escenarios.
- **Crear una sala con un prompt** (`js/fabrica.js`): escribes tu idea o pegas el texto que te dio otra IA. Zelda la diseña, crea a los agentes uno por uno, prueba cada uno con datos reales y guarda la sala.
- **Zelda** — el mismo trabajo desde su chat, y ahí mismo cambia la sala que estás editando.
- **Salas propias** (`js/editor.js`): una pregunta por pantalla. Cada agente: qué hace, de dónde lee (hasta 4 fuentes), cómo escribe, a quién revisa y una prueba. Al terminar: aviso al celular, publicar en X y Discord (con tu gráfico de VORTEX si quieres), video de Cripto Nahual, pendientes, Nova Hub, Drive u otra sala. Horario por horas y días o por intervalo. Se guardan en tu cuenta, con versiones.
- **Encender** (`js/encender.js`): cada agente se prueba al crearlo; si algo no puede, lo dice en ese momento.

## Funciona sola, 24/7 (aunque no abras la app)
Corre en GitHub Actions desde el repo de VORTEX (ahí están los secretos: cuenta de servicio de Firebase y Groq), usando el código de esta carpeta `server/`:
- **Taller automático** (`server/taller.js`, cada 3 h, flujo «Sala · Taller automático» de VORTEX): el mismo equipo del Taller diseña y prueba bots rotando estilos, temporalidades y monedas, aprende de lo que falló antes y, si un bot pasa todos los filtros, llega a Nova Bot Lab como propuesta + aviso al celular. Si ya hay 3 propuestas automáticas sin revisar, espera. Se pausa o se cambian las sesiones por turno desde la app (inicio).
- **Salas propias con «Funciona sola»**: en el asistente (paso «Listo») se enciende, con una tarea fija y cada cuántas horas.
- **Revisión de apps** (`server/revision.js`, cada 2 h, flujo «Sala · Revisión de apps» de VORTEX): un inspector por app (VORTEX, Nova HUB, Neural Brain, INKBOT PRO, Sala, Moldes Gaby's) abre la app con Chromium en PC y celular, aprieta los botones seguros, junta errores y revisa sus tareas de GitHub; Centinela vigila Motor, velas, servidores, bots (¿se apagó o se atoró alguno?), Claudio/Felipe y el uso; Cerbero busca huecos de seguridad sin atacar (claves en el código, base de datos o archivos abiertos sin sesión, .git/.env publicados, servidores que aceptan cualquier página); Quasar repite cada falla para descartar falsas alarmas; Andrómeda escribe el informe. Pestaña «Revisión» de la app: dashboard con semáforo por app, «Qué arreglar» agrupado por app y, para cada falla y cada app, un **prompt listo** para pedirle a tu IA que la arregle.
- Documentos: `sala_auto` (sesiones automáticas y estado) y `sala_revision` (estado por app, fallas nuevas/siguen/resueltas, informes).

## Revisión y Memoria por sala
- Sin entrar a una sala, **Revisión** muestra todo (apps + salas) y **Memoria** todas las salas (más la memoria compartida con tus IAs).
- Dentro de una sala, ambas muestran solo lo de esa sala. Cada falla trae su prompt y abajo hay un solo «Prompt para arreglar todo» (resumen corto).
- La memoria de cada sala (`roomMem` en el documento `sala`) la leen sus agentes en cada sesión, también en las automáticas del servidor.

## Herramientas reales, cadenas, consumo y versiones
- Herramientas de cada agente (paso «Equipo»): mercado, tus bots, **internet** (noticias de Google/Bing + Wikipedia), **notas y proyectos** y **agenda** de Nova Hub, y **GitHub** (tus repos y tareas que fallan). Nova Hub se conecta una vez en Memoria › Conexiones (`js/conexiones.js`, copia en `sala_ctx` para que también la lea el servidor).
- **Cadenas**: en «Listo», «¿a quién le pasa su resultado?». Al terminar, la otra sala empieza sola con ese resultado (también en el servidor, máx. 3 saltos).
- **Consumo** (pestaña): consultas de IA, tokens aprox., errores y modelos por día y por sala (`E.meter` anota cada consulta en la sesión).
- **Versiones**: al guardar cambios se guarda la versión anterior (últimas 6) con sus resultados; botón «Versiones» en el editor para volver a una.

## Cómo funciona
- `js/engine.js` — orquestador: cada agente recibe la conversación del equipo y le habla al siguiente; los jueces terminan con `VEREDICTO: APROBADO | CAMBIOS`.
  Reglas fijas en código (pierde dinero, < 30 operaciones, se pasa del riesgo o de la caída máxima) regresan el trabajo aunque la IA apruebe.
- `js/tools.js` — herramientas reales: velas (Binance → velas de VORTEX en Firestore), backtest con `botlab-engine.js`, lectura de tus bots, propuesta.
- `js/ai.js` — carga EN VIVO `llm.js`, `botlab-engine.js` y `nova-nexus.js` de vortex-nexus.pages.dev (respaldo en `vortex/`).
  IA: «Tu IA» de tu cuenta → IA gratis de tu servidor VORTEX (Groq / Cloudflare) → servicio gratis.
- `js/scene.js` — animación: constelación de agentes, paquetes de luz entre ellos, órbita al pensar o usar herramientas.
- `js/rooms.js` — definición de salas (agregar una sala incluida = agregar un objeto aquí).

## Cuenta
Misma cuenta de Google que VORTEX (Firebase `criptochart-bd774`). Documentos `users/<uid>/data/sala` (salas e historial) y `sala_props` (propuestas).
Sin sesión funciona con la IA gratis y guarda en el dispositivo; enviar a Nova Bot Lab pide iniciar sesión.

## Pruebas
`node --test tests/`

## Ojos de Dios · radar de mercado (cripto + bolsa)
Sala `#/radar` (`js/radar.js`) y servidor `server/radar.js`, cada 30 min (flujo «Ojos de Dios», `radar.yml`). Fuentes gratis:
- **Orión** — estructura 4 h de BTC, ETH (Binance), S&P 500 y Nasdaq (Yahoo): nube EMA 100, rupturas de máximos/mínimos, money flow y volumen.
- **Leviatán** — ballenas y flujos: compras/ventas agresivas en spot, prima de Coinbase (EE. UU.), open interest vs precio, funding y long/short (OKX, respaldo Hyperliquid), liquidaciones y stablecoins (DefiLlama).
- **Pulso** — miedo y codicia, VIX, dólar (DXY) y bono a 10 años. **Heraldo** / **Atlas** — noticias cripto y globales leídas por la IA (Groq). **Cronos** — calendario de alto impacto (Forex Factory).
- **Oráculo** — suma ponderada; avisa al celular solo si coinciden ≥4 agentes (incluye estructura o ballenas), va contra la tendencia de 4 h y se confirma 2 revisiones seguidas, con descanso de 24 h. Mide si cada aviso acertó a 24 y 72 h. Sensibilidad y pausa desde la app (documento `radar`); estado en `radar_srv` (lo guarda el Worker, `/srv/radar`).

## Agentes del Éxito (Instagram y TikTok)
Sala propia (`#/exito`, `js/exito.js`) para tus redes de tatuador. Tú subes fotos y videos (van a tu Google Drive, carpeta «Agentes del Éxito (Sala)») y das Sí / No; el resto corre solo:
- **Contenido (cada hora, `server/exito.js`)**: Kai planea (gancho, textos, caption, hashtags, día: 3 Reels + 2 publicaciones por semana), Dara (directora de arte) elige el look de la edición —viral, cinematográfico, japonés con tinta, oscuro, minimal o neón— y entiende los cambios de look que pidas en la caja de cambios (Beto elige la música que va con ese look), Rex edita los Reels con el **motor de Reels de INKBOT** en un Chrome invisible (ffmpeg de respaldo), Luna te avisa para revisar (Sí / No / caja de cambios), Max publica en Instagram (Reels fuera de la cuadrícula por defecto) y deja el video para TikTok, Vera audita los números cada semana y Tito busca tendencias.
- **Voz natural (`server/tts.js`):** ElevenLabs (secretos `ELEVEN_KEY` + `ELEVEN_VOICE` = tu voz clonada) → Gemini TTS con dirección de actor (`GEMINI_KEY`, gratis ~10 al día) → Edge (Jorge). Los tiempos de cada palabra para los subtítulos se miden con Whisper de Groq. Kai escribe la voz «como se habla» y dice el tono.
- **Iris · crítica que VE el reel (`crew.iris`):** mira el cuadro 0, los segundos 0.6, 1.5 y 3 y el resultado con Llama 4 (Groq, gratis); califica primer segundo, limpieza, coherencia y resultado. Si saca menos de 7 (o el primer segundo menos de 6), Rex lo rehace una vez con sus arreglos (otra apertura, menos efectos, subtítulos…) y se queda la mejor versión.
- **Recepcionista (24/7, Worker `sala-exito`, `worker/exito.mjs`)**: Sofi contesta los mensajes de Instagram, junta idea, zona, tamaño y referencias y dice «en un momento te cotizo». Nunca da precios, fechas, horarios ni ubicación («soy de Orizaba, la ubicación te la paso al confirmar tu cita»). Da tus datos de depósito solo si el cliente ya tiene tu cotización y los pide; cuando tú confirmas el depósito y la fecha y el cliente acepta, guarda la cita en «🔥Tatuajes🔥» con el depósito y lo que resta.
- Los flujos viven en el repo Vortex-By-Nova-Nexus solo porque ahí están las llaves guardadas (`sala-exito.yml`, `sala-exito-worker.yml`); no tocan la app de VORTEX.
- Pruebas: `node --test tests/exito.test.js`.

## Tareas y Pendientes (agente personal)
Sala `#/zelda`. Cada 10 min, dentro del Worker `sala-exito` (`worker/zelda.mjs`): Juan (mensajes), Pedro (agenda), Ernesto (proyectos), Sofía (dinero) y Nico (apps) buscan pendientes; Bere quita repetidos y vencidos y dice qué fuente no contestó; Zelda escribe a las horas elegidas y avisa al momento de lo urgente.
- Todo pasa por `/personal/*` con tu sesión. El correo y el celular usan una llave propia que solo sirve para mandar datos.
- Correo y calendarios: `conectores/zelda-correo.gs` (Google Apps Script, en tu cuenta). Celular: `android/` (app «Zelda Móvil», se compila en `zelda-movil.yml`).
- Documentos: `personal_cfg`, `personal_in`, `personal_act`, `personal_srv`.

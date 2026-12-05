# Hitos de 31mus

> Claude Code trabaja **un hito cada vez** (ver protocolo en `CLAUDE.md` §14).
> Estados: ⬜ pendiente · 🟡 en curso · ✅ cerrado (aprobado por Antonio).
> Cada hito tiene una **Definición de Hecho (DoD)**: si no se cumple entera, el hito no se cierra.

---

## Decisiones de producto

D1–D9 confirmadas el 19 y el 20/11/2026; D10–D16, el 23/11/2026; D17–D22, el 24/11/2026; D23–D27, el 30/11/2026; D28–D29, el 1/12/2026. Criterio para las reglas: **reglamentos
oficiales** (FEM y La Federación; Las40 como referencia online), no costumbres de mesa.

| # | Decisión | Resuelto |
|---|---|---|
| D1 | Tiempo agotado en el mus o en el descarte | "Corto" / descartar 1 carta (cuál, en D15) |
| D2 | "No quiero" en pares o juego | La pareja que envidó cobra la negada o el deje **y** sus jugadas en el recuento |
| D3 | Mínimo de un reenvido | 1 tanto |
| D4 | Mus corrido | No: mus normal desde la primera mano |
| D5 | Ranking | Modelo PokerArena: **solo la cola clasificatoria 2 vs 2 mueve el ELO**; las salas son casuales. ELO individual, inicial 1200, K=32 (K=40 en las 20 primeras), sobre la media de la pareja rival. Temporadas mensuales con clasificación e insignias (20/11/2026) |
| D6 | Invitados | Pueden jugar salas casuales (públicas, privadas y contra bots). **No** pueden entrar en la clasificatoria |
| D7 | Reconexión | El jugador puede recuperar su asiento durante toda la partida; mientras tanto juega un bot |
| D8 | Estética | Interfaz **oscura** al estilo de usabilidad de Chess.com / Gambit, con identidad propia. Fuente de verdad: archivo de Figma de 31mus (20/11/2026); desde el 30/11/2026, Penpot (D23) |
| D9 | Bots | Bots **con personaje** (nombre, avatar y estilo), todos de dificultad media (20/11/2026) |
| D10 | Rebarajado de descartes | Se reparte lo que quede del mazo y después se barajan **todos** los descartes, también los de esa ronda. Durante la decisión de mus, si el mazo tiene **menos de 16 cartas**, se avisa a toda la mesa ("puede que se barajen los descartes"); el aviso desaparece al rebarajar o al cortar |
| D11 | Fase de mus | Secuencial: mano → 2.º → 3.º → postre; cada uno dice "mus" o "corto" y **cualquiera puede cortar** (FEM V.4). Tras cortar, la grande empieza **siempre por la mano**. Atajo de UI "Corto y envido" solo para la mano |
| D12 | Respuesta a un envite (FEM VI.2–4) | Responde el siguiente rival y **su compañero habla siempre después**, salvo que el primero haya subido u ordagado; puede querer, subir u ordagar aunque el primero haya querido. Prioridad: subida u órdago > quiero > no quiero. El compañero de quien envidó no puede subir hasta que suban los rivales. Tiempo agotado del segundo rival = se mantiene la respuesta de su compañero |
| D13 | Envite rechazado | En grande, chica y punto **solo se cobra lo rechazado** (en pares y juego, D2). Nombres: **negada** = el tanto por rechazar la primera apuesta del lance; **deje** = lo cobrado al rechazar una subida |
| D14 | Apuesta máxima | **40 tantos** en total por lance; para más, órdago |
| D15 | Descarte por tiempo agotado | La primera carta que **no forme pareja** en el orden 4, 5, 6, 7, S, C, A, R; si todas forman jugada, la primera en ese mismo orden |
| D16 | Fin de mano | **Los cuatro enseñan todas sus cartas** (LaFed art. 69), también con órdago aceptado. Grande y chica en paso: 1 tanto al ganador en el recuento |
| D17 | Espectadores al final de la mano | Ven las cartas que enseñan los cuatro (D16), igual que los jugadores. Antes del fin de mano, ninguna carta (24/11/2026) |
| D18 | Persistencia del log de manos | `game` escribe directamente en PostgreSQL mediante un paquete de BD compartido con `api` (`packages/db`, H6); cambia las reglas de dependencias de CLAUDE.md §4. En H3, memoria y ficheros (ADR-0004) |
| D19 | Pausa entre manos | La siguiente mano empieza sola a los 8 s, sin botón «listo». Desde H4.1 la pausa depende del recuento (D29) |
| D20 | Sala sin humanos conectados | La partida se pausa; si nadie vuelve en 10 min, se cierra y se guarda como abandonada. Con al menos un humano, los bots juegan por los ausentes (D7) |
| D21 | Chat, reacciones y salas privadas | Reacciones 👏 😂 😮 😡 🔥 👍 👎 🤔; chat 5 mensajes / 10 s; reacciones 3 / 5 s; código de 6 caracteres sin 0/O/1/I/L; 5 intentos fallidos por minuto |
| D22 | Personajes sorteados | Los bots que no se eligen se sortean solo entre los 4 personajes con nombre. El neutro («Bot») se puede elegir, pero no sale por sorteo: es el que sustituye a quien se va (D7) |
| D23 | Herramienta de diseño | **Penpot** sustituye a Figma como fuente de verdad visual (ADR-0005). Figma queda congelado hasta rehacer sus pantallas en Penpot. Claude puede escribir en el archivo de Penpot cuando Antonio lo pide; Antonio aprueba cada pantalla (30/11/2026) |
| D24 | Cartas en H4 | Se usan las **cartas propias diseñadas en Penpot** (índice y pinta en SVG), no una baraja de terceros: no hay licencia que cumplir. La baraja definitiva y el reverso con la marca llegan en E4 (30/11/2026) |
| D25 | Indicador de turno | **Borde oro en la placa y reloj numérico** con la cuenta atrás (`deadline` del servidor), como en Penpot. Sustituye al «anillo de cuenta atrás» alrededor del avatar (30/11/2026) |
| D26 | Sonidos de H4 | Un pack **CC0** (p. ej. los sonidos de casino de Kenney). Antes de descargarlo se pide permiso a Antonio y se verifica la licencia, que queda en `assets/sounds/LICENSE.md` (30/11/2026) |
| D27 | Navegación en H4 | Solo funciona **Jugar → Contra bots** (modo solo). Las demás entradas de la navegación se ven, pero desactivadas hasta su hito (30/11/2026) |
| D28 | Recuento al final de la mano | **Paso a paso y en orden**: grande → chica → pares → juego o punto, saltando los que no se juegan. En cada paso se resaltan las cartas ganadoras, una frase explica el resultado y el marcador suma en ese momento. Quién gana y cuánto lo dice el servidor; la web no lo calcula. Para en el lance que cierra el juego (1/12/2026) |
| D29 | Pausa entre manos con recuento | Sustituye los 8 s fijos de D19: unos **3 s + 2 s por lance que se cuenta**, con un máximo de unos 11 s. «Ver todo» salta la secuencia solo en la pantalla de quien lo pulsa, sin adelantar la mano (1/12/2026) |

---

## FASE 1 — Jugable y robusto

### ✅ H0 · Cimientos del repositorio
Monorepo pnpm + Turborepo, paquetes vacíos con su configuración, TS strict, ESLint, Prettier, Husky,
lint-staged, commitlint, gitleaks, Vitest base y `docker-compose.yml` (Postgres + Redis).
También: `.gitignore`, `.env.example`, `LICENSE` (todos los derechos reservados), README,
`docs/ARQUITECTURA.md`, ADR-0001 (stack), CI en GitHub Actions y Dependabot.

**DoD**
- `pnpm install && pnpm dev` levanta Postgres y Redis y las apps arrancan con un "hola".
- `pnpm lint`, `pnpm typecheck` y `pnpm test` pasan en local y en CI.
- gitleaks bloquea un secreto de prueba (probarlo y revertirlo).
- Las reglas de dependencias entre paquetes se validan automáticamente.

**Notas de cierre (23/11/2026, aprobado por Antonio)**
- DoD verificada: `pnpm dev` levanta PostgreSQL 18 + Redis 8 y web/api/game responden; lint, typecheck,
  test, build y `pnpm audit` en verde en local y en CI (PR #1); gitleaks bloqueó un token de prueba;
  dependency-cruiser y ESLint rechazaron imports prohibidos y `Math.random` en el motor.
- Decisiones en `docs/adr/ADR-0001-stack.md`. `api` y `game` son `node:http` hasta H6/H3.
- `/code-review` del PR: 10 hallazgos; 9 corregidos (caché de turbo, entorno de web con Zod,
  rutas y HEAD en los servidores, cooldown de Dependabot…). El restante queda como deuda (abajo).

**Deuda técnica detectada**
- TypeScript 7 (nativo) pendiente de que lo soporten typescript-eslint y dependency-cruiser.
- Logs estructurados con pino (§5): se introducen con NestJS (H6) y Colyseus (H3).
- PostgreSQL 19: subir cuando Prisma lo soporte (H6).
- Redis de desarrollo sin contraseña (solo en 127.0.0.1); producción con contraseña en H10.
- `tsx watch` reinicia api/game una vez al arrancar `pnpm dev` (los paquetes recompilan). Inofensivo.
- `apps/api/src/server.ts` y `apps/game/src/server.ts` están duplicados. Se acepta porque son
  provisionales: desaparecen con NestJS (H6) y Colyseus (H3).
- Comprobar que Dependabot procesa bien el lockfile de pnpm 12 en su primera ejecución.
- Proteger la rama `main` en GitHub (PR obligatorio + checks de CI).
- Skills de la §15 no instaladas en esta sesión: `engineering:*` y `design-skills:*`. El ADR-0001 se
  redactó sin `engineering:architecture`.

### ✅ H1 · Motor de reglas (`packages/engine`)
Cartas, baraja, RNG inyectable, reparto, mus y descartes, rebarajado de descartes, evaluadores
(grande, chica, pares, juego, punto), declaraciones, máquina de estados de lances, envites
(envido, envido N, reenvido, quiero, no quiero, órdago, negada y deje), recuento ordenado con corte a 40,
juegos al mejor de 3, rotación de la mano, `getLegalActions`, `getView` (filtrado),
`getTimeoutAction` y log de eventos.

**DoD**
- Implementa todo `REGLAS_MUS.md`, según las decisiones D1–D4 y D10–D16.
- Cobertura ≥ 95 % y tests de propiedades de los invariantes (`CLAUDE.md` §9).
- 1.000 partidas completas con jugadores aleatorios terminan sin errores.
- Una tabla de casos de evaluación (≥ 60 manos) revisada por Antonio.

**Notas de cierre (24/11/2026, aprobado por Antonio)**
- DoD verificada: implementa REGLAS_MUS con D1–D4 y D10–D17; 182 tests con cobertura del 100 %;
  tests de propiedades (40 cartas sin duplicados, tantos que no bajan, turnos, legalidad de la acción
  por tiempo, fugas de información para jugadores y espectadores, inmutabilidad, ida y vuelta por JSON)
  y 1.000 partidas aleatorias completas; tabla de 62 casos revisada por Antonio (24/11/2026).
- Diseño en `docs/adr/ADR-0002-motor-de-reglas.md`; API en `docs/ARQUITECTURA.md` §7. D17 decidida al
  cerrar: los espectadores ven las cartas enseñadas al final de la mano.
- Decisiones menores dentro del ADR: los tantos se topan en 40 al cerrar el juego (también en el evento
  `pointsScored`); `createMatch` devuelve solo el estado, sin eventos del primer reparto;
  `MatchConfig.firstMano` es opcional (si falta, se sortea).
- `/code-review` del PR (#2): ningún hallazgo de peso. Se corrigieron tres detalles menores: tantos sin
  topar en el evento, una pareja pasada como asiento a `jugadaPoints` y un comentario desfasado.

**Deuda técnica detectada**
- El `Rng` de producción (`crypto.randomInt`) se implementa en `apps/game` (H3); el motor solo trae
  el de semilla para tests.
- Los eventos del motor no llevan marca de tiempo ni actor de sistema: el log persistido de §2.5 los
  completa en el servidor (H3).
- Primer reparto sin eventos: el servidor manda a cada jugador sus cartas desde `getView` al crear la
  partida (H3).

### ✅ H2 · Bots (`packages/bots`)
Bot de dificultad **media**: evalúa la fuerza de la mano por lance, decide el mus y los descartes,
envida y acepta con umbrales, se tira **faroles** con probabilidad controlada y rara vez lanza órdagos.
Tiene en cuenta el marcador (más agresivo cerca de 40). También un bot aleatorio como referencia
para los tests y un retardo "humano" configurable (1–3 s; lo aplica el servidor, no el bot).

**Personajes** (`BotPersona`): mismo nivel, distinto estilo. Catálogo inicial (nombres y textos a validar por Antonio):

| Personaje | Estilo |
|---|---|
| **El Abuelo** | Conservador. Casi nunca va de farol, quiere con jugada segura. |
| **La Faraona** | Agresiva. Envida mucho y lanza órdagos con facilidad. |
| **El Pollo** | Faroles constantes; envida fuerte con manos flojas. |
| **Doña Rosario** | Paciente. Pide mus hasta encontrar mano; muy sólida en pares y juego. |
| **Neutro (Bot)** | Equilibrado. Sustituye a los humanos que se desconectan. |

**DoD**
- 10.000 partidas bot contra bot sin errores.
- La pareja de bots medios gana al menos el 70 % de las partidas contra la pareja de bots aleatorios.
- Los faroles aparecen con una frecuencia medida y documentada.
- Cada personaje tiene un estilo medible distinto (frecuencia de envite, farol y órdago) y ninguno gana a otro
  más del 60 % de las veces en 5.000 partidas (mismo nivel, distinto estilo).

**Notas de cierre (24/11/2026, aprobado por Antonio)**
- DoD verificada con `pnpm --filter @31mus/bots sim` (resultados en `docs/bots/MEDICIONES.md`):
  10.000 partidas bot contra bot sin errores; el bot medio gana el 96,1 % al aleatorio en 5.000
  partidas; faroles medidos (del 4 % de los envites de El Abuelo al 22 % de El Pollo); estilos distintos
  en envites, faroles, órdagos, quieros y cortes; los enfrentamientos entre personajes quedan entre el
  46,6 % y el 54,6 % en 5.000 partidas cada uno.
- Diseño en `docs/adr/ADR-0003-bots.md`; API en `docs/ARQUITECTURA.md` §8. Personajes con los nombres y
  textos de esta tabla, aprobados con el plan. Simulaciones en dos niveles (CLAUDE.md §9).
- Calibración: el Bot neutro se ajustó para que llevar cualquier rasgo al extremo no gane claramente;
  los personajes se desvían de él sin descompensarse.
- `/code-review` del PR (#4): un error real y menor, corregido. Al valorar una mano sin juego para el
  mus y el descarte, el rival que no juega el punto contaba como derrotado, cuando lo que tiene es
  juego y gana él (`value.ts`). También se nombró el término medio de los rasgos (`NEUTRAL_TRAIT`).
  Simulación de la DoD repetida tras la corrección: ver `docs/bots/MEDICIONES.md`.

**Deuda técnica detectada**
- La fuerza de la mano no tiene en cuenta las cartas propias (que no pueden estar en otra mano) ni
  cuántas cartas descartó cada rival. Mejoraría el juego sin cambiar la API (ADR-0003).
- El bot solo lee el lance en curso: no recuerda quién envidó en lances anteriores ni la apuesta que
  quedó tapada por una subida.
- Los bots quieren poco (entre el 10 % y el 13 % de las respuestas): coherente entre ellos, pero falta
  comprobarlo contra humanos en las pruebas de H3 y H5.
- La simulación completa tarda unos 10 minutos y no corre en CI; valorar un trabajo nocturno.
- Los tests de `bots` tardan ~28 s con cobertura (la muestra de 3.000 partidas).

### ✅ H3 · Servidor de juego (`apps/game`)
`MusRoom` en Colyseus, con los modos `solo`, `duo_vs_bots` y `2v2`. Asientos, inicio cuando se llenan,
temporizador de 30 s con `deadline` y bots que sustituyen a quien se va. Reconexión con recuperación
del asiento, espectadores (máximo 5), chat común y reacciones con rate-limit, salas privadas con
código, idempotencia de acciones y persistencia del log de cada mano. Aplica D7 y D17–D22.
Diseño en `docs/adr/ADR-0004-servidor-de-juego.md` (aceptado el 24/11/2026).

**DoD**
- Tests de integración de todos los flujos de `CLAUDE.md` §7.
- **Test de fuga de información** en verde: ningún mensaje a un cliente o espectador contiene cartas ajenas.
- Se puede jugar una partida completa con un cliente de pruebas por consola o con un script.

**Notas de cierre (25/11/2026, aprobado por Antonio)**
- DoD verificada:
  - Flujos de §7 con clientes reales del SDK: lobby y asientos, inicio por modo, personajes, sala
    privada con código y límite de intentos, espectadores (≤ 5, vista sin cartas), turno de 30 s con
    acción por tiempo agotado, idempotencia, caída y reconexión (misma sesión o nueva), bot que toma
    el asiento y lo devuelve, pausa sin humanos y cierre por abandono, chat y reacciones con límite.
    La clasificatoria es de H7.
  - Test de fuga en verde: partidas completas en `solo` con espectador y en `duo_vs_bots` con caídas
    y vueltas; busca cartas en todo el JSON que recibe cada cliente. Se comprobó que detecta una
    fuga provocada a propósito.
  - `pnpm --filter @31mus/game play:script` juega una partida entera (21 manos en ~16 s) y
    `pnpm --filter @31mus/game play` permite jugarla a mano contra `pnpm dev`.
- 91 tests en `game`; cobertura 98,2 % de sentencias y 94,3 % de ramas (umbral 90 %, sin `src/cli/` ni
  `main.ts`). Diseño en ADR-0004; arquitectura en `docs/ARQUITECTURA.md` §9.
- D22 (24/11): el sorteo de rivales es solo entre los cuatro personajes con nombre.
- `/code-review` de la rama: dos errores reales, los dos corregidos con su test (e93f55d).
  - Un jugador sentado que entraba en su sala como espectador (otra pestaña) dejaba el asiento
    «conectado» sin nadie: ningún bot lo tomaba y no había pausa ni cierre por abandono.
  - Al apagar el servidor se podía perder la línea `finish` de las partidas abandonadas.
  - Normas: sin incumplimientos. Solo se anotó que `@vitest/coverage-v8` entró en `game` sin
    justificarlo en el commit (es la misma dependencia que ya usan los paquetes).

**Deuda técnica detectada**
- Un solo proceso y sin Redis: rate-limits, presencia y salas en memoria (H7/H10).
- Si el proceso cae a mitad de partida, la partida se pierde; quedan guardadas las manos terminadas (H9).
- El log de partidas no tiene entrega garantizada: un fallo al escribir se registra y la partida sigue
  (se decide con Prisma en H6).
- La identidad es solo la de desarrollo; el ticket JWT llega en H6.
- `mus-room.ts` está en 297 líneas: lo nuevo de la sala debe ir en módulos aparte.
- Una caída en el lobby o de un espectador cuenta como salida (sin reconexión); solo se guarda la
  sesión de quien juega una partida en curso.
- Sigue pendiente comprobar contra humanos lo poco que quieren los bots (deuda de H2): pasa a H5.

### ✅ H4 · Mesa jugable (`apps/web`, parte 1)
**Requisito previo:** pantallas de mesa (escritorio y móvil) y selector de bots aprobados por Antonio en Penpot
(D23). Primero: volcar los tokens de Penpot (`31mus/Oscuro`) a `packages/design-tokens`. Leer cada pantalla
con el MCP de Penpot (CLAUDE.md §15).

Mesa cenital responsive: mano propia, compañero y rivales, fases y lances. Panel de acciones
alimentado por `legalActions`, envites con bocadillo y panel central, amarracos con marcador
numérico, borde y reloj de turno (D25), chat y reacciones flotantes, y revelado y recuento al final de la mano.
Sonidos CC0 (barajar, repartir, turno; D26) y botón de silencio. Tema oscuro según Penpot,
con las cartas propias de Penpot (D24). Selector de personajes de bot para el modo solo. Solo está activa
la entrada Jugar → Contra bots (D27).
Diseño en `docs/adr/ADR-0006-cliente-web.md` (aceptado el 30/11/2026).

**DoD**
- Modo **solo** jugable de principio a fin en escritorio y en móvil.
- Navegable con el teclado, con anuncios `aria-live` y `prefers-reduced-motion` respetado.

**Notas de cierre (1/12/2026, pendiente de la revisión de Antonio)**
- DoD verificada:
  - `pnpm --filter @31mus/web test:integration` juega una partida `solo` entera con el cliente y el
    store reales contra el servidor (`serve:test`), y recupera el asiento tras recargar a mitad de mano.
  - En el navegador, una partida completa contra bots en móvil (390 px): tres juegos, 79 jugadas,
    fin de partida y «Otra partida». En escritorio (1440 px), manos completas con sonidos, chat,
    reacciones y fin de mano. Sin errores en la consola.
  - Teclado: todo se alcanza con Tab en orden lógico y con foco visible; Escape cierra hojas, menú,
    reacciones y el diálogo de fin de partida, y el foco vuelve a quien los abrió.
  - `aria-live`: dos regiones `role="log"` (lances, envites y resultados; «Te toca»; fin de juego y de
    partida como urgentes). `prefers-reduced-motion` anula animaciones y transiciones (`global.css`).
- 178 tests en `web` (cobertura 95,3 % de sentencias) y 2 de integración. Diseño en ADR-0006;
  arquitectura en `docs/ARQUITECTURA.md` §10.
- Auditoría WCAG 2.2 AA (selector y mesa, 1440 y 390 px): contraste de texto y controles en verde
  salvo lo que pide decisión de diseño (deuda). Arreglado: iniciales de El Pollo en tinta oscura como
  en Penpot (2,3:1 → AA), región principal y h1 en la mesa, Escape en el menú móvil y zona táctil de
  24 px en el asa de las hojas.
- `/code-review` de la rama: tres errores reales, los tres corregidos con su test.
  - El aviso «X se ha desconectado» se quedaba fijo si el estado de la sala cambiaba en esos 6 s.
  - En la revancha no sonaba el primer barajar y repartir.
  - Al reanudar tras una desconexión, el reloj de turno seguía con el plazo viejo: el servidor reenvía
    la vista con la misma versión y el cliente la descartaba.
  - Normas: sin incumplimientos.
- Cambio de protocolo: en `botChoice`, cada rival puede ser `null` (al azar) aunque el otro esté elegido.
- Sonidos: Casino Audio de Kenney (CC0), registrados en `assets/sounds/LICENSE.md` (D26).

**Deuda técnica detectada**
- Pendiente del OK de Antonio (se apartan de Penpot):
  - En la tarjeta elegida del selector, las etiquetas de las barras quedan a 4,29:1 sobre `bg.hover`.
  - Las tarjetas ya sentadas en otro hueco van al 50 % de opacidad (2,3–2,9:1) y siguen siendo pulsables.
  - «Abandonar» no pide confirmación.
- A 320 px de ancho (zoom al 400 %) la mano de cuatro cartas M y la barra móvil no caben: desde 360 px
  sí. Se acoge a la excepción de contenido bidimensional, pero conviene una mano más compacta.
- En móvil, al acabar la mano, «Fin de la mano» sale dos veces como encabezado (centro del tapete y hoja).
- Espectadores: solo el número; la lista, la pausa y la barra «Estás mirando» llegan con H5.
- Tras recargar no se sabe quién ganó los juegos anteriores de la partida (el servidor no lo manda).
- El servidor no sube la versión en la pausa y la reanudación; el cliente lo cubre aceptando la misma
  versión como refresco.
- Los estados hover no están en Penpot: se dedujeron de los tokens.
- Sin e2e todavía: Playwright llega en H5. La identidad sigue siendo la de desarrollo (H6).

### ✅ H4.1 · Entender la mano (recuento paso a paso)
**Requisito previo:** H4 fusionado y el fin de mano por pasos aprobado en Penpot (escritorio y móvil).

Recuento paso a paso al final de cada mano (D28) con la pausa según los pasos (D29):
- Motor: un evento por lance del recuento con el asiento ganador, la pareja y los tantos del envite y
  de las jugadas, emitido tras levantar las cartas (D16). Tests y cobertura ≥ 95 %.
- `shared` y `game`: esquema del evento, `getEventView` y pausa calculada a partir del recuento;
  el test de fuga sigue en verde.
- `web`: secuencia del recuento con cartas resaltadas, frase por lance, marcador que suma y «+N»;
  «Ver todo»; anuncios `aria-live` por paso; con `prefers-reduced-motion`, todo a la vez y en orden.

**DoD**
- Al acabar cualquier mano se ve, lance a lance, quién gana, con qué cartas y cuánto suma, en
  escritorio y en móvil, también cuando el juego se cierra a mitad del recuento y con un órdago querido.
- Lo que cuenta la web coincide con los eventos del servidor (test de integración).

**Notas de cierre (2/12/2026, pendiente de la revisión de Antonio)**
- DoD verificada:
  - En el navegador, a 1440 y 390 px:
    - Manos normales: un paso cada 2 s, con el marcador sumando, y al final el «Fin de la mano» de H4.
    - Juego cerrado a mitad del recuento: «¡Juego para Ellos!», lo que queda «no se cuenta» y
      «0 – 1 en juegos · Juego 2 en 5 s».
    - Órdago querido: «Órdago a la chica · querido», +40.
    - Fin de partida: sale tras el recuento, y «Otra partida» funciona.
    - Móvil: la hoja lleva la frase del paso, la línea de cierre del juego y «Ver todo».
  - `pnpm --filter @31mus/web test:integration`: en una partida `solo` contra el servidor real, cada
    mano se compara con los eventos del servidor:
    - un paso por `lanceCounted`, en su orden;
    - los tantos de cada paso;
    - el marcador y los juegos de antes del recuento.
    Una partida típica da 7 manos y 20 pasos.
  - El test de fuga de `game` sigue en verde con el evento nuevo.
- Tests:
  - motor: 189, cobertura del 100 % de sentencias;
  - `game`: 97;
  - `web`: 206, cobertura del 96,2 %, más 2 de integración.
- Arquitectura en `docs/ARQUITECTURA.md` §7, §9 y §10:
  - evento `lanceCounted`;
  - `handPauseMs` en `shared`;
  - `features/recount/` con `RecountProvider`.
- Auditoría WCAG 2.2 AA:
  - Cumple:
    - contraste de texto ≥ 4,91:1;
    - el paso de ahora no se marca solo con color, también con brillo y texto;
    - «Ver todo» mide 28 px de alto;
    - 2.2.2 (pausar el movimiento): «Ver todo» detiene el avance.
  - Arreglado:
    - el foco se perdía al acabar el recuento o al pulsar «Ver todo»; ahora va al centro del tapete o
      al título del recuento;
    - cada paso se anuncia por `aria-live` al ritmo de la pantalla, no todos de golpe;
    - las cartas apagadas pasan del 35 % al 50 % de opacidad: sus índices suben de 2,95–3,10:1 a
      4,52–4,91:1 (AA). Es un estado del componente Carta: lo aprobó Antonio el 3/12/2026.
- Crítica de diseño: la fila del paso de ahora se salía de la hoja en móvil; arreglado.
- `/code-review` de la rama: sin errores de lógica ni fugas de información. Arreglado:
  - dos archivos de test pasaban de 300 líneas y se han partido;
  - la región urgente anunciaba el fin de partida antes que los pasos; ahora lo dice el diálogo al
    abrirse, cuando acaba el recuento;
  - quitada una clase CSS que no existía.
- Diferencias con Penpot y con el plan:
  - La tarjeta del paso usa los tokens más cercanos (`display-m` 22 y `ui-caption` 12). Los 26/700 y
    13/500 de Penpot no son tokens.
  - Algunas frases son más cortas que en el diseño.
  - El juego ganado lo anuncia el paso que lo cierra, y el fin de partida, su diálogo.
  - El diálogo de fin de partida espera a que acabe el recuento.
  - El marcador «antes → después» no parte de línea.
  - En los tests, `desktop()` ya no activa `prefers-reduced-motion` por defecto. El test de H4 del
    fin de mano lo pide ahora de forma explícita (cambio a propósito).

**Deuda técnica detectada**
- Las variantes móviles de los casos límite (juego cerrado a mitad del recuento, órdago) no están
  dibujadas en Penpot. Se han implementado con lo que se aprobó: la línea de cierre bajo la frase.
- Puntos de la crítica de diseño:
  - Las fichas «pendiente» y «no se cuenta» se parecen.
  - 2 s por paso puede quedarse corto con las frases largas: conviene probarlo con usuarios. Lo fija
    D29.
  - En los empates que se pierden por posición, la frase dice «No llega».
  - Para la misma jugada, la fila del panel dice «34 de Invitado 8856» y la frase dice «Tus 34».
  - Tras recargar a mitad de mano, las filas no traen tantos (como en H4).
- Test intermitente anterior a H4.1: `App.test.tsx` («crea la mesa, la pinta…») falla en torno a 1
  de cada 15–20 pasadas completas, también en `main` (1 de 20). Cuando falla, la página de la mesa
  queda vacía. Sin diagnosticar.

**Anotado para después (propuesta B, 1/12/2026):** cuenta de la mano siempre visible en el tapete
(estado y tantos de cada lance), qué te juegas al responder un envite («No quiero: Ellos +2 ahora ·
Quiero: se juegan 4 al final») y los «+N» con su motivo durante la mano.

### ✅ H5 · Lobby, salas y espectador (`apps/web`, parte 2)
**Requisito previo:** pantallas de inicio, Jugar y lobby aprobadas en Penpot.

Portada, lobby con el listado de partidas en curso (pública o privada con candado, modo, asientos y
número de espectadores), creación de salas (modo y visibilidad), unirse con código, sala de espera
con los 4 asientos y modo espectador. Aplica D6.

**DoD**
- E2E Playwright: crear una sala privada, unirse con el código, llenarla, jugar y entrar como espectador.
- Funciona en el móvil.

**Notas de cierre (5/12/2026, pendiente de la revisión de Antonio)**
- Pantallas aprobadas en Penpot el 4/12/2026: Inicio, Jugar → Casual, Partidas en curso y Sala de
  espera, en escritorio y móvil. La barra «Estás mirando» y la pausa vista por un espectador ya
  estaban aprobadas en H4.
- DoD verificada:
  - `pnpm test:e2e` (Playwright, Chromium), también en el CI: un jugador crea una sala privada «Tú y
    un amigo», otro se une con el código y se sienta, la partida empieza sola, los dos juegan una mano
    y un espectador entra con el mismo código y la ve acabar. Otras dos pruebas: una mano contra bots,
    y un espectador que entra desde Partidas y ve la pausa con cuenta atrás y la placa «Desconectado»
    cuando el jugador abandona. Estables (9 de 9 con `--repeat-each=3`).
  - En el navegador, con dos identidades (`localhost` y `127.0.0.1`), a 1440 y 390 px: crear, unirse
    escribiendo el código en minúsculas, sala de espera, sentarse y mesa en las dos pestañas, sin
    desbordes ni errores en la consola.
- Lo nuevo:
  - `GET /rooms`: listado con solo datos públicos (modo, visibilidad, estado, asientos, marcador,
    espectadores). Las privadas salen con candado; el código no sale nunca (test).
  - `POST /rooms/code`: busca la sala de un código; los fallos cuentan por IP con
    `PRIVATE_CODE_MAX_FAILS`.
  - Estado público con quiénes miran (apodo y tipo) y la hora de cierre de la pausa (D20).
  - `serve:test --timing e2e`: bots rápidos y el resto de tiempos reales.
  - Web: `features/rooms/`, `features/waiting/`, `PauseNotice` y la barra «Estás mirando». Sin botón
    «Empezar»: la partida empieza sola con el último humano (CLAUDE.md §7).
- Tests:
  - motor: 189, cobertura del 100 % de sentencias;
  - `shared`: 54;
  - `game`: 108, cobertura del 98,1 %;
  - `web`: 257, cobertura del 96,2 %, más 2 de integración y 3 e2e.
- Arquitectura en `docs/ARQUITECTURA.md` §9 y §10.
- Auditoría WCAG 2.2 AA (las pantallas nuevas y el modo espectador, 1440 y 390 px). Arreglado:
  - el contador del filtro elegido en Partidas no llegaba a 4,5:1;
  - la sala de espera móvil no tenía región principal; la columna de Inicio y los botones del pie de
    Partidas en móvil no estaban en ninguna región;
  - los asientos libres se anunciaban todos igual: ahora «Sentarse: Libre, a la izquierda»;
  - el menú de la sala no tenía nombre;
  - el número de la cabecera de las listas se leía dos veces.
  - Foco visible en todos los controles (borde dorado de 2 px).
- Crítica de diseño: lo que propone va en la deuda (pide decisión de Antonio).
- `/code-review` de la rama: sin errores. Arreglado aparte: la lista de espectadores no se rehacía si
  un espectador cambiaba de invitado a usuario con el mismo apodo.
- Diferencias con Penpot y con el plan:
  - Todos salen como «Invitado» y no se dice quién creó la sala: no hay cuentas hasta H6.
  - El chat no tiene avisos de sistema («Maite se ha sentado»).
  - En pausa, el historial no lleva la línea «Sin jugadores conectados: partida en pausa» y las placas
    no enseñan el reloj congelado.
  - Entrar desde la lista con «Sentarse» lleva a la sala sin sentarse: el asiento se elige dentro.

**Deuda técnica detectada**
- Pendiente de decisión de Antonio (tocan pantallas aprobadas o tokens):
  - El borde de las casillas del código va a 1,43:1 (1.4.11 pide 3:1). Solo hay un token de borde
    (`--border-subtle`); propuesta: usar `--text-tertiary` para ese borde.
  - El filtro elegido de Partidas se distingue poco de los otros.
  - «Sentarse» desde la lista podría sentar directamente en el primer asiento libre.
  - En la pausa, «No queda nadie conectado» choca con que el espectador sí lo está: propuesta, «No
    queda ningún jugador conectado».
- «Ver todas» mide 18 px de alto: cumple 2.5.8 por el espacio de alrededor, no por tamaño.
- `POST /rooms/code` y las salas privadas cuentan los fallos por la IP que llega en las cabeceras del
  proxy, como Colyseus: en H9/H10, Caddy tiene que fijarlas.
- El código se busca en un `Map`, no con comparación en tiempo constante. Con 5 fallos por minuto no
  se puede explotar; se revisa en H9.
- Un código correcto de una sala ya acabada cuenta como fallo.
- La partida contra bots que Antonio tenía pendiente desde H2 se hace al cerrar este hito.

### ⬜ H6 · API y autenticación (`apps/api`)
Registro y login con email (argon2id y verificación en modo stub), Google OAuth, invitados,
JWT y refresh rotatorio, ticket de juego para Colyseus, perfil básico (apodo y avatar provisional),
Prisma con las migraciones del modelo inicial, throttling, Helmet y CORS.

**DoD**
- Tests de integración de la autenticación (incluidos los casos de error y el rate-limit).
- El servidor de juego rechaza a quien no tiene ticket válido.
- Ningún secreto en el repo; `.env.example` completo.

### ⬜ H7 · Clasificatoria, ranking y temporadas (modelo PokerArena)
Cola clasificatoria 2 vs 2 en el servidor de juego (solo o con pareja, ventana de ELO que se amplía con la espera,
nunca bots), pantallas **Jugar → Buscando partida → Mesa → Resultado (+/− ELO)**. Persistencia de partidas,
ELO según D5, XP por partida, **temporadas** mensuales (clasificación, cierre, compresión de ELO, insignias por
posición), página de clasificación de temporada y perfil con estadísticas, gráfico de ELO e historial.
Modelos `Season`, `SeasonStanding`, `Badge`, `UserBadge`, `Cosmetic` y `UserCosmetic` creados.
**Requisito previo:** pantallas de clasificatoria, resultado, clasificación y perfil aprobadas en Penpot.

**DoD**
- Tests del emparejador (relojes simulados), del cálculo de ELO, XP y del cierre de temporada.
- Los invitados no pueden entrar en la cola; las salas casuales nunca mueven el ELO.
- Simulación con 200 jugadores en cola: todos emparejados en < 90 s con diferencia media de ELO < 150.
- El ranking aguanta 10.000 usuarios de seed sin degradarse (con índices).

### ⬜ H8 · Tutorial
Partida guiada contra bots con manos predefinidas (semilla fija). Pasos explicativos para el mus,
cada lance, los envites, el órdago y el recuento. Se puede saltar y repetir. Se ofrece en la portada.

**DoD**
- Se completa de principio a fin en el móvil y en escritorio.
- E2E en verde.

### ⬜ H9 · Endurecimiento
Batería e2e completa, prueba de carga (50 salas simultáneas con bots), pruebas de desconexión
y caos (matar el servidor de juego a mitad de partida y documentar el comportamiento), revisión de
seguridad (OWASP básico), barrido de accesibilidad y revisión del rendimiento en el móvil.

**DoD**
- Sin errores críticos abiertos.
- Informe en `docs/INFORME_H9.md`.

### ⬜ H10 · Despliegue
`docker-compose.prod.yml`, Caddy con HTTPS, guía de Cloudflare Tunnel para pruebas desde el PC,
guía de despliegue en una VM gratuita de Oracle Cloud, backups de Postgres y healthchecks.

**DoD**
- Antonio despliega siguiendo la guía sin ayuda y juega con 3 amigos.

---

## FASE 2 — Estética (después de cerrar la Fase 1)

### ⬜ E1 · Pulido visual
Revisión pantalla a pantalla contra Penpot: estados, micro-detalles, iconografía final, logo de Antonio.

### ⬜ E2 · Avatares de los bots
Ilustraciones definitivas de cada personaje de bot, en el mismo estilo que el creador de avatares.

### ⬜ E3 · Animaciones vistosas
Reparto, descarte, volteo, órdago y victoria.

### ⬜ E4 · Baraja final y reverso propio con la marca 31mus.

### ⬜ E5 · Avatares
Creador propio por capas SVG, del estilo de un personaje ilustrado.

### ⬜ E6 · Pulido de sonido
Mezcla de volúmenes y sonidos adicionales.

## FASE 3 — Futuro (no empezar sin especificación)
- Monedas virtuales (cartera, libro de movimientos de doble entrada y mesas con entrada).
- Recompensas estéticas canjeables con XP o monedas, incluidas las insignias y avatares de temporada.
- Frases de mus como reacciones.
- Logo definitivo (lo aporta Antonio).

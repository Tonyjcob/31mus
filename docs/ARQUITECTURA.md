# Arquitectura de 31mus

> Documento vivo: se actualiza al cerrar cada hito (CLAUDE.md §14).
> Las decisiones de detalle están en `docs/adr/`. Última actualización: H4 (1/12/2026).

## 1. Visión general

```
 Navegador ──HTTP/REST──▶ apps/api  (NestJS, H6) ──▶ PostgreSQL (Prisma)
     │                         │
     │ WebSocket               └──── ticket de juego (JWT 60 s)
     ▼
 apps/game (Colyseus, H3) ──▶ Redis (presencia, listado, rate-limit, cola clasificatoria)
     │
     └── usa packages/engine (reglas puras) + packages/bots (IA)
```

- **El servidor de juego es la autoridad**: el cliente solo envía intenciones y el servidor las
  valida con el motor (CLAUDE.md §2).
- **La información oculta no sale del servidor**: cada cliente recibe solo su vista (`getView`).

## 2. Paquetes y apps

| Ruta | Rol | Estado |
|---|---|---|
| `packages/engine` | Reglas del mus, puras y deterministas | Completo (H1, §7) |
| `packages/bots` | IA de bots y personajes | Completo (H2, §8) |
| `packages/shared` | Constantes, esquemas Zod, mensajes cliente↔servidor | Constantes, `parseEnv` y protocolo de `game` en los dos sentidos (H3–H4, §9–§10) |
| `packages/design-tokens` | Tokens volcados de Penpot (ADR-0005, ADR-0006 §5) | JSON exportado de Penpot → `tokens.css` (H4) |
| `packages/config` | tsconfig, ESLint, Prettier, Vitest compartidos | Completo |
| `apps/web` | Cliente React + Vite (ADR-0006) | Selector «Contra bots» y mesa jugable en escritorio y móvil (H4, §10) |
| `apps/api` | API REST | «Hola» + `/health` en `node:http` (NestJS en H6) |
| `apps/game` | Servidor de juego | Colyseus completo, sin clasificatoria (H3, §9); `GET /personas` (H4) |

## 3. Reglas de dependencias

Validadas por dependency-cruiser en `pnpm lint` (`.dependency-cruiser.cjs`):

```
engine        ← (nada)
bots          → engine
shared        → engine (solo tipos)
design-tokens ← (nada)
game          → engine, bots, shared (y db desde H6, D18)
api           → shared (y db desde H6)
db            → shared (solo tipos; H6)
web           → shared, design-tokens, engine (solo presentación)
```

Además: `engine`, `bots`, `shared` y `design-tokens` no pueden usar módulos de Node, no hay ciclos,
todo import debe estar declarado en su `package.json` y el código de producción no importa
devDependencies (salvo `apps/game/src/testing/` y `src/cli/`, herramientas fuera del build). El perfil ESLint `pure` (engine, bots) prohíbe además el azar y el tiempo implícitos, y el perfil
`react` (web) prohíbe importar la lógica del motor (`applyAction`, `getLegalActions`, `getView`…): la web
solo usa sus tipos y utilidades de presentación.

## 4. Modelo de compilación

- Cada paquete compila con `tsc` a `dist/` y lo expone en `exports` (ESM, `nodenext`).
- Turborepo ejecuta `build` de las dependencias antes de `dev`, `lint`, `typecheck` y `test`.
- En desarrollo, los paquetes corren `tsc --watch`, las apps de Node `tsx watch` y la web Vite.

## 5. Entornos

| Servicio | Desarrollo | Puerto |
|---|---|---|
| web | Vite en el host | 5173 |
| api | tsx en el host | 3000 |
| game | tsx en el host | 2567 |
| PostgreSQL 18 | Docker (`docker-compose.yml`) | 5432 (solo 127.0.0.1) |
| Redis 8 | Docker | 6379 (solo 127.0.0.1) |

Variables en `.env` (ver `.env.example`), validadas con Zod al arrancar cada app.
Producción (`docker-compose.prod.yml` + Caddy) se define en H10.

## 6. Calidad y seguridad del repositorio

- **Hooks**: `pre-commit` (gitleaks + ESLint/Prettier de lo preparado) y `commit-msg` (commitlint).
- **CI** (GitHub Actions): lint → typecheck → test (cobertura del motor ≥ 95 %) → build →
  `pnpm audit`; gitleaks sobre todo el historial.
- **Dependabot** semanal: npm, GitHub Actions y docker-compose.

## 7. Motor de reglas (`packages/engine`)

Diseño en `docs/adr/ADR-0002-motor-de-reglas.md`; reglas en `docs/REGLAS_MUS.md` (D1–D4, D10–D17).

**Modelo.** `MatchState` es JSON inmutable: marcador, juegos ganados, mano actual y una `Phase` por
unión discriminada (`mus` → `discard` → `mus` … → `lance` × 4 → `handOver`). Cada transición es una
función pura que devuelve un `Step` (`{ state, events }`). El azar entra por un `Rng` inyectado; la
semilla nunca está en el estado.

**Recuento (D28, desde H4.1).** Al contar cada lance, el motor emite `lanceCounted` (lance, pareja que
cobra y, por asiento, las cartas que lo deciden, de `evaluators/deciding-cards`) seguido de sus
`pointsScored` con motivo `recuento` (u `ordago` si se resolvió un órdago querido). Siempre va detrás
de `handRevealed`, que se emite una sola vez por mano, así que sus cartas ya son públicas y
`getEventView` lo deja pasar entero. Las negadas y los dejes salen durante los envites (`negada`,
`deje`) y no son pasos del recuento.

**API pública** (`src/index.ts`):

| Función | Qué hace |
|---|---|
| `createMatch(config, rng)` | Sortea la primera mano (o usa `firstMano`) y reparte |
| `getLegalActions(state, seat)` | Acciones legales de un asiento; única fuente de verdad de la legalidad |
| `pendingSeats(state)` | Asientos a los que se espera (los cuatro en el descarte, que es simultáneo) |
| `applyAction(state, seat, action, { rng })` | `Result<Step, MusError>`: `NOT_YOUR_TURN`, `ILLEGAL_ACTION`, `MATCH_OVER` |
| `startNextHand(state, { rng })` | Tras `handOver`: rota la mano, reparte y, si se ganó un juego, pone los tantos a 0 |
| `getTimeoutAction(state, seat)` | Acción por tiempo agotado (D1, D12, D15) o `null` |
| `getView(state, viewer)` | Lo que puede ver un jugador o espectador (§9 de las reglas, D17) |
| `getEventView(event, viewer)` | Filtra cada evento; **todo evento sale del servidor por aquí** |

También exporta los evaluadores (`compareGrande`, `comparePares`, `juegoKey`…), las constantes de
reglas (`src/rules.ts`) y `createSeededRng` (xoshiro128\*\*) para tests y simulaciones.

**Módulos.** `cards`, `deck` (reparto, reposición y rebarajado D10), `evaluators/` (los cinco lances),
`phases/` (mus, descarte, lances, envites D12–D14, órdago, recuento con corte a 40), `legal-actions`,
`apply-action`, `match`, `timeout`, `view` y `events`. `src/testing/` contiene notación de cartas,
escenarios y el jugador aleatorio; no se compila ni cuenta para la cobertura.

**Pruebas.** Tests unitarios por módulo, la tabla de 62 casos de `docs/engine/CASOS_EVALUACION.md`,
tests de propiedades con fast-check (cartas, tantos, turnos, fugas de información, inmutabilidad,
serialización JSON) y 1.000 partidas aleatorias completas. Cobertura del 100 %.

**Pendiente para el servidor (H3).** El `Rng` de producción con `crypto.randomInt` vive en
`apps/game`, no en el motor; el temporizador de turno y la pausa para mostrar las cartas al final de
la mano también los decide el servidor.

## 8. Bots (`packages/bots`)

Diseño en `docs/adr/ADR-0003-bots.md`; mediciones en `docs/bots/MEDICIONES.md`.

**Sin trampas por construcción.** El bot recibe la `PlayerView` de su asiento y las acciones legales,
nunca el `MatchState`: ve lo mismo que un humano sentado en ese sitio.

**API pública** (`src/index.ts`):

| Exporta | Qué hace |
|---|---|
| `decideAction({ view, legal, persona, rng })` | Bot medio: devuelve `{ action, bluff }`; la acción es siempre una de `legal` |
| `randomAction(legal, rng)` | Bot aleatorio de referencia (también para los tests de `apps/game`) |
| `BOT_PERSONAS`, `NEUTRAL_PERSONA` | Catálogo de personajes; el neutro sustituye a quien se desconecta |
| `BotPersona`, `BotStyle`, `BotInput`, `BotDecision` | Tipos |

El retardo «humano» (`BOT_DELAY_MIN_MS`–`BOT_DELAY_MAX_MS`, en `shared`) lo aplica el servidor.

**Cómo decide.** La fuerza de la mano en cada lance sale de tablas exactas por combinación de figuras
(330 combinaciones, 91.390 manos), calculadas al cargar el paquete con los evaluadores del motor
(`strength.ts`). `odds.ts` la convierte en la probabilidad de que gane la pareja, según quién juega el
lance, lo que hizo el compañero y si un rival envidó (`situation.ts`). Con eso: mus y descarte por valor
esperado (`value.ts`), envites, respuestas, faroles y órdagos (`betting.ts`). Los personajes son cinco
parámetros de estilo (`personas.ts`) sobre las constantes de ajuste de `tuning.ts`.

**Pruebas.** Escenarios de cada decisión; en 1.000 partidas, legalidad, determinismo e independencia
de las cartas ocultas; 2.000 partidas contra el aleatorio (≥ 70 %) en cada commit. La DoD completa
(10.000 partidas y la matriz de personajes) va aparte: `pnpm --filter @31mus/bots sim` (~10 min).
Cobertura del 100 %.

## 9. Servidor de juego (`apps/game`)

Diseño en `docs/adr/ADR-0004-servidor-de-juego.md`; decisiones de producto D17–D22 en `docs/HITOS.md`.

**Capas.** Colyseus queda en el borde; la lógica de la mesa no depende de él y se prueba con un reloj
falso:

| Módulo | Responsabilidad |
|---|---|
| `rooms/mus-room.ts` | Adaptador de Colyseus: valida cada mensaje con Zod, traduce conexiones (`onJoin`, `onDrop`, `onReconnect`, `onLeave`) y refleja el estado público |
| `rooms/admission.ts`, `rooms/participants.ts` | Quién entra (código privado, plazas, espectadores ≤ 5) y quién está conectado o caído |
| `rooms/room-state.ts` | Estado público de la sala: asientos, estado, quiénes miran (`watchers`, apodo y tipo) y `closesAt`, la hora del servidor a la que se cierra una mesa en pausa (D20) |
| `rooms/room-listing.ts` | `GET /rooms`: copia los metadatos de cada sala campo a campo con `roomSummarySchema` (modo, visibilidad, estado, asientos, marcador, espectadores). Las privadas salen con candado; su código, nunca |
| `rooms/code-directory.ts` | `POST /rooms/code`: busca la sala de un código privado (devuelve `roomId` y estado). Cada fallo cuenta por IP con el límite de unirse a una sala (`PRIVATE_CODE_MAX_FAILS`). En memoria, como el resto |
| `table/table.ts` | Lobby + partida: sentarse, empezar por modo, ceder el asiento al bot y recuperarlo (D7) |
| `table/lobby.ts` | Asientos, modos y personajes (elegidos al crear; el resto por sorteo, D22) |
| `table/table-session.ts` | Quién controla cada asiento, pausa sin humanos y cierre por abandono (D20) o tras el fin |
| `table/match-controller.ts` | Acciones idempotentes (`actionId` + `version`), turnos, bots, pausa entre manos según los pasos del recuento (`handPauseMs`, D29), fin |
| `table/turn-timers.ts` | Plazo de 30 s con acción por tiempo agotado y retardo de 1–3 s de los bots |
| `table/outbound.ts` | **Único** sitio que construye lo que recibe cada cliente: `getView` y `getEventView` por destinatario |
| `chat/room-chat.ts` | Chat y reacciones: saneado, autor puesto por el servidor y límites por usuario (D21) |
| `match-log/` | Puerto `MatchLogStore` y `MatchRecorder`: cada mano con eventos completos, hora y actor |
| `infra/` | `Rng` con `crypto.randomInt`, `Scheduler` inyectable, rate-limiter en memoria y pino |
| `identity/` | Puerto de identidad; en H3 solo la de desarrollo, que se niega a arrancar en producción |

**Qué viaja.** El `Schema` de Colyseus solo tiene datos públicos (modo, estado, asientos con apodo o
personaje, espectadores con apodo y tipo, y la hora de cierre de la pausa). La partida va en mensajes por cliente: `game:view` (vista filtrada,
acciones legales y `deadline`, solo para su asiento), `game:events` (eventos filtrados),
`game:actionResult`, `room:you`, `room:error`, `chat:message` y `reaction`. Contratos en
`packages/shared/src/protocol/`.

**Log de partidas.** Contiene cartas: solo vive en el servidor. En H3, memoria (tests) y ficheros JSON
Lines en `apps/game/.data/match-logs/` (ignorado por git); en H6, Prisma desde `packages/db` (D18).

**Herramientas.** `pnpm --filter @31mus/game play` (cliente de consola contra `pnpm dev`) y
`pnpm --filter @31mus/game play:script` (partida completa con servidor propio y tiempos cortos).
`serve:test` arranca un servidor para las pruebas de la web; `--timing` elige los tiempos: `fast`
(integración, todo corto) o `e2e` (bots rápidos; turno, fin de mano y pausa con los tiempos reales).
Viven en `src/cli/`, fuera del build.

**Pruebas.** Unidad con reloj falso (controlador, turnos, lobby, chat, log); integración con clientes
reales del SDK (lobby, modos, sala privada, espectadores, turnos, caídas y reconexión, pausa y
abandono, chat y límites); **test de fuga de información** sobre partidas completas con caídas y
vueltas, que busca cartas ajenas en todo el JSON recibido por cada cliente; contratos `shared` ↔
`engine`. Cobertura ≥ 90 % (sin `src/cli/` ni `main.ts`).

## 10. Cliente web (`apps/web`)

Diseño en `docs/adr/ADR-0006-cliente-web.md`; decisiones de producto D23–D27 en `docs/HITOS.md`.
Las pantallas siguen el archivo de Penpot (ADR-0005), con los tokens de `packages/design-tokens`.

| Carpeta | Responsabilidad |
|---|---|
| `net/` | `GameClient` sobre `@colyseus/sdk` detrás del puerto `room-port`: crear y unirse a salas, reconexión, `actionId` y versión de cada jugada; valida con Zod **todo** lo que llega. Identidad de desarrollo y `GET /personas` |
| `store/` | Store de Zustand alimentado **solo** por mensajes del servidor (`reduce.ts`, puro): sala, vista, acciones legales, `deadline`, línea de tiempo de eventos, chat y reacciones |
| `app/` | Rutas (React Router: `/` Inicio, `/jugar/*`, `/partidas`, `/mesa/:roomId`), `GameSession` (une `net` y `store`; crear sala, unirse como jugador o espectador, con código), navegación de escritorio y móvil, puntos de corte y preferencia de sonido |
| `features/rooms/` | Inicio, Jugar → Casual (crear sala, unirse con código, salas que buscan gente) y Partidas en curso con filtros por estado. Listado con TanStack Query sobre `GET /rooms`, refrescado cada `ROOMS_REFRESH_MS` |
| `features/waiting/` | Sala de espera mientras la sala está en el lobby: los 4 asientos, código y «Sentarse». No hay botón «Empezar»: la partida empieza sola al sentarse el último humano (`HUMANS_REQUIRED`) |
| `features/bot-picker/` | Selector «Contra bots»: compañero y rivales elegidos o al azar (`botChoice` con `null`) |
| `features/table/` | Mesa de escritorio y móvil: placas, mano propia, acciones a partir de `legalActions`, lance, momentos (fin de mano, fin de partida, bot sustituto, pausa sin jugadores con cuenta atrás hasta `closesAt`). Al mirar: barra «Estás mirando», sin acciones ni mano propia, y placa «Desconectado» en pausa |
| `features/recount/` | Recuento paso a paso del fin de mano (D28): pasos desde los eventos `lanceCounted`, ritmo local desde `handEnded`, marcador y juegos en cada paso, cartas resaltadas, frase y tarjeta del paso. El estado local («Ver todo», `prefers-reduced-motion`) va en `RecountProvider`, no en el store |
| `features/panel/`, `features/reactions/` | Panel con pestañas (lances, historial, recuento, chat, espectadores) y reacciones flotantes |
| `ui/` | Componentes de Penpot (carta, placa, marcador, botones, avatar, tarjeta de bot…) |
| `a11y/` | `Announcer`: dos regiones `role="log"` (educada y urgente) con lances, envites, resultados y cada paso del recuento; `useFocusFallback` para que el foco no se pierda cuando desaparece un control |
| `audio/` | Barajar, repartir y turno con Howler; sonidos CC0 de `assets/sounds/` y botón de silencio |
| `i18n/` | Todos los textos en español |

**Reglas.** La web no decide nada del juego: pinta la vista que manda el servidor y solo habilita las
acciones de `legal`. Del motor usa tipos y utilidades de presentación (nombres de cartas, puntos de
una mano para el recuento); ESLint impide importar su lógica. La versión de la vista ordena los
mensajes: una vista más vieja se descarta y una con la misma versión refresca el turno (al reanudar
tras una desconexión).

**Pausa entre manos (D29).** `handPauseMs(pasos)` (`packages/shared`) da 3 s + 2 s por paso del
recuento, con un máximo de 11 s. El servidor la usa para programar la siguiente mano y la web para su
cuenta atrás; la web enseña un paso cada `HAND_PAUSE_PER_STEP_MS` desde que le llega `handEnded`, así
que acaba antes que la pausa. Los eventos del fin de mano llegan antes que la vista `handOver`: hasta
entonces no hay pasos.

**Pruebas.** Vitest + Testing Library con una sala falsa (`testing/`); jsdom cuenta como móvil y los
tests de escritorio fuerzan la consulta de medios. `pnpm --filter @31mus/web test:integration`
juega una partida `solo` completa y una recarga a mitad de mano contra el servidor real
(`serve:test`), y comprueba que el recuento de cada mano cuadra con los eventos del servidor.
`pnpm test:e2e` (Playwright, Chromium, también en el CI) levanta `serve:test --timing e2e` y Vite en
puertos propios y prueba tres flujos en `apps/web/e2e/`: una mano contra bots; una sala privada creada,
llenada con el código, jugada y mirada por un espectador; y un espectador que entra desde Partidas y
ve la pausa cuando el jugador abandona. Cada jugador es un contexto de navegador con su identidad.

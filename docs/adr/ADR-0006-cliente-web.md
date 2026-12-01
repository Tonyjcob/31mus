# ADR-0006 · Diseño del cliente web (`apps/web`, H4)

- **Estado:** aceptado (Antonio, 30/11/2026)
- **Fecha:** 30/11/2026
- **Hito:** H4 · Mesa jugable
- **Decide:** Antonio

## Contexto

H4 convierte `apps/web` (hoy una página de «Hola, 31mus») en la mesa de mus jugable en modo **solo**,
en escritorio y en móvil, siguiendo el diseño aprobado en Penpot (D23, `docs/DISENO.md`): selector
Contra bots, mesa, fase de mus, descarte, envites, fin de mano y de partida, bot sustituyendo,
reacciones, chat y espectadores. Aplica D24–D27.

Restricciones que ya están fijadas:

- **El servidor es la autoridad** (CLAUDE.md §2.1). El cliente solo envía intenciones y pinta lo que
  recibe; la UI habilita acciones con `legal` del servidor, nunca las calcula (§10).
- El protocolo está en `shared` (ADR-0004 §1 y §7): el `Schema` de Colyseus con lo público de la mesa
  (asientos, estado, espectadores) y mensajes por cliente (`game:view` con `version`, `view`, `legal`,
  `deadline` y `serverNow`; `game:events`; `game:actionResult`; `room:you`; chat; reacciones; errores).
- `web` solo depende de `shared`, `design-tokens` y de **tipos y utilidades de presentación** de
  `engine` (§4). No puede importar `bots` ni `game`.
- La identidad real llega en H6; hasta entonces, la de desarrollo (`devIdentitySchema`: `userId` y
  apodo), que el servidor rechaza en producción (ADR-0004 §3).
- Stack (§3): React + Vite, Zustand para el estado de juego, TanStack Query para REST, React Router,
  CSS con variables de `design-tokens`, Howler.js, Vitest + Testing Library.
- **DoD** (HITOS H4): modo solo jugable de principio a fin en escritorio y en móvil; navegable con el
  teclado, con `aria-live` y `prefers-reduced-motion`.

Quedan por decidir: cómo se conecta el cliente y cómo se recupera de una caída, dónde vive el estado y
cómo se alimenta, de dónde saca el selector los personajes, cómo llegan los tokens de Penpot al CSS,
qué se puede usar del motor, las rutas, la identidad de desarrollo y cómo se organiza el código.

## Decisión

### 1. Conexión: un módulo `net/` sobre `@colyseus/sdk`

- `net/game-client.ts` es el **único** sitio que habla con Colyseus. Crea la sala `solo` con
  `client.create(MUS_ROOM_NAME, { ...identity, mode: 'solo', bots })`, registra los mensajes de
  `SERVER_MESSAGES` y expone dos cosas: comandos (`takeSeat`, `act`, `sendChat`, `react`, `leave`) y
  una suscripción que entrega cada mensaje **ya validado**.
- Lo que llega del servidor se valida antes de tocar el estado. `shared` gana esquemas Zod de los
  mensajes servidor → cliente (hoy solo hay `interface`): un mensaje que no cumple se descarta y se
  registra en consola. Lo que sale se construye con los esquemas que ya existen (`gameActionSchema`…).
- Cada acción lleva `actionId` (`crypto.randomUUID()`) y la `version` de la vista sobre la que se
  decidió. Mientras no llega su `game:actionResult`, los botones quedan desactivados (sin doble envío).
  `STALE_VERSION` no es un error para el usuario: se espera la vista nueva.
- **URL del servidor**: `VITE_GAME_URL` (por defecto `http://127.0.0.1:2567`), validada con un
  esquema de `shared` para el cliente. El emparejamiento de Colyseus ya responde con CORS.
- **Reconexión**: el `reconnectionToken` de la sala se guarda en `sessionStorage`. Si se cae la
  conexión o se recarga la página en `/mesa/:roomId`, se intenta `client.reconnect(token)`; si ya no
  vale, se vuelve a entrar por `userId` (ADR-0004 §5, D7) y, si la partida acabó, se vuelve a Jugar.
- **Reloj**: `deadline` es tiempo del servidor. Con `serverNow` se calcula el desfase
  (`offset = serverNow − Date.now()` al recibir) y la cuenta atrás se pinta con `Date.now() + offset`.

### 2. Estado: un store de Zustand alimentado solo por el servidor

```ts
interface TableState {
  connection: 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';
  room: { mode; status; seats: SeatInfo[]; spectators } | null;   // copia del Schema
  you: YouMessage | null;
  match: { version; view: PlayerView; legal: readonly Action[]; deadline: number | null } | null;
  clockOffset: number;
  pendingAction: string | null;          // actionId sin respuesta
  timeline: readonly TimelineItem[];     // eventos para historial, anuncios y momentos
  chat: readonly ChatMessage[]; unread: number;
  reactions: readonly FloatingReaction[];
  error: RoomErrorCode | null;
}
```

- Cada mensaje entra por una **función pura** `reduce(state, message) → state` en `store/reducers/`.
  El store de Zustand solo la llama. Así la lógica se prueba sin React ni red.
- La vista (`match.view`) **sustituye** a la anterior en cada `game:view`; los eventos no reconstruyen
  la partida, solo alimentan el historial, los anuncios `aria-live`, los sonidos y los momentos
  (fin de mano con `handRevealed` y `pointsScored`, fin de partida con `matchWon`).
- Una `game:view` con `version` menor que la actual se ignora.
- Los componentes leen con selectores (`useTable(s => …)`) y no guardan copias del estado del juego.
  Lo único local es lo que no existe en el servidor: cartas marcadas para descartar, la cantidad del
  selector de envite, la pestaña abierta y si la hoja móvil está abierta.

### 3. Qué se usa del motor

- Tipos (`PlayerView`, `Action`, `GameEvent`, `Card`, `Seat`, `Lance`…) en cualquier sitio.
- Valores, **solo** para describir lo que ya se ve: nombres y orden de las cartas y los evaluadores
  puros para poner nombre a las jugadas reveladas al final de la mano («Pareja de reyes · 35»). Los
  tantos salen siempre de los eventos `pointsScored`, nunca de un cálculo del cliente.
- Una regla de ESLint (`no-restricted-imports` con `importNames`) prohíbe en `web` `applyAction`,
  `getLegalActions`, `pendingSeats`, `createMatch`, `startNextHand`, `getView`, `getEventView` y
  `getTimeoutAction`. La regla de dependency-cruiser de `web` sigue igual.

### 4. Personajes para el selector: `GET /personas` en `game`

El catálogo vive en `packages/bots` y `web` no puede importarlo. `game` (que sí depende de `bots`)
expone `GET /personas` con lo que necesita la pantalla: `id`, nombre, descripción y las tres barras
ya calculadas (D22 y DISENO: `ceil(rasgo × 5)` de faroles, envites y órdagos), más el neutro aparte.
El esquema de la respuesta está en `shared` y el cliente lo valida. `web` lo pide con TanStack Query
(se cachea toda la sesión). Así hay una sola fuente y las barras no se calculan en dos sitios.

### 5. Tokens de Penpot → `packages/design-tokens`

- Los tokens del conjunto `31mus/Oscuro` se exportan desde Penpot (MCP) a
  `packages/design-tokens/src/penpot/31mus-oscuro.json`, que se versiona en el repo, junto con los
  estilos de texto de la librería.
- El build genera `dist/tokens.css` (variables CSS: `bg.app` → `--bg-app`, `UI/Body` →
  `--type-ui-body`) y `dist/index.js` (`cssVar('bg.app')` → `var(--bg-app)`, para lo poco que se
  necesite en TS). Los efectos que aún no tienen token en Penpot (sombras, volumen de los botones y
  `felt-inner`) se copian al JSON desde las sombras de los propios componentes de Penpot, cada uno
  con el componente del que sale.
- Un test compara el CSS generado con el JSON y falla si falta o sobra una variable. Al cambiar un
  token en Penpot se vuelve a exportar el JSON y se revisa el diff. Cambiar un token usado en una
  pantalla aprobada necesita el OK de Antonio (CLAUDE.md §13).
- Fuentes: Bricolage Grotesque y Figtree, con licencia OFL, instaladas desde npm
  (`@fontsource-variable/*`) y servidas por la propia web, sin pedir nada a Google. Se citan en
  la página de créditos.

### 6. Estilos y componentes

- **CSS Modules** (Vite los trae) más las variables de `tokens.css`. Sin Tailwind: el diseño ya está
  cerrado en Penpot y los módulos mantienen cada componente con su CSS.
- Componentes base en `ui/`, uno por componente de Penpot y con sus mismas variantes: `Card`
  (Pinta × Tamaño S/M/L, más elegida), `CardBack`, `Button` (Principal, Secundario, Órdago × L/M),
  `AmountPicker`, `Canto`, `ManoTag`, `Plate` (Normal, Turno, Bot × Móvil/Escritorio), `SidePlate`,
  `Scoreboard` (con amarracos y número accesible), `Chip`, `BotCard`, `BotOption` y los iconos.
- Cartas (D24): las pintas SVG de Penpot, diseño propio, se copian como componentes en
  `apps/web/src/ui/suits.tsx`, con los colores de los tokens `suit.*` (así no hay ficheros sueltos).
- **Puntos de corte**: menos de 1024 px, diseño móvil (390 de referencia, centrado hasta 480);
  1024–1279 px, escritorio con la navegación reducida a iconos; desde 1280 px, escritorio completo
  (1440 de referencia; el tapete se encoge entre 640 y 800 px).

### 7. Rutas y navegación (D27)

| Ruta | Pantalla |
|---|---|
| `/` | Redirige a `/jugar/bots` |
| `/jugar/bots` | Selector Contra bots |
| `/mesa/:roomId` | Mesa (si no hay sala o no se puede recuperar, vuelve a `/jugar/bots`) |

La navegación muestra todas las entradas de Penpot; las que no son Jugar salen desactivadas
(`aria-disabled`, con el aviso «Llega pronto»).

### 8. Identidad de desarrollo

`identity.ts` guarda `{ userId, nickname }` en `localStorage` (con `try/catch`; si falla, se queda en
memoria para esa pestaña). La primera vez se genera `userId` con `crypto.randomUUID()` y el apodo
`Invitado 1234`. Se valida con `devIdentitySchema` al leerlo. En H6 este módulo se sustituye por el
ticket de juego de la API; el resto del cliente no cambia porque solo usa `getIdentity()`.

### 9. Accesibilidad, sonido y movimiento

- Un único `Announcer` con dos regiones `aria-live` (`polite` para lances y envites, `assertive` para
  «te toca» y el fin de partida). Los textos salen de `i18n/es.ts` a partir de los eventos.
- Teclado: las acciones son botones reales en orden lógico; las cartas del descarte son
  `role="checkbox"`; la hoja móvil y la tarjeta de fin de partida atrapan el foco y se cierran con Esc.
- `prefers-reduced-motion`: sin desplazamientos ni rebotes; solo cambios de opacidad.
- Sonido (D26): `audio/sound.ts` envuelve Howler, carga los sonidos al primer gesto del usuario y lee
  y guarda el silencio en `localStorage` (con `try/catch`).

### 10. Estructura de carpetas

```
apps/web/src/
├─ app/          # router, proveedores (Query), layout con navegación
├─ net/          # game-client, identity, clock (el único que habla con la red)
├─ store/        # store de Zustand y reducers puros por mensaje
├─ features/
│  ├─ bot-picker/   # selector Contra bots
│  ├─ table/        # mesa: tapete, placas, mano, acciones, lance, momentos
│  ├─ panel/        # pestañas Partida, Chat y Espectadores; hoja móvil
│  └─ reactions/    # selector y reacciones flotantes
├─ ui/           # componentes base de Penpot
├─ a11y/         # Announcer y textos de anuncios
├─ audio/        # sonidos y silencio
├─ i18n/es.ts    # todos los textos
└─ assets/       # pintas de las cartas (diseño propio)
```

### 11. Tests

Plan hecho con `engineering:testing-strategy`. La pirámide se apoya en los reducers: ahí está casi
toda la lógica del cliente y se prueban sin React ni red. Encima, componentes con Testing Library y,
arriba, un único test que juega una partida de verdad contra el servidor. El e2e con Playwright llega
en H5 (CLAUDE.md §9), cuando haya lobby y varias pantallas que recorrer.

| Capa | Herramienta | Dónde | Qué cubre |
|---|---|---|---|
| Contratos | Vitest | `shared` | Esquemas nuevos de los mensajes servidor → cliente, de `GET /personas` y del entorno del cliente: válidos, inválidos y campos extra |
| Reducers | Vitest | `web/store` | Cada mensaje del servidor, uno a uno (abajo) |
| Red | Vitest con un `Room` falso | `web/net` | `game-client`, reconexión, identidad y reloj |
| Componentes | Vitest + Testing Library + `user-event` | `web/ui`, `web/features` | Variantes, acciones a partir de `legal`, teclado, `aria-live`, foco |
| Endpoint | Vitest | `game` | `GET /personas` |
| Tokens | Vitest | `design-tokens` | CSS generado = JSON exportado de Penpot |
| Integración | Vitest + servidor real | `web` (`test:integration`) | Una partida `solo` completa con el `game-client` y el store reales |

**Reducers** (`store/reducers/*.test.ts`). Son funciones puras: estado de partida, mensaje, estado
esperado. Los mensajes de prueba se construyen con los esquemas de `shared`, así un cambio de
contrato rompe el test.

- `game:view` sustituye la vista, `legal` y `deadline`, y calcula `clockOffset` con `serverNow`.
- `game:view` con `version` menor o igual que la actual se ignora.
- `game:actionResult` con el `actionId` pendiente lo libera (`ok` o error); con otro id no cambia nada.
  `STALE_VERSION` libera sin poner error visible; `NOT_YOUR_TURN` e `ILLEGAL_ACTION` sí lo ponen.
- `game:events` añade al historial en orden, respeta el tope del historial y genera los textos del
  anuncio. Casos: mus cortado (D11), descarte con rebarajado (D10), envite → quiero / no quiero,
  órdago, fin de mano con `handRevealed`, `matchWon`.
- `room:you` como jugador, espectador y con código; cambio de asiento.
- `chat:message` suma no leídos solo si la pestaña de chat está cerrada; abrirla los pone a cero.
- `reaction` crea una reacción flotante con caducidad; las caducadas se limpian.
- `room:error` guarda el código; el siguiente mensaje válido lo borra si era pasajero.
- Copia del `Schema`: asientos (humano, bot con personaje, vacío, desconectado), `status`
  (`paused` solo cambia la UI del espectador, D20) y número de espectadores.

**Red** (`net/*.test.ts`). `@colyseus/sdk` se sustituye por un `Room` falso que emite mensajes y
registra lo enviado; no se abre ningún socket.

- Un mensaje que no cumple su esquema no llega al store y se registra una vez.
- `act` manda `actionId` (UUID) y la `version` actual; un segundo `act` con una acción pendiente no
  sale.
- Reconexión: con token válido se llama a `reconnect`; si falla, se vuelve a entrar por `userId`; si
  la sala ya no existe, el estado queda en `closed` y la ruta vuelve a Jugar. Con reloj falso de
  Vitest, nunca con esperas reales.
- Identidad: primera visita genera UUID y apodo `Invitado NNNN`; la segunda lee lo mismo; datos
  corruptos o `localStorage` que lanza no rompen (se queda en memoria).
- Reloj: con `serverNow` adelantado o atrasado 5 s, los segundos que quedan son los correctos.

**Componentes** (junto a cada componente). Se buscan por rol y nombre accesible, no por clase ni
`data-testid`, así el test también comprueba la accesibilidad básica.

- `ui/`: cada variante de Penpot se pinta con su nombre accesible (carta «Rey de oros», reverso
  «Carta tapada», placa con turno y cuenta atrás, marcador con «Nosotros 23, ellos 17» además de los
  amarracos).
- Acciones: con un `legal` dado aparecen exactamente esos botones; sin `legal` (no es tu turno o eres
  espectador) no hay ninguno. Con acción pendiente están desactivados. El selector de cantidad no
  baja de 2 ni pasa del máximo legal.
- Descarte: las cartas se marcan con espacio, el botón dice «Descartar N cartas», con 0 cartas está
  desactivado y lo enviado son las cartas marcadas.
- Mus: «Mus» y «Corto»; siendo mano, también «Corto y envido 2» (D11).
- Momentos: fin de mano con las jugadas descritas y el recuento por lance a partir de eventos;
  fin de partida con «Otra partida» y «Volver al inicio»; placa en estado Bot y aviso (D7).
- Panel: pestañas con flechas del teclado; contador de no leídos; el chat no deja mandar más de
  200 caracteres; espectador ve «Dejar de mirar».
- Selector Contra bots: con `GET /personas` simulado (MSW no hace falta: se inyecta el `fetch`),
  eligiendo hueco y personaje, «Al azar» y el neutro; el estado de carga y el de error.
- Accesibilidad: el `Announcer` recibe «Te toca» en la región `assertive`; la hoja móvil y la tarjeta
  de fin de partida atrapan el foco, se cierran con Esc y devuelven el foco al botón que las abrió.
  Con `prefers-reduced-motion` simulado, los componentes animados usan la variante sin movimiento.
- Navegación (D27): solo Jugar está activa; las demás tienen `aria-disabled` y «Llega pronto».

**Endpoint `GET /personas`** (`apps/game`): devuelve el neutro y los cuatro personajes con las barras
`ceil(rasgo × 5)` (un caso por personaje comparado con `personas.ts`), cumple el esquema de `shared` y
no expone los parámetros crudos del bot.

**Tokens** (`design-tokens`): cada token del JSON tiene su variable en `tokens.css` y no sobra ninguna;
los nombres pasan de `bg.app` a `--bg-app`; los valores de color son hexadecimales válidos.

**Integración** (`apps/web/src/integration/solo-match.test.ts`, script `test:integration`). Un
`globalSetup` lanza como proceso aparte un script nuevo de `apps/game` (`serve:test`: el servidor con
identidad de desarrollo, turno y retardos de bot cortos y log de partidas en memoria) en un puerto
libre. No se importa nada de `game`, así se respetan las reglas de dependencias. El
test usa el `game-client` y el store reales: crea una sala `solo` con personajes elegidos, juega
siempre la primera acción legal hasta `matchWon` y comprueba que la vista final cuadra con los
eventos, que nunca hubo un mensaje descartado por esquema y que ninguna acción quedó sin respuesta.
Un segundo caso corta la conexión a mitad de mano y comprueba que se recupera el asiento. Corre en CI
después del build, en su propio paso.

**Cobertura** (comprobada en CI): `store/` y `net/` ≥ 90 % de líneas y ramas; `apps/web` entero
≥ 75 %, sin contar `main.tsx`, los `*.module.css` ni `assets/`. Los umbrales del motor (95 %) y de
`game` (90 %) no cambian.

**Fuera de los tests automáticos en H4**, revisados a mano antes del PR: la fidelidad visual con
Penpot a 390, 1024, 1280 y 1440 px (capturas comparadas en `design-critique`), el sonido y una
partida completa con teclado y lector de pantalla (NVDA), que recoge `accessibility-audit`.

### 12. Dependencias nuevas

- `web`: `@colyseus/sdk` (0.18, el mismo que usa `game` en desarrollo), `zustand`,
  `@tanstack/react-query`, `react-router`, `howler`, `@fontsource-variable/bricolage-grotesque` y
  `@fontsource-variable/figtree`. Desarrollo: `@testing-library/user-event`.
- Ninguna dependencia nueva en `shared` ni en `game` (el endpoint usa el router de Colyseus).
- Sin MSW: el `fetch` del selector y el `Room` de Colyseus se inyectan en los tests.

## Alternativas consideradas

### A · Store de Zustand con reducers puros (elegida)

**A favor:** está en el stack; los reducers se prueban sin React; un solo sitio por el que entra el
estado del servidor.
**En contra:** más ceremonia que leer los mensajes directamente en los componentes.

### B · Leer el `Schema` y los mensajes directamente en los componentes

**A favor:** menos código al principio.
**En contra:** la lógica de cada mensaje queda repartida por la UI, es difícil de probar y la
reconexión tendría que repetir la carga del estado en cada componente.

### C · Catálogo de personajes copiado en `shared`

**A favor:** sin petición de red; el selector carga al instante.
**En contra:** dos copias de nombres, descripciones y barras (en `bots` y en `shared`) que hay que
mantener a la par con un test de contrato. El endpoint deja una sola fuente y no es caro: se pide una
vez por sesión.

### D · Tailwind consumiendo los tokens

**A favor:** rapidez para maquetar.
**En contra:** otra capa y otra configuración que mantener a la par de los tokens; las pantallas ya
están cerradas en Penpot y CSS Modules basta.

### E · El servidor describe las jugadas reveladas

**A favor:** el cliente no usaría nada del motor salvo tipos.
**En contra:** cambia los eventos del motor y del protocolo solo para poner un texto. Los evaluadores
son puros, ya están probados y aquí solo describen cartas que ya son públicas.

## Análisis de compromisos

- **Validar también lo que llega del servidor** cuesta escribir esquemas para mensajes que hoy solo
  tienen `interface`, pero protege el cliente de un despliegue desajustado y deja los contratos en un
  solo sitio (`shared`), donde `/check-drift` puede comprobarlos.
- **Usar evaluadores del motor en `web`** abre una puerta que §4 quiere cerrada. Se acota con la
  lista de funciones prohibidas en ESLint: lo que decide una partida no se puede importar.
- **El endpoint de personajes** añade una petición antes del selector, a cambio de no duplicar datos.

## Consecuencias

- Todo lo que el cliente sabe de la partida entra por `net/` y pasa por un reducer probado.
- H5 (lobby, salas, espectador) reutiliza `net/`, el store y el panel; solo añade pantallas y rutas.
- H6 cambia `identity.ts` por el ticket de juego y nada más del cliente.
- Hay que mantener `31mus-oscuro.json` al día con Penpot.
- Se revisará en H5 si el tapete necesita un punto de corte de tableta propio.

## Tareas

1. [x] Esquemas Zod de los mensajes servidor → cliente y de `GET /personas` en `shared`; esquema del
       entorno del cliente (`VITE_GAME_URL`).
2. [x] `GET /personas` y el script `serve:test` en `game`, con sus tests.
3. [x] Exportar los tokens de Penpot y generar `tokens.css` en `design-tokens`, con su test.
4. [x] `net/`, `store/` y sus tests; test de integración de una partida `solo` contra el servidor real.
5. [x] Componentes de `ui/` con sus tests.
6. [x] Selector, mesa (escritorio y móvil), momentos, panel, chat y reacciones.
7. [x] Sonidos, accesibilidad y regla de ESLint de importaciones del motor.
8. [x] Cierre de H4: auditoría de accesibilidad, crítica de diseño, `/code-review` y HITOS. El PR, con el OK de Antonio.

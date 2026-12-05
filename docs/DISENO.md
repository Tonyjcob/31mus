# Diseño de 31mus

**Fuente de verdad visual:** archivo «31mus» de **Penpot** (design.penpot.app, cuenta de Antonio;
id `7d3e61e0-34c6-81f6-8009-0650d9ff77ce`). Decisión en ADR-0005 (30/11/2026).

**Figma (congelado):** https://www.figma.com/design/4b09JnGSyK6aoi3c2ndgmz
Solo vale para las pantallas que aún no se han rehecho en Penpot (ver «Estado de las pantallas»).
No se escribe en él.

**Espejo en Claude (Design System):** https://claude.ai/artifact/AroynnTikzmbuAkzYN1zE3
Mismos tokens con nombres en guion (`bg.app` → `bg-app`), normas de uso, componentes en HTML/CSS
(`components/bundle.css`) y las pantallas Inicio y Mesa como referencia. Si no coincide con Penpot,
manda Penpot y se corrige el espejo.

## Estructura del archivo de Penpot

| Página | Contenido |
|---|---|
| Componentes | `Carta` (Pinta × Tamaño: S 44×64, M 80×124, L 92×142), `Reverso` (M 80×124, S 50×77, XS 32×50), `Botón` (Principal, Secundario, Órdago × Tamaño: L, M con icono), `Selector de cantidad`, `Canto`, `Etiqueta Mano`, `Placa` (Normal, Turno × Móvil, Escritorio; Bot solo en Escritorio), `Placa lateral` (Normal, Turno, Bot), `Tarjeta de bot` (Normal, Elegida, En la mesa), `Opción de bot` (Normal, Elegida), `Hueco de personaje` y `Hueco compacto` (Normal, Eligiendo), `Navegación móvil` (barra inferior de 5 pestañas) e iconos `icon/*` (jugar, partidas, clasificacion, aprender, perfil, ajustes, sonido, abandonar, bot, menu, azar, reaccion, candado). Al redimensionar una copia de un icono su trazo se desplaza: dejarlos a 24 px |
| Pantallas | `Mesa — Móvil (390)`, `Mesa — Escritorio (1440)`, `Contra bots — Escritorio (1440)`, `Contra bots — Móvil (390)` los momentos de la mesa móvil en la fila y=1000 (`Mesa — Móvil, …`) los de escritorio en la fila y=2000 (`Mesa — Escritorio, …`) y, en la fila y=3000, fase de mus, descarte, chat y espectadores (primero móvil, luego escritorio); recuento paso a paso en y=4600–6600; en la fila y=7800, las pantallas de H5 (Jugar → Casual, Inicio, Partidas en curso y Sala de espera, cada una en escritorio y móvil) |

## Correcciones de contraste

Penpot ya tiene los valores correctos. Figma todavía tiene los antiguos: si se mira una pantalla de Figma,
usa estos:

| Variable | Figma | Valor correcto |
|---|---|---|
| `text/tertiary` | `#76817A` | **`#8D978F`** |
| `action/ordago` | `#E0484E` | **`#C4383E`** |
| Texto sobre el tapete | «En juego: 5 tantos» en `text/secondary` | **Siempre `text/primary`** |

## Tokens (conjunto `31mus/Oscuro` en Penpot)

Los nombres van con punto en Penpot (`bg.app`) y con guion en CSS (`--bg-app`).

- **Color**: `bg/*`, `border/*`, `text/*`, `felt/*` (tapete), `action/*` (botones con volumen),
  `team/nosotros`, `team/ellos`, `status/up`, `status/down` (variación de ELO), `card/*`, `suit/*`.
- **Dimensión**: `space.4…32` (4, 8, 12, 16, 20, 24, 32), `radius.sm|md|lg|table|pill`. Familias: `font.display`, `font.ui`.
- **Estilos de texto** (librería del archivo): `Display/XL|L|M` y `UI/Score` (Bricolage Grotesque), `UI/*` (Figtree), `Card/Index`.
- **Efectos** (aún sin token en Penpot; se copian de las sombras de sus componentes): `elevation.card|panel|float|sheet`, `volume.primary|secondary|ordago.l|m` (volumen de los botones) y `felt.inner`.

Volcados en H4 a `packages/design-tokens/src/penpot/31mus-oscuro.json`; el build genera `tokens.css` (`bg.app` → `--bg-app`). Al cambiar un token en Penpot, volver a exportarlo. Leer cada
pantalla con el MCP de Penpot (CLAUDE.md §15).

## Estado de las pantallas

| Pantalla | Dónde | Estado |
|---|---|---|
| Mesa — Móvil (390) | **Penpot** | Hecha, aprobada por Antonio (30/11/2026), con la hoja inferior abierta (marcador, lances e historial; Sonido y Abandonar van en el menú). En la barra superior se añade el botón de reacciones entre el marcador y el menú |
| Mesa — Escritorio (1440) | **Penpot** | Rehecha y aprobada por Antonio (30/11/2026). Columna central de 800 px (no 820) para dejar 20 px hasta el panel |
| Inicio | **Penpot** | Escritorio y móvil aprobados por Antonio (4/12/2026). Cabecera sobre un tapete con forma de mesa: «Échate un mus», «Crear sala» y «Contra bots», y un abanico de tres reyes y un as (31). Debajo, partidas en curso con «Ver todas»; a la derecha, «¿Te han pasado un código?» y Clasificatoria desactivada («Llega con la primera temporada»). Sin ELO ni temporada hasta que existan. Ningún elemento de la navegación activo: se llega desde el logo |
| Jugar → Casual | **Penpot** | Escritorio y móvil aprobados por Antonio (4/12/2026). Panel de pestañas Clasificatoria / Casual / Contra bots. Casual: «Crear sala» (quién juega: «Cuatro personas» = `2v2`, «Tú y un amigo» = `duo_vs_bots`; quién puede entrar: «Pública» o «Privada, con código») y «Unirse con código» (6 casillas, la siguiente con borde oro). A la izquierda, «Salas que buscan gente»: fila de sala con nombre, puntos de asiento (color de pareja si está ocupado, contorno si está libre; los bots cuentan como ocupados), «Cuatro personas» o «Pareja contra bots» y «Falta N», candado (`icon/candado`) si es privada y «Sentarse». Las privadas salen en la lista (CLAUDE.md §7); textos corregidos con el OK de Antonio (4/12/2026): «Sale en la lista con candado. Para entrar hay que escribir el código.» y «Las salas con candado son privadas: pide el código a quien la creó.». En móvil, todo en una columna |
| Jugar (pestaña Clasificatoria) | Figma | Primera versión. Rehacer en Penpot antes de H7 |
| Buscando partida | Figma | Primera versión. Rehacer en Penpot antes de H7 |
| Contra bots (selector de personajes) | **Penpot** | Escritorio rehecho y aprobado por Antonio (30/11/2026). Título «Elige compañero y rivales». Se elige un hueco del panel (borde oro, «Eligiendo…») y se toca un personaje; los que ya están en la mesa salen atenuados con su papel. Bot neutro y «Al azar» como filas compactas (D22). En la tarjeta elegida las barras vacías van en `bg.app`. Barras = rasgos de `packages/bots/src/personas.ts` redondeados hacia arriba a 5 (Faroles = `bluffRate`, Envites = `aggression`, Órdagos = `ordagoPropensity`). Móvil aprobado el mismo día: fila «Tu mesa» con los 3 huecos compactos, tarjetas a lo ancho con scroll, «Empezar partida» fijo y navegación en barra inferior |
| Resultado (+/− ELO) | Figma | Sin revisión visual. Rehacer en Penpot antes de H7 |
| Momentos de la mesa | **Penpot** | Móvil aprobado por Antonio (30/11/2026): **fin de mano** (cartas de los cuatro con su jugada, recuento por lance, marcador antes → después y «Siguiente mano en 8 s», D16 y D19); **fin de partida** (resultado de los 3 juegos, «Otra partida» y «Volver al inicio»); **bot sustituyendo** (placa en estado Bot y aviso pasajero, D7); **reacciones** (selector con las 8 de D21 desde la barra superior y reacción flotante junto a la placa de quien la manda); **pausa** (solo la ven los espectadores, D20: placas «Desconectado» y cuenta atrás de cierre). Escritorio aprobado el mismo día: fin de mano sobre el tapete (sin botones de acción, tu mano baja a su hueco) con el recuento en el panel; fin de partida con velo a pantalla completa y tarjeta de 420 px centrada; placa `Placa` en estado Bot, aviso bajo las cartas del compañero y línea en el historial; el botón de reacciones es un botón solo con icono a la derecha de Sonido y Abandonar, en el pie del panel, con el selector encima; el espectador ve «Dejar de mirar» en lugar de «Abandonar». La hoja abierta no tiene versión de escritorio: el panel ya está siempre visible |
| Fase de mus, descarte, chat y espectadores | **Penpot** | Móvil y escritorio aprobados por Antonio (30/11/2026). **Mus**: «Mus» (principal) y «Corto» (secundario); si eres mano, además el selector de cantidad y «Corto y envido 2» (D11). El aviso de rebarajado (D10) va dentro del bloque del lance, bajo la situación. **Descarte**: las cartas elegidas suben (12 px en escritorio, 10 px en móvil) y llevan borde `action/primary` de 3 px por fuera; quien ya ha descartado lleva la etiqueta «Listo»; un solo botón, «Descartar N cartas». **Chat**: avisos de entrada en `text/tertiary`, autor en el color de su pareja (o `text/secondary` con la etiqueta «Espectador»), campo «Escribe un mensaje…» y botón «Enviar»; al abrir la pestaña desaparece el contador de no leídos. **Espectadores**: cupo («2 de 5 mirando»), fila por espectador con avatar, nombre y ELO o «Invitado», y nota de que no ven cartas hasta el final de la mano (D17). En escritorio el marcador y el pie (Sonido/Abandonar) se quedan en todas las pestañas; el historial es una lista con scroll que enseña lo último. Las etiquetas «Listo», «Espectador» e «Invitado» (fondo `bg/hover`, texto 12/600) aún no son componente |
| Partidas en curso (lobby) | **Penpot** | Escritorio y móvil aprobados por Antonio (4/12/2026). Filtros por estado: Todas / Buscan gente / En juego (no por modo: no hay clasificatoria hasta H7). «Buscan gente» con la fila de sala; «En juego» con fila de partida: parejas en su color, marcador, candado (`icon/candado`) si es privada, espectadores «N de 5» y «Mirar» (desactivado con 5 de 5). «Mirar» en una privada lleva al campo del código: el mismo código sienta si hay sitio o deja mirar si ya se juega. Escritorio: panel de crear sala y unirse con código; móvil: pie fijo con «Crear sala» y «Tengo un código» |
| Sala de espera (4 asientos) | **Penpot** | Escritorio y móvil aprobados por Antonio (4/12/2026). La mesa con los 4 asientos: libre = borde discontinuo oro, «Libre», «Pareja de X» y «Sentarse» (en móvil el asiento entero es el botón); ocupado = la placa. En el tapete, «Faltan N para empezar. La partida empieza sola cuando se siente el último.» **Sin botón «Empezar»** (CLAUDE.md §7). Panel: código con «Copiar», modo, entrada, chat de la sala y «Salir de la sala»; en móvil el código va bajo la mesa y la hoja tiene Sala, Chat y Espectadores |
| Clasificación de temporada | — | Pendiente |
| Perfil | — | Pendiente |
| Login / Registro | — | Pendiente |
| Tutorial | — | Pendiente |

## Especificación de las pantallas pendientes

Todas usan la misma estructura: navegación a la izquierda (200px), contenido con 32px de margen y,
cuando hay panel lateral, 380px a la derecha. Mismos componentes y variables.

- **Partidas en curso** (ya en Penpot; el diseño aprobado manda sobre esta especificación)**:** filtros (Todas, Clasificatoria, Casual) y una lista de filas `bg/raised` con:
  etiqueta de modo (oro si es clasificatoria), las dos parejas con su color, el marcador, los espectadores
  (`3 de 5`), un candado si es privada y el botón «Mirar» o «Sentarse». Panel derecho con «Crear sala»
  (modo y visibilidad) y «Unirse con código» (6 caracteres).
- **Sala de espera** (ya en Penpot, sin «Empezar»)**:** tapete con los 4 asientos. Los libres muestran «Sentarse» y los ocupados la placa
  del jugador. Panel derecho con el código de la sala para copiar, el modo, el chat y «Empezar» (activo
  cuando están todos).
- **Clasificación de temporada:** cabecera con el nombre de la temporada y los días que quedan. Tabla con
  puesto, jugador (avatar, nombre), ELO, partidas y % de victorias; tu fila resaltada y fijada al final si
  no estás en el top. Panel derecho con tu puesto, tu ELO y las insignias por posición (top 1, 10, 100).
- **Perfil:** cabecera con avatar grande, nombre, ELO actual y máximo. Gráfico de ELO de la temporada,
  tarjetas de estadísticas (partidas, % victorias, órdagos ganados, lances ganados), insignias e historial
  de partidas con su variación de ELO.
- **Login / Registro:** sin navegación. Tarjeta centrada sobre el tapete: logo, «Continuar con Google»,
  email y contraseña, «Crear cuenta» y «Jugar como invitado».
- **Tutorial:** la mesa con el resto de la pantalla atenuada y una tarjeta de guía junto al elemento que
  se explica («Paso 2 de 8: el mus»), con «Anterior», «Siguiente» y «Saltar tutorial».
## Por qué se dejó Figma

El plan Starter limita las llamadas del MCP de Figma (se agotaron el 25/11/2026) y no deja leer el diseño
con `get_design_context`. Se probó «espejo + PNG» y no convenció. Penpot da lectura y escritura por su
MCP sin pagar: ver ADR-0005.

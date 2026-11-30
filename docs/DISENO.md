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
| Componentes | `Carta` (Pinta × Tamaño: M 80×124, L 92×142), `Reverso` (M 80×124, S 50×77, XS 32×50), `Botón` (Principal, Secundario, Órdago × Tamaño: L, M con icono), `Selector de cantidad`, `Canto`, `Etiqueta Mano`, `Placa` (Normal, Turno × Móvil, Escritorio), `Placa lateral` (Normal, Turno), `Tarjeta de bot` (Normal, Elegida, En la mesa), `Opción de bot` (Normal, Elegida), `Hueco de personaje` (Normal, Eligiendo) e iconos `icon/*` (jugar, partidas, clasificacion, aprender, perfil, ajustes, sonido, abandonar, bot, menu, azar) |
| Pantallas | `Mesa — Móvil (390)`, `Mesa — Escritorio (1440)`, `Contra bots — Escritorio (1440)` y siguientes |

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
- **Efectos** (aún sin token en Penpot; valores del espejo): `elevation-panel`, `elevation-card`, volumen de los botones, `felt-inner`.

Al implementar (H4), volcar estos tokens a `packages/design-tokens` (`bg.app` → `--bg-app`) y leer cada
pantalla con el MCP de Penpot (CLAUDE.md §15).

## Estado de las pantallas

| Pantalla | Dónde | Estado |
|---|---|---|
| Mesa — Móvil (390) | **Penpot** | Hecha, aprobada por Antonio (30/11/2026). Falta la hoja inferior abierta |
| Mesa — Escritorio (1440) | **Penpot** | Rehecha y aprobada por Antonio (30/11/2026). Columna central de 800 px (no 820) para dejar 20 px hasta el panel |
| Inicio | Figma | Primera versión. Rehacer en Penpot antes de H5 |
| Jugar (pestaña Clasificatoria) | Figma | Primera versión. Rehacer en Penpot antes de H5 |
| Buscando partida | Figma | Primera versión. Rehacer en Penpot antes de H7 |
| Contra bots (selector de personajes) | **Penpot** | Escritorio rehecho y aprobado por Antonio (30/11/2026). Título «Elige compañero y rivales». Se elige un hueco del panel (borde oro, «Eligiendo…») y se toca un personaje; los que ya están en la mesa salen atenuados con su papel. Bot neutro y «Al azar» como filas compactas (D22). En la tarjeta elegida las barras vacías van en `bg.app`. Barras = rasgos de `packages/bots/src/personas.ts` redondeados hacia arriba a 5 (Faroles = `bluffRate`, Envites = `aggression`, Órdagos = `ordagoPropensity`). Falta la versión móvil |
| Resultado (+/− ELO) | Figma | Sin revisión visual. Rehacer en Penpot antes de H7 |
| Momentos de la mesa (fin de mano y recuento, fin de partida, pausa, bot sustituyendo, reacciones) | — | Pendiente (H4) |
| Partidas en curso (lobby) | — | Pendiente |
| Sala de espera (4 asientos) | — | Pendiente |
| Clasificación de temporada | — | Pendiente |
| Perfil | — | Pendiente |
| Login / Registro | — | Pendiente |
| Tutorial | — | Pendiente |

## Especificación de las pantallas pendientes

Todas usan la misma estructura: navegación a la izquierda (200px), contenido con 32px de margen y,
cuando hay panel lateral, 380px a la derecha. Mismos componentes y variables.

- **Partidas en curso:** filtros (Todas, Clasificatoria, Casual) y una lista de filas `bg/raised` con:
  etiqueta de modo (oro si es clasificatoria), las dos parejas con su color, el marcador, los espectadores
  (`3 de 5`), un candado si es privada y el botón «Mirar» o «Sentarse». Panel derecho con «Crear sala»
  (modo y visibilidad) y «Unirse con código» (6 caracteres).
- **Sala de espera:** tapete con los 4 asientos. Los libres muestran «Sentarse» y los ocupados la placa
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

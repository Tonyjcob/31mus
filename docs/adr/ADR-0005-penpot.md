# ADR-0005 · Penpot sustituye a Figma como herramienta de diseño

- **Estado:** aceptado (Antonio, 30/11/2026)
- **Fecha:** 30/11/2026
- **Hito:** previo a H4 · Mesa jugable
- **Decide:** Antonio

## Contexto

Desde el 20/11/2026 (D8) la fuente de verdad visual era un archivo de Figma. H4 necesita leer ese diseño
desde Claude Code para construir la mesa, y ahí aparecieron los problemas:

- El plan **Starter** de Figma permite muy pocas llamadas al MCP al mes. Se agotaron el 25/11 durante el
  diseño, y Figma no indica cuándo se renuevan. Sin llamadas no se puede usar `get_design_context`.
- La alternativa decidida el 25/11 («espejo + PNG»: valores del Design System de Claude y composición
  desde PNG exportados) no convenció a Antonio: los espaciados se adivinan con 3–7 px de error.
- Falta diseñar pantallas que bloquean H4 (sobre todo la **mesa móvil**), y Claude no puede escribir en el
  archivo de Figma (CLAUDE.md §15).
- Antonio no quiere pagar Figma por ahora.

El 30/11/2026 se probó Penpot: con su MCP oficial, Claude montó en el archivo «31mus» los tokens, los
componentes de la mesa y la pantalla **Mesa — Móvil (390)** a partir del espejo. Antonio la aprobó y
decidió adoptar Penpot.

## Decisión

### 1. Penpot es la fuente de verdad visual

El archivo **«31mus» de Penpot** (design.penpot.app; enlace en `docs/DISENO.md`) sustituye al de Figma.
Si algo no coincide entre Penpot, el espejo de Claude o Figma, **manda Penpot**.

Figma queda **congelado** como referencia. Las pantallas que solo existen allí (Mesa — Escritorio,
Inicio, Jugar, Buscando partida, Contra bots y Resultado) se rehacen en Penpot antes del hito que las
implementa. Hasta entonces, para esas pantallas valen Figma y el espejo, con las correcciones de contraste
de `docs/DISENO.md`.

### 2. Estructura del archivo

| Página | Contenido |
|---|---|
| Componentes | `Carta` (variantes por pinta), `Reverso` (M, S, XS), `Botón` (Principal, Secundario, Órdago), `Selector de cantidad`, `Canto`, `Etiqueta Mano`, `Placa` y `Placa lateral` (Normal, Turno) |
| Pantallas | `Mesa — Móvil (390)` y las siguientes |

Los tokens están en el conjunto **`31mus/Oscuro`**, con nombres separados por punto (`bg.app`, `space.16`,
`radius.md`). Hay los mismos colores en la librería y 11 estilos de texto (`Display/*`, `UI/*`,
`Card/Index`). Ya llevan las correcciones de contraste (`text.tertiary` `#8D978F`, `action.ordago`
`#C4383E`).

### 3. Quién escribe en el archivo

- Claude **puede escribir** en el archivo de Penpot cuando Antonio se lo pide: montar componentes y
  pantallas, y ajustar lo que Antonio señale.
- **Cada pantalla nueva o cambiada la aprueba Antonio** antes de implementarla.
- Cambiar un token o un componente que ya se usa en una pantalla aprobada necesita el OK de Antonio.

### 4. Acceso desde Claude Code

- MCP oficial de Penpot en modo remoto, dado de alta por Antonio con alcance de usuario.
- La URL lleva la **clave personal de Antonio** (`userToken`): nunca va en el repo, ni en el chat, ni en
  la salida de comandos. Para comprobar la conexión, tapar la URL (CLAUDE.md §11).
- El archivo debe estar abierto en el navegador y conectado al MCP desde su menú (*File → MCP Server →
  Connect*).

### 5. Del diseño al código

- En H4 se vuelcan los tokens de `31mus/Oscuro` a `packages/design-tokens` con los nombres en guion
  (`bg.app` → `--bg-app`), los mismos del espejo.
- Para implementar una pantalla se lee su estructura y sus medidas con el MCP de Penpot
  (`penpotUtils.shapeStructure`, `penpot.generateStyle`) y se compara con su exportación (`export_shape`).
  Sustituye a `figma:figma-design-to-code`.
- Las medidas salen del archivo, nunca de adivinarlas de una imagen. Los valores, siempre de los tokens.

## Opciones consideradas

### A. Seguir con Figma Starter (espejo + PNG + alguna llamada al mes)

| Dimensión | Valoración |
|---|---|
| Coste | Gratis |
| Lectura del diseño | Casi nula: pocas llamadas al mes |
| Escritura por Claude | No |
| Precisión al implementar | Baja: medidas adivinadas de PNG |

**A favor:** no hay que migrar nada. **En contra:** H4 avanza a ciegas; la mesa móvil sigue sin diseñar.

### B. Pasar a un plan de pago de Figma

| Dimensión | Valoración |
|---|---|
| Coste | Cuota mensual |
| Lectura del diseño | Sí, con `get_design_context` |
| Escritura por Claude | Posible |
| Precisión al implementar | Alta |

**A favor:** no hay migración y Figma ya tiene las pantallas. **En contra:** Antonio no quiere pagarlo ahora.

### C. Penpot (elegida)

| Dimensión | Valoración |
|---|---|
| Coste | Gratis; de código abierto, con opción de alojarlo nosotros más adelante |
| Lectura del diseño | Sí: estructura, medidas y CSS por el MCP |
| Escritura por Claude | Sí |
| Precisión al implementar | Alta |

**A favor:** lectura y escritura sin pagar; Claude puede diseñar las pantallas pendientes y Antonio
juzgarlas en el propio archivo; los tokens viven en el archivo. **En contra:** hay que rehacer en Penpot
las pantallas de Figma; el MCP tiene peculiaridades (abajo); depende de que el archivo esté abierto y
conectado.

## Análisis

B y C dan lo mismo a la hora de implementar; C lo da gratis y además permite que Claude diseñe lo que
falta. A no resuelve el problema de H4. El coste de C es rehacer seis pantallas ya aprobadas; la prueba
de la mesa móvil muestra que se hace en una sesión con el espejo como base.

## Consecuencias

- **Más fácil:** diseñar las pantallas pendientes y leer medidas exactas al implementar.
- **Más difícil:** mantener dos sitios durante la migración (Penpot manda; Figma solo para lo que aún no
  está rehecho).
- **Peculiaridades del MCP de Penpot** comprobadas en la prueba:
  - El `storage` del MCP se pierde si se corta la conexión: los ayudantes hay que volver a cargarlos.
  - Exportar la página entera puede agotar el tiempo: exportar por id de tablero.
  - Al agrupar variantes cuyos componentes se ajustan al contenido, salen superpuestas: hay que
    recolocarlas.
  - `createShapeFromSvg` no respeta el tamaño del SVG: hay que redimensionar.
  - Los huecos negativos en un *flex layout* no se admiten (para abanicos de cartas, colocar a mano).
- **Pendiente de revisar:** el espejo de Claude se mantiene como documentación legible, pero si diverge
  de Penpot, se corrige el espejo.

## Tareas

1. [x] Tokens, colores, estilos de texto y componentes de la mesa en Penpot.
2. [x] Mesa — Móvil (390) diseñada y aprobada por Antonio.
3. [x] Rehacer en Penpot la Mesa — Escritorio (aprobada por Antonio, 30/11/2026).
4. [ ] Rehacer el resto de pantallas de Figma antes del hito que las implemente (H5, H7, H8).
5. [ ] Diseñar los momentos de mesa que faltan (fin de mano, fin de partida, pausa, bot sustituyendo,
       reacciones). Iconos `icon/*`: hechos.
6. [ ] H4: volcar `31mus/Oscuro` a `packages/design-tokens`.

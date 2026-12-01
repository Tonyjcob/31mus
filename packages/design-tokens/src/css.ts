// Convierte el JSON exportado de Penpot en variables CSS (ADR-0006 §5).
// Nombres: `bg.app` → `--bg-app`, `UI/Body Strong` → `--type-ui-body-strong`.

export interface PenpotToken {
  readonly name: string;
  readonly type: string;
  readonly value: string | readonly string[];
}

export interface PenpotTypography {
  readonly name: string;
  readonly fontFamily: string;
  readonly fontSize: string;
  readonly fontWeight: string;
  readonly lineHeight: string;
  readonly letterSpacing: string;
}

export interface ShadowLayer {
  readonly inset?: boolean;
  readonly x: number;
  readonly y: number;
  readonly blur: number;
  readonly spread: number;
  /** Hexadecimal o referencia a un token de color: `{action.primary-shade}`. */
  readonly color: string;
  readonly opacity: number;
}

export interface PenpotEffect {
  readonly name: string;
  readonly from: string;
  readonly layers: readonly ShadowLayer[];
}

export interface PenpotExport {
  readonly source: {
    readonly file: string;
    readonly set: string;
    readonly exported: string;
    readonly note: string;
  };
  readonly tokens: readonly PenpotToken[];
  readonly typography: readonly PenpotTypography[];
  readonly effects: readonly PenpotEffect[];
}

const HEX = /^#[0-9A-Fa-f]{6}$/;
const REFERENCE = /^\{([a-z0-9.-]+)\}$/;
const PIXEL_TYPES = new Set(['spacing', 'borderRadius']);

/** `bg.app` → `bg-app`; `UI/Body Strong` → `ui-body-strong`. */
export function kebab(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[./\s]+/g, '-');
}

/** Nombre de la variable CSS de un token o efecto: `bg.app` → `--bg-app`. */
export function cssVarName(token: string): string {
  return `--${kebab(token)}`;
}

/** Nombre de la variable CSS de un estilo de texto: `UI/Body` → `--type-ui-body`. */
export function typeVarName(style: string): string {
  return `--type-${kebab(style)}`;
}

function scalar(token: PenpotToken): string {
  if (typeof token.value !== 'string') {
    throw new Error(`El token ${token.name} debería tener un valor simple`);
  }
  return token.value;
}

/** Las fuentes se sirven con @fontsource-variable, que añade « Variable» al nombre. */
function fontStack(families: readonly string[]): string {
  const names = families.flatMap((family) => [`"${family} Variable"`, `"${family}"`]);
  return [...names, 'system-ui', 'sans-serif'].join(', ');
}

function tokenValue(token: PenpotToken): string {
  switch (token.type) {
    case 'color': {
      const value = scalar(token);
      if (!HEX.test(value)) throw new Error(`Color no válido en ${token.name}: ${value}`);
      return value.toUpperCase();
    }
    case 'fontFamilies':
      return fontStack(typeof token.value === 'string' ? [token.value] : token.value);
    default: {
      if (!PIXEL_TYPES.has(token.type)) {
        throw new Error(`Tipo de token sin conversión a CSS: ${token.type} (${token.name})`);
      }
      const value = scalar(token);
      if (!/^\d+$/.test(value)) throw new Error(`Medida no válida en ${token.name}: ${value}`);
      return `${value}px`;
    }
  }
}

function px(value: number): string {
  return value === 0 ? '0' : `${String(value)}px`;
}

function layerColor(layer: ShadowLayer, colors: ReadonlySet<string>): string {
  const reference = REFERENCE.exec(layer.color);
  if (reference?.[1] !== undefined) {
    if (!colors.has(reference[1]))
      throw new Error(`Referencia a un color que no existe: ${layer.color}`);
    if (layer.opacity !== 1)
      throw new Error(`Una referencia de color no admite opacidad (${layer.color})`);
    return `var(${cssVarName(reference[1])})`;
  }
  if (!HEX.test(layer.color)) throw new Error(`Color de sombra no válido: ${layer.color}`);
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(layer.color.slice(i, i + 2), 16));
  return `rgb(${String(r)} ${String(g)} ${String(b)} / ${String(layer.opacity)})`;
}

function shadow(effect: PenpotEffect, colors: ReadonlySet<string>): string {
  return effect.layers
    .map((layer) =>
      [
        layer.inset === true ? 'inset' : '',
        px(layer.x),
        px(layer.y),
        px(layer.blur),
        px(layer.spread),
        layerColor(layer, colors),
      ]
        .filter(Boolean)
        .join(' '),
    )
    .join(', ');
}

/** Todas las variables, en orden: tokens, estilos de texto y efectos. Lanza si algo no cuadra. */
export function cssVariables(file: PenpotExport): ReadonlyMap<string, string> {
  const vars = new Map<string, string>();
  const add = (name: string, value: string): void => {
    if (vars.has(name)) throw new Error(`Variable CSS repetida: ${name}`);
    vars.set(name, value);
  };

  for (const token of file.tokens) add(cssVarName(token.name), tokenValue(token));

  const familyToken = new Map<string, string>();
  for (const token of file.tokens) {
    if (token.type !== 'fontFamilies') continue;
    const first = typeof token.value === 'string' ? token.value : token.value[0];
    if (first !== undefined) familyToken.set(first, token.name);
  }
  for (const style of file.typography) {
    const family = familyToken.get(style.fontFamily);
    if (family === undefined) {
      throw new Error(`El estilo ${style.name} usa una fuente sin token: ${style.fontFamily}`);
    }
    const name = typeVarName(style.name);
    const font = `${style.fontWeight} ${style.fontSize}px/${style.lineHeight}`;
    add(name, `${font} var(${cssVarName(family)})`);
    add(`${name}-tracking`, px(Number(style.letterSpacing)));
  }

  const colors = new Set(file.tokens.filter((t) => t.type === 'color').map((t) => t.name));
  for (const effect of file.effects) add(cssVarName(effect.name), shadow(effect, colors));

  return vars;
}

/** Hoja `tokens.css`: las variables en `:root`. */
export function buildCss(file: PenpotExport): string {
  const lines = [...cssVariables(file)].map(([name, value]) => `  ${name}: ${value};`);
  const source = `${file.source.set}, exportado de Penpot el ${file.source.exported}`;
  return [
    `/* Generado por @31mus/design-tokens desde ${source}. No editar a mano. */`,
    ':root {',
    ...lines,
    '}',
    '',
  ].join('\n');
}

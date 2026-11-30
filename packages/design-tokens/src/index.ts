// Tokens de diseño del conjunto `31mus/Oscuro` de Penpot (docs/DISENO.md, ADR-0006 §5).
// La web importa `@31mus/design-tokens/tokens.css`; desde TS solo se piden variables por nombre.
import penpotExport from './penpot/31mus-oscuro.json' with { type: 'json' };

import { cssVarName, cssVariables, typeVarName, type PenpotExport } from './css.js';

export { buildCss, cssVarName, cssVariables, kebab, typeVarName } from './css.js';
export type {
  PenpotEffect,
  PenpotExport,
  PenpotToken,
  PenpotTypography,
  ShadowLayer,
} from './css.js';

/** El JSON tal como se exportó de Penpot. */
export const penpot: PenpotExport = penpotExport;

const variables = cssVariables(penpot);

/**
 * `var(--bg-app)` para un token o efecto y `var(--type-ui-body)` para un estilo de texto
 * (los que llevan `/`). Lanza si no existe.
 */
export function cssVar(token: string): string {
  const name = token.includes('/') ? typeVarName(token) : cssVarName(token);
  if (!variables.has(name)) throw new Error(`Token desconocido: ${token}`);
  return `var(${name})`;
}

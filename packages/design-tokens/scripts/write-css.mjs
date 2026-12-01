// Escribe dist/tokens.css a partir del JSON de Penpot. Se ejecuta tras `tsc` (script build).
import { writeFile } from 'node:fs/promises';

import { buildCss, penpot } from '../dist/index.js';

const target = new URL('../dist/tokens.css', import.meta.url);
await writeFile(target, buildCss(penpot), 'utf8');

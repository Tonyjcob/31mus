// Servidor de juego para los tests de integración de otros paquetes (ADR-0006 §11): la web lo
// lanza como proceso aparte, sin importar nada de `game`. Identidad de desarrollo, tiempos cortos y
// log de partidas en memoria.
//   pnpm --filter @31mus/game serve:test --port 25700 [--timing fast|e2e]
// Escribe `SERVE_TEST_READY <url>` cuando escucha y se cierra al cerrarse su entrada estándar (así
// muere con el proceso que lo lanzó, también en Windows) o con SIGINT/SIGTERM.
import { parseArgs } from 'node:util';

import { DEFAULT_GAME_PORT } from '@31mus/shared';

import { devIdentityVerifier } from '../identity/dev-identity.js';
import { createLogger } from '../infra/logger.js';
import { cryptoRng } from '../infra/rng.js';
import { MemoryMatchLogStore } from '../match-log/memory-store.js';
import { createGameServer } from '../server.js';
import { scriptArgs } from './cli-room.js';
import { isTimingName, TIMINGS } from './fast-timing.js';

/** Línea que espera quien lanza el proceso para saber que ya acepta conexiones. */
export const READY_LINE = 'SERVE_TEST_READY';

const { values } = parseArgs({
  args: scriptArgs(),
  options: {
    port: { type: 'string', default: String(DEFAULT_GAME_PORT + 2) },
    timing: { type: 'string', default: 'fast' },
  },
});
if (!isTimingName(values.timing)) {
  throw new Error(`--timing debe ser ${Object.keys(TIMINGS).join(' o ')}`);
}

const host = '127.0.0.1';
const port = Number(values.port);
const server = createGameServer({
  production: false,
  identity: devIdentityVerifier,
  rng: cryptoRng,
  logger: createLogger({ level: 'warn' }),
  matchLog: new MemoryMatchLogStore(),
  timing: TIMINGS[values.timing],
});
await server.listen(port, host);
console.log(`${READY_LINE} http://${host}:${String(port)}`);

let closing = false;
async function shutdown(): Promise<void> {
  if (closing) return;
  closing = true;
  await server.gracefullyShutdown(false);
  process.exit(0);
}

process.stdin.on('end', () => void shutdown());
process.stdin.resume();
process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());

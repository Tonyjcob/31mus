// Arranca el servidor de juego real para `pnpm test:integration` (ADR-0006 §11). Se lanza como
// proceso aparte (`pnpm --filter @31mus/game serve:test`): la web no importa nada de `game`.
// El servidor se cierra solo cuando se cierra su entrada estándar.
import { spawn } from 'node:child_process';

const PORT = 25_700;
const READY_LINE = 'SERVE_TEST_READY';
const START_TIMEOUT_MS = 60_000;

/** @param {import('vitest/node').TestProject} project */
export default async function setup(project) {
  const args = ['--filter', '@31mus/game', 'serve:test', '--port', String(PORT)];
  const stdio = /** @type {const} */ (['pipe', 'pipe', 'inherit']);
  // En Windows `pnpm` es un .cmd y necesita la shell; la orden es fija, sin datos de fuera.
  const child =
    process.platform === 'win32'
      ? spawn(['pnpm', ...args].join(' '), { shell: true, stdio })
      : spawn('pnpm', args, { stdio });

  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('El servidor de juego no arrancó a tiempo'));
    }, START_TIMEOUT_MS);
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += String(chunk);
      const line = output.split('\n').find((l) => l.startsWith(READY_LINE));
      if (line !== undefined) {
        clearTimeout(timer);
        resolve(line.slice(READY_LINE.length).trim());
      }
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`El servidor de juego terminó antes de arrancar (código ${String(code)})`));
    });
  });

  project.provide('gameUrl', url);

  return async () => {
    const exited = new Promise((resolve) => child.once('exit', resolve));
    child.stdin.end();
    await exited;
  };
}

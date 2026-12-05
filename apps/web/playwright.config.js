// Pruebas E2E con navegador (`pnpm test:e2e`, CLAUDE.md §9): la web de Vite contra el servidor de
// juego de pruebas (`serve:test --timing e2e`), cada uno en su puerto para no chocar con `pnpm dev`.
// El servidor de juego se cierra solo al cerrarse su entrada estándar, que Playwright mantiene abierta.
import { defineConfig, devices } from '@playwright/test';

const HOST = '127.0.0.1';
const GAME_PORT = 25_701;
const WEB_PORT = 25_702;
const CI = process.env.CI !== undefined;

export default defineConfig({
  testDir: './e2e',
  // Comparten un servidor de juego: de una en una, para que el listado de partidas sea predecible.
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  timeout: 90_000,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://${HOST}:${String(WEB_PORT)}`,
    viewport: { width: 1440, height: 900 },
    locale: 'es-ES',
    // Sin animar el recuento, el fin de mano se ve entero a la vez (D28).
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'game',
      command: `pnpm --filter @31mus/game serve:test --port ${String(GAME_PORT)} --timing e2e`,
      wait: { stdout: /SERVE_TEST_READY/ },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      name: 'web',
      command: 'pnpm exec vite',
      url: `http://${HOST}:${String(WEB_PORT)}`,
      env: {
        HOST,
        WEB_PORT: String(WEB_PORT),
        VITE_GAME_URL: `http://${HOST}:${String(GAME_PORT)}`,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});

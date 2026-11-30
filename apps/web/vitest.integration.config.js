// Tests de integración de la web contra el servidor de juego real (`pnpm test:integration`).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/integration/**/*.test.ts'],
    globalSetup: ['./integration.setup.js'],
    testTimeout: 120_000,
    hookTimeout: 60_000,
  },
});

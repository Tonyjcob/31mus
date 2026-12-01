import react from '@vitejs/plugin-react';

import { createVitestConfig } from '@31mus/config/vitest';

/** @param {number} value */
const all = (value) => ({ lines: value, branches: value, functions: value, statements: value });

export default createVitestConfig({
  environment: 'jsdom',
  overrides: {
    plugins: [react()],
    test: {
      // Los de integración necesitan el servidor de juego: `pnpm test:integration`.
      exclude: ['src/integration/**', 'node_modules/**'],
      coverage: {
        // `room-port.ts` adapta el SDK de Colyseus: lo cubre el test de integración.
        exclude: ['src/main.tsx', 'src/net/room-port.ts', 'src/integration/**', 'src/assets/**'],
        // ADR-0006 §11: estado y red ≥ 90 %, la web entera ≥ 75 %.
        thresholds: { ...all(75), 'src/store/**': all(90), 'src/net/**': all(90) },
      },
    },
  },
});

import { describe, expect, it } from 'vitest';

import { readConfig } from './config';

describe('configuración del cliente', () => {
  it('lee VITE_GAME_URL o usa el servidor local', () => {
    expect(readConfig({}).gameUrl).toBe('http://127.0.0.1:2567');
    expect(readConfig({ VITE_GAME_URL: 'https://juego.31mus.test' }).gameUrl).toBe(
      'https://juego.31mus.test',
    );
    expect(() => readConfig({ VITE_GAME_URL: 'no-es-url' })).toThrow('VITE_GAME_URL');
  });
});

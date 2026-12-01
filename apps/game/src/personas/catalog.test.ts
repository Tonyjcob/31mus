import { BOT_PERSONAS } from '@31mus/bots';
import { personasResponseSchema } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import { personasResponse } from './catalog.js';

describe('catálogo de personajes', () => {
  it('saca los cinco personajes del catálogo de bots, en su orden, con el neutro marcado', () => {
    const { personas } = personasResponse();
    expect(personas.map((p) => p.id)).toEqual(BOT_PERSONAS.map((p) => p.id));
    expect(personas.filter((p) => p.neutral).map((p) => p.id)).toEqual(['neutro']);
  });

  it('barras = rasgo × 5 redondeado hacia arriba (Faroles, Envites, Órdagos)', () => {
    const bars = Object.fromEntries(personasResponse().personas.map((p) => [p.id, p.bars]));
    expect(bars).toEqual({
      abuelo: { faroles: 1, envites: 2, ordagos: 1 },
      faraona: { faroles: 3, envites: 5, ordagos: 5 },
      pollo: { faroles: 5, envites: 4, ordagos: 3 },
      rosario: { faroles: 1, envites: 3, ordagos: 2 },
      neutro: { faroles: 3, envites: 3, ordagos: 3 },
    });
  });

  it('cumple el esquema de shared y no expone los parámetros del bot', () => {
    const response = personasResponse();
    expect(personasResponseSchema.parse(response)).toEqual(response);
    expect(JSON.stringify(response)).not.toMatch(/style|bluffRate|caution|cutTendency/);
  });
});

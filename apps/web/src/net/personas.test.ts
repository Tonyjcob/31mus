import { describe, expect, it, vi } from 'vitest';

import { personasLoader } from './personas';

const ABUELO = {
  id: 'abuelo',
  name: 'El Abuelo',
  description: 'Conservador.',
  neutral: false,
  bars: { faroles: 1, envites: 2, ordagos: 1 },
};

function respond(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status })));
}

describe('GET /personas', () => {
  it('pide el catálogo al servidor de juego y lo valida', async () => {
    const fetchFn = respond({ personas: [ABUELO] });
    await expect(personasLoader('http://127.0.0.1:2567', fetchFn)()).resolves.toEqual([ABUELO]);
    expect(fetchFn).toHaveBeenCalledWith('http://127.0.0.1:2567/personas', expect.anything());
  });

  it('falla si el servidor responde con error o con datos que no cumplen el esquema', async () => {
    await expect(personasLoader('http://x.test', respond({}, 503))()).rejects.toThrow('503');
    const broken = respond({ personas: [{ ...ABUELO, bars: { faroles: 9 } }] });
    await expect(personasLoader('http://x.test', broken)()).rejects.toThrow();
  });
});

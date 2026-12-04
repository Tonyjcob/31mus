import { describe, expect, it, vi } from 'vitest';

import { roomsApi } from './rooms';

const ROOM = {
  roomId: 'sala-1',
  mode: '2v2',
  visibility: 'private',
  status: 'lobby',
  seats: [
    { kind: 'human', nickname: 'Maite' },
    { kind: 'empty', nickname: '' },
    { kind: 'empty', nickname: '' },
    { kind: 'empty', nickname: '' },
  ],
  spectators: 0,
  score: null,
};

function respond(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status })));
}

describe('GET /rooms', () => {
  it('pide el listado y lo valida', async () => {
    const fetchFn = respond({ rooms: [ROOM] });
    await expect(roomsApi('http://127.0.0.1:2567', fetchFn).list()).resolves.toEqual([ROOM]);
    expect(fetchFn).toHaveBeenCalledWith('http://127.0.0.1:2567/rooms', expect.anything());
  });

  it('falla si el servidor responde con error o con datos que no cumplen el esquema', async () => {
    await expect(roomsApi('http://x.test', respond({}, 503)).list()).rejects.toThrow('503');
    const broken = respond({ rooms: [{ ...ROOM, mode: 'torneo' }] });
    await expect(roomsApi('http://x.test', broken).list()).rejects.toThrow();
  });
});

describe('POST /rooms/code', () => {
  it('manda el código y devuelve la sala', async () => {
    const fetchFn = respond({ roomId: 'sala-1', status: 'playing' });
    const found = await roomsApi('http://x.test', fetchFn).findByCode('K7M4QX');
    expect(found).toEqual({ ok: true, room: { roomId: 'sala-1', status: 'playing' } });
    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe('http://x.test/rooms/code');
    expect(init).toMatchObject({ method: 'POST', body: JSON.stringify({ code: 'K7M4QX' }) });
  });

  it('entrega los rechazos conocidos y falla con los desconocidos', async () => {
    const api = (body: unknown, status: number) => roomsApi('http://x.test', respond(body, status));
    await expect(api({ code: 'WRONG_CODE' }, 404).findByCode('AAAAAA')).resolves.toEqual({
      ok: false,
      code: 'WRONG_CODE',
    });
    await expect(api({ code: 'TOO_MANY_ATTEMPTS' }, 429).findByCode('AAAAAA')).resolves.toEqual({
      ok: false,
      code: 'TOO_MANY_ATTEMPTS',
    });
    await expect(api({ error: 'x' }, 500).findByCode('AAAAAA')).rejects.toThrow('500');
  });
});

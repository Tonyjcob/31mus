// Listado público de salas (`GET /rooms`): qué se ve de cada sala y que el código no sale nunca.
import {
  CLIENT_MESSAGES,
  ROOMS_PATH,
  SERVER_MESSAGES,
  roomsResponseSchema,
  type RoomsResponse,
} from '@31mus/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { TestClient, as, startTestServer, type TestBench } from '../testing/test-server.js';
import { roomSummary } from './room-listing.js';

let bench: TestBench;

beforeAll(async () => {
  bench = await startTestServer();
});

afterEach(async () => {
  await bench.colyseus.cleanup();
});

afterAll(async () => {
  await bench.shutdown();
});

async function fetchRooms(): Promise<{ raw: string; body: RoomsResponse }> {
  const res = await fetch(`http://127.0.0.1:${String(bench.port)}${ROOMS_PATH}`, {
    headers: { origin: 'http://localhost:5173' },
  });
  expect(res.status).toBe(200);
  expect(res.headers.get('access-control-allow-origin')).toBeTruthy();
  const raw = await res.text();
  return { raw, body: roomsResponseSchema.parse(JSON.parse(raw)) };
}

/** Pide el listado hasta que cumpla `ready` (los metadatos se publican sin esperar). */
async function roomsWhen(ready: (body: RoomsResponse) => boolean) {
  const deadline = Date.now() + 2_000;
  for (;;) {
    const result = await fetchRooms();
    if (ready(result.body)) return result;
    if (Date.now() > deadline) throw new Error('El listado no llegó al estado esperado.');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('GET /rooms', () => {
  it('sin salas devuelve una lista vacía', async () => {
    const { body } = await fetchRooms();
    expect(body).toEqual({ rooms: [] });
  });

  it('lista las salas con sus asientos, espectadores y marcador', async () => {
    const ana = await TestClient.create(bench, as('ana', { mode: 'solo' }));
    const bea = await TestClient.create(bench, as('bea', { mode: '2v2' }));
    await TestClient.join(bench, ana.roomId, as('eva', { role: 'spectator' }));

    const { body } = await roomsWhen(
      (b) => b.rooms.length === 2 && b.rooms.some((r) => r.status === 'playing' && r.spectators),
    );
    const solo = body.rooms.find((r) => r.roomId === ana.roomId);
    expect(solo).toMatchObject({
      mode: 'solo',
      visibility: 'public',
      status: 'playing',
      spectators: 1,
      score: { points: [0, 0], games: [0, 0] },
    });
    expect(solo?.seats.map((s) => s.kind)).toEqual(['human', 'bot', 'bot', 'bot']);
    expect(solo?.seats[0]).toEqual({ kind: 'human', nickname: 'ana' });

    expect(body.rooms.find((r) => r.roomId === bea.roomId)).toEqual({
      roomId: bea.roomId,
      mode: '2v2',
      visibility: 'public',
      status: 'lobby',
      seats: [
        { kind: 'empty', nickname: '' },
        { kind: 'empty', nickname: '' },
        { kind: 'empty', nickname: '' },
        { kind: 'empty', nickname: '' },
      ],
      spectators: 0,
      score: null,
    });
  });

  it('lista las salas privadas, pero nunca su código', async () => {
    const ana = await TestClient.create(bench, as('ana', { mode: '2v2', visibility: 'private' }));
    const you = await ana.waitFor<{ code: string | null }>(SERVER_MESSAGES.you);
    const code = you.code ?? '';
    expect(code).toHaveLength(6);
    ana.send(CLIENT_MESSAGES.takeSeat, { seat: 0 });

    const { raw, body } = await roomsWhen((b) => b.rooms[0]?.seats[0].kind === 'human');
    expect(body.rooms).toHaveLength(1);
    expect(body.rooms[0]).toMatchObject({ roomId: ana.roomId, visibility: 'private' });
    expect(raw).not.toContain(code);
    expect(raw).not.toContain(code.toLowerCase());
    expect(raw).not.toMatch(/"(code|hasCode|seatsTaken)"/);
  });
});

describe('roomSummary', () => {
  const metadata = {
    mode: 'solo',
    visibility: 'public',
    hasCode: false,
    seatsTaken: 1,
    seats: [
      { kind: 'human', nickname: 'ana' },
      { kind: 'bot', nickname: 'Pollo' },
      { kind: 'bot', nickname: 'Abuelo' },
      { kind: 'bot', nickname: 'Faraona' },
    ],
    spectators: 0,
    status: 'playing',
    score: { points: [5, 0], games: [0, 1] },
  };

  it('copia solo los campos del listado', () => {
    const summary = roomSummary('sala', metadata);
    expect(summary).toMatchObject({ roomId: 'sala', status: 'playing' });
    expect(summary).not.toHaveProperty('hasCode');
    expect(summary).not.toHaveProperty('seatsTaken');
  });

  it('no lista las salas terminadas ni las que aún no tienen metadatos', () => {
    expect(roomSummary('sala', { ...metadata, status: 'finished' })).toBeNull();
    expect(roomSummary('sala', undefined)).toBeNull();
  });
});

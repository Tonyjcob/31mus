import { describe, expect, it } from 'vitest';

import { roomsResponseSchema, type RoomSummary } from './rooms.js';

const empty = { kind: 'empty', nickname: '' } as const;

const lobby: RoomSummary = {
  roomId: 'sala1',
  mode: '2v2',
  visibility: 'private',
  status: 'lobby',
  seats: [{ kind: 'human', nickname: 'ana' }, empty, empty, empty],
  spectators: 0,
  score: null,
};

describe('listado de salas', () => {
  it('acepta una sala en el lobby y otra en juego con marcador', () => {
    const playing = {
      ...lobby,
      roomId: 'sala2',
      visibility: 'public',
      status: 'playing',
      spectators: 2,
      score: { points: [12, 30], games: [1, 0] },
    };
    expect(roomsResponseSchema.parse({ rooms: [lobby, playing] }).rooms).toHaveLength(2);
  });

  it('descarta campos que no son del listado, como el código', () => {
    const parsed = roomsResponseSchema.parse({ rooms: [{ ...lobby, code: 'ABC234' }] });
    expect(parsed.rooms[0]).not.toHaveProperty('code');
  });

  it('rechaza asientos de más, marcadores negativos y modos desconocidos', () => {
    const bad = [
      { ...lobby, seats: [...lobby.seats, empty] },
      { ...lobby, score: { points: [-1, 0], games: [0, 0] } },
      { ...lobby, mode: 'torneo' },
    ];
    for (const room of bad)
      expect(roomsResponseSchema.safeParse({ rooms: [room] }).success).toBe(false);
  });
});

// Salas del listado (`GET /rooms`) para los tests de Inicio, Jugar → Casual y Partidas.
import type { ListedSeat, RoomSummary } from '@31mus/shared';

export const EMPTY_SEAT: ListedSeat = { kind: 'empty', nickname: '' };

export const human = (nickname: string): ListedSeat => ({ kind: 'human', nickname });
export const bot = (nickname: string): ListedSeat => ({ kind: 'bot', nickname });

/** Sala de cuatro personas pública en el lobby con Maite sentada; se cambia lo que haga falta. */
export function listedRoom(overrides: Partial<RoomSummary> = {}): RoomSummary {
  return {
    roomId: 'sala-1',
    mode: '2v2',
    visibility: 'public',
    status: 'lobby',
    seats: [human('Maite'), EMPTY_SEAT, EMPTY_SEAT, EMPTY_SEAT],
    spectators: 0,
    score: null,
    ...overrides,
  };
}

/** Partida en juego: Maite e Iñaki contra Ane y Jon, 12 a 7 en el primer juego. */
export function playingRoom(overrides: Partial<RoomSummary> = {}): RoomSummary {
  return listedRoom({
    roomId: 'sala-9',
    status: 'playing',
    seats: [human('Maite'), human('Ane'), human('Iñaki'), human('Jon')],
    score: { points: [12, 7], games: [0, 0] },
    ...overrides,
  });
}

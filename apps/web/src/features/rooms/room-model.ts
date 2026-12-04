// Qué se pinta de cada sala del listado (`GET /rooms`). Solo presentación: quién entra y cuándo
// empieza lo decide el servidor; aquí se cuenta lo que ya trae el listado.
import { HUMANS_REQUIRED, MAX_SPECTATORS, type RoomSummary } from '@31mus/shared';

import { es } from '../../i18n/es';

/** Pareja 0 = asientos 0 y 2; pareja 1 = asientos 1 y 3 (CLAUDE.md §6). */
export type Pair = 0 | 1;

export interface SeatDot {
  readonly pair: Pair;
  /** Ocupado por un humano o, en «Tú y un amigo», reservado para un bot. */
  readonly taken: boolean;
}

/** Sala que espera gente en el lobby (las `solo` empiezan al instante: no se listan aquí). */
export function isLooking(room: RoomSummary): boolean {
  return room.status === 'lobby' && room.mode !== 'solo' && room.mode !== 'ranked';
}

/** Partida empezada (en pausa también cuenta: se puede mirar). */
export function isPlaying(room: RoomSummary): boolean {
  return room.status === 'playing' || room.status === 'paused';
}

export function humansSeated(room: RoomSummary): number {
  return room.seats.filter((seat) => seat.kind === 'human').length;
}

export function missingPlayers(room: RoomSummary): number {
  return Math.max(0, HUMANS_REQUIRED[room.mode] - humansSeated(room));
}

/** «Sala de Maite»: la del primer humano sentado. */
export function roomTitle(room: RoomSummary): string {
  const first = room.seats.find((seat) => seat.kind === 'human');
  return first === undefined ? es.list.emptyRoom : es.list.roomOf(first.nickname);
}

/**
 * Pareja de los humanos en «Tú y un amigo»: la del primero que se sentó. La otra la jugarán bots
 * y se pinta ocupada.
 */
function humanPair(room: RoomSummary): Pair | null {
  if (room.mode !== 'duo_vs_bots') return null;
  const index = room.seats.findIndex((seat) => seat.kind === 'human');
  return index === -1 ? 0 : ((index % 2) as Pair);
}

/** Puntos de los asientos en el orden de Penpot: la pareja 0 (0 y 2) y luego la 1 (1 y 3). */
export function seatDots(room: RoomSummary): readonly SeatDot[] {
  const humans = humanPair(room);
  return ([0, 2, 1, 3] as const).map((seat) => {
    const pair = (seat % 2) as Pair;
    const taken = room.seats[seat].kind !== 'empty' || (humans !== null && pair !== humans);
    return { pair, taken };
  });
}

export function roomDetail(room: RoomSummary): string {
  const mode = room.mode === 'ranked' ? '2v2' : room.mode;
  return es.list.detail(mode, missingPlayers(room));
}

export function pairName(room: RoomSummary, pair: Pair): string {
  const [a, b] = pair === 0 ? [room.seats[0], room.seats[2]] : [room.seats[1], room.seats[3]];
  return es.list.pair(a.nickname, b.nickname);
}

export function spectatorsFull(room: RoomSummary): boolean {
  return room.spectators >= MAX_SPECTATORS;
}

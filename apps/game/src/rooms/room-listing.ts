// Listado público de salas (`GET /rooms`, CLAUDE.md §7): cada sala publica sus metadatos con
// `roomMetadata` y el listado los copia campo a campo con `roomSummarySchema`, que descarta todo
// lo demás. Las privadas salen en el listado; su código no sale nunca.
import {
  MUS_ROOM_NAME,
  roomSummarySchema,
  type ListedSeat,
  type RoomSummary,
  type RoomVisibility,
  type RoomsResponse,
} from '@31mus/shared';
import { matchMaker } from '@colyseus/core';

import type { SeatOccupant } from '../table/lobby.js';
import type { Table } from '../table/table.js';
import { seatFields } from './room-state.js';
import type { MusRoomMetadata } from './room-types.js';

export interface MetadataSource {
  readonly table: Table;
  readonly visibility: RoomVisibility;
  readonly hasCode: boolean;
  readonly spectators: number;
}

/** Metadatos públicos de la sala: asientos, estado, espectadores y marcador. */
export function roomMetadata({
  table,
  visibility,
  hasCode,
  spectators,
}: MetadataSource): MusRoomMetadata {
  const { lobby, status, score } = table;
  const [s0, s1, s2, s3] = lobby.occupants;
  return {
    mode: lobby.mode,
    visibility,
    hasCode,
    seatsTaken: lobby.humansSeated(),
    seats: [listedSeat(s0), listedSeat(s1), listedSeat(s2), listedSeat(s3)],
    spectators,
    status,
    score,
  };
}

function listedSeat(occupant: SeatOccupant): ListedSeat {
  const { kind, nickname } = seatFields(occupant);
  return { kind, nickname };
}

const listedFieldsSchema = roomSummarySchema.omit({ roomId: true });

/**
 * Resumen de una sala para el listado, o `null` si no se lista: la que ya terminó o la que aún
 * no ha publicado sus metadatos (se está creando).
 */
export function roomSummary(roomId: string, metadata: unknown): RoomSummary | null {
  const fields = listedFieldsSchema.safeParse(metadata);
  if (!fields.success || fields.data.status === 'finished') return null;
  return { roomId, ...fields.data };
}

/** Salas abiertas de este proceso, de la más antigua a la más nueva. */
export async function listRooms(): Promise<RoomsResponse> {
  const caches = await matchMaker.query({ name: MUS_ROOM_NAME }, { createdAt: 'asc' });
  return {
    rooms: caches.flatMap((cache) => roomSummary(cache.roomId, cache.metadata) ?? []),
  };
}

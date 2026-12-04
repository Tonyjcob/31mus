// Tipos de la sala de mus y rechazo al unirse.
import type { PerSeat, Rng } from '@31mus/engine';
import type {
  ListedSeat,
  RoomErrorCode,
  RoomMode,
  RoomScore,
  RoomStatus,
  RoomVisibility,
} from '@31mus/shared';
import { ErrorCode, ServerError } from '@colyseus/core';

import type { IdentityVerifier } from '../identity/identity.js';
import type { Logger } from '../infra/logger.js';
import type { MatchLogStore } from '../match-log/match-log.js';
import type { TableTiming } from '../table/table-session.js';

/** Dependencias que inyecta el servidor (nunca vienen del cliente). */
export interface MusRoomDeps {
  readonly identity: IdentityVerifier;
  readonly rng: Rng;
  readonly logger: Logger;
  /** Dónde se guarda el log de cada partida (ADR-0004 §4). */
  readonly matchLog: MatchLogStore;
  /** Tiempos de la mesa; los tests los acortan. */
  readonly timing?: Partial<TableTiming>;
}

/**
 * Metadatos de la sala para el listado (CLAUDE.md §7). Solo datos públicos: nunca el código de
 * una sala privada. `GET /rooms` copia de aquí los campos de `roomSummarySchema`.
 */
export interface MusRoomMetadata {
  readonly mode: RoomMode;
  readonly visibility: RoomVisibility;
  readonly hasCode: boolean;
  readonly seatsTaken: number;
  readonly seats: PerSeat<ListedSeat>;
  readonly spectators: number;
  readonly status: RoomStatus;
  readonly score: RoomScore | null;
}

/** Rechazo al unirse: el cliente recibe el código de error en el mensaje. */
export function reject(code: RoomErrorCode): ServerError {
  return new ServerError(ErrorCode.AUTH_FAILED, code);
}

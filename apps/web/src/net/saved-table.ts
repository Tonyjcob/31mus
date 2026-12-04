// Mesa abierta en esta pestaña, para recuperarla al recargar (`sessionStorage`, ADR-0006 §1): la
// sala, el token de reconexión y cómo se entró (jugador o espectador, y el código si es privada),
// porque sin token hay que volver a entrar igual.
import { CLIENT_ROLES, type ClientRole } from '@31mus/shared';

import type { KeyValueStore } from './storage';

export const TABLE_SESSION_KEY = '31mus.table';

/** Cómo se entra en una sala. */
export interface RoomAccess {
  readonly role: ClientRole;
  /** Código de la sala privada (en mayúsculas), o `null`. */
  readonly code: string | null;
}

export interface SavedTable extends RoomAccess {
  readonly roomId: string;
  readonly token: string;
}

export const PLAYER_ACCESS: RoomAccess = { role: 'player', code: null };

function isRole(value: unknown): value is ClientRole {
  return CLIENT_ROLES.some((role) => role === value);
}

/** Lo guardado, o `null` si no hay nada o está corrupto. Sin rol, es de un jugador (H4). */
export function readSaved(session: KeyValueStore): SavedTable | null {
  const raw = session.get(TABLE_SESSION_KEY);
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { roomId, token, role, code } = value as Record<string, unknown>;
    if (typeof roomId !== 'string' || typeof token !== 'string') return null;
    return {
      roomId,
      token,
      role: isRole(role) ? role : 'player',
      code: typeof code === 'string' ? code : null,
    };
  } catch {
    // Dato corrupto: como si no hubiera nada.
    return null;
  }
}

export function writeSaved(session: KeyValueStore, saved: SavedTable): void {
  session.set(TABLE_SESSION_KEY, JSON.stringify(saved));
}

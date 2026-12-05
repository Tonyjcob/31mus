// Listado de salas y búsqueda por código falsos (tests de pantallas y de la sesión).
import type { RoomStatus, RoomSummary } from '@31mus/shared';

import type { RoomsApi } from '../net/rooms';

export interface FakeRoomsApi extends RoomsApi {
  /** Salas que devuelve `list()`; se pueden cambiar entre llamadas. */
  rooms: readonly RoomSummary[];
  readonly lookups: string[];
}

/** `codes`: código → sala y estado. Cualquier otro código es `WRONG_CODE`. */
export function fakeRoomsApi(
  rooms: readonly RoomSummary[] = [],
  codes: Readonly<Record<string, { roomId: string; status: RoomStatus }>> = {},
): FakeRoomsApi {
  const api: FakeRoomsApi = {
    rooms,
    lookups: [],
    list: () => Promise.resolve(api.rooms),
    findByCode: (code) => {
      api.lookups.push(code);
      const room = codes[code.trim().toUpperCase()];
      return Promise.resolve(
        room === undefined ? { ok: false, code: 'WRONG_CODE' } : { ok: true, room },
      );
    },
  };
  return api;
}

// Salas del servidor de juego por HTTP: el listado público (`GET /rooms`) y la búsqueda de una sala
// privada por su código (`POST /rooms/code`). Las respuestas se validan con los esquemas de
// `shared`; el `fetch` se inyecta para los tests.
import {
  ROOMS_PATH,
  ROOM_BY_CODE_PATH,
  roomByCodeErrorSchema,
  roomByCodeResponseSchema,
  roomsResponseSchema,
  type RoomByCodeError,
  type RoomByCodeResponse,
  type RoomSummary,
} from '@31mus/shared';

export type CodeLookup =
  | { readonly ok: true; readonly room: RoomByCodeResponse }
  | { readonly ok: false; readonly code: RoomByCodeError['code'] };

export interface RoomsApi {
  list(): Promise<readonly RoomSummary[]>;
  /** Busca la sala de un código. Falla (excepción) solo si el servidor no responde bien. */
  findByCode(code: string): Promise<CodeLookup>;
}

export function roomsApi(gameUrl: string, fetchFn: typeof fetch = fetch): RoomsApi {
  const listUrl = new URL(ROOMS_PATH, gameUrl).toString();
  const codeUrl = new URL(ROOM_BY_CODE_PATH, gameUrl).toString();
  return {
    list: async () => {
      const response = await fetchFn(listUrl, { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`GET ${ROOMS_PATH}: ${String(response.status)}`);
      return roomsResponseSchema.parse(await response.json()).rooms;
    },
    findByCode: async (code) => {
      const response = await fetchFn(codeUrl, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const body: unknown = await response.json();
      if (response.ok) return { ok: true, room: roomByCodeResponseSchema.parse(body) };
      const error = roomByCodeErrorSchema.safeParse(body);
      if (!error.success) throw new Error(`POST ${ROOM_BY_CODE_PATH}: ${String(response.status)}`);
      return { ok: false, code: error.data.code };
    },
  };
}

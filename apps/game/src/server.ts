// Servidor de juego: Colyseus con la sala de mus, `/health` (ADR-0004), el catálogo de personajes
// para el selector Contra bots (ADR-0006 §4) y el listado público de salas (CLAUDE.md §7).
// Colyseus añade las cabeceras CORS a todas las rutas.
import { MUS_ROOM_NAME, PERSONAS_PATH, ROOM_BY_CODE_PATH, ROOMS_PATH } from '@31mus/shared';
import {
  createEndpoint,
  createRouter,
  defineRoom,
  defineServer,
  type Server,
} from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';

import { personasResponse } from './personas/catalog.js';
import { CodeDirectory, requestIp } from './rooms/code-directory.js';
import { musRoomWith, type MusRoomDeps } from './rooms/mus-room.js';
import { listRooms } from './rooms/room-listing.js';

const SERVICE = 'game';

export interface GameServerOptions extends MusRoomDeps {
  readonly production: boolean;
}

export function createGameServer(options: GameServerOptions): Server {
  if (options.production && options.identity.devOnly) {
    throw new Error('La identidad de desarrollo no se puede usar en producción (ADR-0004 §3).');
  }
  const health = createEndpoint('/health', { method: ['GET', 'HEAD'] }, (ctx) =>
    Promise.resolve(ctx.json({ status: 'ok', service: SERVICE })),
  );
  const catalog = personasResponse();
  const personas = createEndpoint(PERSONAS_PATH, { method: 'GET' }, (ctx) =>
    Promise.resolve(ctx.json(catalog)),
  );
  const rooms = createEndpoint(ROOMS_PATH, { method: 'GET' }, async (ctx) =>
    ctx.json(await listRooms()),
  );
  const codes = options.codes ?? new CodeDirectory({ now: () => Date.now() });
  const roomByCode = createEndpoint(ROOM_BY_CODE_PATH, { method: 'POST' }, (ctx) => {
    const found = codes.find(requestIp(ctx.request?.headers ?? new Headers()), ctx.body);
    if (found.ok) {
      return Promise.resolve(Response.json({ roomId: found.roomId, status: found.status }));
    }
    const status = { INVALID_MESSAGE: 400, WRONG_CODE: 404, TOO_MANY_ATTEMPTS: 429 }[found.code];
    return Promise.resolve(Response.json({ code: found.code }, { status }));
  });
  return defineServer({
    rooms: { [MUS_ROOM_NAME]: defineRoom(musRoomWith({ ...options, codes })) },
    routes: createRouter({ health, personas, rooms, roomByCode }),
    transport: new WebSocketTransport(),
    logger: options.logger,
    greet: false,
    gracefullyShutdown: false,
  });
}

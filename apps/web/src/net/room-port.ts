// Lo mínimo que el cliente usa de Colyseus (ADR-0006 §1). `game-client.ts` solo conoce estas
// interfaces: en los tests se sustituyen por una sala falsa y no se abre ningún socket.
import { MUS_ROOM_NAME } from '@31mus/shared';
import { ColyseusSDK, type Room } from '@colyseus/sdk';

export interface RoomPort {
  readonly roomId: string;
  readonly reconnectionToken: string;
  send(type: string, payload: unknown): void;
  onMessage(listener: (type: string, payload: unknown) => void): void;
  /** El estado sincronizado, ya convertido en objeto plano. */
  onState(listener: (state: unknown) => void): void;
  /** Se cortó la conexión; el SDK intenta reconectar solo. */
  onDrop(listener: () => void): void;
  onReconnect(listener: () => void): void;
  /** La sala terminó para este cliente (salida, cierre o reconexión fallida). */
  onLeave(listener: (code: number) => void): void;
  leave(): Promise<void>;
}

export interface MatchmakerPort {
  create(options: object): Promise<RoomPort>;
  joinById(roomId: string, options: object): Promise<RoomPort>;
  reconnect(token: string): Promise<RoomPort>;
}

interface Plain {
  toJSON(): unknown;
}

function isPlain(value: unknown): value is Plain {
  return typeof value === 'object' && value !== null && 'toJSON' in value;
}

function wrap(room: Room): RoomPort {
  return {
    get roomId() {
      return room.roomId;
    },
    get reconnectionToken() {
      return room.reconnectionToken;
    },
    send: (type, payload) => {
      room.send(type, payload);
    },
    onMessage: (listener) => {
      room.onMessage('*', (type, payload: unknown) => {
        listener(String(type), payload);
      });
    },
    onState: (listener) => {
      room.onStateChange((state: unknown) => {
        listener(isPlain(state) ? state.toJSON() : state);
      });
    },
    onDrop: (listener) => {
      room.onDrop(() => {
        listener();
      });
    },
    onReconnect: (listener) => {
      room.onReconnect(() => {
        listener();
      });
    },
    onLeave: (listener) => {
      room.onLeave((code) => {
        listener(code);
      });
    },
    leave: async () => {
      await room.leave();
    },
  };
}

/** Emparejamiento real contra el servidor de juego (`VITE_GAME_URL`). */
export function colyseusMatchmaker(url: string): MatchmakerPort {
  const sdk = new ColyseusSDK(url);
  return {
    create: async (options) => wrap(await sdk.create(MUS_ROOM_NAME, options)),
    joinById: async (roomId, options) => wrap(await sdk.joinById(roomId, options)),
    reconnect: async (token) => wrap(await sdk.reconnect(token)),
  };
}

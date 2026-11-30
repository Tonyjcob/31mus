// Único sitio que habla con el servidor de juego (ADR-0006 §1). Valida cada mensaje con los
// esquemas de `shared` antes de entregarlo y construye lo que sale con los esquemas del cliente.
// Lo que decide la partida lo decide el servidor: aquí solo se envían intenciones.
import type { Action, Seat } from '@31mus/engine';
import {
  CLIENT_MESSAGES,
  ROOM_ERROR_CODES,
  SERVER_MESSAGES,
  SERVER_MESSAGE_SCHEMAS,
  chatSendSchema,
  gameActionSchema,
  publicRoomStateSchema,
  reactionSendSchema,
  takeSeatSchema,
  type BotChoice,
  type DevIdentity,
  type PublicRoomState,
  type Reaction,
  type RoomErrorCode,
  type ServerMessagePayloads,
} from '@31mus/shared';

import type { MatchmakerPort, RoomPort } from './room-port';
import type { KeyValueStore } from './storage';

export type ConnectionStatus = 'connecting' | 'open' | 'reconnecting' | 'closed';

export type ServerMessageName = keyof ServerMessagePayloads;

/** Un mensaje del servidor ya validado. */
export type ServerMessage = {
  [K in ServerMessageName]: { readonly type: K; readonly payload: ServerMessagePayloads[K] };
}[ServerMessageName];

/** Todo lo que el cliente entrega al store, en el orden en que pasa. */
export type ClientEvent =
  | ServerMessage
  | { readonly type: 'room:state'; readonly payload: PublicRoomState }
  | { readonly type: 'connection'; readonly payload: { readonly status: ConnectionStatus } }
  | { readonly type: 'action:sent'; readonly payload: { readonly actionId: string } };

export type ClientListener = (event: ClientEvent, receivedAt: number) => void;

export interface ClientDeps {
  readonly matchmaker: MatchmakerPort;
  readonly session: KeyValueStore;
  readonly onEvent: ClientListener;
  readonly now?: () => number;
  readonly uuid?: () => string;
  readonly warn?: (message: string, detail?: unknown) => void;
}

/** Sala abierta en esta pestaña, para recuperarla al recargar (`sessionStorage`). */
export const TABLE_SESSION_KEY = '31mus.table';

interface SavedTable {
  readonly roomId: string;
  readonly token: string;
}

function readSaved(session: KeyValueStore): SavedTable | null {
  const raw = session.get(TABLE_SESSION_KEY);
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === 'object' &&
      value !== null &&
      'roomId' in value &&
      'token' in value &&
      typeof value.roomId === 'string' &&
      typeof value.token === 'string'
    ) {
      return { roomId: value.roomId, token: value.token };
    }
  } catch {
    // Dato corrupto: como si no hubiera nada.
  }
  return null;
}

function isServerMessage(type: string): type is ServerMessageName {
  return Object.hasOwn(SERVER_MESSAGE_SCHEMAS, type);
}

/** Código de error de sala de un rechazo al crear o unirse (Colyseus lo pone en el mensaje). */
export function roomErrorCode(error: unknown): RoomErrorCode | null {
  const message = error instanceof Error ? error.message : String(error);
  return ROOM_ERROR_CODES.find((code) => message.includes(code)) ?? null;
}

export class GameClient {
  private pending: string | null = null;
  private readonly now: () => number;
  private readonly uuid: () => string;
  private readonly warn: (message: string, detail?: unknown) => void;

  private constructor(
    private readonly room: RoomPort,
    private readonly deps: ClientDeps,
  ) {
    this.now = deps.now ?? Date.now;
    this.uuid = deps.uuid ?? (() => crypto.randomUUID());
    this.warn =
      deps.warn ??
      ((message, detail) => {
        console.warn(message, detail);
      });
    room.onMessage((type, payload) => {
      this.receive(type, payload);
    });
    room.onState((state) => {
      const parsed = publicRoomStateSchema.safeParse(state);
      if (parsed.success) this.emit({ type: 'room:state', payload: parsed.data });
      else this.warn('Estado de sala descartado: no cumple el esquema', parsed.error.issues);
    });
    room.onDrop(() => {
      this.emit({ type: 'connection', payload: { status: 'reconnecting' } });
    });
    room.onReconnect(() => {
      this.pending = null;
      this.save();
      this.emit({ type: 'connection', payload: { status: 'open' } });
    });
    room.onLeave(() => {
      this.pending = null;
      deps.session.remove(TABLE_SESSION_KEY);
      this.emit({ type: 'connection', payload: { status: 'closed' } });
    });
    this.save();
    this.emit({ type: 'connection', payload: { status: 'open' } });
  }

  /** Crea una mesa `solo` contra tres bots (D22: personajes elegidos o sorteados). */
  static async createSolo(deps: ClientDeps, identity: DevIdentity, bots: BotChoice = {}) {
    deps.onEvent(
      { type: 'connection', payload: { status: 'connecting' } },
      (deps.now ?? Date.now)(),
    );
    const room = await deps.matchmaker.create({ ...identity, mode: 'solo', bots });
    return new GameClient(room, deps);
  }

  /**
   * Vuelve a una mesa tras recargar: con el token guardado si es de esta sala y, si ya no vale,
   * entrando de nuevo por `userId`, que recupera el asiento (ADR-0004 §5, D7).
   */
  static async resume(deps: ClientDeps, roomId: string, identity: DevIdentity) {
    deps.onEvent(
      { type: 'connection', payload: { status: 'connecting' } },
      (deps.now ?? Date.now)(),
    );
    const saved = readSaved(deps.session);
    if (saved?.roomId === roomId) {
      try {
        return new GameClient(await deps.matchmaker.reconnect(saved.token), deps);
      } catch {
        deps.session.remove(TABLE_SESSION_KEY);
      }
    }
    const room = await deps.matchmaker.joinById(roomId, { ...identity, role: 'player' });
    return new GameClient(room, deps);
  }

  get roomId(): string {
    return this.room.roomId;
  }

  /** `actionId` de la acción enviada, o `null` si aún hay otra sin respuesta (no se reenvía). */
  act(action: Action, version: number): string | null {
    if (this.pending !== null) return null;
    const message = gameActionSchema.parse({ actionId: this.uuid(), version, action });
    this.pending = message.actionId;
    this.room.send(CLIENT_MESSAGES.action, message);
    this.emit({ type: 'action:sent', payload: { actionId: message.actionId } });
    return message.actionId;
  }

  takeSeat(seat: Seat): void {
    this.room.send(CLIENT_MESSAGES.takeSeat, takeSeatSchema.parse({ seat }));
  }

  /** Devuelve `false` si el texto no es válido (vacío, largo o con caracteres prohibidos). */
  sendChat(text: string): boolean {
    const parsed = chatSendSchema.safeParse({ text });
    if (parsed.success) this.room.send(CLIENT_MESSAGES.chat, parsed.data);
    return parsed.success;
  }

  react(emoji: Reaction): void {
    this.room.send(CLIENT_MESSAGES.reaction, reactionSendSchema.parse({ emoji }));
  }

  /** Salida voluntaria: la sala se olvida y no se intenta recuperar. */
  async leave(): Promise<void> {
    this.deps.session.remove(TABLE_SESSION_KEY);
    await this.room.leave();
  }

  private receive(type: string, payload: unknown): void {
    if (!isServerMessage(type)) {
      this.warn(`Mensaje desconocido del servidor: ${type}`);
      return;
    }
    const parsed = SERVER_MESSAGE_SCHEMAS[type].safeParse(payload);
    if (!parsed.success) {
      this.warn(`Mensaje ${type} descartado: no cumple el esquema`, parsed.error.issues);
      return;
    }
    const message = { type, payload: parsed.data } as ServerMessage;
    if (
      message.type === SERVER_MESSAGES.actionResult &&
      message.payload.actionId === this.pending
    ) {
      this.pending = null;
    }
    this.emit(message);
  }

  private emit(event: ClientEvent): void {
    this.deps.onEvent(event, this.now());
  }

  private save(): void {
    const saved: SavedTable = { roomId: this.room.roomId, token: this.room.reconnectionToken };
    this.deps.session.set(TABLE_SESSION_KEY, JSON.stringify(saved));
  }
}

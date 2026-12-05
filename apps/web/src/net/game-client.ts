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
  leaveSeatSchema,
  publicRoomStateSchema,
  reactionSendSchema,
  takeSeatSchema,
  type BotChoice,
  type CreateRoomOptions,
  type DevIdentity,
  type PublicRoomState,
  type Reaction,
  type RoomErrorCode,
  type RoomVisibility,
  type ServerMessagePayloads,
} from '@31mus/shared';

import type { MatchmakerPort, RoomPort } from './room-port';
import {
  PLAYER_ACCESS,
  TABLE_SESSION_KEY,
  readSaved,
  writeSaved,
  type RoomAccess,
} from './saved-table';
import type { KeyValueStore } from './storage';

export { TABLE_SESSION_KEY, type RoomAccess } from './saved-table';

/** Lo que se elige al crear una sala (CLAUDE.md §7). */
export interface NewRoom {
  readonly mode: CreateRoomOptions['mode'];
  readonly visibility?: RoomVisibility;
  readonly bots?: BotChoice;
}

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
    /** Cómo se entró; el creador de una sala privada recibe el código en `room:you`. */
    private access: RoomAccess,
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

  /** Crea una sala y entra como jugador (`solo`: contra tres bots, D22). */
  static async create(deps: ClientDeps, identity: DevIdentity, room: NewRoom) {
    GameClient.connecting(deps);
    const options = { ...identity, ...room };
    return new GameClient(await deps.matchmaker.create(options), deps, PLAYER_ACCESS);
  }

  /** Crea una mesa `solo` contra tres bots (D22: personajes elegidos o sorteados). */
  static createSolo(deps: ClientDeps, identity: DevIdentity, bots: BotChoice = {}) {
    return GameClient.create(deps, identity, { mode: 'solo', bots });
  }

  /** Entra en una sala abierta como jugador o a mirar, con el código si es privada. */
  static async join(deps: ClientDeps, roomId: string, identity: DevIdentity, access: RoomAccess) {
    GameClient.connecting(deps);
    const options = {
      ...identity,
      role: access.role,
      ...(access.code ? { code: access.code } : {}),
    };
    return new GameClient(await deps.matchmaker.joinById(roomId, options), deps, access);
  }

  /**
   * Vuelve a una mesa tras recargar: con el token guardado si es de esta sala y, si ya no vale,
   * entrando de nuevo por `userId`, que recupera el asiento (ADR-0004 §5, D7).
   */
  static async resume(deps: ClientDeps, roomId: string, identity: DevIdentity) {
    GameClient.connecting(deps);
    const saved = readSaved(deps.session);
    const access = saved?.roomId === roomId ? saved : PLAYER_ACCESS;
    if (saved?.roomId === roomId) {
      try {
        return new GameClient(await deps.matchmaker.reconnect(saved.token), deps, access);
      } catch {
        deps.session.remove(TABLE_SESSION_KEY);
      }
    }
    return GameClient.join(deps, roomId, identity, { role: access.role, code: access.code });
  }

  private static connecting(deps: ClientDeps): void {
    deps.onEvent(
      { type: 'connection', payload: { status: 'connecting' } },
      (deps.now ?? Date.now)(),
    );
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

  /** Levantarse del asiento (solo en la sala de espera). */
  leaveSeat(): void {
    this.room.send(CLIENT_MESSAGES.leaveSeat, leaveSeatSchema.parse({}));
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
    if (message.type === SERVER_MESSAGES.you && message.payload.code !== this.access.code) {
      this.access = { ...this.access, code: message.payload.code };
      this.save();
    }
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
    writeSaved(this.deps.session, {
      roomId: this.room.roomId,
      token: this.room.reconnectionToken,
      ...this.access,
    });
  }
}

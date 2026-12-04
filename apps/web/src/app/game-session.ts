// La mesa abierta en esta pestaña: un único `GameClient` vivo, que se crea al jugar y se
// recupera al recargar `/mesa/:roomId` (ADR-0006 §1). También encadena el atajo «Corto y envido»
// (D11): el motor lo trata como dos acciones, así que se manda `corto` y, cuando la vista nueva
// trae el envite como legal, el envite.
import { sameAction, type Action, type Seat } from '@31mus/engine';
import {
  SERVER_MESSAGES,
  type BotChoice,
  type DevIdentity,
  type Reaction,
  type RoomSummary,
} from '@31mus/shared';

import { GameClient, type ClientEvent, type NewRoom, type RoomAccess } from '../net/game-client';
import type { PersonasLoader } from '../net/personas';
import type { MatchmakerPort } from '../net/room-port';
import type { CodeLookup, RoomsApi } from '../net/rooms';
import type { KeyValueStore } from '../net/storage';

export interface SessionDeps {
  readonly matchmaker: MatchmakerPort;
  /** `sessionStorage`: el token para recuperar la mesa al recargar. */
  readonly session: KeyValueStore;
  readonly identity: () => DevIdentity;
  readonly dispatch: (event: ClientEvent, receivedAt: number) => void;
  /** Catálogo del selector Contra bots (`GET /personas`). */
  readonly personas: PersonasLoader;
  /** Listado de salas y búsqueda por código. */
  readonly rooms: RoomsApi;
  readonly now?: () => number;
  readonly warn?: (message: string, detail?: unknown) => void;
}

interface LatestView {
  readonly version: number;
  readonly legal: readonly Action[];
}

export class GameSession {
  private client: GameClient | null = null;
  private resuming: { readonly roomId: string; readonly done: Promise<void> } | null = null;
  private latest: LatestView | null = null;
  /** Acción que se manda en cuanto sea legal (el envite de «Corto y envido»). */
  private followUp: { readonly action: Action; readonly afterVersion: number } | null = null;
  private switching = false;

  constructor(private readonly deps: SessionDeps) {}

  /** Sala de la mesa abierta, o `null`. */
  get roomId(): string | null {
    return this.client?.roomId ?? null;
  }

  /** Se está cambiando de mesa: el cierre de la anterior no significa salir de la partida. */
  get starting(): boolean {
    return this.switching;
  }

  /** Personajes para el selector (los cachea TanStack Query). */
  loadPersonas(): ReturnType<PersonasLoader> {
    return this.deps.personas();
  }

  /** Salas abiertas (`GET /rooms`; las refresca TanStack Query). */
  loadRooms(): Promise<readonly RoomSummary[]> {
    return this.deps.rooms.list();
  }

  /** Crea una mesa `solo` y devuelve su id. Si había otra abierta, se sale de ella antes. */
  startSolo(bots: BotChoice = {}): Promise<string> {
    return this.open((deps, identity) => GameClient.createSolo(deps, identity, bots));
  }

  /**
   * Crea una sala casual y devuelve su id. Quien la crea se sienta en el asiento 0 (en `solo` ya
   * lo sienta el servidor); desde la sala de espera puede cambiarse.
   */
  async createRoom(room: NewRoom): Promise<string> {
    const roomId = await this.open((deps, identity) => GameClient.create(deps, identity, room));
    if (room.mode !== 'solo') this.client?.takeSeat(0);
    return roomId;
  }

  /** Entra en una sala del listado, como jugador o a mirar (con el código si es privada). */
  joinRoom(roomId: string, access: RoomAccess): Promise<string> {
    return this.open((deps, identity) => GameClient.join(deps, roomId, identity, access));
  }

  /**
   * «Unirse con código»: busca la sala y entra como jugador si espera gente o a mirar si ya se
   * juega. Si el código no vale, devuelve el motivo sin entrar.
   */
  async joinByCode(code: string): Promise<CodeLookup & { readonly roomId?: string }> {
    const found = await this.deps.rooms.findByCode(code);
    if (!found.ok) return found;
    const role = found.room.status === 'lobby' ? 'player' : 'spectator';
    const roomId = await this.joinRoom(found.room.roomId, {
      role,
      code: code.trim().toUpperCase(),
    });
    return { ...found, roomId };
  }

  /** Vuelve a `roomId` tras recargar. Dos llamadas seguidas comparten el mismo intento. */
  resume(roomId: string): Promise<void> {
    if (this.client?.roomId === roomId) return Promise.resolve();
    if (this.resuming?.roomId === roomId) return this.resuming.done;
    const done = (async () => {
      try {
        if (this.client !== null) await this.leave();
        this.client = await GameClient.resume(this.clientDeps(), roomId, this.deps.identity());
      } finally {
        this.resuming = null;
      }
    })();
    this.resuming = { roomId, done };
    return done;
  }

  /** Sentarse en un asiento libre (o cambiarse) en la sala de espera. */
  takeSeat(seat: Seat): void {
    this.client?.takeSeat(seat);
  }

  leaveSeat(): void {
    this.client?.leaveSeat();
  }

  /** `false` si no se envió (no hay mesa o hay otra acción sin respuesta). */
  act(action: Action, version: number): boolean {
    return this.client !== null && this.client.act(action, version) !== null;
  }

  /** «Corto y envido N» (D11): solo lo ofrece la interfaz a la mano, en su turno de mus. */
  cortoAndEnvido(amount: number, version: number): boolean {
    if (!this.act({ type: 'corto' }, version)) return false;
    this.followUp = { action: { type: 'envido', amount }, afterVersion: version };
    return true;
  }

  sendChat(text: string): boolean {
    return this.client?.sendChat(text) ?? false;
  }

  react(emoji: Reaction): void {
    this.client?.react(emoji);
  }

  /** Salida voluntaria de la mesa. */
  async leave(): Promise<void> {
    const client = this.client;
    this.client = null;
    this.latest = null;
    this.followUp = null;
    if (client !== null) await client.leave();
  }

  /** Sale de la mesa abierta (si la hay) y abre otra. */
  private async open(
    connect: (
      deps: ReturnType<GameSession['clientDeps']>,
      identity: DevIdentity,
    ) => Promise<GameClient>,
  ): Promise<string> {
    this.switching = true;
    try {
      await this.leave();
      const client = await connect(this.clientDeps(), this.deps.identity());
      this.client = client;
      return client.roomId;
    } finally {
      this.switching = false;
    }
  }

  private clientDeps() {
    return {
      matchmaker: this.deps.matchmaker,
      session: this.deps.session,
      ...(this.deps.now === undefined ? {} : { now: this.deps.now }),
      ...(this.deps.warn === undefined ? {} : { warn: this.deps.warn }),
      onEvent: (event: ClientEvent, receivedAt: number) => {
        this.deps.dispatch(event, receivedAt);
        this.observe(event);
      },
    };
  }

  private observe(event: ClientEvent): void {
    if (event.type === SERVER_MESSAGES.view) {
      this.latest = { version: event.payload.version, legal: event.payload.legal };
    }
    if (this.followUp === null) return;
    if (event.type === SERVER_MESSAGES.actionResult && !event.payload.ok) {
      this.followUp = null;
      return;
    }
    if (event.type !== SERVER_MESSAGES.view && event.type !== SERVER_MESSAGES.actionResult) return;
    const latest = this.latest;
    if (latest === null || this.client === null) return;
    const { action: followUp, afterVersion } = this.followUp;
    if (latest.version <= afterVersion) return;
    if (!latest.legal.some((action) => sameAction(action, followUp))) {
      // La primera vista tras el corte no trae el envite: el atajo se pierde.
      this.followUp = null;
      return;
    }
    if (this.client.act(followUp, latest.version) !== null) this.followUp = null;
  }
}

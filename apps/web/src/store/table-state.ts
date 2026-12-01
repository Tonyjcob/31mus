// Estado de la mesa en el cliente (ADR-0006 §2). Todo sale de lo que manda el servidor: aquí no se
// calcula nada de la partida. Lo único local (cartas marcadas, cantidad del selector, pestaña) vive
// en los componentes.
import type { Action, GameEvent, PlayerView, Score, Team } from '@31mus/engine';
import type {
  ActionErrorCode,
  ChatMessage,
  MessageAuthor,
  PublicRoomState,
  Reaction,
  RoomErrorCode,
  YouMessage,
} from '@31mus/shared';

import type { ConnectionStatus } from '../net/game-client';

/** Eventos que se guardan para el historial y los momentos de la mesa. */
export const TIMELINE_LIMIT = 300;
/** Mensajes de chat que se guardan. */
export const CHAT_LIMIT = 100;
/** Lo que dura en pantalla una reacción flotante. */
export const REACTION_TTL_MS = 3_000;

export interface MatchSnapshot {
  readonly version: number;
  readonly view: PlayerView;
  readonly legal: readonly Action[];
  /** Fin del turno propio en tiempo del servidor, o `null`. */
  readonly deadline: number | null;
}

export interface TimelineItem {
  readonly id: number;
  /** Versión de la vista que resultó de este evento. */
  readonly version: number;
  readonly event: GameEvent;
  readonly at: number;
}

/** Resultado de un juego terminado, para la tarjeta de fin de partida. */
export interface GameResult {
  readonly gameNumber: number;
  /** Tantos al acabar, por pareja (0 = asientos 0 y 2). */
  readonly scores: Score;
  readonly winner: Team;
}

export interface FloatingReaction {
  readonly id: number;
  readonly from: MessageAuthor;
  readonly emoji: Reaction;
  readonly expiresAt: number;
}

export interface TableState {
  readonly connection: ConnectionStatus | 'idle';
  readonly room: PublicRoomState | null;
  readonly you: YouMessage | null;
  readonly match: MatchSnapshot | null;
  /** Lo que va adelantado el reloj del servidor (ms). */
  readonly clockOffset: number;
  /** Acción enviada sin respuesta: los botones quedan desactivados. */
  readonly pendingAction: string | null;
  /** Último rechazo de una acción propia que merece aviso (no `STALE_VERSION`). */
  readonly actionError: ActionErrorCode | null;
  readonly timeline: readonly TimelineItem[];
  /** Juegos terminados que ha visto esta pestaña (tras recargar faltan los anteriores). */
  readonly games: readonly GameResult[];
  /** Versión de los últimos eventos aplicados: los repetidos se ignoran. */
  readonly eventsVersion: number;
  readonly chat: readonly ChatMessage[];
  readonly chatOpen: boolean;
  readonly unread: number;
  readonly reactions: readonly FloatingReaction[];
  readonly error: RoomErrorCode | null;
  /** Contador para dar id a los elementos de listas. */
  readonly nextId: number;
}

export const INITIAL_TABLE_STATE: TableState = {
  connection: 'idle',
  room: null,
  you: null,
  match: null,
  clockOffset: 0,
  pendingAction: null,
  actionError: null,
  timeline: [],
  games: [],
  eventsVersion: -1,
  chat: [],
  chatOpen: false,
  unread: 0,
  reactions: [],
  error: null,
  nextId: 1,
};

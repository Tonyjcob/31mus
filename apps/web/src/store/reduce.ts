// Reductor puro de la mesa (ADR-0006 §2): estado + lo que pasa → estado. El store de Zustand solo
// lo llama, así toda la lógica se prueba sin React ni red.
import type { PlayerView } from '@31mus/engine';
import { SERVER_MESSAGES } from '@31mus/shared';

import { clockOffset } from '../net/clock';
import type { ClientEvent } from '../net/game-client';
import {
  CHAT_LIMIT,
  INITIAL_TABLE_STATE,
  REACTION_TTL_MS,
  TIMELINE_LIMIT,
  type GameResult,
  type TableState,
} from './table-state';

/** Lo que hace la propia interfaz, además de lo que llega del cliente de juego. */
export type UiAction =
  | { readonly type: 'ui:chatOpen'; readonly payload: { readonly open: boolean } }
  | { readonly type: 'ui:pruneReactions' }
  | { readonly type: 'ui:dismissError' }
  | { readonly type: 'ui:reset' };

export type TableAction = ClientEvent | UiAction;

/** Al acabar la mano que cierra un juego, la vista aún trae sus tantos finales. */
function withGameResult(games: readonly GameResult[], view: PlayerView): readonly GameResult[] {
  const { phase, gameNumber, scores } = view;
  if (phase.kind !== 'handOver' || phase.gameWinner === null) return games;
  if (games.some((game) => game.gameNumber === gameNumber)) return games;
  return [...games, { gameNumber, scores, winner: phase.gameWinner }];
}

function last<T>(items: readonly T[], limit: number): readonly T[] {
  return items.length > limit ? items.slice(items.length - limit) : items;
}

export function reduce(state: TableState, action: TableAction, now: number): TableState {
  switch (action.type) {
    case 'connection': {
      const { status } = action.payload;
      // Una mesa nueva empieza de cero; reconectar conserva lo que ya se sabía.
      if (
        status === 'connecting' &&
        (state.connection === 'idle' || state.connection === 'closed')
      ) {
        return { ...INITIAL_TABLE_STATE, connection: 'connecting' };
      }
      return {
        ...state,
        connection: status,
        pendingAction: status === 'open' || status === 'closed' ? null : state.pendingAction,
      };
    }

    case 'room:state':
      return { ...state, room: action.payload };

    case SERVER_MESSAGES.you:
      return { ...state, you: action.payload };

    case SERVER_MESSAGES.view: {
      const { version, view, legal, deadline, serverNow } = action.payload;
      // Con la misma versión es un refresco: al reanudar tras una desconexión el servidor reenvía
      // la vista con el turno rearmado (plazo nuevo) sin que haya cambiado la partida.
      if (state.match !== null && version < state.match.version) return state;
      return {
        ...state,
        match: { version, view, legal, deadline },
        games: withGameResult(state.games, view),
        clockOffset: clockOffset(serverNow, now),
        error: null,
      };
    }

    case SERVER_MESSAGES.events: {
      const { version, events } = action.payload;
      if (version <= state.eventsVersion) return state;
      const items = events.map((event, i) => ({ id: state.nextId + i, version, event, at: now }));
      return {
        ...state,
        timeline: last([...state.timeline, ...items], TIMELINE_LIMIT),
        eventsVersion: version,
        nextId: state.nextId + items.length,
      };
    }

    case SERVER_MESSAGES.actionResult: {
      const result = action.payload;
      if (result.actionId !== state.pendingAction) return state;
      const actionError = result.ok || result.code === 'STALE_VERSION' ? null : result.code;
      return { ...state, pendingAction: null, actionError };
    }

    case 'action:sent':
      return { ...state, pendingAction: action.payload.actionId, actionError: null };

    case SERVER_MESSAGES.chat:
      return {
        ...state,
        chat: last([...state.chat, action.payload], CHAT_LIMIT),
        unread: state.chatOpen ? 0 : state.unread + 1,
      };

    case 'ui:chatOpen': {
      const { open } = action.payload;
      return { ...state, chatOpen: open, unread: open ? 0 : state.unread };
    }

    case SERVER_MESSAGES.reaction: {
      const { from, emoji } = action.payload;
      const reaction = { id: state.nextId, from, emoji, expiresAt: now + REACTION_TTL_MS };
      return { ...state, reactions: [...state.reactions, reaction], nextId: state.nextId + 1 };
    }

    case 'ui:pruneReactions': {
      const reactions = state.reactions.filter((r) => r.expiresAt > now);
      return reactions.length === state.reactions.length ? state : { ...state, reactions };
    }

    case SERVER_MESSAGES.error:
      return { ...state, error: action.payload.code };

    case 'ui:dismissError':
      return { ...state, error: null, actionError: null };

    case 'ui:reset':
      return INITIAL_TABLE_STATE;
  }
}

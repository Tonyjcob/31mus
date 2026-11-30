// Mensajes de prueba construidos con los esquemas de `shared`: si cambia el contrato, rompen aquí.
import type { GameEvent } from '@31mus/engine';
import {
  gameEventSchema,
  gameViewMessageSchema,
  publicRoomStateSchema,
  type ServerMessagePayloads,
} from '@31mus/shared';

type ViewMessage = ServerMessagePayloads['game:view'];

const BASE_VIEW = {
  viewer: 0,
  mano: 1,
  scores: [0, 0],
  gamesWon: [0, 0],
  gameNumber: 1,
  handNumber: 1,
  matchWinner: null,
  phase: { kind: 'mus', turn: 0 },
  pendingSeats: [0],
  ownCards: ['oros-1', 'copas-12', 'espadas-3', 'bastos-7'],
  ownDiscard: null,
  cardCounts: [4, 4, 4, 4],
  deckCount: 24,
  reshuffleWarning: false,
  lastDiscardCounts: null,
  declarations: { pares: null, juego: null },
  lances: [],
  revealedHands: null,
};

export function viewMessage(
  patch: Partial<Omit<ViewMessage, 'view'>> & { view?: Record<string, unknown> } = {},
): ViewMessage {
  const { view, ...rest } = patch;
  return gameViewMessageSchema.parse({
    version: 1,
    legal: [{ type: 'mus' }, { type: 'corto' }],
    deadline: 130_000,
    serverNow: 100_000,
    ...rest,
    view: { ...BASE_VIEW, ...view },
  });
}

export function event(raw: Record<string, unknown>): GameEvent {
  return gameEventSchema.parse(raw);
}

export function roomState(status = 'playing') {
  const bot = (nickname: string, personaId: string) => ({
    kind: 'bot',
    nickname,
    personaId,
    connected: true,
  });
  return publicRoomStateSchema.parse({
    mode: 'solo',
    visibility: 'public',
    status,
    seats: [
      { kind: 'human', nickname: 'Invitado 0042', personaId: '', connected: true },
      bot('El Pollo', 'pollo'),
      bot('El Abuelo', 'abuelo'),
      bot('La Faraona', 'faraona'),
    ],
    spectators: 0,
  });
}

export const AUTHOR = { nickname: 'Lucía', role: 'player', seat: 3 } as const;

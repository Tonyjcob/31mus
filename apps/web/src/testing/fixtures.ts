// Mensajes de prueba construidos con los esquemas de `shared`: si cambia el contrato, rompen aquí.
import type { GameEvent } from '@31mus/engine';
import {
  gameEventSchema,
  gameViewMessageSchema,
  publicRoomStateSchema,
  type PersonaCard,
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
    watchers: [],
    closesAt: 0,
  });
}

export const AUTHOR = { nickname: 'Lucía', role: 'player', seat: 3 } as const;

/** Catálogo de `GET /personas` como lo da el servidor (barras de `apps/game/src/personas`). */
export const PERSONAS: readonly PersonaCard[] = [
  {
    id: 'abuelo',
    name: 'El Abuelo',
    description: 'Conservador. Casi nunca va de farol y solo quiere con jugada segura.',
    neutral: false,
    bars: { faroles: 1, envites: 2, ordagos: 1 },
  },
  {
    id: 'faraona',
    name: 'La Faraona',
    description: 'Agresiva. Envida mucho y lanza órdagos con facilidad.',
    neutral: false,
    bars: { faroles: 3, envites: 5, ordagos: 5 },
  },
  {
    id: 'pollo',
    name: 'El Pollo',
    description: 'Faroles constantes: envida fuerte con manos flojas.',
    neutral: false,
    bars: { faroles: 5, envites: 4, ordagos: 3 },
  },
  {
    id: 'rosario',
    name: 'Doña Rosario',
    description: 'Paciente. Pide mus hasta encontrar mano; muy sólida en pares y juego.',
    neutral: false,
    bars: { faroles: 1, envites: 3, ordagos: 2 },
  },
  {
    id: 'neutro',
    name: 'Bot',
    description: 'Equilibrado. Sustituye a los jugadores que se desconectan.',
    neutral: true,
    bars: { faroles: 3, envites: 3, ordagos: 3 },
  },
];

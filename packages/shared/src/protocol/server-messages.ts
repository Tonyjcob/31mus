// Esquemas de lo que envía el servidor de juego (ADR-0006 §1). El cliente valida cada mensaje antes
// de usarlo, así un servidor desajustado no rompe la mesa. Los valores del motor (lances, equipos)
// se repiten aquí porque `shared` solo importa *tipos* de `engine`; los tests comprueban que los
// tipos coinciden en los dos sentidos.
import { z } from 'zod';

import { REACTIONS } from '../constants.js';
import { betActionSchema, cardSchema, seatSchema } from './actions.js';
import {
  ACTION_ERROR_CODES,
  CLIENT_ROLES,
  ROOM_ERROR_CODES,
  ROOM_MODES,
  ROOM_STATUSES,
  ROOM_VISIBILITIES,
} from './messages.js';

const count = z.number().int().min(0);

function perSeat<T extends z.ZodType>(schema: T) {
  return z.tuple([schema, schema, schema, schema]).readonly();
}

const cardsSchema = z.array(cardSchema).readonly();
const seatsSchema = z.array(seatSchema).readonly();

export const teamSchema = z.union([z.literal(0), z.literal(1)]);
export const lanceSchema = z.enum(['grande', 'chica', 'pares', 'juego', 'punto']);
export const viewerSchema = z.union([seatSchema, z.literal('spectator')]);
const scoreSchema = z.tuple([count, count]).readonly();

export const lanceOutcomeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('noJugado') }),
  z.object({ kind: z.literal('sinEnvite'), team: teamSchema }),
  z.object({ kind: z.literal('paso') }),
  z.object({ kind: z.literal('querido'), amount: count }),
  z.object({ kind: z.literal('rechazado'), team: teamSchema }),
]);

const betSchema = z.object({
  team: teamSchema,
  total: count,
  onReject: count,
  raised: z.boolean(),
  ordago: z.boolean(),
  responders: seatsSchema,
  firstResponse: z.enum(['quiero', 'noQuiero']).nullable(),
});

export const phaseViewSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('mus'), turn: seatSchema }),
  z.object({ kind: z.literal('discard'), done: perSeat(z.boolean()) }),
  z.object({
    kind: z.literal('lance'),
    lance: lanceSchema,
    speakers: seatsSchema,
    turn: seatSchema,
    bet: betSchema.nullable(),
  }),
  z.object({ kind: z.literal('handOver'), gameWinner: teamSchema.nullable() }),
]);

export const playerViewSchema = z.object({
  viewer: viewerSchema,
  mano: seatSchema,
  scores: scoreSchema,
  gamesWon: scoreSchema,
  gameNumber: count,
  handNumber: count,
  matchWinner: teamSchema.nullable(),
  phase: phaseViewSchema,
  pendingSeats: seatsSchema,
  ownCards: cardsSchema.nullable(),
  ownDiscard: cardsSchema.nullable(),
  cardCounts: perSeat(count),
  deckCount: count,
  reshuffleWarning: z.boolean(),
  lastDiscardCounts: perSeat(count).nullable(),
  declarations: z.object({
    pares: perSeat(z.boolean()).nullable(),
    juego: perSeat(z.boolean()).nullable(),
  }),
  lances: z.array(z.object({ lance: lanceSchema, outcome: lanceOutcomeSchema })).readonly(),
  revealedHands: perSeat(cardsSchema).nullable(),
});

export const gameEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('handStarted'),
    handNumber: count,
    gameNumber: count,
    mano: seatSchema,
  }),
  z.object({ type: z.literal('cardsDealt'), seat: seatSchema, cards: cardsSchema.nullable() }),
  z.object({ type: z.literal('musSpoken'), seat: seatSchema, choice: z.enum(['mus', 'corto']) }),
  z.object({
    type: z.literal('discardSubmitted'),
    seat: seatSchema,
    cards: cardsSchema.nullable(),
  }),
  z.object({ type: z.literal('discardsRevealed'), counts: perSeat(count) }),
  z.object({ type: z.literal('discardsReshuffled') }),
  z.object({ type: z.literal('cardsDrawn'), seat: seatSchema, cards: cardsSchema.nullable() }),
  z.object({
    type: z.literal('lanceStarted'),
    lance: lanceSchema,
    speakers: seatsSchema,
    declarations: perSeat(z.boolean()).nullable(),
  }),
  z.object({ type: z.literal('betSpoken'), seat: seatSchema, action: betActionSchema }),
  z.object({ type: z.literal('lanceClosed'), lance: lanceSchema, outcome: lanceOutcomeSchema }),
  z.object({ type: z.literal('ordagoResolved'), lance: lanceSchema, winner: seatSchema }),
  // Paso del recuento (D28): las cartas van tras `handRevealed`, ya son públicas.
  z.object({
    type: z.literal('lanceCounted'),
    lance: lanceSchema,
    team: teamSchema,
    cards: perSeat(cardsSchema),
  }),
  z.object({
    type: z.literal('pointsScored'),
    team: teamSchema,
    points: count,
    lance: lanceSchema,
    reason: z.enum(['negada', 'deje', 'ordago', 'recuento']),
  }),
  z.object({ type: z.literal('gameWon'), team: teamSchema, gameNumber: count }),
  z.object({ type: z.literal('matchWon'), team: teamSchema }),
  z.object({ type: z.literal('handRevealed'), hands: perSeat(cardsSchema) }),
  z.object({ type: z.literal('handEnded') }),
]);

// --- Estado público de la sala (el `Schema` de Colyseus, ADR-0004 §1) ---

export const SEAT_KINDS = ['empty', 'human', 'bot'] as const;
export type SeatKind = (typeof SEAT_KINDS)[number];

export const publicSeatSchema = z.object({
  kind: z.enum(SEAT_KINDS),
  /** Apodo del humano o nombre del personaje; vacío si está libre. */
  nickname: z.string(),
  /** Personaje si es un bot; vacío si no. */
  personaId: z.string(),
  /** Humano conectado (si no, juega por él un bot neutro, D7). */
  connected: z.boolean(),
});
export type PublicSeat = z.output<typeof publicSeatSchema>;

/** Quién se une: usuario registrado o invitado (H6). En la lista de espectadores. */
export const IDENTITY_KINDS = ['user', 'guest'] as const;
export type IdentityKind = (typeof IDENTITY_KINDS)[number];

export const publicSpectatorSchema = z.object({
  nickname: z.string(),
  kind: z.enum(IDENTITY_KINDS),
});
export type PublicSpectator = z.output<typeof publicSpectatorSchema>;

/** Copia en objeto plano del estado sincronizado (`room.state.toJSON()`). */
export const publicRoomStateSchema = z.object({
  mode: z.enum(ROOM_MODES),
  visibility: z.enum(ROOM_VISIBILITIES),
  status: z.enum(ROOM_STATUSES),
  seats: perSeat(publicSeatSchema),
  spectators: count,
  /** Quiénes miran, por orden de llegada. */
  watchers: z.array(publicSpectatorSchema),
  /**
   * En pausa (D20): hora del servidor (ms) a la que se cierra la mesa si no vuelve nadie. 0 si no
   * está en pausa.
   */
  closesAt: count,
});
export type PublicRoomState = z.output<typeof publicRoomStateSchema>;

// --- Mensajes (los nombres están en `SERVER_MESSAGES`) ---

export const youMessageSchema = z.object({
  role: z.enum(CLIENT_ROLES),
  seat: seatSchema.nullable(),
  code: z.string().nullable(),
});

/** Como `actionSchema` pero sin `strictObject`: el cliente no rechaza campos que no conoce. */
const legalActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('mus') }),
  z.object({ type: z.literal('corto') }),
  z.object({ type: z.literal('discard'), cards: cardsSchema }),
  ...betActionSchema.options,
]);

export const gameViewMessageSchema = z.object({
  version: count,
  view: playerViewSchema,
  // El servidor solo manda acciones legales; aquí basta con que tengan la forma de una acción.
  legal: z.array(legalActionSchema).readonly(),
  deadline: z.number().nullable(),
  serverNow: z.number(),
});

export const gameEventsMessageSchema = z.object({
  version: count,
  events: z.array(gameEventSchema).readonly(),
});

export const actionResultMessageSchema = z.discriminatedUnion('ok', [
  z.object({ actionId: z.string(), ok: z.literal(true) }),
  z.object({ actionId: z.string(), ok: z.literal(false), code: z.enum(ACTION_ERROR_CODES) }),
]);

export const messageAuthorSchema = z.object({
  nickname: z.string(),
  role: z.enum(CLIENT_ROLES),
  seat: seatSchema.nullable(),
});

export const chatMessageSchema = z.object({
  id: z.string(),
  from: messageAuthorSchema,
  text: z.string(),
  at: z.number(),
});

export const reactionMessageSchema = z.object({
  from: messageAuthorSchema,
  emoji: z.enum(REACTIONS),
  at: z.number(),
});

export const roomErrorMessageSchema = z.object({ code: z.enum(ROOM_ERROR_CODES) });

/** Esquema de cada mensaje del servidor, por su nombre en `SERVER_MESSAGES`. */
export const SERVER_MESSAGE_SCHEMAS = {
  'game:view': gameViewMessageSchema,
  'game:events': gameEventsMessageSchema,
  'game:actionResult': actionResultMessageSchema,
  'chat:message': chatMessageSchema,
  reaction: reactionMessageSchema,
  'room:error': roomErrorMessageSchema,
  'room:you': youMessageSchema,
} as const;

/** Contenido validado de cada mensaje del servidor, por su nombre. */
export type ServerMessagePayloads = {
  [K in keyof typeof SERVER_MESSAGE_SCHEMAS]: z.output<(typeof SERVER_MESSAGE_SCHEMAS)[K]>;
};

// --- Catálogo de personajes (`GET /personas` del servidor de juego) ---

export const PERSONAS_PATH = '/personas';

/** Barras de la tarjeta de bot: rasgo del personaje × 5 redondeado hacia arriba (DISENO). */
export const PERSONA_BAR_MAX = 5;

const barSchema = z.number().int().min(0).max(PERSONA_BAR_MAX);

export const personaCardSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  /** El personaje neutro: sustituye a quien se va y se ofrece aparte en el selector (D22). */
  neutral: z.boolean(),
  bars: z.object({ faroles: barSchema, envites: barSchema, ordagos: barSchema }),
});
export type PersonaCard = z.output<typeof personaCardSchema>;

export const personasResponseSchema = z.object({ personas: z.array(personaCardSchema) });
export type PersonasResponse = z.output<typeof personasResponseSchema>;

import type { Action, GameEvent, PlayerView } from '@31mus/engine';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';

import { SERVER_MESSAGES } from './messages.js';
import type {
  ActionResultMessage,
  ChatMessage,
  GameEventsMessage,
  GameViewMessage,
  ReactionMessage,
  RoomErrorMessage,
  YouMessage,
} from './messages.js';
import {
  SERVER_MESSAGE_SCHEMAS,
  actionResultMessageSchema,
  chatMessageSchema,
  gameEventSchema,
  gameEventsMessageSchema,
  gameViewMessageSchema,
  personasResponseSchema,
  playerViewSchema,
  publicRoomStateSchema,
  reactionMessageSchema,
  roomErrorMessageSchema,
  youMessageSchema,
} from './server-messages.js';

type Extends<A, B> = [A] extends [B] ? true : false;
type Same<A, B> = Extends<A, B> extends true ? Extends<B, A> : false;

describe('tipos alineados con el motor y con los mensajes del servidor', () => {
  it('vista y eventos validados son exactamente los del motor', () => {
    expectTypeOf<Same<z.output<typeof playerViewSchema>, PlayerView>>().toEqualTypeOf<true>();
    expectTypeOf<Same<z.output<typeof gameEventSchema>, GameEvent>>().toEqualTypeOf<true>();
    type Legal = z.output<typeof gameViewMessageSchema>['legal'][number];
    expectTypeOf<Same<Legal, Action>>().toEqualTypeOf<true>();
  });

  it('cada esquema produce el tipo que ya usa el servidor', () => {
    expectTypeOf<Same<z.output<typeof youMessageSchema>, YouMessage>>().toEqualTypeOf<true>();
    expectTypeOf<
      Same<z.output<typeof gameViewMessageSchema>, GameViewMessage>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      Same<z.output<typeof gameEventsMessageSchema>, GameEventsMessage>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      Same<z.output<typeof actionResultMessageSchema>, ActionResultMessage>
    >().toEqualTypeOf<true>();
    expectTypeOf<Same<z.output<typeof chatMessageSchema>, ChatMessage>>().toEqualTypeOf<true>();
    expectTypeOf<
      Same<z.output<typeof reactionMessageSchema>, ReactionMessage>
    >().toEqualTypeOf<true>();
    expectTypeOf<
      Same<z.output<typeof roomErrorMessageSchema>, RoomErrorMessage>
    >().toEqualTypeOf<true>();
  });

  it('hay un esquema por cada mensaje del servidor', () => {
    expect(Object.keys(SERVER_MESSAGE_SCHEMAS).sort()).toEqual(
      Object.values(SERVER_MESSAGES).sort(),
    );
  });
});

const VIEW = {
  viewer: 0,
  mano: 1,
  scores: [3, 5],
  gamesWon: [0, 1],
  gameNumber: 2,
  handNumber: 4,
  matchWinner: null,
  phase: {
    kind: 'lance',
    lance: 'grande',
    speakers: [1, 2, 3, 0],
    turn: 0,
    bet: {
      team: 1,
      total: 2,
      onReject: 1,
      raised: false,
      ordago: false,
      responders: [0, 2],
      firstResponse: null,
    },
  },
  pendingSeats: [0],
  ownCards: ['oros-1', 'copas-12', 'espadas-3', 'bastos-7'],
  ownDiscard: null,
  cardCounts: [4, 4, 4, 4],
  deckCount: 24,
  reshuffleWarning: false,
  lastDiscardCounts: [1, 2, 0, 4],
  declarations: { pares: null, juego: null },
  lances: [],
  revealedHands: null,
};

describe('playerViewSchema', () => {
  it('acepta una vista válida e ignora campos que no conoce', () => {
    expect(playerViewSchema.parse(VIEW)).toEqual(VIEW);
    expect(playerViewSchema.parse({ ...VIEW, nuevo: 1 })).toEqual(VIEW);
  });

  it('rechaza cartas, asientos, fases y recuentos imposibles', () => {
    for (const patch of [
      { ownCards: ['oros-8'] },
      { mano: 4 },
      { phase: { kind: 'subasta' } },
      { cardCounts: [4, 4, 4] },
      { deckCount: -1 },
      { scores: [1.5, 0] },
      { viewer: 'arbitro' },
    ]) {
      expect(playerViewSchema.safeParse({ ...VIEW, ...patch }).success).toBe(false);
    }
  });
});

describe('mensajes del servidor', () => {
  it('game:view con acciones legales y reloj', () => {
    const message = {
      version: 7,
      view: VIEW,
      legal: [{ type: 'quiero' }, { type: 'noQuiero' }, { type: 'envido', amount: 3 }],
      deadline: 1_000_030_000,
      serverNow: 1_000_000_000,
    };
    expect(gameViewMessageSchema.parse(message)).toEqual(message);
    expect(
      gameViewMessageSchema.safeParse({ ...message, legal: [{ type: 'trampa' }] }).success,
    ).toBe(false);
    expect(gameViewMessageSchema.safeParse({ ...message, version: -1 }).success).toBe(false);
  });

  it('game:events con eventos públicos y privados tapados', () => {
    const events = [
      { type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 0 },
      { type: 'cardsDealt', seat: 2, cards: null },
      { type: 'musSpoken', seat: 0, choice: 'corto' },
      { type: 'betSpoken', seat: 1, action: { type: 'envido', amount: 2 } },
      { type: 'lanceClosed', lance: 'chica', outcome: { kind: 'querido', amount: 2 } },
      {
        type: 'lanceCounted',
        lance: 'pares',
        team: 0,
        cards: [['copas-12', 'oros-3'], [], ['oros-1', 'copas-2'], []],
      },
      { type: 'pointsScored', team: 0, points: 5, lance: 'pares', reason: 'recuento' },
      { type: 'handEnded' },
    ];
    expect(gameEventsMessageSchema.parse({ version: 3, events })).toEqual({ version: 3, events });
    expect(gameEventSchema.safeParse({ type: 'cardsDealt', seat: 2 }).success).toBe(false);
    expect(gameEventSchema.safeParse({ type: 'inventado' }).success).toBe(false);
  });

  it('game:actionResult, room:you, room:error, chat y reacciones', () => {
    expect(actionResultMessageSchema.parse({ actionId: 'a', ok: true })).toEqual({
      actionId: 'a',
      ok: true,
    });
    expect(
      actionResultMessageSchema.safeParse({ actionId: 'a', ok: false, code: 'STALE_VERSION' })
        .success,
    ).toBe(true);
    expect(actionResultMessageSchema.safeParse({ actionId: 'a', ok: false }).success).toBe(false);
    expect(youMessageSchema.safeParse({ role: 'spectator', seat: null, code: null }).success).toBe(
      true,
    );
    expect(roomErrorMessageSchema.safeParse({ code: 'SEAT_TAKEN' }).success).toBe(true);
    expect(roomErrorMessageSchema.safeParse({ code: 'OTRO' }).success).toBe(false);
    const from = { nickname: 'Ana', role: 'player', seat: 0 };
    expect(chatMessageSchema.safeParse({ id: '1', from, text: 'hola', at: 1 }).success).toBe(true);
    expect(reactionMessageSchema.safeParse({ from, emoji: '🔥', at: 1 }).success).toBe(true);
    expect(reactionMessageSchema.safeParse({ from, emoji: '💩', at: 1 }).success).toBe(false);
  });
});

describe('personasResponseSchema', () => {
  const card = {
    id: 'abuelo',
    name: 'El Abuelo',
    description: 'Conservador.',
    neutral: false,
    bars: { faroles: 1, envites: 2, ordagos: 1 },
  };

  it('acepta barras de 0 a 5 y rechaza el resto', () => {
    expect(personasResponseSchema.parse({ personas: [card] })).toEqual({ personas: [card] });
    for (const faroles of [6, -1, 2.5]) {
      const bad = { ...card, bars: { ...card.bars, faroles } };
      expect(personasResponseSchema.safeParse({ personas: [bad] }).success).toBe(false);
    }
  });
});

describe('publicRoomStateSchema', () => {
  const seat = { kind: 'bot', nickname: 'El Abuelo', personaId: 'abuelo', connected: true };
  const state = {
    mode: 'solo',
    visibility: 'public',
    status: 'playing',
    seats: [{ ...seat, kind: 'human', nickname: 'Ana', personaId: '' }, seat, seat, seat],
    spectators: 1,
    watchers: [{ nickname: 'Pepe', kind: 'guest' }],
    closesAt: 0,
  };

  it('acepta el estado de una mesa y rechaza tipos de asiento, estados o mesas de 3', () => {
    expect(publicRoomStateSchema.parse(state)).toEqual(state);
    expect(publicRoomStateSchema.safeParse({ ...state, status: 'jugando' }).success).toBe(false);
    expect(publicRoomStateSchema.safeParse({ ...state, seats: [seat, seat, seat] }).success).toBe(
      false,
    );
    const ghost = { ...state, seats: [{ ...seat, kind: 'ghost' }, seat, seat, seat] };
    expect(publicRoomStateSchema.safeParse(ghost).success).toBe(false);
  });

  it('lleva quién mira y cuándo se cierra una mesa en pausa', () => {
    const paused = { ...state, status: 'paused', closesAt: 1_700_000_600_000 };
    expect(publicRoomStateSchema.parse(paused)).toEqual(paused);
    const robot = { ...state, watchers: [{ nickname: 'Pepe', kind: 'bot' }] };
    expect(publicRoomStateSchema.safeParse(robot).success).toBe(false);
    expect(publicRoomStateSchema.safeParse({ ...state, closesAt: -1 }).success).toBe(false);
  });
});

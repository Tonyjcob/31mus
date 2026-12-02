import type { PlayerView } from '@31mus/engine';
import { HAND_PAUSE_PER_STEP_MS } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import { es } from '../../i18n/es';
import type { TimelineItem } from '../../store/table-state';
import { event, roomState, viewMessage } from '../../testing/fixtures';
import { handTally, recountRows } from '../panel/recount-model';
import type { TableView } from '../table/use-table-view';
import { stepPhrase } from './recount-phrase';
import { closedText, progressChips, stepAnnouncement } from './step-card-model';
import {
  cardMark,
  currentStep,
  gamesAt,
  handEndedAt,
  RECOUNT_DONE,
  recountSequence,
  recountStage,
  scoreAt,
  type RecountStep,
} from './recount-sequence';

// Asientos del fixture: 0 tú (Invitado 0042), 1 El Pollo, 2 El Abuelo, 3 La Faraona.
const room = roomState();

function view(patch: Record<string, unknown> = {}): PlayerView {
  return viewMessage({ view: patch }).view;
}

function timeline(...raw: Record<string, unknown>[]): TimelineItem[] {
  return raw.map((e, i) => ({ id: i, version: i, event: event(e), at: i * 1000 }));
}

/** La mano del diseño aprobado: tú, rey-3-sota-5 (35); El Pollo, pareja de sotas y 37. */
const HANDS = [
  ['copas-12', 'oros-3', 'espadas-11', 'bastos-5'],
  ['bastos-12', 'oros-10', 'espadas-10', 'copas-7'],
  ['oros-1', 'copas-2', 'espadas-4', 'copas-6'],
  ['bastos-11', 'oros-7', 'bastos-6', 'copas-5'],
] as const;

const HAND = { type: 'handStarted', handNumber: 2, gameNumber: 1, mano: 1 };
const REVEALED = { type: 'handRevealed', hands: HANDS };
const counted = (lance: string, team: number, cards: readonly (readonly string[])[]) => ({
  type: 'lanceCounted',
  lance,
  team,
  cards,
});
const scored = (team: number, points: number, lance: string, reason = 'recuento') => ({
  type: 'pointsScored',
  team,
  points,
  lance,
  reason,
});

const GRANDE_CARDS = [HANDS[0], [], [], []];
const CHICA_CARDS = [[], [], HANDS[2], []];
const PARES_CARDS = [['copas-12', 'oros-3'], [], ['oros-1', 'copas-2'], []];
const JUEGO_CARDS = [[], HANDS[1], [], []];

/** Cuatro pasos; el fin de mano va en el undécimo evento (at = 10 000). */
const FULL = timeline(
  HAND,
  REVEALED,
  counted('grande', 0, GRANDE_CARDS),
  scored(0, 5, 'grande'),
  counted('chica', 0, CHICA_CARDS),
  scored(0, 1, 'chica'),
  counted('pares', 0, PARES_CARDS),
  scored(0, 2, 'pares'),
  counted('juego', 1, JUEGO_CARDS),
  scored(1, 2, 'juego'),
  { type: 'handEnded' },
);
const ENDED = 10_000;

const OVER = view({
  phase: { kind: 'handOver', gameWinner: null },
  scores: [35, 37],
  revealedHands: HANDS,
  lances: [
    { lance: 'grande', outcome: { kind: 'querido', amount: 5 } },
    { lance: 'chica', outcome: { kind: 'paso' } },
    { lance: 'pares', outcome: { kind: 'paso' } },
    { lance: 'juego', outcome: { kind: 'paso' } },
  ],
});

function table(v: PlayerView = OVER, items: readonly TimelineItem[] = FULL): TableView {
  return { view: v, room, you: null, anchor: 0, yourSeat: 0, timeline: items };
}

const steps = recountSequence(FULL);
const stepOf = (lance: string): RecountStep => {
  const step = steps.find((s) => s.lance === lance);
  if (step === undefined) throw new Error(`sin paso de ${lance}`);
  return step;
};

describe('secuencia del recuento', () => {
  it('da un paso por lance que cobra, con sus tantos y sus cartas', () => {
    expect(steps.map((s) => [s.lance, s.team, s.points, s.ordago, s.closesGame])).toEqual([
      ['grande', 0, 5, false, false],
      ['chica', 0, 1, false, false],
      ['pares', 0, 2, false, false],
      ['juego', 1, 2, false, false],
    ]);
    expect(stepOf('pares').cards).toEqual(PARES_CARDS);
  });

  it('las negadas de la mano no son pasos ni suman a un paso', () => {
    const items = timeline(
      HAND,
      scored(1, 1, 'grande', 'negada'),
      REVEALED,
      counted('grande', 0, GRANDE_CARDS),
      scored(0, 2, 'grande'),
      { type: 'handEnded' },
    );
    expect(recountSequence(items).map((s) => [s.lance, s.team, s.points])).toEqual([
      ['grande', 0, 2],
    ]);
  });

  it('marca el órdago querido y el paso que cierra el juego', () => {
    const items = timeline(
      HAND,
      { type: 'ordagoResolved', lance: 'grande', winner: 0 },
      REVEALED,
      counted('grande', 0, GRANDE_CARDS),
      scored(0, 13, 'grande', 'ordago'),
      { type: 'gameWon', team: 0, gameNumber: 1 },
      { type: 'handEnded' },
    );
    expect(recountSequence(items)).toEqual([
      expect.objectContaining({ lance: 'grande', points: 13, ordago: true, closesGame: true }),
    ]);
  });

  it('solo mira la mano en curso', () => {
    const items = [...FULL, ...timeline(HAND)].map((item, i) => ({ ...item, id: i }));
    expect(recountSequence(items)).toEqual([]);
    expect(recountSequence([])).toEqual([]);
  });
});

describe('ritmo del recuento', () => {
  it('enseña un paso cada 2 s desde el fin de mano y después todo', () => {
    expect(handEndedAt(FULL)).toBe(ENDED);
    const at = (ms: number) => recountStage(steps, ENDED, ENDED + ms, false);
    expect(at(0)).toEqual({ kind: 'step', index: 0 });
    expect(at(HAND_PAUSE_PER_STEP_MS - 1)).toEqual({ kind: 'step', index: 0 });
    expect(at(HAND_PAUSE_PER_STEP_MS)).toEqual({ kind: 'step', index: 1 });
    expect(at(3 * HAND_PAUSE_PER_STEP_MS + 1)).toEqual({ kind: 'step', index: 3 });
    expect(at(4 * HAND_PAUSE_PER_STEP_MS)).toBe(RECOUNT_DONE);
    // Un reloj algo adelantado no se salta el primer paso.
    expect(recountStage(steps, ENDED, ENDED - 500, false)).toEqual({ kind: 'step', index: 0 });
  });

  it('con «Ver todo», sin pasos o sin saber cuándo acabó, todo a la vez', () => {
    expect(recountStage(steps, ENDED, ENDED, true)).toBe(RECOUNT_DONE);
    expect(recountStage(steps, null, ENDED, false)).toBe(RECOUNT_DONE);
    expect(recountStage([], ENDED, ENDED, false)).toBe(RECOUNT_DONE);
    expect(handEndedAt(timeline(HAND))).toBeNull();
  });

  it('el paso en curso', () => {
    expect(currentStep(steps, { kind: 'step', index: 2 })?.lance).toBe('pares');
    expect(currentStep(steps, RECOUNT_DONE)).toBeNull();
  });
});

describe('marcador paso a paso', () => {
  it('resta lo que aún no se ha contado', () => {
    expect(scoreAt([35, 37], steps, { kind: 'step', index: 0 })).toEqual([32, 35]);
    expect(scoreAt([35, 37], steps, { kind: 'step', index: 2 })).toEqual([35, 35]);
    expect(scoreAt([35, 37], steps, RECOUNT_DONE)).toEqual([35, 37]);
  });

  it('el juego que cierra un paso aún no visto no cuenta todavía', () => {
    const closing = [...steps.slice(0, 3), { ...stepOf('juego'), closesGame: true }];
    expect(gamesAt([0, 1], closing, { kind: 'step', index: 2 })).toEqual([0, 0]);
    expect(gamesAt([0, 1], closing, { kind: 'step', index: 3 })).toEqual([0, 1]);
    expect(gamesAt([0, 1], closing, RECOUNT_DONE)).toEqual([0, 1]);
  });

  it('el «después» del panel sube con cada paso; el «antes» no cambia', () => {
    expect(handTally(OVER, FULL, 0, { kind: 'step', index: 2 })).toEqual({
      before: [27, 35],
      after: [35, 35],
    });
    expect(handTally(OVER, FULL, 1, { kind: 'step', index: 2 })).toEqual({
      before: [35, 27],
      after: [35, 35],
    });
    expect(handTally(OVER, FULL, 0)).toEqual({ before: [27, 35], after: [35, 37] });
  });
});

describe('cartas del paso', () => {
  it('resalta con el color de quien cobra y apaga el resto', () => {
    const pares = stepOf('pares');
    expect(cardMark(pares, 0, 0, 'copas-12')).toBe('nosotros');
    expect(cardMark(pares, 0, 2, 'copas-2')).toBe('nosotros');
    expect(cardMark(pares, 0, 0, 'espadas-11')).toBe('dim');
    expect(cardMark(pares, 0, 1, 'bastos-12')).toBe('dim');
    // Desde el otro lado, la misma pareja es «ellos».
    expect(cardMark(pares, 1, 0, 'copas-12')).toBe('ellos');
  });

  it('sin paso en curso, las cartas se ven como siempre', () => {
    expect(cardMark(null, 0, 0, 'copas-12')).toBeUndefined();
  });
});

describe('frase de cada paso', () => {
  it('pares: las jugadas que cobran y las de los rivales que no llegan', () => {
    expect(stepPhrase(stepOf('pares'), table())).toBe(
      'Tu pareja de reyes y pareja de ases de El Abuelo. ' +
        'No llega: pareja de sotas de El Pollo. El 3 vale como rey y el 2 como as.',
    );
  });

  it('juego: el juego que cobra y el tuyo, que no llega', () => {
    expect(stepPhrase(stepOf('juego'), table())).toBe('37 de El Pollo. No llega: tus 35.');
  });

  it('grande y chica: de quién es la mano que gana', () => {
    expect(stepPhrase(stepOf('grande'), table())).toBe(
      'Tu mano gana a la grande. El 3 vale como rey.',
    );
    expect(stepPhrase(stepOf('chica'), table())).toBe(
      'La mano de El Abuelo gana a la chica. El 2 vale como as.',
    );
  });

  it('punto: la mano que gana y su punto', () => {
    const punto: RecountStep = {
      id: 99,
      lance: 'punto',
      team: 1,
      points: 1,
      cards: [[], [], [], HANDS[3]],
      ordago: false,
      closesGame: false,
    };
    expect(stepPhrase(punto, table())).toBe('La mano de La Faraona gana al punto con 28.');
  });
});

describe('panel durante el recuento', () => {
  it('lo contado, el paso de ahora y lo pendiente sin tantos', () => {
    const rows = recountRows(OVER, room, FULL, 0, { kind: 'step', index: 2 });
    expect(rows.map((row) => [row.lance, row.state, row.points.length])).toEqual([
      ['grande', 'done', 1],
      ['chica', 'done', 1],
      ['pares', 'current', 1],
      ['juego', 'pending', 0],
    ]);
    expect(rows[3]?.detail).toBe(es.recountStep.pending);
    expect(recountRows(OVER, room, FULL, 0).every((row) => row.state === 'done')).toBe(true);
  });

  it('si el juego se cierra en pares, lo que queda «no se cuenta»', () => {
    const closed = view({
      phase: { kind: 'handOver', gameWinner: 0 },
      scores: [40, 20],
      revealedHands: HANDS,
      lances: [
        { lance: 'grande', outcome: { kind: 'paso' } },
        { lance: 'chica', outcome: { kind: 'rechazado', team: 0 } },
        { lance: 'pares', outcome: { kind: 'paso' } },
        { lance: 'juego', outcome: { kind: 'paso' } },
      ],
    });
    const items = timeline(
      HAND,
      scored(0, 1, 'chica', 'negada'),
      REVEALED,
      counted('grande', 0, GRANDE_CARDS),
      scored(0, 1, 'grande'),
      counted('pares', 0, PARES_CARDS),
      scored(0, 2, 'pares'),
      { type: 'gameWon', team: 0, gameNumber: 1 },
      { type: 'handEnded' },
    );
    const rows = recountRows(closed, room, items, 0);
    expect(rows.map((row) => [row.lance, row.detail])).toEqual([
      ['grande', es.recount.paso],
      ['chica', es.recount.rechazado],
      ['pares', 'Pareja de reyes y pareja de ases'],
      ['juego', es.recountStep.notCountedDetail],
    ]);
    expect(recountSequence(items).at(-1)?.closesGame).toBe(true);
  });

  it('con un órdago querido, el lance del órdago y «No se juega» en el resto', () => {
    const ordago = view({
      phase: { kind: 'handOver', gameWinner: 0 },
      scores: [40, 12],
      revealedHands: HANDS,
      lances: [{ lance: 'grande', outcome: { kind: 'querido', amount: 40 } }],
    });
    const items = timeline(
      HAND,
      { type: 'ordagoResolved', lance: 'grande', winner: 0 },
      REVEALED,
      counted('grande', 0, GRANDE_CARDS),
      scored(0, 13, 'grande', 'ordago'),
      { type: 'gameWon', team: 0, gameNumber: 1 },
      { type: 'handEnded' },
    );
    const rows = recountRows(ordago, room, items, 0);
    expect(rows.map((row) => [row.lance, row.detail, row.points])).toEqual([
      ['grande', es.recount.ordagoQuerido, [{ side: 'nosotros', points: 13 }]],
      ['chica', es.recount.noJugado, []],
      ['pares', es.recount.noJugado, []],
      ['juego', es.recount.noJugado, []],
    ]);
  });

  it('tras recargar (sin el reparto) no inventa nada', () => {
    const rows = recountRows(OVER, room, [], 0);
    expect(rows.every((row) => row.points.length === 0 && row.state === 'done')).toBe(true);
    expect(rows[1]?.detail).toBe(es.recount.paso);
  });
});

describe('tarjeta del paso', () => {
  it('fichas: lo contado con sus tantos, el paso de ahora y lo pendiente', () => {
    const rows = recountRows(OVER, room, FULL, 0, { kind: 'step', index: 2 });
    const chips = progressChips(steps, { kind: 'step', index: 2 }, rows, 0);
    expect(chips.map((c) => [c.label, c.state, c.gain])).toEqual([
      ['Grande', 'done', { side: 'nosotros', points: 5 }],
      ['Chica', 'done', { side: 'nosotros', points: 1 }],
      ['Pares', 'current', null],
      ['Juego', 'pending', null],
    ]);
  });

  it('el órdago se nombra en su ficha y su paso cierra la mano', () => {
    const items = timeline(
      HAND,
      { type: 'ordagoResolved', lance: 'grande', winner: 0 },
      REVEALED,
      counted('grande', 0, GRANDE_CARDS),
      scored(0, 13, 'grande', 'ordago'),
      { type: 'gameWon', team: 0, gameNumber: 1 },
      { type: 'handEnded' },
    );
    const ordago = view({
      phase: { kind: 'handOver', gameWinner: 0 },
      scores: [40, 12],
      revealedHands: HANDS,
      lances: [{ lance: 'grande', outcome: { kind: 'querido', amount: 40 } }],
    });
    const [step] = recountSequence(items);
    if (step === undefined) throw new Error('sin paso');
    const stage = { kind: 'step', index: 0 } as const;
    const chips = progressChips([step], stage, recountRows(ordago, room, items, 0, stage), 0);
    expect(chips.map((c) => c.label)).toEqual(['Órdago a la grande · querido']);
    expect(closedText(step, 0)).toBe(es.recountStep.closedOrdago);
    expect(stepAnnouncement(step, table(ordago, items))).toBe(
      'Órdago a la grande · querido: +13 Nosotros. Tu mano gana a la grande. ' +
        'El 3 vale como rey. ¡Juego para Nosotros! Con el órdago querido acaba la mano.',
    );
  });

  it('si el juego se cierra antes, lo que queda sale apagado: «no se cuenta»', () => {
    const closing = { ...stepOf('pares'), closesGame: true };
    expect(closedText(closing, 0)).toBe(es.recountStep.closedUs);
    expect(closedText(closing, 1)).toBe(es.recountStep.closedThem);
    const rows = [
      { lance: 'juego', detail: es.recountStep.notCountedDetail, points: [], state: 'done' },
    ] as const;
    expect(progressChips([], RECOUNT_DONE, rows, 0)).toEqual([
      { lance: 'juego', label: 'Juego', state: 'notCounted', gain: null },
    ]);
  });
});

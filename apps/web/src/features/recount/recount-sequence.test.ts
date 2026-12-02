// Recuento paso a paso (D28): secuencia, ritmo, marcador, cartas y frases.
import { HAND_PAUSE_PER_STEP_MS } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import {
  timeline,
  HANDS,
  HAND,
  REVEALED,
  counted,
  scored,
  GRANDE_CARDS,
  PARES_CARDS,
  FULL,
  ENDED,
  OVER,
  table,
  steps,
  stepOf,
} from '../../testing/recount-fixtures';
import { handTally } from '../panel/recount-model';
import { stepPhrase } from './recount-phrase';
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

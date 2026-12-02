// Recuento paso a paso (D28): filas del panel y tarjeta del paso.
import { describe, expect, it } from 'vitest';

import { es } from '../../i18n/es';
import {
  room,
  view,
  timeline,
  HANDS,
  HAND,
  REVEALED,
  counted,
  scored,
  GRANDE_CARDS,
  PARES_CARDS,
  FULL,
  OVER,
  table,
  steps,
  stepOf,
} from '../../testing/recount-fixtures';
import { recountRows } from '../panel/recount-model';
import { RECOUNT_DONE, recountSequence } from './recount-sequence';
import { closedText, progressChips, stepAnnouncement } from './step-card-model';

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

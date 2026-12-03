import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { FULL_DECK } from '../cards.js';
import { cards } from '../testing/notation.js';
import { decidingCards, paresCards } from './deciding-cards.js';
import { paresKey } from './pares.js';

describe('cartas de la jugada de pares', () => {
  it('pareja, medias y duples, con el 3 como rey y el 2 como as (8 reyes)', () => {
    expect(paresCards(cards('Ro 3c Co 5b'))).toEqual(cards('Ro 3c'));
    expect(paresCards(cards('1o 2c 1e 7b'))).toEqual(cards('1o 2c 1e'));
    expect(paresCards(cards('Ro Rc So Sc'))).toEqual(cards('Ro Rc So Sc'));
    expect(paresCards(cards('Ro Rc Re 3b'))).toEqual(cards('Ro Rc Re 3b'));
  });

  it('sin pares no hay cartas', () => {
    expect(paresCards(cards('Ro Co So 7b'))).toEqual([]);
  });

  it('hay cartas si y solo si hay pares, y siempre son 2, 3 o 4 de la mano', () => {
    fc.assert(
      fc.property(fc.shuffledSubarray([...FULL_DECK], { minLength: 4, maxLength: 4 }), (hand) => {
        const picked = paresCards(hand);
        expect(picked.length === 0).toBe(paresKey(hand) === null);
        expect(picked.every((card) => hand.includes(card))).toBe(true);
        expect([0, 2, 3, 4]).toContain(picked.length);
      }),
    );
  });
});

describe('cartas que deciden un lance', () => {
  const hands = [
    cards('Ro 3c Co 5b'),
    cards('1o 2c 4e 6c'),
    cards('Cb 7o 6b 5c'),
    cards('Rb So Se 7c'),
  ] as const;

  it('en pares, solo la jugada de los asientos elegidos', () => {
    expect(decidingCards('pares', hands, [0, 1])).toEqual([cards('Ro 3c'), cards('1o 2c'), [], []]);
  });

  it('en grande, chica, juego y punto, la mano entera', () => {
    for (const lance of ['grande', 'chica', 'juego', 'punto'] as const) {
      expect(decidingCards(lance, hands, [3])).toEqual([[], [], [], hands[3]]);
    }
  });
});

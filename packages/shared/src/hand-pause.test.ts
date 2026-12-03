import { describe, expect, it } from 'vitest';

import { HAND_PAUSE_MAX_MS } from './constants.js';
import { handPauseMs, recountSteps } from './hand-pause.js';

describe('pausa entre manos (D29)', () => {
  it('3 s más 2 s por paso del recuento', () => {
    expect(handPauseMs(0)).toBe(3_000);
    expect(handPauseMs(1)).toBe(5_000);
    expect(handPauseMs(4)).toBe(11_000);
  });

  it('nunca pasa del tope', () => {
    expect(handPauseMs(9)).toBe(HAND_PAUSE_MAX_MS);
    expect(handPauseMs(3, { baseMs: 5, perStepMs: 10, maxMs: 20 })).toBe(20);
  });

  it('cuenta un paso por lance que cobra en el recuento', () => {
    const counted = {
      type: 'lanceCounted',
      lance: 'grande',
      team: 0,
      cards: [[], [], [], []],
    } as const;
    expect(
      recountSteps([
        { type: 'handRevealed', hands: [[], [], [], []] },
        counted,
        { type: 'pointsScored', team: 0, points: 1, lance: 'grande', reason: 'recuento' },
        { ...counted, lance: 'chica' },
        { type: 'handEnded' },
      ]),
    ).toBe(2);
  });
});

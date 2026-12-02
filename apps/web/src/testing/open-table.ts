// Mesa entera de prueba: abre `/mesa/sala-1` con una sala falsa y le manda lo que diría el
// servidor (tests de pantallas de la mesa). Incluye el fin de mano de un paso de recuento (D28).
import { SERVER_MESSAGES } from '@31mus/shared';
import { act, waitFor } from '@testing-library/react';
import { expect } from 'vitest';

import { roomState, viewMessage } from './fixtures';
import { mount } from './mount-app';

export const HANDS = [
  ['copas-12', 'oros-12', 'espadas-1', 'bastos-7'],
  ['oros-10', 'copas-11', 'espadas-7', 'bastos-6'],
  ['oros-1', 'copas-1', 'bastos-5', 'espadas-4'],
  ['oros-5', 'copas-4', 'espadas-6', 'bastos-2'],
];

/** Fin de mano con la grande al paso: la vista `handOver` y los eventos que la traen. */
export const HAND_OVER_VIEW = {
  phase: { kind: 'handOver', gameWinner: null },
  pendingSeats: [],
  revealedHands: HANDS,
  lances: [{ lance: 'grande', outcome: { kind: 'paso' } }],
};

// Como los manda el servidor desde H4.1: se enseñan las manos y va un paso por lance (D28).
export const HAND_OVER_EVENTS = [
  { type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 1 },
  { type: 'handRevealed', hands: HANDS },
  { type: 'lanceCounted', lance: 'grande', team: 0, cards: [HANDS[0], [], [], []] },
  { type: 'pointsScored', team: 0, points: 1, lance: 'grande', reason: 'recuento' },
  { type: 'handEnded' },
];

export async function openTable(
  options: { spectator?: boolean; view?: Record<string, unknown>; events?: unknown[] } = {},
) {
  const mounted = mount('/mesa/sala-1');
  await waitFor(() => {
    expect(mounted.matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
  });
  act(() => {
    const { room } = mounted;
    room.message(
      SERVER_MESSAGES.you,
      options.spectator === true
        ? { role: 'spectator', seat: null, code: null }
        : { role: 'player', seat: 0, code: null },
    );
    room.state(roomState());
    if (options.events !== undefined) {
      room.message(SERVER_MESSAGES.events, { version: 1, events: options.events });
    }
    room.message(SERVER_MESSAGES.view, viewMessage({ view: options.view ?? {} }));
  });
  return mounted;
}

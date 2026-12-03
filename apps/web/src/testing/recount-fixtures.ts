// Fin de mano de prueba para los tests del recuento paso a paso (D28): la mano del diseño
// aprobado con sus cuatro pasos, la vista `handOver` y la mesa que ve el asiento 0.
import type { PlayerView } from '@31mus/engine';

import { recountSequence, type RecountStep } from '../features/recount/recount-sequence';
import type { TableView } from '../features/table/use-table-view';
import type { TimelineItem } from '../store/table-state';
import { event, roomState, viewMessage } from './fixtures';

// Asientos del fixture: 0 tú (Invitado 0042), 1 El Pollo, 2 El Abuelo, 3 La Faraona.
export const room = roomState();

export function view(patch: Record<string, unknown> = {}): PlayerView {
  return viewMessage({ view: patch }).view;
}

export function timeline(...raw: Record<string, unknown>[]): TimelineItem[] {
  return raw.map((e, i) => ({ id: i, version: i, event: event(e), at: i * 1000 }));
}

/** La mano del diseño aprobado: tú, rey-3-sota-5 (35); El Pollo, pareja de sotas y 37. */
export const HANDS = [
  ['copas-12', 'oros-3', 'espadas-11', 'bastos-5'],
  ['bastos-12', 'oros-10', 'espadas-10', 'copas-7'],
  ['oros-1', 'copas-2', 'espadas-4', 'copas-6'],
  ['bastos-11', 'oros-7', 'bastos-6', 'copas-5'],
] as const;

export const HAND = { type: 'handStarted', handNumber: 2, gameNumber: 1, mano: 1 };
export const REVEALED = { type: 'handRevealed', hands: HANDS };
export const counted = (lance: string, team: number, cards: readonly (readonly string[])[]) => ({
  type: 'lanceCounted',
  lance,
  team,
  cards,
});
export const scored = (team: number, points: number, lance: string, reason = 'recuento') => ({
  type: 'pointsScored',
  team,
  points,
  lance,
  reason,
});

export const GRANDE_CARDS = [HANDS[0], [], [], []];
export const CHICA_CARDS = [[], [], HANDS[2], []];
export const PARES_CARDS = [['copas-12', 'oros-3'], [], ['oros-1', 'copas-2'], []];
export const JUEGO_CARDS = [[], HANDS[1], [], []];

/** Cuatro pasos; el fin de mano va en el undécimo evento (at = 10 000). */
export const FULL = timeline(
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
export const ENDED = 10_000;

export const OVER = view({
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

export function table(v: PlayerView = OVER, items: readonly TimelineItem[] = FULL): TableView {
  return { view: v, room, you: null, anchor: 0, yourSeat: 0, timeline: items };
}

export const steps = recountSequence(FULL);

export function stepOf(lance: string): RecountStep {
  const step = steps.find((s) => s.lance === lance);
  if (step === undefined) throw new Error(`sin paso de ${lance}`);
  return step;
}

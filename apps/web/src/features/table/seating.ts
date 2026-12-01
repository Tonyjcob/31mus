// Dónde se sienta cada uno en la pantalla. Quien mira va abajo; el orden de juego es antihorario
// (CLAUDE.md §6: `siguiente = seat + 1` es «a la derecha»), así que a su derecha se sienta el
// siguiente, enfrente el compañero y a la izquierda el anterior. Un espectador mira desde el 0.
import { teamOf, type Seat } from '@31mus/engine';

import type { Side } from '../../ui/side';

export const POSITIONS = ['bottom', 'right', 'top', 'left'] as const;
export type Position = (typeof POSITIONS)[number];

const SEATS_IN_TABLE = 4;

export function seatAt(anchor: Seat, position: Position): Seat {
  return ((anchor + POSITIONS.indexOf(position)) % SEATS_IN_TABLE) as Seat;
}

export function sideOf(seat: Seat, anchor: Seat): Side {
  return teamOf(seat) === teamOf(anchor) ? 'nosotros' : 'ellos';
}

/** [nosotros, ellos] a partir de un par indexado por pareja (0 = asientos 0 y 2). */
export function bySide(pair: readonly [number, number], anchor: Seat): readonly [number, number] {
  return teamOf(anchor) === 0 ? pair : [pair[1], pair[0]];
}

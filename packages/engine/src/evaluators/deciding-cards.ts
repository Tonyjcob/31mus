/**
 * Cartas que deciden un lance en el recuento (D28): las que la web resalta en cada paso.
 * Pares: las cartas que forman la jugada (pareja, medias o duples). Grande, chica, juego y punto:
 * la mano entera, porque cuentan las cuatro cartas.
 */
import { musRank } from '../cards.js';
import type { Card, MusRank } from '../cards.js';
import { perSeat } from '../seat.js';
import type { PerSeat, Seat } from '../seat.js';
import type { Lance } from './lances.js';

/** Las cartas de la jugada de pares de una mano (vacío si no tiene pares). */
export function paresCards(hand: readonly Card[]): readonly Card[] {
  const counts = new Map<MusRank, number>();
  for (const rank of hand.map(musRank)) {
    counts.set(rank, (counts.get(rank) ?? 0) + 1);
  }
  return hand.filter((card) => (counts.get(musRank(card)) ?? 0) >= 2);
}

/** Por asiento, las cartas de `seats` que deciden `lance`; vacío en los demás asientos. */
export function decidingCards(
  lance: Lance,
  hands: PerSeat<readonly Card[]>,
  seats: readonly Seat[],
): PerSeat<readonly Card[]> {
  return perSeat((seat) => {
    if (!seats.includes(seat)) return [];
    return lance === 'pares' ? paresCards(hands[seat]) : hands[seat];
  });
}

// La frase de cada paso del recuento (D28): qué jugadas cobran y cuáles no llegan. Quién gana lo
// dice el servidor (las cartas del paso); aquí solo se nombran las jugadas con los evaluadores de
// presentación del motor, como en el resto del fin de mano (CLAUDE.md §4).
import { cardRank, handPoints, juegoKey, paresKey, teamOf, type Seat } from '@31mus/engine';

import { es } from '../../i18n/es';
import { paresText } from '../panel/jugadas';
import { seatName } from '../table/table-model';
import type { TableView } from '../table/use-table-view';
import type { RecountStep } from './recount-sequence';

const SEATS = [0, 1, 2, 3] as const;

/** «El 3 vale como rey.» si entre las cartas del paso hay un 3 o un 2 (mus a 8 reyes). */
function rankNote(step: RecountStep): string | null {
  const ranks = new Set(step.cards.flat().map(cardRank));
  const r = es.recountStep;
  if (ranks.has(3) && ranks.has(2)) return r.threeAndTwo;
  if (ranks.has(3)) return r.threeIsKing;
  if (ranks.has(2)) return r.twoIsAce;
  return null;
}

export function stepPhrase(step: RecountStep, table: TableView): string {
  const { view, room, yourSeat } = table;
  const hands = view.revealedHands;
  const r = es.recountStep;
  const counted = SEATS.filter((seat) => step.cards[seat].length > 0);
  const rivals = SEATS.filter((seat) => teamOf(seat) !== step.team);
  const you = (seat: Seat) => seat === yourSeat;
  const name = (seat: Seat) => seatName(room, seat);
  const parts: string[] = [];

  switch (step.lance) {
    case 'pares': {
      const jugada = (seat: Seat, text: string) =>
        you(seat) ? r.yourJugada(text) : r.jugadaOf(text, name(seat));
      parts.push(r.winners(counted.map((seat) => jugada(seat, paresText(step.cards[seat])))));
      const short = hands === null ? [] : rivals.filter((seat) => paresKey(hands[seat]) !== null);
      if (hands !== null && short.length > 0) {
        parts.push(r.losers(short.map((seat) => jugada(seat, paresText(hands[seat])))));
      }
      break;
    }
    case 'juego': {
      const juego = (seat: Seat, points: number) =>
        you(seat) ? r.yourJuego(points) : es.recount.juegoOf(points, name(seat));
      parts.push(r.winners(counted.map((seat) => juego(seat, juegoKey(step.cards[seat]) ?? 0))));
      const short = hands === null ? [] : rivals.filter((seat) => juegoKey(hands[seat]) !== null);
      if (hands !== null && short.length > 0) {
        parts.push(r.losers(short.map((seat) => juego(seat, juegoKey(hands[seat]) ?? 0))));
      }
      break;
    }
    case 'punto': {
      const [seat] = counted;
      if (seat !== undefined) {
        const points = handPoints(step.cards[seat]);
        parts.push(you(seat) ? r.yourPuntoWins(points) : r.puntoWins(name(seat), points));
      }
      break;
    }
    case 'grande':
    case 'chica': {
      const [seat] = counted;
      if (seat !== undefined) {
        parts.push(you(seat) ? r.yourHandWins(step.lance) : r.handWins(name(seat), step.lance));
      }
      break;
    }
  }
  const note = rankNote(step);
  if (note !== null) parts.push(note);
  return parts.join(' ');
}

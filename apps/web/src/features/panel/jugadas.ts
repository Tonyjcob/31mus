// Cómo se describen las cartas enseñadas al final de la mano («Pareja de reyes · 35»). Usa los
// evaluadores del motor, que son de presentación (CLAUDE.md §4): no decide quién gana nada.
import { handPoints, juegoKey, paresKey, type Card } from '@31mus/engine';

import { es } from '../../i18n/es';

/** «pareja de reyes», «duples de sotas y ases» o «sin pares». */
export function paresText(cards: readonly Card[]): string {
  const key = paresKey(cards);
  if (key === null) return es.jugada.noPares;
  switch (key.kind) {
    case 'pareja':
      return es.jugada.pareja(key.high);
    case 'medias':
      return es.jugada.medias(key.high);
    case 'duples':
      return es.jugada.duples(key.high, key.low);
  }
}

/** «35», «sin juego» o, si nadie tiene juego y se jugó al punto, «22 al punto». */
export function juegoText(cards: readonly Card[], punto: boolean): string {
  const juego = juegoKey(cards);
  if (juego !== null) return String(juego);
  return punto ? es.jugada.punto(handPoints(cards)) : es.jugada.noJuego;
}

export function handLine(cards: readonly Card[], punto: boolean): string {
  return es.jugada.line(paresText(cards), juegoText(cards, punto));
}

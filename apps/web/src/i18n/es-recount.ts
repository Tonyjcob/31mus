// Textos del recuento paso a paso del fin de mano (D28, Penpot: `Mesa — … recuento paso a paso`).
// Se mezclan en `es` (es.ts).
import type { Lance } from '@31mus/engine';

import { LANCE_ARTICLE } from './es-panel';
import { capitalize, listOf, n } from './format';

export const esRecount = {
  recountStep: {
    region: 'Recuento de la mano',
    /** «Grande +5 hecho», para quien no ve las marcas de las fichas de progreso. */
    progress: 'Pasos del recuento',
    done: 'hecho',
    current: 'ahora',
    pendingStep: 'pendiente',
    notCounted: 'no se cuenta',
    /** «+2 Nosotros». */
    gain: (points: number, team: string) => `+${n(points)} ${team}`,
    /** «Órdago a la grande · querido». */
    ordago: (lance: Lance) => `Órdago ${LANCE_ARTICLE[lance]} · querido`,
    pending: 'Pendiente',
    notCountedDetail: 'No se cuenta: el juego ya está cerrado',
    seeAll: 'Ver todo',
    gameWon: (team: string) => `¡Juego para ${team}!`,
    /** Tras el paso que cierra el juego. */
    closedUs: 'Llegáis a 40: lo que queda no se cuenta.',
    closedThem: 'Llegan a 40: lo que queda no se cuenta.',
    closedOrdago: 'Con el órdago querido acaba la mano.',
    /** «1 – 1 en juegos · Juego 3 en 6 s». */
    games: (us: number, them: number) => `${n(us)} – ${n(them)} en juegos`,
    nextGame: (game: number, seconds: number) => `Juego ${n(game)} en ${n(seconds)} s`,
    nextHand: (seconds: number) => `Siguiente mano en ${n(seconds)} s`,
    // Frases de cada paso: las jugadas que cobran y las que no llegan.
    yourJugada: (jugada: string) => `tu ${jugada}`,
    jugadaOf: (jugada: string, name: string) => `${jugada} de ${name}`,
    yourJuego: (points: number) => `tus ${n(points)}`,
    winners: (items: readonly string[]) => `${capitalize(listOf(items))}.`,
    /** «No llega: pareja de sotas de Lucía.» */
    losers: (items: readonly string[]) =>
      `No ${items.length > 1 ? 'llegan' : 'llega'}: ${listOf(items)}.`,
    /** «Tu mano gana a la grande.» */
    yourHandWins: (lance: Lance) => `Tu mano gana ${LANCE_ARTICLE[lance]}.`,
    handWins: (name: string, lance: Lance) => `La mano de ${name} gana ${LANCE_ARTICLE[lance]}.`,
    /** «Tu mano gana al punto con 29.» */
    yourPuntoWins: (points: number) => `Tu mano gana al punto con ${n(points)}.`,
    puntoWins: (name: string, points: number) =>
      `La mano de ${name} gana al punto con ${n(points)}.`,
    threeIsKing: 'El 3 vale como rey.',
    twoIsAce: 'El 2 vale como as.',
    threeAndTwo: 'El 3 vale como rey y el 2 como as.',
    /** Anuncio `aria-live` de cada paso. */
    announce: (lance: string, gain: string, phrase: string) => `${lance}: ${gain}. ${phrase}`,
  },
};

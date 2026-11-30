// Textos de la interfaz (CLAUDE.md §5). Solo español de momento, preparado para i18n.
import type { Rank, Suit } from '@31mus/engine';

const RANK_NAMES: Record<Rank, string> = {
  1: 'As',
  2: 'Dos',
  3: 'Tres',
  4: 'Cuatro',
  5: 'Cinco',
  6: 'Seis',
  7: 'Siete',
  10: 'Sota',
  11: 'Caballo',
  12: 'Rey',
};

export const es = {
  home: {
    title: 'Hola, 31mus',
    subtitle: 'Mus online a 8 reyes. Muy pronto, en esta mesa.',
  },
  cards: {
    /** «Rey de oros», «As de copas». */
    name: (rank: Rank, suit: Suit) => `${RANK_NAMES[rank]} de ${suit}`,
    back: 'Carta tapada',
  },
  amount: {
    less: 'Bajar',
    more: 'Subir',
  },
  tags: {
    mano: 'Mano',
    bot: 'Bot',
  },
  plate: {
    turn: 'En turno',
    botSubtitle: 'Juega un bot en su lugar',
    clock: (seconds: number) =>
      seconds === 1 ? 'Queda 1 segundo' : `Quedan ${String(seconds)} segundos`,
  },
  score: {
    title: 'Marcador',
    us: 'Nosotros',
    them: 'Ellos',
    /** «Nosotros 27, ellos 35». */
    summary: (us: number, them: number) => `Nosotros ${String(us)}, ellos ${String(them)}`,
    games: (us: number, them: number) =>
      `Juegos ganados: nosotros ${String(us)}, ellos ${String(them)}`,
    game: (n: number, total: number, points: number) =>
      `Juego ${String(n)} de ${String(total)}, a ${String(points)}`,
    gameShort: (n: number, total: number, points: number) =>
      `Juego ${String(n)} de ${String(total)} · a ${String(points)}`,
    handTitle: 'Tantos de la mano',
    /** «Nosotros: de 27 a 35». */
    change: (team: string, before: number, after: number) =>
      `${team}: de ${String(before)} a ${String(after)}`,
  },
  bots: {
    traits: { faroles: 'Faroles', envites: 'Envites', ordagos: 'Órdagos' },
    level: (value: number, max: number) => `${String(value)} de ${String(max)}`,
    rival: 'Rival',
    partner: 'Compañero',
    change: 'Cambiar',
    choosing: 'Eligiendo…',
  },
} as const;

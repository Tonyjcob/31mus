// Textos de la interfaz (CLAUDE.md §5). Solo español de momento, preparado para i18n.
import type { Lance, Rank, Suit } from '@31mus/engine';

import { esPanel } from './es-panel';
import { esRecount } from './es-recount';
import { esRooms } from './es-rooms';
import { n } from './format';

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

const ROUND_NAMES = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta'] as const;

const LANCE_NAMES: Record<Lance, string> = {
  grande: 'Grande',
  chica: 'Chica',
  pares: 'Pares',
  juego: 'Juego',
  punto: 'Punto',
};

export const es = {
  brand: '31mus',
  nav: {
    title: 'Principal',
    play: 'Jugar',
    games: 'Partidas',
    ranking: 'Clasificación',
    learn: 'Aprender',
    profile: 'Perfil',
    settings: 'Ajustes',
    soon: 'Llega pronto',
  },
  play: {
    modes: {
      title: 'Modo de juego',
      ranked: 'Clasificatoria',
      casual: 'Casual',
      bots: 'Contra bots',
    },
    title: 'Elige compañero y rivales',
    subtitle: 'Todos juegan al mismo nivel. Lo que cambia es su forma de jugar.',
    table: 'Tu mesa',
    yourPartner: 'Tu compañero',
    rivals: 'Rivales',
    noteDesktop:
      'Elige un hueco y toca un personaje. Lo que dejes «al azar» se sortea entre los cuatro personajes. Contra bots no se mueve tu ELO.',
    noteMobile:
      'Toca un personaje para el hueco marcado. Lo que dejes «al azar» se sortea entre los cuatro personajes. Contra bots no se mueve tu ELO.',
    characters: 'Personajes',
    start: 'Empezar partida',
    starting: 'Preparando la mesa…',
    failed: 'No se pudo crear la mesa. Comprueba que el servidor de juego está en marcha.',
    loading: 'Cargando personajes…',
    loadFailed: 'No se pudieron cargar los personajes.',
    retry: 'Reintentar',
  },
  table: {
    title: 'Mesa',
    felt: 'Tapete',
    panel: 'Partida',
    modes: {
      solo: 'Contra bots',
      duo_vs_bots: 'Dos contra bots',
      '2v2': 'Partida casual',
      ranked: 'Clasificatoria',
    },
    connecting: 'Entrando en la mesa…',
    reconnecting: 'Se ha cortado la conexión. Reconectando…',
    lance: (lance: Lance) => LANCE_NAMES[lance],
    mus: 'Mus',
    discard: 'Descarte',
    handOver: 'Fin de la mano',
    round: (number: number) =>
      number <= ROUND_NAMES.length
        ? `${ROUND_NAMES[number - 1] ?? ''} ronda`
        : `Ronda ${n(number)}`,
    stake: (points: number) => `En juego: ${n(points)} ${points === 1 ? 'tanto' : 'tantos'}`,
    ordagoStake: 'Órdago en juego',
    deckLeft: (cards: number) => `Quedan ${n(cards)} cartas en el mazo`,
    reshuffle: 'Pueden barajarse los descartes',
    yourHand: 'Tus cartas',
    hiddenCards: (name: string, count: number) => `Cartas de ${name}: ${n(count)}`,
    shownCards: (name: string) => `Cartas de ${name}`,
    ready: 'Listo',
    seat: (seat: number) => `Asiento ${n(seat + 1)}`,
    speech: {
      mus: 'Mus',
      corto: 'Corto',
      paso: 'Paso',
      envido: (amount: number) => `Envido ${n(amount)}`,
      reenvido: (amount: number) => `Subo ${n(amount)}`,
      quiero: 'Quiero',
      noQuiero: 'No quiero',
      ordago: '¡Órdago!',
    },
    situation: {
      mano: 'Eres mano: hablas primero. ¿Mus o corto?',
      saidMus: (count: number, first: string) =>
        `${count === 1 ? `${first} dice mus` : count === 2 ? 'Dos dicen mus' : 'Los tres dicen mus'}. ¿Mus o corto?`,
      discard: 'Elige las cartas que quieres cambiar.',
      discardWait: 'Esperando a que descarten los demás.',
      speak: 'Te toca hablar.',
      envido: (name: string, amount: number) =>
        `${name} ha envidado ${n(amount)}. Te toca responder.`,
      reenvido: (name: string, total: number) =>
        `${name} ha subido a ${n(total)}. Te toca responder.`,
      ordago: (name: string) => `${name} ha echado un órdago. Te toca responder.`,
      betAnon: (total: number) => `Hay un envite de ${n(total)}. Te toca responder.`,
      ordagoAnon: 'Hay un órdago. Te toca responder.',
      waiting: (name: string) => `Habla ${name}.`,
      handOver: 'Mano terminada.',
    },
    actions: {
      title: 'Tus acciones',
      mus: 'Mus',
      corto: 'Corto',
      cortoEnvido: (amount: number) => `Corto y envido ${n(amount)}`,
      discard: (count: number) =>
        count === 1 ? 'Descartar 1 carta' : `Descartar ${n(count)} cartas`,
      paso: 'Paso',
      envido: (amount: number) => `Envido ${n(amount)}`,
      quiero: 'Quiero',
      noQuiero: 'No quiero',
      raise: (amount: number) => `Subir ${n(amount)}`,
      ordago: '¡Órdago!',
      amount: 'Tantos del envite',
    },
    actionError: 'El servidor no aceptó esa jugada. Prueba otra vez.',
    you: 'Tú',
    nextHand: 'Siguiente mano en',
    nextShort: 'Siguiente en',
    /** «8 s»; el número va resaltado en Penpot. */
    seconds: (seconds: number) => `${n(seconds)} s`,
    nextHandLabel: (seconds: number) => `Siguiente mano en ${n(seconds)} segundos`,
    substitute: {
      title: (name: string) => `${name} se ha desconectado`,
      detail: 'Un bot juega en su lugar. Si vuelve, recupera su sitio.',
    },
  },
  ...esPanel,
  ...esRecount,
  ...esRooms,
  /** Anuncios para lectores de pantalla (Announcer, ADR-0006 §9). */
  a11y: {
    regions: { polite: 'Anuncios de la mesa', urgent: 'Avisos urgentes' },
    yourTurn: 'Te toca.',
    /** «Carlos: Envido 2 a la grande». */
    spoken: (name: string, text: string) => `${name}: ${text}.`,
    lance: (lance: Lance) => `${LANCE_NAMES[lance]}.`,
    handOver: 'Fin de la mano.',
    gameWon: (team: string, number: number) => `Juego ${n(number)} para ${team.toLowerCase()}.`,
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
    disconnected: 'Desconectado',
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
    random: 'Al azar',
    randomDescription: 'Sale uno de los cuatro personajes.',
    neutralDescription: 'Equilibrado. Sustituye a quien se va.',
    /** Estilo y frase de cada personaje en el selector (Penpot); el servidor da nombre y barras. */
    personas: {
      abuelo: {
        style: 'Conservador',
        description: 'No se tira un farol ni a tiros. Si envida, tiene jugada.',
      },
      faraona: {
        style: 'Agresiva',
        description: 'Envida a todo y el órdago lo tiene en la punta de la lengua.',
      },
      pollo: {
        style: 'Farolero',
        description: 'Envida fuerte con cuatro ases… o con nada. Nunca sabes.',
      },
      rosario: {
        style: 'Paciente',
        description: 'Pide mus hasta encontrar mano. Temible a pares y a juego.',
      },
    } as Record<string, { readonly style: string; readonly description: string } | undefined>,
  },
} as const;

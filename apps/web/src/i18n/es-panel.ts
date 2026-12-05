// Textos del panel de la partida y de los momentos de la mesa (fin de mano y de partida, chat,
// espectadores y reacciones). Se mezclan en `es` (es.ts).
import type { Lance, MusRank } from '@31mus/engine';

import { capitalize, listOf, n } from './format';

/** Nombre en plural de cada valor a efectos del mus (el tres cuenta como rey y el dos como as). */
const RANK_PLURALS: Record<MusRank, string> = {
  1: 'ases',
  4: 'cuatros',
  5: 'cincos',
  6: 'seises',
  7: 'sietes',
  10: 'sotas',
  11: 'caballos',
  12: 'reyes',
};

export const LANCE_ARTICLE: Record<Lance, string> = {
  grande: 'a la grande',
  chica: 'a la chica',
  pares: 'a pares',
  juego: 'al juego',
  punto: 'al punto',
};

export const esPanel = {
  panel: {
    tabs: 'Panel de la partida',
    match: 'Partida',
    chat: 'Chat',
    spectators: 'Espectadores',
    /** Nombre accesible de la pestaña con su contador. */
    chatTab: (unread: number) =>
      unread === 0
        ? 'Chat'
        : `Chat, ${n(unread)} ${unread === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}`,
    spectatorsTab: (count: number) => `Espectadores, ${n(count)}`,
    open: 'Abrir el panel',
    close: 'Cerrar el panel',
    lances: 'Lances de esta mano',
    manoOf: (name: string) => `Mano: ${name}`,
    pending: 'Pendiente',
    history: 'Historial',
    recount: 'Recuento',
    cards: 'Cartas',
    sound: 'Sonido',
    soundOff: 'Sin sonido',
    leave: 'Abandonar',
    stopWatching: 'Dejar de mirar',
    menu: 'Menú de la partida',
  },
  lanceStatus: {
    bet: (name: string, total: number) => `${name} envida ${n(total)}`,
    raised: (name: string, total: number) => `${name} sube a ${n(total)}`,
    ordago: (name: string) => `${name} echa órdago`,
    /** Tras recargar no se sabe quién apostó. */
    unknownBet: (total: number) => `Envite de ${n(total)}`,
    unknownRaised: (total: number) => `Subida a ${n(total)}`,
    unknownOrdago: 'Órdago en la mesa',
    speaking: (name: string) => `Habla ${name}`,
    yourTurn: 'Te toca',
    paso: 'En paso',
    querido: (amount: number) => `Querido a ${n(amount)}`,
    ordagoQuerido: 'Órdago querido',
    rechazado: 'No querido',
    sinEnvite: 'Sin envite',
    noJugado: 'No se juega',
  },
  history: {
    mus: 'Mus',
    corto: 'No hay mus',
    discards: (counts: readonly number[]) => `Descartes: ${listOf(counts.map(n))} cartas`,
    reshuffled: 'Se barajan los descartes',
    paso: 'Paso',
    quiero: 'Quiero',
    noQuiero: 'No quiero',
    envido: (amount: number, lance: Lance) => `Envido ${n(amount)} ${LANCE_ARTICLE[lance]}`,
    reenvido: (amount: number, lance: Lance) => `Sube ${n(amount)} ${LANCE_ARTICLE[lance]}`,
    ordago: (lance: Lance) => `Órdago ${LANCE_ARTICLE[lance]}`,
    empty: 'Aún no ha pasado nada en esta mano.',
  },
  recount: {
    querido: (amount: number) => `Envite de ${n(amount)} querido`,
    ordagoQuerido: 'Órdago querido',
    rechazado: 'Envite no querido',
    paso: 'En paso',
    noJugado: 'No se juega',
    /** «+5 para nosotros». */
    points: (points: number, team: string) => `+${n(points)} para ${team.toLowerCase()}`,
    juegoOf: (points: number, name: string) => `${n(points)} de ${name}`,
    puntoOf: (points: number, name: string) => `${n(points)} al punto de ${name}`,
  },
  jugada: {
    pareja: (rank: MusRank) => `pareja de ${RANK_PLURALS[rank]}`,
    medias: (rank: MusRank) => `medias de ${RANK_PLURALS[rank]}`,
    duples: (high: MusRank, low: MusRank) =>
      high === low
        ? `duples de ${RANK_PLURALS[high]}`
        : `duples de ${RANK_PLURALS[high]} y ${RANK_PLURALS[low]}`,
    noPares: 'sin pares',
    noJuego: 'sin juego',
    punto: (points: number) => `${n(points)} al punto`,
    /** «Pareja de reyes · 35». */
    line: (pares: string, juego: string) => `${capitalize(pares)} · ${juego}`,
    list: (items: readonly string[]) => capitalize(listOf(items)),
  },
  matchOver: {
    won: '¡Habéis ganado!',
    lost: 'Habéis perdido',
    over: 'Fin de la partida',
    /** «Carlos y tú ganáis la partida 2 a 1». */
    wonDetail: (partner: string, us: number, them: number) =>
      `${partner} y tú ganáis la partida ${n(us)} a ${n(them)}.`,
    lostDetail: (a: string, b: string, us: number, them: number) =>
      `${a} y ${b} ganan la partida ${n(them)} a ${n(us)}.`,
    teamDetail: (team: string, winner: number, loser: number) =>
      `Ganan ${team.toLowerCase()} ${n(winner)} a ${n(loser)}.`,
    game: (number: number) => `Juego ${n(number)}`,
    gameScore: (number: number, us: number, them: number, winner: string) =>
      `Juego ${n(number)}: nosotros ${n(us)}, ellos ${n(them)}. Ganan ${winner.toLowerCase()}.`,
    again: 'Otra partida',
    home: 'Volver al inicio',
    noElo: 'Contra bots no se mueve tu ELO.',
    starting: 'Preparando la mesa…',
  },
  chat: {
    title: 'Chat de la mesa',
    empty: 'Nadie ha escrito todavía.',
    placeholder: 'Escribe un mensaje…',
    label: 'Mensaje',
    send: 'Enviar',
    spectator: 'Espectador',
    failed: 'No se pudo enviar. Espera un poco y prueba otra vez.',
  },
  spectators: {
    count: (count: number, max: number) => `${n(count)} de ${n(max)} mirando`,
    none: 'Nadie está mirando esta mesa.',
    rule: 'Ven la mesa y el marcador, pero ninguna carta hasta el final de la mano.',
    list: 'Quién está mirando',
    guest: 'Invitado',
    watching: 'Estás mirando · no ves las cartas hasta el final de la mano',
  },
  pause: {
    title: 'Partida en pausa',
    detail: 'No queda nadie conectado.',
    closesIn: 'Se cierra en',
    closesInLabel: (minutes: number) =>
      minutes <= 1 ? 'Se cierra en menos de un minuto' : `Se cierra en ${n(minutes)} minutos`,
  },
  reactions: {
    open: 'Reacciones',
    picker: 'Elige una reacción',
    names: {
      '👏': 'Aplausos',
      '😂': 'Risa',
      '😮': 'Sorpresa',
      '😡': 'Enfado',
      '🔥': 'Fuego',
      '👍': 'Bien',
      '👎': 'Mal',
      '🤔': 'Dudas',
    },
    /** Para lectores de pantalla: «Lucía: Risa». */
    from: (name: string, reaction: string) => `${name}: ${reaction}`,
  },
} as const;

// Textos de las salas casuales (H5): Inicio, Jugar → Casual, Partidas en curso, unirse con código
// y sala de espera. Se mezclan en `es` (es.ts).
import type { RoomErrorCode } from '@31mus/shared';

import { n } from './format';

type JoinMode = 'duo_vs_bots' | '2v2';

const MODE_NAMES: Record<JoinMode, string> = {
  '2v2': 'Cuatro personas',
  duo_vs_bots: 'Tú y un amigo',
};

/** En las filas del listado: quién juega, visto desde fuera. */
const MODE_IN_LIST: Record<JoinMode | 'solo', string> = {
  '2v2': 'Cuatro personas',
  duo_vs_bots: 'Pareja contra bots',
  solo: 'Contra bots',
};

/** Dónde queda un asiento visto desde abajo (lectores de pantalla). */
const PLACES: Record<'bottom' | 'right' | 'top' | 'left', string> = {
  bottom: 'abajo',
  right: 'a la derecha',
  top: 'enfrente',
  left: 'a la izquierda',
};

const missing = (count: number) => (count === 1 ? 'Falta 1.' : `Faltan ${n(count)}.`);

export const esRooms = {
  home: {
    title: 'Inicio',
    hero: 'Échate un mus',
    heroLine: 'Dos contra dos, con amigos o contra bots con carácter.',
    createRoom: 'Crear sala',
    bots: 'Contra bots',
    codeTitle: '¿Te han pasado un código?',
    rankedTitle: 'Clasificatoria',
    rankedLine: 'Partidas con ELO contra gente de tu nivel, con su tabla de temporada.',
    rankedSoon: 'Llega con la primera temporada',
    live: 'Partidas en curso',
    seeAll: 'Ver todas',
    more: 'Otras formas de jugar',
    noLive: 'Ahora no se juega ninguna partida. Crea una sala y empieza tú.',
  },
  casual: {
    title: 'Monta una mesa con amigos',
    subtitleDesktop: 'Crea una sala y pasa el código, o siéntate en una sala que busca gente.',
    subtitleMobile: 'Crea una sala y pasa el código, o siéntate en una que busca gente.',
    looking: 'Salas que buscan gente',
    noneLooking: 'Ahora ninguna sala busca gente. Crea una y pasa el código.',
    privateHint: 'Las salas con candado son privadas: pide el código a quien la creó.',
  },
  games: {
    title: 'Partidas en curso',
    subtitle: 'Mira cómo juegan otros o siéntate donde falte gente.',
    filters: 'Qué partidas ver',
    all: 'Todas',
    looking: 'Buscan gente',
    playing: 'En juego',
    none: 'Ahora no hay partidas. Crea una sala o juega contra bots.',
    noneLooking: 'Ninguna sala busca gente ahora mismo.',
    nonePlaying: 'Ahora no se juega ninguna partida.',
    privateHint: 'Las partidas privadas llevan candado: para mirarlas hace falta su código.',
    haveCode: 'Tengo un código',
    actions: 'Crear o unirse a una sala',
  },
  create: {
    title: 'Crear sala',
    who: 'Quién juega',
    modes: {
      '2v2': { name: MODE_NAMES['2v2'], line: 'Dos parejas, todos humanos' },
      duo_vs_bots: { name: MODE_NAMES.duo_vs_bots, line: 'Juntos contra dos bots' },
    } satisfies Record<JoinMode, { name: string; line: string }>,
    entry: 'Quién puede entrar',
    public: 'Pública',
    private: 'Privada, con código',
    publicNote: 'Sale en la lista y puede sentarse cualquiera.',
    privateNote: 'Sale en la lista con candado. Para entrar hay que escribir el código.',
    submit: 'Crear sala',
    creating: 'Creando la sala…',
    failed: 'No se pudo crear la sala. Comprueba que el servidor de juego está en marcha.',
  },
  join: {
    title: 'Unirse con código',
    label: 'Código de la sala',
    note: 'Seis letras y números. Te lo pasa quien creó la sala.',
    submit: 'Unirse',
    joining: 'Entrando…',
    incomplete: 'Faltan letras: el código tiene seis.',
    needCode: 'Esa sala es privada: escribe aquí su código para entrar.',
    errors: {
      WRONG_CODE: 'Ese código no es de ninguna sala abierta. Revísalo con quien te lo pasó.',
      TOO_MANY_ATTEMPTS: 'Demasiados intentos. Espera un minuto y vuelve a probar.',
      INVALID_MESSAGE: 'Ese código no es válido: son seis letras y números.',
      PLAYERS_FULL: 'La sala ya está completa.',
      SPECTATORS_FULL: 'Ya hay cinco personas mirando esta partida.',
      NOT_IN_LOBBY: 'La partida ya ha empezado.',
      failed: 'No se pudo entrar. Comprueba que el servidor de juego está en marcha.',
    } satisfies Partial<Record<RoomErrorCode | 'failed', string>>,
  },
  list: {
    roomOf: (nickname: string) => `Sala de ${nickname}`,
    emptyRoom: 'Sala sin nadie sentado',
    detail: (mode: JoinMode | 'solo', count: number) => `${MODE_IN_LIST[mode]}. ${missing(count)}`,
    pair: (a: string, b: string) => `${a} y ${b}`,
    score: (ours: number, theirs: number) => `${n(ours)} a ${n(theirs)}`,
    spectators: (count: number, max: number) => `${n(count)} de ${n(max)}`,
    spectatorsLabel: (count: number, max: number) => `${n(count)} de ${n(max)} mirando`,
    private: 'Privada',
    paused: 'En pausa',
    sit: 'Sentarse',
    watch: 'Mirar',
    sitIn: (room: string) => `Sentarse en ${room}`,
    watchMatch: (a: string, b: string) => `Mirar ${a} contra ${b}`,
    full: 'Completa de espectadores',
    loading: 'Cargando partidas…',
    loadFailed: 'No se pudieron cargar las partidas.',
    seats: (taken: number) => `${n(taken)} de 4 asientos ocupados`,
  },
  waiting: {
    title: 'Sala de espera',
    summary: (mode: JoinMode, isPrivate: boolean) =>
      `${MODE_NAMES[mode]}. ${isPrivate ? 'Privada.' : 'Pública.'}`,
    missing: (count: number) =>
      count === 1 ? 'Falta 1 para empezar' : `Faltan ${n(count)} para empezar`,
    missingShort: (count: number) => (count === 1 ? 'Falta 1' : `Faltan ${n(count)}`),
    startsAlone: 'La partida empieza sola cuando se siente el último.',
    startsAloneShort: 'Empieza sola cuando se siente el último.',
    starting: 'Ya estáis todos. Empieza la partida…',
    free: 'Libre',
    freeAt: (place: keyof typeof PLACES) => `Libre, ${PLACES[place]}`,
    pairOf: (nickname: string) => `Pareja de ${nickname}`,
    rivalPair: 'Pareja rival',
    botLine: 'Juega cuando empiece',
    sit: 'Sentarse',
    sitAt: (where: string) => `Sentarse: ${where}`,
    guest: 'Invitado',
    code: 'Código de la sala',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar. Selecciona el código y cópialo a mano.',
    codeNote: 'Pásalo a quien quieras invitar.',
    details: 'Datos de la sala',
    mode: 'Modo',
    modeName: (mode: JoinMode) => MODE_NAMES[mode],
    entry: 'Entrada',
    public: 'Pública',
    private: 'Privada, con código',
    chat: 'Chat de la sala',
    leave: 'Salir de la sala',
    room: 'Sala',
    menu: 'Menú de la sala',
    errors: {
      SEAT_TAKEN: 'Alguien se ha sentado ahí antes. Elige otro asiento.',
      SEAT_NOT_ALLOWED: 'En «Tú y un amigo» os sentáis los dos en la misma pareja.',
    } satisfies Partial<Record<RoomErrorCode, string>>,
  },
};

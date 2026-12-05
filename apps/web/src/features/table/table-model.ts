// Lo que la mesa pinta, sacado del estado del store: nombres, cantos, título del lance y la frase
// de situación. Todo sale de la vista y de los eventos del servidor; aquí no se decide nada de
// la partida.
import {
  distanceFromMano,
  teamOf,
  type GameEvent,
  type PlayerView,
  type Seat,
} from '@31mus/engine';
import type { PublicRoomState } from '@31mus/shared';

import { es } from '../../i18n/es';
import type { TableState, TimelineItem } from '../../store/table-state';
import type { PlateState } from '../../ui/Plate';
import type { Side } from '../../ui/side';
import { sideOf } from './seating';

export interface SeatModel {
  readonly seat: Seat;
  readonly name: string;
  readonly side: Side;
  /** Personaje: bot desde el principio. */
  readonly persona: boolean;
  readonly state: PlateState;
  readonly mano: boolean;
  /** Ya descartó en esta ronda. */
  readonly ready: boolean;
  /** Debajo del nombre: «Desconectado» en una partida en pausa (D20), o `null`. */
  readonly subtitle: string | null;
}

/** Desde qué asiento se mira: el propio o, si es espectador, el 0. */
export function anchorOf(state: Pick<TableState, 'you' | 'match'>): Seat {
  const seat = state.you?.seat ?? null;
  if (seat !== null) return seat;
  const viewer = state.match?.view.viewer;
  return viewer === undefined || viewer === 'spectator' ? 0 : viewer;
}

export function seatName(room: PublicRoomState | null, seat: Seat): string {
  const name = room?.seats[seat].nickname ?? '';
  return name === '' ? es.table.seat(seat) : name;
}

export function seatModel(
  room: PublicRoomState | null,
  view: PlayerView,
  seat: Seat,
  anchor: Seat,
): SeatModel {
  const info = room?.seats[seat];
  const { phase } = view;
  const inTurn = phase.kind !== 'handOver' && view.pendingSeats.includes(seat);
  // Un humano desconectado: juega un bot neutro en su lugar (D7). En pausa no juega nadie (D20).
  const away = info?.kind === 'human' && !info.connected;
  const paused = room?.status === 'paused';
  let state: PlateState = inTurn ? 'turn' : 'normal';
  if (away) state = paused ? 'normal' : 'bot';
  return {
    seat,
    name: seatName(room, seat),
    side: sideOf(seat, anchor),
    persona: info?.kind === 'bot',
    state,
    mano: view.mano === seat,
    ready: phase.kind === 'discard' && phase.done[seat],
    subtitle: away && paused ? es.plate.disconnected : null,
  };
}

type Speech = Extract<GameEvent, { type: 'musSpoken' | 'betSpoken' }>;

export function speechText(event: Speech): string {
  const { speech } = es.table;
  if (event.type === 'musSpoken') return speech[event.choice];
  const { action } = event;
  switch (action.type) {
    case 'envido':
      return speech.envido(action.amount);
    case 'reenvido':
      return speech.reenvido(action.amount);
    case 'paso':
    case 'quiero':
    case 'noQuiero':
    case 'ordago':
      return speech[action.type];
  }
}

/** Eventos desde que empezó lo que está en la mesa (lance o ronda de mus). */
function sinceStart(timeline: readonly TimelineItem[]): readonly GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = timeline.length - 1; i >= 0; i--) {
    const item = timeline[i];
    if (item === undefined) break;
    const { event } = item;
    if (
      event.type === 'lanceStarted' ||
      event.type === 'handStarted' ||
      event.type === 'discardsRevealed'
    ) {
      break;
    }
    events.unshift(event);
  }
  return events;
}

/** Último canto, para el bocadillo sobre la placa de quien habló. */
export function currentCanto(
  timeline: readonly TimelineItem[],
): { readonly seat: Seat; readonly text: string } | null {
  const speeches = sinceStart(timeline).filter(
    (e): e is Speech => e.type === 'musSpoken' || e.type === 'betSpoken',
  );
  const last = speeches.at(-1);
  return last === undefined ? null : { seat: last.seat, text: speechText(last) };
}

/** Quién hizo la última apuesta del lance en curso. */
export function lastBettor(timeline: readonly TimelineItem[]): Seat | null {
  const bets = sinceStart(timeline).filter(
    (e) =>
      e.type === 'betSpoken' &&
      (e.action.type === 'envido' || e.action.type === 'reenvido' || e.action.type === 'ordago'),
  );
  const last = bets.at(-1);
  return last?.type === 'betSpoken' ? last.seat : null;
}

/** Ronda de mus de la mano, si el historial llega hasta su principio. */
export function musRound(timeline: readonly TimelineItem[]): number | null {
  let rounds = 1;
  for (let i = timeline.length - 1; i >= 0; i--) {
    const event = timeline[i]?.event;
    if (event?.type === 'handStarted') return rounds;
    if (event?.type === 'discardsRevealed') rounds++;
  }
  return null;
}

export interface LanceModel {
  readonly title: string;
  readonly detail: string | null;
}

export function lanceModel(view: PlayerView, timeline: readonly TimelineItem[]): LanceModel {
  const { phase } = view;
  switch (phase.kind) {
    case 'mus':
    case 'discard': {
      const round = musRound(timeline);
      return {
        title: phase.kind === 'mus' ? es.table.mus : es.table.discard,
        detail: round === null ? null : es.table.round(round),
      };
    }
    case 'lance': {
      const { bet } = phase;
      return {
        title: es.table.lance(phase.lance),
        detail: bet === null ? null : bet.ordago ? es.table.ordagoStake : es.table.stake(bet.total),
      };
    }
    case 'handOver':
      return { title: es.table.handOver, detail: null };
  }
}

/** Frase bajo las acciones: qué pasa y qué te toca. */
export function situation(
  view: PlayerView,
  room: PublicRoomState | null,
  timeline: readonly TimelineItem[],
  you: Seat | null,
): string {
  const { phase } = view;
  const { situation: text } = es.table;
  switch (phase.kind) {
    case 'mus': {
      if (phase.turn !== you) return text.waiting(seatName(room, phase.turn));
      const spoken = distanceFromMano(you, view.mano);
      return spoken === 0 ? text.mano : text.saidMus(spoken, seatName(room, view.mano));
    }
    case 'discard':
      if (you === null) return text.discardWait;
      return phase.done[you] ? text.discardWait : text.discard;
    case 'lance': {
      if (phase.turn !== you) return text.waiting(seatName(room, phase.turn));
      const { bet } = phase;
      if (bet === null || teamOf(you) === bet.team) return text.speak;
      const bettor = lastBettor(timeline);
      // Tras recargar el historial no llega hasta la apuesta: se dice sin nombre.
      if (bettor === null) return bet.ordago ? text.ordagoAnon : text.betAnon(bet.total);
      const name = seatName(room, bettor);
      if (bet.ordago) return text.ordago(name);
      return bet.raised ? text.reenvido(name, bet.total) : text.envido(name, bet.total);
    }
    case 'handOver':
      return text.handOver;
  }
}

// Lo que enseña el panel de la partida: los lances de la mano y el historial (el recuento del fin
// de mano está en `recount-model.ts`). Todo sale de la vista y de los eventos que manda el
// servidor (ADR-0006 §2).
import {
  seatsFrom,
  teamOf,
  type BetAction,
  type GameEvent,
  type Lance,
  type PlayerView,
  type Seat,
  type Team,
} from '@31mus/engine';
import { handPauseMs, recountSteps, type PublicRoomState } from '@31mus/shared';

import { es } from '../../i18n/es';
import type { TimelineItem } from '../../store/table-state';
import type { Side } from '../../ui/side';
import { sideOf } from '../table/seating';
import { lastBettor, seatName } from '../table/table-model';

/** Lo ocurrido desde el último reparto. Tras recargar, solo lo que haya llegado desde entonces. */
export function handItems(timeline: readonly TimelineItem[]): readonly TimelineItem[] {
  const start = timeline.findLastIndex((item) => item.event.type === 'handStarted');
  return start === -1 ? timeline : timeline.slice(start);
}

export function handEvents(timeline: readonly TimelineItem[]): readonly GameEvent[] {
  return handItems(timeline).map((item) => item.event);
}

/** Juego o punto: el cuarto lance es el punto si nadie tiene juego. */
export function lastLance(view: PlayerView): 'juego' | 'punto' {
  const { phase, lances, declarations } = view;
  if (lances.some((record) => record.lance === 'punto')) return 'punto';
  if (phase.kind === 'lance' && phase.lance === 'punto') return 'punto';
  const juego = declarations.juego;
  return juego !== null && !juego.includes(true) ? 'punto' : 'juego';
}

/** Los cuatro lances de la mano en orden: grande, chica, pares y juego o punto. */
export function handLances(view: PlayerView): readonly Lance[] {
  return ['grande', 'chica', 'pares', lastLance(view)];
}

export function ordagoQuerido(events: readonly GameEvent[], lance: Lance): boolean {
  return events.some((e) => e.type === 'ordagoResolved' && e.lance === lance);
}

// --- Lances de esta mano ---

export type LanceRowState = 'current' | 'done' | 'pending';

export interface LanceRow {
  readonly lance: Lance;
  readonly state: LanceRowState;
  readonly status: string;
}

function currentStatus(
  view: PlayerView,
  room: PublicRoomState | null,
  timeline: readonly TimelineItem[],
): string {
  const { phase } = view;
  if (phase.kind !== 'lance') return es.panel.pending;
  const { bet } = phase;
  if (bet === null) {
    return phase.turn === view.viewer
      ? es.lanceStatus.yourTurn
      : es.lanceStatus.speaking(seatName(room, phase.turn));
  }
  const status = es.lanceStatus;
  const bettor = lastBettor(timeline);
  if (bettor === null) {
    if (bet.ordago) return status.unknownOrdago;
    return bet.raised ? status.unknownRaised(bet.total) : status.unknownBet(bet.total);
  }
  const name = seatName(room, bettor);
  if (bet.ordago) return status.ordago(name);
  return bet.raised ? status.raised(name, bet.total) : status.bet(name, bet.total);
}

export function lanceRows(
  view: PlayerView,
  room: PublicRoomState | null,
  timeline: readonly TimelineItem[],
): readonly LanceRow[] {
  const events = handEvents(timeline);
  const status = es.lanceStatus;
  return handLances(view).map((lance) => {
    const record = view.lances.find((r) => r.lance === lance);
    if (record !== undefined) {
      const { outcome } = record;
      const text =
        outcome.kind === 'querido'
          ? ordagoQuerido(events, lance)
            ? status.ordagoQuerido
            : status.querido(outcome.amount)
          : status[outcome.kind];
      return { lance, state: 'done', status: text };
    }
    if (view.phase.kind === 'lance' && view.phase.lance === lance) {
      return { lance, state: 'current', status: currentStatus(view, room, timeline) };
    }
    return { lance, state: 'pending', status: es.panel.pending };
  });
}

// --- Historial ---

export interface HistoryLine {
  readonly id: number;
  /** Quién habla, o `null` en las líneas de la mesa (descartes, rebarajado). */
  readonly speaker: { readonly name: string; readonly side: Side } | null;
  readonly text: string;
}

function betText(action: BetAction, lance: Lance): string {
  const h = es.history;
  switch (action.type) {
    case 'envido':
      return h.envido(action.amount, lance);
    case 'reenvido':
      return h.reenvido(action.amount, lance);
    case 'ordago':
      return h.ordago(lance);
    case 'paso':
    case 'quiero':
    case 'noQuiero':
      return h[action.type];
  }
}

function historyText(event: GameEvent, lance: Lance, mano: Seat): string | null {
  const h = es.history;
  switch (event.type) {
    case 'musSpoken':
      return h[event.choice];
    case 'discardsRevealed':
      return h.discards(seatsFrom(mano).map((seat) => event.counts[seat]));
    case 'discardsReshuffled':
      return h.reshuffled;
    case 'betSpoken':
      return betText(event.action, lance);
    default:
      return null;
  }
}

export function historyLines(
  timeline: readonly TimelineItem[],
  room: PublicRoomState | null,
  anchor: Seat,
  mano: Seat,
): readonly HistoryLine[] {
  const lines: HistoryLine[] = [];
  let lance: Lance = 'grande';
  for (const { id, event } of handItems(timeline)) {
    if (event.type === 'lanceStarted') lance = event.lance;
    const text = historyText(event, lance, mano);
    if (text === null) continue;
    const speaker =
      event.type === 'musSpoken' || event.type === 'betSpoken'
        ? { name: seatName(room, event.seat), side: sideOf(event.seat, anchor) }
        : null;
    lines.push({ id, speaker, text });
  }
  return lines;
}

/** Segundos hasta el siguiente reparto (D19, D29), o `null` si no toca o no se sabe. */
export function nextHandSeconds(
  view: PlayerView,
  timeline: readonly TimelineItem[],
  now: number,
): number | null {
  if (view.phase.kind !== 'handOver' || view.matchWinner !== null) return null;
  const items = handItems(timeline);
  const ended = items.findLast((item) => item.event.type === 'handEnded');
  if (ended === undefined) return null;
  // La misma pausa que el servidor: depende de los pasos del recuento de esta mano.
  const pause = handPauseMs(recountSteps(items.map((item) => item.event)));
  return Math.max(0, Math.ceil((ended.at + pause - now) / 1000));
}

/** Lado de cada pareja: el del asiento desde el que se mira. */
export function teamSide(team: Team, anchor: Seat): Side {
  return teamOf(anchor) === team ? 'nosotros' : 'ellos';
}

// Recuento del fin de mano: qué pasó en cada lance, qué jugadas cobró cada pareja y el marcador
// antes y después. Sale de la vista y de los eventos de la mano (ADR-0006 §2).
import {
  handPoints,
  juegoKey,
  paresKey,
  teamSeats,
  type GameEvent,
  type Lance,
  type PlayerView,
  type Score,
  type Seat,
  type Team,
} from '@31mus/engine';
import type { PublicRoomState } from '@31mus/shared';

import { es } from '../../i18n/es';
import type { TimelineItem } from '../../store/table-state';
import {
  RECOUNT_DONE,
  recountSequence,
  scoreAt,
  type RecountStage,
} from '../recount/recount-sequence';
import type { Side } from '../../ui/side';
import { bySide } from '../table/seating';
import { seatName } from '../table/table-model';
import { paresText } from './jugadas';
import { handEvents, handLances, ordagoQuerido } from './panel-model';

export interface SidePoints {
  readonly side: Side;
  readonly points: number;
}

/** En el recuento paso a paso (D28): ya contado, el que se enseña ahora o aún por contar. */
export type RecountRowState = 'done' | 'current' | 'pending';

export interface RecountRow {
  readonly lance: Lance;
  readonly detail: string;
  /** Tantos que se llevó cada pareja en ese lance; vacío si no se sabe (tras recargar). */
  readonly points: readonly SidePoints[];
  readonly state: RecountRowState;
}

function lancePoints(events: readonly GameEvent[], lance: Lance): Score {
  const points: [number, number] = [0, 0];
  for (const e of events) {
    if (e.type === 'pointsScored' && e.lance === lance) points[e.team] += e.points;
  }
  return points;
}

function recuentoTeam(events: readonly GameEvent[], lance: Lance): Team | null {
  const scored = events.find(
    (e) => e.type === 'pointsScored' && e.lance === lance && e.reason === 'recuento',
  );
  return scored?.type === 'pointsScored' ? scored.team : null;
}

/** Las jugadas de la pareja que cobró en pares, juego o punto. */
function jugadas(
  lance: 'pares' | 'juego' | 'punto',
  team: Team,
  view: PlayerView,
  room: PublicRoomState | null,
): string | null {
  const hands = view.revealedHands;
  if (hands === null) return null;
  const seats = teamSeats(team);
  switch (lance) {
    case 'pares': {
      const items = seats
        .filter((s) => paresKey(hands[s]) !== null)
        .map((s) => paresText(hands[s]));
      return items.length === 0 ? null : es.jugada.list(items);
    }
    case 'juego': {
      const items = seats.flatMap((s) => {
        const points = juegoKey(hands[s]);
        return points === null ? [] : [es.recount.juegoOf(points, seatName(room, s))];
      });
      return items.length === 0 ? null : es.jugada.list(items);
    }
    case 'punto': {
      const [a, b] = seats;
      const best = handPoints(hands[a]) >= handPoints(hands[b]) ? a : b;
      return es.recount.puntoOf(handPoints(hands[best]), seatName(room, best));
    }
  }
}

/** El detalle de un lance según cómo se cerró (lo de H4). */
function outcomeDetail(
  view: PlayerView,
  room: PublicRoomState | null,
  events: readonly GameEvent[],
  { lance, outcome }: PlayerView['lances'][number],
): string {
  const r = es.recount;
  switch (outcome.kind) {
    case 'querido':
      return ordagoQuerido(events, lance) ? r.ordagoQuerido : r.querido(outcome.amount);
    case 'rechazado':
      return r.rechazado;
    case 'noJugado':
      return r.noJugado;
    case 'paso':
    case 'sinEnvite': {
      const team = recuentoTeam(events, lance);
      const described =
        lance === 'grande' || lance === 'chica' || team === null
          ? null
          : jugadas(lance, team, view, room);
      return described ?? (outcome.kind === 'paso' ? r.paso : es.lanceStatus.sinEnvite);
    }
  }
}

/**
 * Filas del recuento del fin de mano. En una mano normal, una por lance jugado, como en H4. Si el
 * juego se cerró en la mano (una negada, un paso del recuento o un órdago querido), las cuatro: el
 * lance del órdago, «No se cuenta» en lo que ya no se cobra y «No se juega» en lo que no llegó a
 * jugarse. Con `stage` en un paso, lo que viene después queda «Pendiente» y sin tantos (D28).
 */
export function recountRows(
  view: PlayerView,
  room: PublicRoomState | null,
  timeline: readonly TimelineItem[],
  anchor: Seat,
  stage: RecountStage = RECOUNT_DONE,
): readonly RecountRow[] {
  const events = handEvents(timeline);
  const known = events.some((e) => e.type === 'handStarted');
  const steps = recountSequence(timeline);
  const closed = view.phase.kind === 'handOver' && view.phase.gameWinner !== null;
  const lances = closed ? handLances(view) : view.lances.map((record) => record.lance);
  const sides: readonly Side[] = ['nosotros', 'ellos'];
  return lances.map((lance) => {
    const record = view.lances.find((l) => l.lance === lance);
    const index = steps.findIndex((step) => step.lance === lance);
    const step = steps[index];
    const scored = bySide(lancePoints(events, lance), anchor);
    const points = known
      ? sides.flatMap((side, i) => {
          const value = scored[i] ?? 0;
          return value > 0 ? [{ side, points: value }] : [];
        })
      : [];
    let detail: string;
    if (step?.ordago === true) detail = es.recount.ordagoQuerido;
    else if (record === undefined) detail = es.recount.noJugado;
    else if (
      closed &&
      known &&
      step === undefined &&
      points.length === 0 &&
      record.outcome.kind !== 'noJugado'
    )
      detail = es.recountStep.notCountedDetail;
    else detail = outcomeDetail(view, room, events, record);
    const state: RecountRowState =
      stage.kind === 'done' || step === undefined || index < stage.index
        ? 'done'
        : index === stage.index
          ? 'current'
          : 'pending';
    return state === 'pending'
      ? { lance, detail: es.recountStep.pending, points: [], state }
      : { lance, detail, points, state };
  });
}

/** Marcador antes y después de la mano, por lado; `null` si el historial no llega al reparto. */
export function handTally(
  view: PlayerView,
  timeline: readonly TimelineItem[],
  anchor: Seat,
  stage: RecountStage = RECOUNT_DONE,
): { readonly before: Score; readonly after: Score } | null {
  const events = handEvents(timeline);
  if (!events.some((e) => e.type === 'handStarted')) return null;
  const won: [number, number] = [0, 0];
  for (const e of events) if (e.type === 'pointsScored') won[e.team] += e.points;
  const final = view.scores;
  const before: Score = [final[0] - won[0], final[1] - won[1]];
  // Durante el recuento paso a paso, el marcador suma paso a paso (D28).
  const after = scoreAt(final, recountSequence(timeline), stage);
  return { before: bySide(before, anchor), after: bySide(after, anchor) };
}

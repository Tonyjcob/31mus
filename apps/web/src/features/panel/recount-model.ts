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
import type { Side } from '../../ui/side';
import { bySide } from '../table/seating';
import { seatName } from '../table/table-model';
import { paresText } from './jugadas';
import { handEvents, ordagoQuerido } from './panel-model';

export interface SidePoints {
  readonly side: Side;
  readonly points: number;
}

export interface RecountRow {
  readonly lance: Lance;
  readonly detail: string;
  /** Tantos que se llevó cada pareja en ese lance; vacío si no se sabe (tras recargar). */
  readonly points: readonly SidePoints[];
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

export function recountRows(
  view: PlayerView,
  room: PublicRoomState | null,
  timeline: readonly TimelineItem[],
  anchor: Seat,
): readonly RecountRow[] {
  const events = handEvents(timeline);
  const known = events.some((e) => e.type === 'handStarted');
  return view.lances.map(({ lance, outcome }) => {
    const r = es.recount;
    let detail: string;
    switch (outcome.kind) {
      case 'querido':
        detail = ordagoQuerido(events, lance) ? r.ordagoQuerido : r.querido(outcome.amount);
        break;
      case 'rechazado':
        detail = r.rechazado;
        break;
      case 'noJugado':
        detail = r.noJugado;
        break;
      case 'paso':
      case 'sinEnvite': {
        const team = recuentoTeam(events, lance);
        const described =
          lance === 'grande' || lance === 'chica' || team === null
            ? null
            : jugadas(lance, team, view, room);
        detail = described ?? (outcome.kind === 'paso' ? r.paso : es.lanceStatus.sinEnvite);
        break;
      }
    }
    const scored = bySide(lancePoints(events, lance), anchor);
    const sides: readonly Side[] = ['nosotros', 'ellos'];
    const points = known
      ? sides.flatMap((side, i) => {
          const value = scored[i] ?? 0;
          return value > 0 ? [{ side, points: value }] : [];
        })
      : [];
    return { lance, detail, points };
  });
}

/** Marcador antes y después de la mano, por lado; `null` si el historial no llega al reparto. */
export function handTally(
  view: PlayerView,
  timeline: readonly TimelineItem[],
  anchor: Seat,
): { readonly before: Score; readonly after: Score } | null {
  const events = handEvents(timeline);
  if (!events.some((e) => e.type === 'handStarted')) return null;
  const won: [number, number] = [0, 0];
  for (const e of events) if (e.type === 'pointsScored') won[e.team] += e.points;
  const after = view.scores;
  const before: Score = [after[0] - won[0], after[1] - won[1]];
  return { before: bySide(before, anchor), after: bySide(after, anchor) };
}

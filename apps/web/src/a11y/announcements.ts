// Textos de los anuncios `aria-live` a partir de los eventos (ADR-0006 §9): lo que se dice en la
// mesa (mismo texto que el historial), el lance que empieza, el fin de la mano y los juegos y la
// partida ganados. El fin de partida y «Te toca» van a la región urgente.
import { teamOf, type Seat } from '@31mus/engine';
import type { PublicRoomState } from '@31mus/shared';

import { historyLines } from '../features/panel/panel-model';
import { es } from '../i18n/es';
import type { TimelineItem } from '../store/table-state';

export interface Announcement {
  readonly id: number;
  readonly text: string;
  readonly urgent: boolean;
}

/** Anuncios de los eventos con `id` mayor que `after`, en orden. */
export function announcements(
  timeline: readonly TimelineItem[],
  room: PublicRoomState | null,
  anchor: Seat,
  mano: Seat,
  after: number,
): readonly Announcement[] {
  const fresh = timeline.filter((item) => item.id > after);
  if (fresh.length === 0) return [];
  const ours = (team: number) => team === teamOf(anchor);
  const spoken = new Map(
    historyLines(timeline, room, anchor, mano)
      .filter((line) => line.id > after)
      .map((line) => [
        line.id,
        line.speaker === null ? `${line.text}.` : es.a11y.spoken(line.speaker.name, line.text),
      ]),
  );
  // Si la mano se cuenta paso a paso, el juego ganado lo dice el paso que lo cierra (D28) y la
  // partida, el diálogo de fin de partida, que se abre con el foco al acabar el recuento.
  const counted = fresh.some((item) => item.event.type === 'lanceCounted');
  const out: Announcement[] = [];
  for (const { id, event } of fresh) {
    const line = spoken.get(id);
    if (line !== undefined) {
      out.push({ id, text: line, urgent: false });
      continue;
    }
    switch (event.type) {
      case 'lanceStarted':
        out.push({ id, text: es.a11y.lance(event.lance), urgent: false });
        break;
      case 'handEnded':
        out.push({ id, text: es.a11y.handOver, urgent: false });
        break;
      case 'gameWon': {
        if (counted) break;
        const team = ours(event.team) ? es.score.us : es.score.them;
        out.push({ id, text: es.a11y.gameWon(team, event.gameNumber), urgent: false });
        break;
      }
      case 'matchWon':
        if (counted) break;
        out.push({
          id,
          text: ours(event.team) ? es.matchOver.won : es.matchOver.lost,
          urgent: true,
        });
        break;
      default:
        break;
    }
  }
  return out;
}

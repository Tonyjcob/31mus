// Lo que casi todas las piezas de la mesa necesitan del store: la vista, la sala, desde qué asiento
// se mira y el historial. `null` mientras no ha llegado la primera vista.
import type { PlayerView, Seat } from '@31mus/engine';
import type { PublicRoomState, YouMessage } from '@31mus/shared';

import type { TimelineItem } from '../../store/table-state';
import { useTable } from '../../store/table-store';
import { anchorOf } from './table-model';

export interface TableView {
  readonly view: PlayerView;
  readonly room: PublicRoomState | null;
  readonly you: YouMessage | null;
  readonly anchor: Seat;
  /** Tu asiento si juegas; `null` si miras. */
  readonly yourSeat: Seat | null;
  readonly timeline: readonly TimelineItem[];
}

export function useTableView(): TableView | null {
  const match = useTable((s) => s.match);
  const room = useTable((s) => s.room);
  const you = useTable((s) => s.you);
  const timeline = useTable((s) => s.timeline);
  if (match === null) return null;
  return {
    view: match.view,
    room,
    you,
    anchor: anchorOf({ you, match }),
    yourSeat: you?.role === 'player' ? you.seat : null,
    timeline,
  };
}

// Suena la mesa: barajar y repartir con los eventos nuevos y el aviso cuando pasa a ser tu turno.
// Al montarse solo suena lo recién llegado: al venir del selector, el reparto entra en el store un
// instante antes de que se pinte la mesa.
import { createContext, useContext, useEffect, useRef } from 'react';

import { useTableView } from '../features/table/use-table-view';
import { useTable } from '../store/table-store';
import type { SoundPlayer } from './sound';
import { soundCues } from './sound-cues';

/** Lo recibido hace menos de esto al montar la mesa todavía suena. */
const RECENT_MS = 2_000;

export const SoundContext = createContext<SoundPlayer | null>(null);

export function useTableSounds(): void {
  const player = useContext(SoundContext);
  const table = useTableView();
  const yourTurn = useTable((s) => (s.match?.legal.length ?? 0) > 0);
  const lastId = useRef<number | null>(null);

  const timeline = table?.timeline;
  const yourSeat = table?.yourSeat ?? null;
  useEffect(() => {
    // Sin mesa (entre una partida y la revancha) se olvida lo sonado: la nueva empieza sus ids en 1.
    if (timeline === undefined) {
      lastId.current = null;
      return;
    }
    const newest = timeline.at(-1)?.id ?? 0;
    const after = lastId.current;
    lastId.current = newest;
    if (player === null) return;
    const since = Date.now() - RECENT_MS;
    const fresh = timeline.filter((item) => (after === null ? item.at >= since : item.id > after));
    for (const cue of soundCues(fresh, yourSeat)) {
      player.play(cue);
    }
  }, [timeline, yourSeat, player]);

  useEffect(() => {
    if (yourTurn) player?.play('turn');
  }, [yourTurn, player]);
}

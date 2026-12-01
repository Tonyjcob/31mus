// Único `Announcer` de la mesa (ADR-0006 §9): dos regiones `aria-live` ocultas a la vista, una
// educada para lances y envites y otra urgente para «Te toca» y el fin de partida. Solo anuncia lo
// que llega después de montarse: al recargar no se repite la mano entera.
import { useEffect, useRef, useState } from 'react';

import { useTableView } from '../features/table/use-table-view';
import { es } from '../i18n/es';
import { useTable } from '../store/table-store';
import { announcements, type Announcement } from './announcements';

/** Cuántos mensajes se dejan en cada región (los nodos nuevos son los que se leen). */
const KEEP = 4;

function keep(list: readonly Announcement[], more: readonly Announcement[]) {
  return [...list, ...more].slice(-KEEP);
}

export function Announcer() {
  const table = useTableView();
  const yourTurn = useTable((s) => (s.match?.legal.length ?? 0) > 0);
  const [polite, setPolite] = useState<readonly Announcement[]>([]);
  const [urgent, setUrgent] = useState<readonly Announcement[]>([]);
  const lastId = useRef<number | null>(null);
  const turnCount = useRef(0);

  const timeline = table?.timeline;
  useEffect(() => {
    if (table === null || timeline === undefined) return;
    const newest = timeline.at(-1)?.id ?? 0;
    if (lastId.current === null) {
      lastId.current = newest;
      return;
    }
    const fresh = announcements(
      timeline,
      table.room,
      table.anchor,
      table.view.mano,
      lastId.current,
    );
    lastId.current = newest;
    if (fresh.length === 0) return;
    setPolite((list) =>
      keep(
        list,
        fresh.filter((a) => !a.urgent),
      ),
    );
    setUrgent((list) =>
      keep(
        list,
        fresh.filter((a) => a.urgent),
      ),
    );
  }, [table, timeline]);

  useEffect(() => {
    if (!yourTurn) return;
    turnCount.current += 1;
    // Ids negativos: no chocan con los de los eventos.
    const id = -turnCount.current;
    setUrgent((list) => keep(list, [{ id, text: es.a11y.yourTurn, urgent: true }]));
  }, [yourTurn]);

  return (
    <div className="visually-hidden">
      <div role="log" aria-live="polite" aria-label={es.a11y.regions.polite}>
        {polite.map((a) => (
          <p key={a.id}>{a.text}</p>
        ))}
      </div>
      <div role="log" aria-live="assertive" aria-label={es.a11y.regions.urgent}>
        {urgent.map((a) => (
          <p key={a.id}>{a.text}</p>
        ))}
      </div>
    </div>
  );
}

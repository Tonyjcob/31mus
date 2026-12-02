// Único `Announcer` de la mesa (ADR-0006 §9): dos regiones `aria-live` ocultas a la vista, una
// educada para lances y envites y otra urgente para «Te toca» y el fin de partida. Solo anuncia lo
// que llega después de montarse: al recargar no se repite la mano entera.
import { useEffect, useRef, useState } from 'react';

import { useRecount } from '../features/recount/RecountContext';
import { stepAnnouncement } from '../features/recount/step-card-model';
import { useTableView } from '../features/table/use-table-view';
import { es } from '../i18n/es';
import { useTable } from '../store/table-store';
import { announcements, type Announcement } from './announcements';

/** Cuántos mensajes se dejan en cada región (los nodos nuevos son los que se leen). */
const KEEP = 4;

/** Ids de los anuncios del recuento: negativos y lejos de los de «Te toca». */
const STEP_ID_BASE = -1_000_000;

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
  const { steps, stage } = useRecount();
  // Pasos del recuento ya anunciados: id del primer paso de la mano y cuántos.
  const said = useRef<{ readonly first: number; readonly count: number } | null>(null);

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

  // Un anuncio por paso del recuento según se enseña (D28); con «Ver todo» o movimiento reducido,
  // todos los que faltan a la vez y en orden.
  useEffect(() => {
    const first = steps[0]?.id;
    if (table === null || first === undefined) return;
    const shown = stage.kind === 'done' ? steps.length : stage.index + 1;
    const before = said.current?.first === first ? said.current.count : 0;
    if (shown <= before) return;
    said.current = { first, count: shown };
    const fresh = steps.slice(before, shown).map((step) => ({
      id: STEP_ID_BASE - step.id,
      text: stepAnnouncement(step, table),
      urgent: false,
    }));
    setPolite((list) => keep(list, fresh));
  }, [table, steps, stage]);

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

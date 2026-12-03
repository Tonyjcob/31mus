// Secciones de la pestaña Partida (Penpot: `Lances`, `Historial` y `Recuento` del panel).
import type { Seat } from '@31mus/engine';
import { useEffect, useId, useRef, type RefObject } from 'react';

import { useFocusFallback } from '../../a11y/use-focus-fallback';

import { es } from '../../i18n/es';
import { cx } from '../../ui/cx';
import { HandScore } from '../../ui/Scoreboard';
import { useRecount } from '../recount/RecountContext';
import { stepPhrase } from '../recount/recount-phrase';
import type { RecountStep } from '../recount/recount-sequence';
import { closedText } from '../recount/step-card-model';
import { seatName } from '../table/table-model';
import type { TableView } from '../table/use-table-view';
import styles from './MatchSections.module.css';
import { historyLines, lanceRows, teamSide } from './panel-model';
import { handTally, recountRows } from './recount-model';

export function LancesList({ view, room, timeline }: TableView) {
  const titleId = useId();
  const rows = lanceRows(view, room, timeline);
  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {es.panel.lances}
        </h2>
        <span className={styles.caption}>{es.panel.manoOf(seatName(room, view.mano))}</span>
      </header>
      <ol className={styles.lances}>
        {rows.map((row) => (
          <li
            key={row.lance}
            aria-current={row.state === 'current' ? 'step' : undefined}
            className={cx(styles.lance, styles[row.state])}
          >
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.lanceName}>{es.table.lance(row.lance)}</span>
            <span className={styles.status}>{row.status}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function History({ view, room, timeline, anchor }: TableView) {
  const titleId = useId();
  const lines = historyLines(timeline, room, anchor, view.mano);
  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h2 id={titleId} className={styles.title}>
        {es.panel.history}
      </h2>
      {lines.length === 0 ? (
        <p className={styles.tableLine}>{es.history.empty}</p>
      ) : (
        <ol className={styles.history}>
          {lines.map(({ id, speaker, text }) => (
            <li key={id} className={speaker === null ? styles.tableLine : styles.line}>
              {speaker !== null && (
                <span className={cx(styles.speaker, styles[speaker.side])}>{speaker.name} </span>
              )}
              {text}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function SeeAllButton({
  onClick,
  focusFallback,
}: {
  readonly onClick: () => void;
  readonly focusFallback: RefObject<HTMLElement | null>;
}) {
  const ref = useFocusFallback<HTMLButtonElement>(focusFallback);
  return (
    <button ref={ref} type="button" className={styles.seeAll} onClick={onClick}>
      {es.recountStep.seeAll}
    </button>
  );
}

/**
 * La frase del paso de ahora bajo su fila (hoja de móvil) y, si cierra el juego, quién lo gana.
 * Al aparecer, la fila se desplaza a la vista si quedaba por debajo del borde de la hoja.
 */
function StepDetail({ step, table }: { readonly step: RecountStep; readonly table: TableView }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = ref.current?.closest('li');
    // `nearest`: solo se mueve si hace falta; sin animación (prefers-reduced-motion).
    if (typeof row?.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest' });
  }, []);
  const side = teamSide(step.team, table.anchor);
  return (
    <div ref={ref} className={styles.recountStep}>
      <p className={styles.recountPhrase}>{stepPhrase(step, table)}</p>
      {step.closesGame && (
        <p className={styles.recountPhrase}>
          <strong className={styles.recountGameWon}>
            {es.recountStep.gameWon(side === 'nosotros' ? es.score.us : es.score.them)}
          </strong>{' '}
          {closedText(step, table.anchor)}
        </p>
      )}
    </div>
  );
}

/**
 * Recuento por lance y marcador antes y después (fin de mano). Con `withStep` (la hoja de móvil,
 * que no tiene tarjeta en el tapete), «Ver todo» y la frase del paso van aquí.
 */
export function Recount({
  withTally = true,
  withStep = false,
  ...table
}: TableView & { readonly withTally?: boolean; readonly withStep?: boolean }) {
  const { view, room, timeline, anchor } = table;
  const titleId = useId();
  // Durante el recuento paso a paso (D28), lo que aún no se ha contado queda pendiente.
  const { stage, step, showAll } = useRecount();
  const current = withStep ? step : null;
  // «Ver todo» desaparece al pulsarlo: el foco pasa al título del recuento.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const rows = recountRows(view, room, timeline, anchor, stage);
  const tally = withTally ? handTally(view, timeline, anchor, stage) : null;
  return (
    <>
      {tally !== null && <HandScore before={tally.before} after={tally.after} />}
      <section aria-labelledby={titleId} className={styles.section}>
        <header className={styles.header}>
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className={styles.title}>
            {es.panel.recount}
          </h2>
          {current !== null && <SeeAllButton onClick={showAll} focusFallback={titleRef} />}
        </header>
        <ol className={styles.recount}>
          {rows.map((row) => (
            <li
              key={row.lance}
              aria-current={row.state === 'current' ? 'step' : undefined}
              className={cx(
                styles.recountRow,
                row.state === 'current' && styles.recountCurrent,
                row.state === 'pending' && styles.recountPending,
              )}
            >
              <span className={styles.recountLance}>{es.table.lance(row.lance)}</span>
              <span className={styles.recountDetail}>{row.detail}</span>
              <span className={styles.recountPoints}>
                {row.points.map(({ side, points }) => (
                  <span key={side} className={cx(styles.points, styles[side])}>
                    <span className={styles.teamDot} aria-hidden="true" />
                    <span aria-hidden="true">+{points}</span>
                    <span className="visually-hidden">
                      {es.recount.points(points, es.score[side === 'nosotros' ? 'us' : 'them'])}
                    </span>
                  </span>
                ))}
              </span>
              {current !== null && row.state === 'current' && (
                <StepDetail step={current} table={table} />
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

/** Nombre de un asiento en las listas de fin de mano: «Tú» para el propio. */
export function listName(table: TableView, seat: Seat): string {
  return seat === table.yourSeat ? es.table.you : seatName(table.room, seat);
}

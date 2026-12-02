// Tarjeta del paso del recuento en el centro del tapete (D28, Penpot: `Mesa — Escritorio, recuento
// paso a paso`). Mientras dura el recuento sustituye a «Fin de la mano»; al acabar vuelve ese aviso.
import type { RefObject } from 'react';

import { useFocusFallback } from '../../a11y/use-focus-fallback';
import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { cx } from '../../ui/cx';
import { bySide } from '../table/seating';
import { teamSide } from '../panel/panel-model';
import { recountRows } from '../panel/recount-model';
import { useNextHandSeconds } from '../table/moments/HandOverBanner';
import type { TableView } from '../table/use-table-view';
import { stepPhrase } from './recount-phrase';
import type { RecountStage, RecountStep } from './recount-sequence';
import styles from './RecountStepCard.module.css';
import { closedText, progressChips, type ChipState } from './step-card-model';

const CHIP_STATE: Record<ChipState, string> = {
  done: es.recountStep.done,
  current: es.recountStep.current,
  pending: es.recountStep.pendingStep,
  notCounted: es.recountStep.notCounted,
};

function teamName(side: 'nosotros' | 'ellos'): string {
  return side === 'nosotros' ? es.score.us : es.score.them;
}

/** «Siguiente mano en 6 s», o tras cerrar el juego «1 – 1 en juegos · Juego 2 en 6 s». */
function useCountdown(table: TableView, step: RecountStep): string | null {
  const seconds = useNextHandSeconds(table);
  const connection = useTable((s) => s.connection);
  if (seconds === null || connection !== 'open') return null;
  const { view, anchor } = table;
  if (!step.closesGame) return es.recountStep.nextHand(seconds);
  const [us, them] = bySide(view.gamesWon, anchor);
  return `${es.recountStep.games(us, them)} · ${es.recountStep.nextGame(view.gameNumber + 1, seconds)}`;
}

export interface RecountStepCardProps {
  readonly table: TableView;
  readonly steps: readonly RecountStep[];
  readonly stage: RecountStage;
  readonly step: RecountStep;
  readonly onShowAll: () => void;
  /** Adónde va el foco si la tarjeta lo tenía al desaparecer. */
  readonly focusFallback: RefObject<HTMLElement | null>;
}

export function RecountStepCard({
  table,
  steps,
  stage,
  step,
  onShowAll,
  focusFallback,
}: RecountStepCardProps) {
  const ref = useFocusFallback<HTMLElement>(focusFallback);
  const { view, room, timeline, anchor } = table;
  const countdown = useCountdown(table, step);
  const chips = progressChips(steps, stage, recountRows(view, room, timeline, anchor), anchor);
  const side = teamSide(step.team, anchor);
  return (
    <section ref={ref} aria-label={es.recountStep.region} className={styles.card}>
      <div className={styles.progress}>
        <ol aria-label={es.recountStep.progress} className={styles.chips}>
          {chips.map((chip) => (
            <li
              key={chip.lance}
              aria-current={chip.state === 'current' ? 'step' : undefined}
              className={cx(styles.chip, styles[chip.state])}
            >
              {chip.label}
              {chip.gain !== null && (
                <span className={cx(styles.chipGain, styles[chip.gain.side])}>
                  +{chip.gain.points}
                </span>
              )}
              {chip.state === 'done' && (
                <span className={styles.check} aria-hidden="true">
                  ✓
                </span>
              )}
              <span className="visually-hidden">, {CHIP_STATE[chip.state]}</span>
            </li>
          ))}
        </ol>
        <button type="button" className={styles.seeAll} onClick={onShowAll}>
          {es.recountStep.seeAll}
        </button>
      </div>
      <div className={styles.result}>
        <h2 className={styles.lance}>{es.table.lance(step.lance)}</h2>
        <span className={cx(styles.gain, styles[side])}>
          <span className={styles.dot} aria-hidden="true" />
          {es.recountStep.gain(step.points, teamName(side))}
        </span>
        {countdown !== null && <span className={styles.countdown}>{countdown}</span>}
      </div>
      <p className={styles.phrase}>{stepPhrase(step, table)}</p>
      {step.closesGame && (
        <p className={styles.closed}>
          <strong className={styles.gameWon}>{es.recountStep.gameWon(teamName(side))}</strong>{' '}
          {closedText(step, anchor)}
        </p>
      )}
    </section>
  );
}

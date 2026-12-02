// Lo que enseña la tarjeta del paso (Penpot: `Paso del recuento`): las fichas de progreso con lo
// ya contado, el paso de ahora y lo que queda; y si el paso cierra el juego, qué se dice debajo.
import type { Lance, Seat } from '@31mus/engine';

import { es } from '../../i18n/es';
import type { Side } from '../../ui/side';
import { teamSide } from '../panel/panel-model';
import type { RecountRow } from '../panel/recount-model';
import type { TableView } from '../table/use-table-view';
import { stepPhrase } from './recount-phrase';
import type { RecountStage, RecountStep } from './recount-sequence';

export type ChipState = 'done' | 'current' | 'pending' | 'notCounted';

export interface ProgressChip {
  readonly lance: Lance;
  readonly label: string;
  readonly state: ChipState;
  /** Tantos del paso ya contado, con el lado de quien cobra. */
  readonly gain: { readonly side: Side; readonly points: number } | null;
}

/**
 * Una ficha por paso del recuento y, si el juego se cerró, una apagada por cada lance que ya no
 * se cuenta. Las negadas y los lances no jugados no son pasos: no salen.
 */
export function progressChips(
  steps: readonly RecountStep[],
  stage: RecountStage,
  rows: readonly RecountRow[],
  anchor: Seat,
): readonly ProgressChip[] {
  return rows.flatMap((row): ProgressChip[] => {
    const index = steps.findIndex((s) => s.lance === row.lance);
    const step = steps[index];
    if (step === undefined) {
      return row.detail === es.recountStep.notCountedDetail
        ? [{ lance: row.lance, label: es.table.lance(row.lance), state: 'notCounted', gain: null }]
        : [];
    }
    const state: ChipState =
      stage.kind === 'done' || index < stage.index
        ? 'done'
        : index === stage.index
          ? 'current'
          : 'pending';
    const label =
      step.ordago && state === 'current'
        ? es.recountStep.ordago(step.lance)
        : es.table.lance(step.lance);
    const gain =
      state === 'done' ? { side: teamSide(step.team, anchor), points: step.points } : null;
    return [{ lance: row.lance, label, state, gain }];
  });
}

/** Lo que se dice bajo el paso que cierra el juego («Llegáis a 40: …»). */
export function closedText(step: RecountStep, anchor: Seat): string {
  if (step.ordago) return es.recountStep.closedOrdago;
  return teamSide(step.team, anchor) === 'nosotros'
    ? es.recountStep.closedUs
    : es.recountStep.closedThem;
}

/** Anuncio `aria-live` de un paso: «Pares: +2 Nosotros. Tu pareja de reyes…». */
export function stepAnnouncement(step: RecountStep, table: TableView): string {
  const side = teamSide(step.team, table.anchor);
  const team = side === 'nosotros' ? es.score.us : es.score.them;
  const lance = step.ordago ? es.recountStep.ordago(step.lance) : es.table.lance(step.lance);
  const text = es.recountStep.announce(
    lance,
    es.recountStep.gain(step.points, team),
    stepPhrase(step, table),
  );
  return step.closesGame
    ? `${text} ${es.recountStep.gameWon(team)} ${closedText(step, table.anchor)}`
    : text;
}

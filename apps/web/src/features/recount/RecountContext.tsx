// Estado local del recuento paso a paso (D28): qué paso se enseña ahora. No va en el store de la
// mesa porque no sale del servidor: es el reloj local desde `handEnded`, «Ver todo» (solo para
// quien lo pulsa) y `prefers-reduced-motion`, que lo enseña todo a la vez.
import type { Card, Seat } from '@31mus/engine';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { useMediaQuery } from '../../app/media';
import { useNow } from '../table/use-now';
import { useTableView } from '../table/use-table-view';
import {
  cardMark,
  currentStep,
  handEndedAt,
  RECOUNT_DONE,
  recountSequence,
  recountStage,
  type CardMark,
  type RecountStage,
  type RecountStep,
} from './recount-sequence';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export interface Recount {
  readonly steps: readonly RecountStep[];
  readonly stage: RecountStage;
  /** El paso que se enseña ahora, o `null` si ya se ve todo. */
  readonly step: RecountStep | null;
  /** «Ver todo»: salta al final del recuento de esta mano, solo en esta pantalla. */
  readonly showAll: () => void;
  readonly markOf: (seat: Seat, card: Card) => CardMark | undefined;
}

const DONE: Recount = {
  steps: [],
  stage: RECOUNT_DONE,
  step: null,
  showAll: () => undefined,
  markOf: () => undefined,
};

const RecountContext = createContext<Recount>(DONE);

export function RecountProvider({ children }: { readonly children: ReactNode }) {
  const table = useTableView();
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  // La mano en la que se pulsó «Ver todo»; con la siguiente vuelve el paso a paso.
  const [shownAllHand, setShownAllHand] = useState<number | null>(null);
  const timeline = table?.timeline;
  const handNumber = table?.view.handNumber ?? null;
  const handOver = table?.view.phase.kind === 'handOver';
  // Los eventos del fin de mano llegan antes que la vista: hasta que la fase es `handOver` no hay
  // recuento (si no, se daría por terminado y se anunciaría todo de golpe).
  const steps = useMemo(
    () => (timeline === undefined || !handOver ? [] : recountSequence(timeline)),
    [timeline, handOver],
  );
  const skipped = reduced || (handNumber !== null && shownAllHand === handNumber);
  const now = useNow(handOver && steps.length > 0 && !skipped);
  const endedAt = timeline === undefined ? null : handEndedAt(timeline);
  const live = handOver ? recountStage(steps, endedAt, now, skipped) : RECOUNT_DONE;
  // El reloj avanza cada 250 ms; el valor solo cambia al cambiar de paso.
  const index = live.kind === 'step' ? live.index : null;
  const anchor = table?.anchor ?? 0;

  const value = useMemo<Recount>(() => {
    const stage: RecountStage = index === null ? RECOUNT_DONE : { kind: 'step', index };
    const step = currentStep(steps, stage);
    return {
      steps,
      stage,
      step,
      showAll: () => {
        setShownAllHand(handNumber);
      },
      markOf: (seat, card) => cardMark(step, anchor, seat, card),
    };
  }, [steps, index, handNumber, anchor]);
  return <RecountContext.Provider value={value}>{children}</RecountContext.Provider>;
}

export function useRecount(): Recount {
  return useContext(RecountContext);
}

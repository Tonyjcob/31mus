// «Fin de la mano · Siguiente en 8 s» en el centro del tapete (Penpot: `Mesa — … fin de mano`).
// La cuenta sale del momento en que llegó `handEnded` más la pausa del servidor (D19).
import { es } from '../../../i18n/es';
import { useTable } from '../../../store/table-store';
import { nextHandSeconds } from '../../panel/panel-model';
import type { TableView } from '../use-table-view';
import { useNow } from '../use-now';
import styles from './Moments.module.css';

export function useNextHandSeconds({ view, timeline }: TableView): number | null {
  const counting = view.phase.kind === 'handOver' && view.matchWinner === null;
  const now = useNow(counting);
  return nextHandSeconds(view, timeline, now);
}

/** La píldora oscura «Siguiente mano en 8 s». */
export function NextHandChip({
  seconds,
  long = false,
}: {
  readonly seconds: number;
  readonly long?: boolean;
}) {
  return (
    <span className={styles.nextChip} role="timer" aria-label={es.table.nextHandLabel(seconds)}>
      <span aria-hidden="true">
        {long ? es.table.nextHand : es.table.nextShort} <strong>{es.table.seconds(seconds)}</strong>
      </span>
    </span>
  );
}

export function HandOverBanner({ table }: { readonly table: TableView }) {
  const seconds = useNextHandSeconds(table);
  const connection = useTable((s) => s.connection);
  return (
    <div className={styles.banner}>
      <h2 className={styles.bannerTitle}>{es.table.handOver}</h2>
      {seconds !== null && connection === 'open' && <NextHandChip seconds={seconds} />}
    </div>
  );
}

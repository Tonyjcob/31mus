// Centro del tapete (Penpot: `Lance en curso`): el lance o la fase, lo que hay en juego y el
// aviso de rebarajado (D10). En móvil lleva además la frase de situación.
import { es } from '../../i18n/es';
import styles from './LanceInfo.module.css';
import type { LanceModel } from './table-model';

export interface LanceInfoProps {
  readonly lance: LanceModel;
  /** Cartas que quedan en el mazo si hay aviso de rebarajado; si no, `null`. */
  readonly reshuffleDeck: number | null;
  readonly situation?: string;
}

export function LanceInfo({ lance, reshuffleDeck, situation }: LanceInfoProps) {
  return (
    <div className={styles.lance}>
      <h2 className={styles.title}>{lance.title}</h2>
      {lance.detail !== null && <p className={styles.detail}>{lance.detail}</p>}
      {situation !== undefined && <p className={styles.situation}>{situation}</p>}
      {reshuffleDeck !== null && (
        <p className={styles.reshuffle}>
          <span className={styles.deck}>{es.table.deckLeft(reshuffleDeck)}</span>
          <span className={styles.warning}>{es.table.reshuffle}</span>
        </p>
      )}
    </div>
  );
}

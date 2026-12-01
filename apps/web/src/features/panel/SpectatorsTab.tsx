// Pestaña Espectadores. El servidor solo publica cuántos hay (no sus nombres), así que se enseña
// la cuenta y qué pueden ver (D17).
import { MAX_SPECTATORS } from '@31mus/shared';

import { es } from '../../i18n/es';
import styles from './SpectatorsTab.module.css';

export function SpectatorsTab({ count }: { readonly count: number }) {
  return (
    <div className={styles.spectators}>
      <p className={styles.count}>
        {count === 0 ? es.spectators.none : es.spectators.count(count, MAX_SPECTATORS)}
      </p>
      <p className={styles.rule}>{es.spectators.rule}</p>
    </div>
  );
}

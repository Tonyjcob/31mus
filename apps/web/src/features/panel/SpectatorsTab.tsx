// Pestaña Espectadores (Penpot: `Mesa — Escritorio, espectadores` y `— Móvil, espectadores`):
// cuántos miran de los cinco que caben, quiénes son y qué pueden ver (D17).
import { MAX_SPECTATORS, type PublicSpectator } from '@31mus/shared';

import { es } from '../../i18n/es';
import { initialOf } from '../../ui/Avatar';
import { Chip } from '../../ui/Chip';
import styles from './SpectatorsTab.module.css';

export function SpectatorsTab({ watchers }: { readonly watchers: readonly PublicSpectator[] }) {
  const count = watchers.length;
  return (
    <div className={styles.spectators}>
      <p className={styles.count}>
        {count === 0 ? es.spectators.none : es.spectators.count(count, MAX_SPECTATORS)}
      </p>
      {count > 0 && (
        <ul aria-label={es.spectators.list} className={styles.list}>
          {watchers.map((watcher, index) => (
            // Dos invitados pueden llamarse igual: el orden de llegada los distingue.
            <li key={`${String(index)}-${watcher.nickname}`} className={styles.row}>
              <span className={styles.avatar} aria-hidden="true">
                {initialOf(watcher.nickname)}
              </span>
              <span className={styles.info}>
                <span className={styles.name}>{watcher.nickname}</span>
                {watcher.kind === 'guest' && <Chip>{es.spectators.guest}</Chip>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.rule}>{es.spectators.rule}</p>
    </div>
  );
}

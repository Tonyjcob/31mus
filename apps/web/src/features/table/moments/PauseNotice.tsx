// «Partida en pausa» en el centro del tapete (D20; Penpot: `Mesa — … pausa vista por espectador`).
// Solo lo ve quien mira: si no queda ningún jugador conectado, la partida se para y la mesa se
// cierra a los 10 minutos si nadie vuelve. La hora del cierre la publica el servidor (`closesAt`).
import { es } from '../../../i18n/es';
import { remainingSeconds } from '../../../net/clock';
import { useTable } from '../../../store/table-store';
import { Icon } from '../../../ui/icons';
import { formatClock } from '../../../ui/Plate';
import { useNow } from '../use-now';
import styles from './PauseNotice.module.css';

const SECONDS_PER_MINUTE = 60;

export function PauseNotice({ closesAt }: { readonly closesAt: number }) {
  const clockOffset = useTable((s) => s.clockOffset);
  const now = useNow(closesAt > 0);
  const seconds = remainingSeconds(closesAt > 0 ? closesAt : null, clockOffset, now);
  return (
    <div className={styles.pause}>
      <span className={styles.pauseIcon} aria-hidden="true">
        <span />
        <span />
      </span>
      <div role="status" className={styles.pauseText}>
        <p className={styles.pauseTitle}>{es.pause.title}</p>
        <p className={styles.pauseDetail}>{es.pause.detail}</p>
      </div>
      {seconds !== null && (
        <p className={styles.pauseClose}>
          <span aria-hidden="true">{es.pause.closesIn}</span>
          <span
            role="timer"
            aria-label={es.pause.closesInLabel(Math.ceil(seconds / SECONDS_PER_MINUTE))}
            className={styles.pauseTime}
          >
            {formatClock(seconds)}
          </span>
        </p>
      )}
    </div>
  );
}

/** Barra de quien mira (Penpot: `Estás mirando`), debajo de las cartas del asiento de abajo. */
export function WatchingBar() {
  return (
    <p className={styles.watching}>
      <span className={styles.watchingIcon}>
        <Icon name="partidas" />
      </span>
      {es.spectators.watching}
    </p>
  );
}

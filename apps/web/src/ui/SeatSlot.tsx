// Hueco de un asiento de bot en el selector (Penpot: `Hueco de personaje` en escritorio y
// `Hueco compacto` en móvil). Al pulsarlo se elige quién se sienta ahí; mientras tanto está en
// «Eligiendo…» con el borde oro. Su nombre accesible lleva el papel: «Compañero: El Abuelo».
import { es } from '../i18n/es';
import { Avatar, type AvatarProps } from './Avatar';
import { cx } from './cx';
import styles from './SeatSlot.module.css';

export interface SeatSlotProps {
  /** «Compañero», «Rival». */
  readonly seatRole: string;
  readonly name: string;
  /** Retrato: iniciales y color del personaje, o el icono del bot neutro o del azar. */
  readonly portrait:
    { readonly initials: string; readonly color: string } | { readonly icon: 'bot' | 'azar' };
  readonly choosing?: boolean;
  readonly compact?: boolean;
  readonly onSelect?: () => void;
}

export function SeatSlot({
  seatRole,
  name,
  portrait,
  choosing = false,
  compact = false,
  onSelect,
}: SeatSlotProps) {
  const avatar: AvatarProps = { size: 40, ...portrait };
  return (
    <button
      type="button"
      aria-label={`${seatRole}: ${name}`}
      aria-pressed={choosing}
      className={cx(
        styles.slot,
        compact ? styles.compact : styles.wide,
        choosing && styles.choosing,
      )}
      onClick={onSelect}
    >
      {compact && (
        <span className={styles.role} aria-hidden="true">
          {seatRole}
        </span>
      )}
      <Avatar {...avatar} />
      <span className={styles.name} aria-hidden="true">
        {name}
      </span>
      {!compact && (
        <span className={styles.action} aria-hidden="true">
          {choosing ? es.bots.choosing : es.bots.change}
        </span>
      )}
    </button>
  );
}

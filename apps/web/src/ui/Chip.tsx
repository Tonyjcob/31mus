// Etiquetas pequeñas de Penpot. `ManoTag` es la de oro que marca la mano; `Chip` es la gris:
// «Listo» y «Bot» junto al nombre (S), el estilo de un personaje (M) y su papel en la mesa (L).
import type { ReactNode } from 'react';

import { es } from '../i18n/es';
import styles from './Chip.module.css';
import { cx } from './cx';

export type ChipSize = 'S' | 'M' | 'L';

export interface ChipProps {
  readonly children: ReactNode;
  readonly size?: ChipSize;
  /** Texto en `text.secondary` en vez de `text.primary`. */
  readonly muted?: boolean;
  /** Fondo `bg.app`, para cuando va sobre `bg.hover` (tarjeta de bot elegida). */
  readonly sunken?: boolean;
}

export function Chip({ children, size = 'S', muted = size !== 'S', sunken = false }: ChipProps) {
  return (
    <span className={cx(styles.chip, styles[size], muted && styles.muted, sunken && styles.sunken)}>
      {children}
    </span>
  );
}

export function ManoTag() {
  return <span className={styles.mano}>{es.tags.mano}</span>;
}

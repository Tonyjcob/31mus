// Placas de jugador (componentes `Placa` y `Placa lateral` de Penpot). Estados: Normal, Turno
// (borde oro y reloj claro, D25) y Bot (un bot juega en lugar de quien se fue, D7). La placa es un
// grupo con el nombre del jugador; el reloj es un `timer` con los segundos en palabras.
import type { ReactNode } from 'react';

import { es } from '../i18n/es';
import { Avatar, initialOf, type AvatarSize } from './Avatar';
import { Chip, ManoTag } from './Chip';
import { cx } from './cx';
import styles from './Plate.module.css';
import type { Side } from './side';

export type PlateLayout = 'mobile' | 'desktop' | 'side';
export type PlateState = 'normal' | 'turn' | 'bot';

const AVATAR_SIZE: Record<PlateLayout, AvatarSize> = { mobile: 32, desktop: 40, side: 36 };
const SECONDS_PER_MINUTE = 60;

/** «0:19». */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(s / SECONDS_PER_MINUTE);
  return `${String(minutes)}:${String(s % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}

export interface PlateProps {
  readonly name: string;
  readonly side: Side;
  readonly layout: PlateLayout;
  readonly state?: PlateState;
  /** ELO o lo que toque debajo del nombre; en estado Bot, «Juega un bot en su lugar». */
  readonly subtitle?: string;
  /** Segundos que le quedan; sin reloj si es `undefined`. */
  readonly seconds?: number;
  readonly mano?: boolean;
  /** Etiquetas extra junto al nombre, como «Listo» en el descarte. */
  readonly tags?: ReactNode;
}

export function Plate({
  name,
  side,
  layout,
  state = 'normal',
  subtitle,
  seconds,
  mano = false,
  tags,
}: PlateProps) {
  const bot = state === 'bot';
  const turn = state === 'turn';
  const shownSubtitle = bot && layout !== 'side' ? (subtitle ?? es.plate.botSubtitle) : subtitle;
  const avatarSize = AVATAR_SIZE[layout];
  return (
    <div
      role="group"
      aria-label={name}
      className={cx(styles.plate, styles[layout], turn && styles.turn)}
    >
      {bot ? (
        <Avatar size={avatarSize} icon="bot" />
      ) : (
        <Avatar size={avatarSize} initials={initialOf(name)} side={side} />
      )}
      <div className={styles.info}>
        <div className={styles.nameRow}>
          <span className={styles.name}>{name}</span>
          {bot && layout !== 'side' && <Chip>{es.tags.bot}</Chip>}
          {mano && <ManoTag />}
          {tags}
        </div>
        {layout === 'side' && bot ? (
          <Chip>{es.tags.bot}</Chip>
        ) : (
          shownSubtitle !== undefined && <span className={styles.subtitle}>{shownSubtitle}</span>
        )}
      </div>
      {turn && <span className="visually-hidden">{es.plate.turn}</span>}
      {seconds !== undefined && (
        <span
          role="timer"
          aria-label={es.plate.clock(Math.max(0, Math.ceil(seconds)))}
          className={styles.clock}
        >
          {formatClock(seconds)}
        </span>
      )}
    </div>
  );
}

/** `Placa lateral`: los rivales en la mesa móvil, en columna. */
export function SidePlate(props: Omit<PlateProps, 'layout'>) {
  return <Plate {...props} layout="side" />;
}

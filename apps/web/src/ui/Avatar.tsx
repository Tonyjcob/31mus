// Avatar provisional con iniciales (CLAUDE.md §12: el creador de avatares llega en la Fase 2).
// En las placas lleva el color de la pareja y la inicial en tinta; en los personajes, su color de
// retrato y las iniciales en claro u oscuro, según el fondo (oros lleva tinta). Un bot lleva el icono de bot. Es decorativo: el nombre está al lado.
import styles from './Avatar.module.css';
import { cx } from './cx';
import { Icon } from './icons';
import type { Side } from './side';

export type AvatarSize = 32 | 36 | 40 | 48 | 72;

const ICON_SIZE: Record<AvatarSize, number> = { 32: 20, 36: 20, 40: 24, 48: 24, 72: 32 };

export type AvatarProps =
  /** Sin persona: el bot neutro (`bot`) o «Al azar» (`azar`). */
  | { readonly size: AvatarSize; readonly icon: 'bot' | 'azar' }
  | { readonly size: AvatarSize; readonly initials: string; readonly side: Side }
  | ({ readonly size: AvatarSize } & Portrait);

/** Retrato de un personaje: `color` es una variable de token, p. ej. `var(--suit-bastos)`, e `ink`
 * el tono de las iniciales que contrasta con él. */
export interface Portrait {
  readonly initials: string;
  readonly color: string;
  readonly ink: 'light' | 'dark';
}

export function Avatar(props: AvatarProps) {
  const sizeClass = styles[`s${String(props.size)}`];
  if ('icon' in props) {
    return (
      <span className={cx(styles.avatar, sizeClass, styles[props.icon])} aria-hidden="true">
        <Icon name={props.icon} size={ICON_SIZE[props.size]} />
      </span>
    );
  }
  if ('side' in props) {
    return (
      <span className={cx(styles.avatar, sizeClass, styles[props.side])} aria-hidden="true">
        {props.initials}
      </span>
    );
  }
  return (
    <span
      className={cx(styles.avatar, sizeClass, styles.persona, styles[props.ink])}
      style={{ background: props.color }}
      aria-hidden="true"
    >
      {props.initials}
    </span>
  );
}

/** Inicial del apodo para el avatar provisional: «Antonio» → «A». */
export function initialOf(name: string): string {
  return (name.trim()[0] ?? '?').toLocaleUpperCase('es');
}

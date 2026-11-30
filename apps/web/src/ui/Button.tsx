// Botón con volumen (componente `Botón` de Penpot: Principal, Secundario, Órdago × L/M).
// Es un `<button>` nativo: hereda teclado, foco y `disabled`.
import type { ButtonHTMLAttributes } from 'react';

import styles from './Button.module.css';
import { cx } from './cx';
import { Icon, type IconName } from './icons';

export type ButtonVariant = 'primary' | 'secondary' | 'ordago';
export type ButtonSize = 'L' | 'M';

const ICON_SIZE: Record<ButtonSize, number> = { L: 24, M: 20 };

export interface ButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'type'
> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly icon?: IconName;
  /** Ocupa todo el ancho de su contenedor (acciones de la hoja móvil). */
  readonly wide?: boolean;
  /** `submit` solo en formularios (el chat); por defecto no envía nada. */
  readonly type?: 'button' | 'submit';
}

export function Button({
  variant = 'primary',
  size = 'M',
  icon,
  wide = false,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type === 'submit' ? 'submit' : 'button'}
      className={cx(styles.button, styles[variant], styles[size], wide && styles.wide)}
    >
      {icon !== undefined && <Icon name={icon} size={ICON_SIZE[size]} />}
      {children}
    </button>
  );
}

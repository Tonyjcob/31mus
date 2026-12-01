// Selector de cantidad del envite (componente `Selector de cantidad` de Penpot): «−», valor y «+».
// Nunca sale de [min, max]: en los extremos el botón correspondiente se desactiva.
import { es } from '../i18n/es';
import styles from './AmountPicker.module.css';

export interface AmountPickerProps {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly label: string;
  readonly onChange: (value: number) => void;
  readonly disabled?: boolean;
}

export function AmountPicker({
  value,
  min,
  max,
  label,
  onChange,
  disabled = false,
}: AmountPickerProps) {
  return (
    <div role="group" aria-label={label} className={styles.picker}>
      <button
        type="button"
        className={styles.step}
        aria-label={es.amount.less}
        disabled={disabled || value <= min}
        onClick={() => {
          onChange(Math.max(min, value - 1));
        }}
      >
        −
      </button>
      <output className={styles.value} aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className={styles.step}
        aria-label={es.amount.more}
        disabled={disabled || value >= max}
        onClick={() => {
          onChange(Math.min(max, value + 1));
        }}
      >
        +
      </button>
    </div>
  );
}

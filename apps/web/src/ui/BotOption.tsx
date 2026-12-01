// Opción sin personaje del selector (componente `Opción de bot` de Penpot): el bot neutro
// («Bot») y «Al azar». Botón que se puede marcar, como la tarjeta de bot.
import { useId } from 'react';

import { Avatar } from './Avatar';
import styles from './BotOption.module.css';
import { cx } from './cx';

export interface BotOptionProps {
  readonly icon: 'bot' | 'azar';
  readonly name: string;
  readonly description: string;
  readonly chosen?: boolean;
  readonly onSelect?: () => void;
}

export function BotOption({ icon, name, description, chosen = false, onSelect }: BotOptionProps) {
  const id = useId();
  return (
    <button
      type="button"
      aria-pressed={chosen}
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-desc`}
      className={cx(styles.option, chosen && styles.chosen)}
      onClick={onSelect}
    >
      <Avatar size={48} icon={icon} />
      <span className={styles.text}>
        <span id={`${id}-name`} className={styles.name}>
          {name}
        </span>
        <span id={`${id}-desc`} className={styles.description}>
          {description}
        </span>
      </span>
    </button>
  );
}

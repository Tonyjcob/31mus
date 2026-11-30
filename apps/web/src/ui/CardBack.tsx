// Reverso de carta (componente `Reverso` de Penpot: XS/S/M). Se lee como «Carta tapada».
import { es } from '../i18n/es';
import styles from './CardBack.module.css';
import { cx } from './cx';

export type CardBackSize = 'XS' | 'S' | 'M';

export function CardBack({ size }: { readonly size: CardBackSize }) {
  return (
    <div role="img" aria-label={es.cards.back} className={cx(styles.back, styles[size])}>
      <span className={styles.frame} />
      <span className={styles.seal}>31</span>
    </div>
  );
}

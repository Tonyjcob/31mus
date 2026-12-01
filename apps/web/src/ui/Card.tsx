// Carta boca arriba (componente `Carta` de Penpot: Pinta × Tamaño S/M/L). La elegida para el
// descarte sube y lleva el borde oro. Su nombre accesible es el de la carta: «Rey de oros».
import { cardRank, cardSuit, type Card as CardId } from '@31mus/engine';

import { es } from '../i18n/es';
import styles from './Card.module.css';
import { cx } from './cx';
import { SuitIcon } from './suits';

export type CardSize = 'S' | 'M' | 'L';

const SUIT_SIZE: Record<CardSize, number> = { S: 24, M: 44, L: 50 };
const MINI_SUIT_SIZE = 14;

export function cardName(card: CardId): string {
  return es.cards.name(cardRank(card), cardSuit(card));
}

export interface CardProps {
  readonly card: CardId;
  readonly size: CardSize;
  readonly selected?: boolean;
}

export function Card({ card, size, selected = false }: CardProps) {
  const rank = String(cardRank(card));
  const suit = cardSuit(card);
  const corners = size !== 'S';
  return (
    <div
      role="img"
      aria-label={cardName(card)}
      className={cx(styles.card, styles[size], selected && styles.selected)}
    >
      <span className={styles.index}>{rank}</span>
      {corners && (
        <span className={styles.mini}>
          <SuitIcon suit={suit} size={MINI_SUIT_SIZE} />
        </span>
      )}
      <span className={styles.suit}>
        <SuitIcon suit={suit} size={SUIT_SIZE[size]} />
      </span>
      {corners && <span className={cx(styles.index, styles.indexBottom)}>{rank}</span>}
    </div>
  );
}

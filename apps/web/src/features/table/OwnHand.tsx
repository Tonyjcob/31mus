// Las cartas propias. En el descarte son casillas (`role="checkbox"`, ADR-0006 §9): se marcan con
// clic, toque o la barra espaciadora, y la marcada sube con el borde oro.
import type { Card as CardId } from '@31mus/engine';

import { es } from '../../i18n/es';
import { Card, cardName, type CardSize } from '../../ui/Card';
import styles from './OwnHand.module.css';

export interface OwnHandProps {
  readonly cards: readonly CardId[];
  readonly size: CardSize;
  readonly selectable: boolean;
  readonly selected: ReadonlySet<CardId>;
  readonly onToggle: (card: CardId) => void;
  readonly disabled?: boolean;
}

export function OwnHand({
  cards,
  size,
  selectable,
  selected,
  onToggle,
  disabled = false,
}: OwnHandProps) {
  return (
    <div role="group" aria-label={es.table.yourHand} className={styles.hand}>
      {cards.map((card) =>
        selectable ? (
          <button
            key={card}
            type="button"
            role="checkbox"
            aria-checked={selected.has(card)}
            aria-label={cardName(card)}
            disabled={disabled}
            className={styles.pick}
            onClick={() => {
              onToggle(card);
            }}
          >
            <Card card={card} size={size} selected={selected.has(card)} />
          </button>
        ) : (
          <Card key={card} card={card} size={size} />
        ),
      )}
    </div>
  );
}

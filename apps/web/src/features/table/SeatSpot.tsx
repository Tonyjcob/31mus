// Un asiento ajeno en el tapete: su placa (si va dentro del tapete), sus cartas tapadas o, al
// final de la mano, enseñadas (D16), y el bocadillo de su último canto.
import type { Card as CardId } from '@31mus/engine';
import type { ReactNode } from 'react';

import { es } from '../../i18n/es';
import { Canto } from '../../ui/Canto';
import { Card } from '../../ui/Card';
import { CardBack, type CardBackSize } from '../../ui/CardBack';
import { Chip } from '../../ui/Chip';
import { cx } from '../../ui/cx';
import { Plate, type PlateLayout } from '../../ui/Plate';
import { useRecount } from '../recount/RecountContext';
import type { Position } from './seating';
import styles from './SeatSpot.module.css';
import type { SeatModel } from './table-model';

export interface SeatSpotProps {
  readonly model: SeatModel;
  readonly position: Position;
  /** Placa dentro del tapete, o `null` si va fuera (compañero en escritorio). */
  readonly plate: PlateLayout | null;
  readonly backSize: CardBackSize;
  readonly cardCount: number;
  readonly revealed: readonly CardId[] | null;
  readonly canto: string | null;
  /** Jugada de las cartas enseñadas al final de la mano («Pareja de reyes · 35»). */
  readonly revealedLine?: string | null;
  /** Reacción flotante de este asiento. */
  readonly reaction?: ReactNode;
}

export function SeatSpot({
  model,
  position,
  plate,
  backSize,
  cardCount,
  revealed,
  canto,
  revealedLine = null,
  reaction = null,
}: SeatSpotProps) {
  const { markOf } = useRecount();
  return (
    <div className={cx(styles.spot, styles[position])}>
      {canto !== null && (
        <div className={styles.canto}>
          <Canto side={model.side} text={canto} />
        </div>
      )}
      {reaction !== null && <div className={styles.reaction}>{reaction}</div>}
      {plate !== null && <SeatPlate model={model} layout={plate} />}
      {revealed === null ? (
        <div
          role="img"
          aria-label={es.table.hiddenCards(model.name, cardCount)}
          className={cx(styles.cards, styles[`step${backSize}`])}
        >
          <span className={styles.fan} aria-hidden="true">
            {Array.from({ length: cardCount }, (_, i) => (
              <CardBack key={i} size={backSize} />
            ))}
          </span>
        </div>
      ) : (
        <div
          role="group"
          aria-label={es.table.shownCards(model.name)}
          className={cx(styles.cards, styles.revealed)}
        >
          {revealed.map((card) => (
            <Card key={card} card={card} size="S" mark={markOf(model.seat, card)} />
          ))}
        </div>
      )}
      {revealed !== null && revealedLine !== null && (
        <p className={styles.revealedLine}>{revealedLine}</p>
      )}
    </div>
  );
}

/** La placa de un asiento con sus etiquetas («Bot» si es un personaje, «Listo» en el descarte). */
export function SeatPlate({
  model,
  layout,
  seconds,
}: {
  readonly model: SeatModel;
  readonly layout: PlateLayout;
  readonly seconds?: number;
}) {
  const tags = (
    <>
      {(model.persona || model.state === 'bot') && layout !== 'side' && <Chip>{es.tags.bot}</Chip>}
      {model.ready && <Chip>{es.table.ready}</Chip>}
    </>
  );
  return (
    <Plate
      name={model.name}
      side={model.side}
      layout={layout}
      state={model.state}
      mano={model.mano}
      tags={tags}
      {...(model.subtitle === null ? {} : { subtitle: model.subtitle })}
      {...(seconds === undefined ? {} : { seconds })}
    />
  );
}

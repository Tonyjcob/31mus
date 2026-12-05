// Asientos de la sala de espera. Ocupado: la placa de siempre, con «Invitado» debajo; en «Tú y un
// amigo», la pareja rival sale ya como bots. Libre: borde oro discontinuo, «Libre» o «Pareja de
// Maite» y «Sentarse» si quien mira puede sentarse ahí.
import type { Seat } from '@31mus/engine';

import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { Plate, type PlateLayout } from '../../ui/Plate';
import type { WaitingSeat as SeatModel } from './waiting-model';
import styles from './WaitingSeats.module.css';

/**
 * `row`: fila ancha de escritorio (arriba y abajo, fuera del tapete). `felt`: dentro del tapete de
 * escritorio. `compact`: arriba del tapete móvil y tu fila. `side`: lados del tapete móvil.
 */
export type SeatLayout = 'row' | 'felt' | 'compact' | 'side';

const PLATE: Record<SeatLayout, PlateLayout> = {
  row: 'desktop',
  felt: 'desktop',
  compact: 'mobile',
  side: 'side',
};

function FreeSeat({
  seat,
  layout,
  onSit,
}: {
  readonly seat: Extract<SeatModel, { kind: 'free' }>;
  readonly layout: SeatLayout;
  readonly onSit: (seat: Seat) => void;
}) {
  const where =
    seat.partner === null ? es.waiting.freeAt(seat.position) : es.waiting.pairOf(seat.partner);
  const sit = () => {
    onSit(seat.seat);
  };
  const hole = <span className={styles.hole} aria-hidden="true" />;
  const partner = seat.partner !== null && (
    <span className={styles.partner}>{es.waiting.pairOf(seat.partner)}</span>
  );

  // En escritorio el asiento lleva su botón; en móvil, todo el hueco es el botón.
  if (layout === 'row' || layout === 'felt') {
    return (
      <div className={cx(styles.free, styles.wide)}>
        {hole}
        <span className={styles.info}>
          <span className={styles.name}>{es.waiting.free}</span>
          {partner}
        </span>
        {seat.canSit && (
          <Button size="M" aria-label={es.waiting.sitAt(where)} onClick={sit}>
            {es.waiting.sit}
          </Button>
        )}
      </div>
    );
  }
  const content = (
    <>
      {hole}
      <span className={styles.info}>
        <span className={styles.name}>{seat.canSit ? es.waiting.sit : es.waiting.free}</span>
        {partner}
      </span>
    </>
  );
  const className = cx(styles.free, styles[layout]);
  return seat.canSit ? (
    <button type="button" aria-label={es.waiting.sitAt(where)} className={className} onClick={sit}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

export function WaitingSeat({
  seat,
  layout,
  onSit,
}: {
  readonly seat: SeatModel;
  readonly layout: SeatLayout;
  readonly onSit: (seat: Seat) => void;
}) {
  if (seat.kind === 'free') return <FreeSeat seat={seat} layout={layout} onSit={onSit} />;
  const plate = PLATE[layout];
  return seat.kind === 'bot' ? (
    <Plate
      name={es.waiting.rivalPair}
      side={seat.side}
      layout={plate}
      state="bot"
      subtitle={es.waiting.botLine}
    />
  ) : (
    <Plate name={seat.name} side={seat.side} layout={plate} subtitle={es.waiting.guest} />
  );
}

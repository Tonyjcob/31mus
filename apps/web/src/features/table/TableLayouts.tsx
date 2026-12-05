// Las dos distribuciones de la mesa. Escritorio: compañero arriba fuera del tapete, rivales a los
// lados, tú abajo y el panel a la derecha. Móvil: barra con marcador, tapete compacto, tu placa,
// tu mano y tus acciones, y la hoja inferior.
import type { Seat } from '@31mus/engine';
import { useRef, type ReactNode } from 'react';

import { es } from '../../i18n/es';
import { Canto } from '../../ui/Canto';
import { cx } from '../../ui/cx';
import { GamePanel } from '../panel/GamePanel';
import { MobilePanel } from '../panel/MobilePanel';
import { FloatingReaction } from '../reactions/Reactions';
import { LanceInfo } from './LanceInfo';
import { MobileTopBar } from './MobileTopBar';
import { useRecount } from '../recount/RecountContext';
import { RecountStepCard } from '../recount/RecountStepCard';
import { HandOverBanner } from './moments/HandOverBanner';
import { HandOverSheet } from './moments/HandOverSheet';
import { PauseNotice } from './moments/PauseNotice';
import { SubstituteNotice } from './moments/SubstituteNotice';
import { SeatPlate } from './SeatSpot';
import { sideOf, type Position } from './seating';
import styles from './TableScreen.module.css';
import type { LanceModel, SeatModel } from './table-model';
import type { TableView } from './use-table-view';

export type Seats = Record<Position, SeatModel>;

export interface TableParts {
  readonly table: TableView;
  readonly seats: Seats;
  readonly spot: (p: Position, plate: 'desktop' | 'mobile' | 'side' | null) => ReactNode;
  readonly player: ReactNode;
  readonly canto: { readonly seat: Seat; readonly text: string } | null;
  readonly ownCanto: string | null;
  readonly lance: LanceModel;
  readonly reshuffleDeck: number | null;
  readonly situation: string;
  readonly ownSeconds: number | undefined;
}

function secondsProp(seconds: number | undefined): { seconds?: number } {
  return seconds === undefined ? {} : { seconds };
}

/** Reacciones de los espectadores: no tienen placa, salen en una esquina del tapete. */
function SpectatorReaction() {
  return (
    <div className={styles.spectatorReaction}>
      <FloatingReaction seat={null} />
    </div>
  );
}

export function DesktopTable(parts: TableParts) {
  const { table, seats, spot, player, ownCanto, lance, reshuffleDeck, ownSeconds } = parts;
  const handOver = table.view.phase.kind === 'handOver';
  const paused = table.room?.status === 'paused';
  const { steps, stage, step, showAll } = useRecount();
  // Si la tarjeta del paso tenía el foco al irse, el foco se queda en el centro del tapete.
  const lanceRef = useRef<HTMLDivElement>(null);
  return (
    <div className={styles.desktop}>
      <div className={styles.center}>
        <div className={styles.plateRow}>
          <SeatPlate model={seats.top} layout="desktop" />
        </div>
        <section aria-label={es.table.felt} className={cx(styles.felt, styles.feltDesktop)}>
          <SpectatorReaction />
          <div className={styles.top}>{spot('top', null)}</div>
          <div ref={lanceRef} tabIndex={-1} className={styles.lance}>
            {!paused && <SubstituteNotice room={table.room} yourSeat={table.yourSeat} />}
            {paused ? (
              <PauseNotice closesAt={table.room.closesAt} />
            ) : handOver && step !== null ? (
              <RecountStepCard
                table={table}
                steps={steps}
                stage={stage}
                step={step}
                onShowAll={showAll}
                focusFallback={lanceRef}
              />
            ) : handOver ? (
              <HandOverBanner table={table} />
            ) : (
              <LanceInfo lance={lance} reshuffleDeck={reshuffleDeck} />
            )}
          </div>
          <div className={styles.left}>{spot('left', 'desktop')}</div>
          <div className={styles.right}>{spot('right', 'desktop')}</div>
          <div className={styles.player}>
            <div className={styles.ownFloat}>
              {ownCanto !== null && <Canto side="nosotros" text={ownCanto} />}
              <FloatingReaction seat={seats.bottom.seat} />
            </div>
            {player}
          </div>
        </section>
        <div className={styles.plateRow}>
          <SeatPlate model={seats.bottom} layout="desktop" {...secondsProp(ownSeconds)} />
        </div>
      </div>
      <GamePanel table={table} />
    </div>
  );
}

export function MobileTable(parts: TableParts) {
  const { table, seats, spot, player, canto, lance, reshuffleDeck, situation, ownSeconds } = parts;
  const handOver = table.view.phase.kind === 'handOver';
  const paused = table.room?.status === 'paused';
  return (
    <div className={styles.mobile}>
      <MobileTopBar table={table} />
      <section aria-label={es.table.felt} className={cx(styles.felt, styles.feltMobile)}>
        <SpectatorReaction />
        <div className={styles.noticeMobile}>
          {!paused && <SubstituteNotice room={table.room} yourSeat={table.yourSeat} />}
        </div>
        <div className={styles.top}>{spot('top', 'mobile')}</div>
        <div className={styles.left}>{spot('left', 'side')}</div>
        <div className={styles.middle}>
          {paused ? (
            <PauseNotice closesAt={table.room.closesAt} />
          ) : (
            <>
              {canto !== null && (
                <Canto side={sideOf(canto.seat, table.anchor)} text={canto.text} />
              )}
              <LanceInfo lance={lance} reshuffleDeck={reshuffleDeck} situation={situation} />
            </>
          )}
        </div>
        <div className={styles.right}>{spot('right', 'side')}</div>
      </section>
      <div className={styles.ownMobile}>
        <div className={styles.ownFloat}>
          <FloatingReaction seat={seats.bottom.seat} />
        </div>
        <SeatPlate model={seats.bottom} layout="mobile" {...secondsProp(ownSeconds)} />
      </div>
      <div className={styles.playerMobile}>{player}</div>
      {handOver && <HandOverSheet key={table.view.handNumber} table={table} />}
      <MobilePanel table={table} />
    </div>
  );
}

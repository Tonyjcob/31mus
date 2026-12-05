// Sala de espera (Penpot: `Sala de espera — Escritorio (1440)` y `— Móvil (390)`): es la mesa
// mientras la sala está en el lobby. Cada uno elige asiento; la partida empieza sola cuando se
// sienta el último humano que pide el modo. Escritorio: asientos alrededor del tapete y a la
// derecha el código, los datos, el chat y «Salir de la sala». Móvil: cabecera, tapete, tu fila,
// el código y la hoja inferior con Sala, Chat y Espectadores.
import type { Seat } from '@31mus/engine';

import { useGameSession } from '../../app/session-context';
import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { Button } from '../../ui/Button';
import { ChatTab } from '../panel/ChatTab';
import { useChatOpen } from '../panel/GamePanel';
import { useLeave } from '../panel/use-leave';
import { CodeCard, RoomFacts, WaitingStatus } from './RoomDetails';
import { waitingModel, type WaitingModel } from './waiting-model';
import styles from './WaitingRoom.module.css';
import { WaitingSeat } from './WaitingSeats';
import { WaitingMenu, WaitingSheet } from './WaitingSheet';

function DesktopWaiting({
  model,
  onSit,
}: {
  readonly model: WaitingModel;
  readonly onSit: (seat: Seat) => void;
}) {
  const leave = useLeave();
  // El chat se ve siempre: no hay mensajes sin leer.
  useChatOpen(true);
  const { seats } = model;
  return (
    <div className={styles.desktop}>
      <main className={styles.center}>
        <h1 className="visually-hidden">{es.waiting.title}</h1>
        <div className={styles.row}>
          <WaitingSeat seat={seats.top} layout="row" onSit={onSit} />
        </div>
        <section aria-label={es.table.felt} className={styles.felt}>
          <WaitingStatus missing={model.missing} />
          <div className={styles.sides}>
            <WaitingSeat seat={seats.left} layout="felt" onSit={onSit} />
            <WaitingSeat seat={seats.right} layout="felt" onSit={onSit} />
          </div>
        </section>
        <div className={styles.row}>
          <WaitingSeat seat={seats.bottom} layout="row" onSit={onSit} />
        </div>
      </main>
      <aside aria-label={es.waiting.title} className={styles.panel}>
        <div className={styles.panelBody}>
          {model.code !== null && <CodeCard code={model.code} />}
          <RoomFacts model={model} />
          <hr className={styles.separator} />
          <h2 className={styles.section}>{es.waiting.chat}</h2>
          <ChatTab anchor={seats.bottom.seat} />
        </div>
        <div className={styles.panelFooter}>
          <Button variant="secondary" size="L" wide onClick={leave}>
            {es.waiting.leave}
          </Button>
        </div>
      </aside>
    </div>
  );
}

function MobileWaiting({
  model,
  onSit,
}: {
  readonly model: WaitingModel;
  readonly onSit: (seat: Seat) => void;
}) {
  const { seats } = model;
  return (
    <main className={styles.mobile}>
      <header className={styles.topBar}>
        <div>
          <h1 className={styles.title}>{es.waiting.title}</h1>
          <p className={styles.summary}>{es.waiting.summary(model.mode, model.isPrivate)}</p>
        </div>
        <WaitingMenu />
      </header>
      <section aria-label={es.table.felt} className={styles.feltMobile}>
        <div className={styles.top}>
          <WaitingSeat seat={seats.top} layout="compact" onSit={onSit} />
        </div>
        <div className={styles.left}>
          <WaitingSeat seat={seats.left} layout="side" onSit={onSit} />
        </div>
        <div className={styles.middle}>
          <WaitingStatus missing={model.missing} compact />
        </div>
        <div className={styles.right}>
          <WaitingSeat seat={seats.right} layout="side" onSit={onSit} />
        </div>
      </section>
      <WaitingSeat seat={seats.bottom} layout="compact" onSit={onSit} />
      {model.code !== null && <CodeCard code={model.code} mobile />}
      <WaitingSheet model={model} />
    </main>
  );
}

export function WaitingRoom() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const session = useGameSession();
  const room = useTable((s) => s.room);
  const you = useTable((s) => s.you);
  if (room === null) return null;
  const model = waitingModel(room, you);
  const onSit = (seat: Seat) => {
    session.takeSeat(seat);
  };
  return desktop ? (
    <DesktopWaiting model={model} onSit={onSit} />
  ) : (
    <MobileWaiting model={model} onSit={onSit} />
  );
}

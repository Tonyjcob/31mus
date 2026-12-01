// Aviso pasajero «Marta se ha desconectado · Un bot juega en su lugar» (D7, Penpot: `Mesa — … bot
// sustituyendo`). Sale cuando un humano de la mesa pasa a desconectado y se va a los pocos segundos;
// su placa sigue en estado Bot mientras no vuelva.
import type { Seat } from '@31mus/engine';
import type { PublicRoomState } from '@31mus/shared';
import { useEffect, useRef, useState } from 'react';

import { es } from '../../../i18n/es';
import { Icon } from '../../../ui/icons';
import { seatName } from '../table-model';
import styles from './Moments.module.css';

/** Lo que dura el aviso en pantalla. */
export const SUBSTITUTE_NOTICE_MS = 6_000;

function awaySeats(room: PublicRoomState | null): readonly Seat[] {
  if (room === null) return [];
  return ([0, 1, 2, 3] as const).filter((seat) => {
    const info = room.seats[seat];
    return info.kind === 'human' && !info.connected;
  });
}

export function SubstituteNotice({
  room,
  yourSeat,
}: {
  readonly room: PublicRoomState | null;
  readonly yourSeat: Seat | null;
}) {
  // Un objeto nuevo por aviso: si otro se desconecta mientras se ve, el plazo vuelve a empezar.
  const [notice, setNotice] = useState<{ readonly name: string } | null>(null);
  const previous = useRef<readonly Seat[]>(awaySeats(room));

  useEffect(() => {
    const away = awaySeats(room);
    const gone = away.find((seat) => seat !== yourSeat && !previous.current.includes(seat));
    previous.current = away;
    if (gone !== undefined) setNotice({ name: seatName(room, gone) });
  }, [room, yourSeat]);

  // El plazo va aparte: `room` cambia con cada parche del estado y no debe cortarlo.
  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => {
      setNotice(null);
    }, SUBSTITUTE_NOTICE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  if (notice === null) return null;
  return (
    <div role="status" className={styles.notice}>
      <span className={styles.noticeIcon}>
        <Icon name="bot" size={20} />
      </span>
      <span>
        <strong className={styles.noticeTitle}>{es.table.substitute.title(notice.name)}</strong>
        <span className={styles.noticeDetail}>{es.table.substitute.detail}</span>
      </span>
    </div>
  );
}

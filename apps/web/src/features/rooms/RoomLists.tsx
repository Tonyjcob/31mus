// Bloques del listado: salas que buscan gente y partidas en juego, con su título y su número, y
// los estados de carga, error y lista vacía.
import type { RoomSummary } from '@31mus/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import styles from './RoomsLayout.module.css';
import { MatchRow, RoomRow } from './RoomRows';
import type { RoomEntry } from './use-room-entry';

type Rooms = UseQueryResult<readonly RoomSummary[]>;

/** Mientras no hay datos: «Cargando…» o el error con «Reintentar». `null` si ya hay listado. */
export function RoomsPending({ rooms }: { readonly rooms: Rooms }): ReactNode {
  if (rooms.isSuccess) return null;
  if (rooms.isError) {
    return (
      <div role="alert" className={styles.empty}>
        <p>{es.list.loadFailed}</p>
        <Button
          variant="secondary"
          onClick={() => {
            void rooms.refetch();
          }}
        >
          {es.play.retry}
        </Button>
      </div>
    );
  }
  return (
    <p role="status" className={styles.empty}>
      {es.list.loading}
    </p>
  );
}

function Heading({ title, count, id }: { title: string; count: number; id: string }) {
  return (
    <h2 id={id} className={styles.heading}>
      {title}
      <span className={styles.count} aria-hidden="true">
        {count}
      </span>
    </h2>
  );
}

export function LookingRooms({
  rooms,
  entry,
  title,
  empty,
}: {
  readonly rooms: readonly RoomSummary[];
  readonly entry: RoomEntry;
  readonly title: string;
  readonly empty: string;
}) {
  return (
    <>
      <Heading id="buscan-gente" title={title} count={rooms.length} />
      {rooms.length === 0 ? (
        <p className={styles.empty}>{empty}</p>
      ) : (
        <ul className={styles.list} aria-labelledby="buscan-gente">
          {rooms.map((room) => (
            <RoomRow key={room.roomId} room={room} onSit={entry.sit} />
          ))}
        </ul>
      )}
    </>
  );
}

export function PlayingRooms({
  rooms,
  entry,
  title,
  empty,
  heading = true,
}: {
  readonly rooms: readonly RoomSummary[];
  readonly entry: RoomEntry;
  readonly title: string;
  readonly empty: string;
  /** Inicio pone su propio título con «Ver todas». */
  readonly heading?: boolean;
}) {
  return (
    <>
      {heading && <Heading id="en-juego" title={title} count={rooms.length} />}
      {rooms.length === 0 ? (
        <p className={styles.empty}>{empty}</p>
      ) : (
        <ul className={styles.list} aria-label={title}>
          {rooms.map((room) => (
            <MatchRow key={room.roomId} room={room} onWatch={entry.watch} />
          ))}
        </ul>
      )}
    </>
  );
}

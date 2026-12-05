// Filas del listado de salas (Penpot: `Fila de sala` y `Fila de partida` de Jugar → Casual,
// Partidas en curso e Inicio). Una sala que busca gente se ofrece para sentarse; una partida en
// juego, para mirar. Las privadas llevan candado: entrar pide el código.
import { MAX_SPECTATORS, type RoomSummary } from '@31mus/shared';

import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { Icon } from '../../ui/icons';
import {
  humansSeated,
  pairName,
  roomDetail,
  roomTitle,
  seatDots,
  spectatorsFull,
} from './room-model';
import styles from './RoomRows.module.css';

function SeatDots({ room }: { readonly room: RoomSummary }) {
  return (
    <span role="img" aria-label={es.list.seats(humansSeated(room))} className={styles.dots}>
      {seatDots(room).map((dot, index) => (
        <span
          // Cuatro puntos fijos: su posición es su identidad.
          key={index}
          className={cx(
            styles.dot,
            dot.pair === 0 ? styles.nosotros : styles.ellos,
            dot.taken && styles.taken,
          )}
        />
      ))}
    </span>
  );
}

function Lock() {
  return (
    <span className={styles.lock} title={es.list.private}>
      <Icon name="candado" />
      <span className="visually-hidden">{es.list.private}</span>
    </span>
  );
}

export function RoomRow({
  room,
  onSit,
}: {
  readonly room: RoomSummary;
  readonly onSit: (room: RoomSummary) => void;
}) {
  const title = roomTitle(room);
  return (
    <li className={styles.row}>
      <div className={styles.info}>
        <p className={styles.name}>{title}</p>
        <div className={styles.detail}>
          <SeatDots room={room} />
          <span>{roomDetail(room)}</span>
        </div>
      </div>
      {room.visibility === 'private' && <Lock />}
      <Button
        variant="secondary"
        aria-label={es.list.sitIn(title)}
        onClick={() => {
          onSit(room);
        }}
      >
        {es.list.sit}
      </Button>
    </li>
  );
}

export function MatchRow({
  room,
  onWatch,
}: {
  readonly room: RoomSummary;
  readonly onWatch: (room: RoomSummary) => void;
}) {
  const [ours, theirs] = room.score?.points ?? [0, 0];
  const pairs = [pairName(room, 0), pairName(room, 1)] as const;
  const full = spectatorsFull(room);
  return (
    <li className={cx(styles.row, styles.match)}>
      <p className={styles.pairs}>
        <span className={styles.nosotrosText}>{pairs[0]}</span>
        <span className={styles.score}>{es.list.score(ours, theirs)}</span>
        <span className={styles.ellosText}>{pairs[1]}</span>
        {room.status === 'paused' && <span className={styles.paused}>{es.list.paused}</span>}
      </p>
      <div className={styles.meta}>
        <span className={styles.scoreMobile} aria-hidden="true">
          {es.list.score(ours, theirs)}
        </span>
        {room.visibility === 'private' && <Lock />}
        <span className={styles.watchers}>
          <Icon name="partidas" />
          <span aria-hidden="true">{es.list.spectators(room.spectators, MAX_SPECTATORS)}</span>
          <span className="visually-hidden">
            {es.list.spectatorsLabel(room.spectators, MAX_SPECTATORS)}
          </span>
        </span>
      </div>
      <Button
        variant="secondary"
        aria-label={es.list.watchMatch(pairs[0], pairs[1])}
        disabled={full}
        title={full ? es.list.full : undefined}
        onClick={() => {
          onWatch(room);
        }}
      >
        {es.list.watch}
      </Button>
    </li>
  );
}

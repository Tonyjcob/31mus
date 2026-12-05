// Ruta `/partidas` (Penpot: `Partidas en curso — Escritorio (1440)` y `— Móvil (390)`): salas que
// buscan gente y partidas en juego, con filtros por estado. A la derecha, crear sala y unirse con
// código; en móvil, dos botones fijos que llevan a Jugar → Casual.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { MobileNav } from '../../app/MobileNav';
import { CASUAL_PATH, HOME_PATH } from '../../app/paths';
import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import filters from './GamesPage.module.css';
import { isLooking, isPlaying } from './room-model';
import { LookingRooms, PlayingRooms, RoomsPending } from './RoomLists';
import { CreateRoomForm, JoinByCodeForm } from './RoomForms';
import styles from './RoomsLayout.module.css';
import { useRoomEntry } from './use-room-entry';
import { useRooms } from './use-rooms';

type Filter = 'all' | 'looking' | 'playing';

/** Estado de navegación para que Jugar → Casual lleve el foco al código. */
export const FOCUS_CODE_STATE = { focusCode: true } as const;

export function GamesPage() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const navigate = useNavigate();
  const entry = useRoomEntry();
  const rooms = useRooms();
  const [filter, setFilter] = useState<Filter>('all');
  const all = rooms.data ?? [];
  const looking = all.filter(isLooking);
  const playing = all.filter(isPlaying);
  const counts: Record<Filter, number> = {
    all: looking.length + playing.length,
    looking: looking.length,
    playing: playing.length,
  };
  const labels: Record<Filter, string> = {
    all: es.games.all,
    looking: es.games.looking,
    playing: es.games.playing,
  };

  const list = (
    <>
      <div role="group" aria-label={es.games.filters} className={filters.filters}>
        {(['all', 'looking', 'playing'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            className={cx(filters.filter, filter === value && filters.on)}
            onClick={() => {
              setFilter(value);
            }}
          >
            {labels[value]}
            <span className={filters.count}>{counts[value]}</span>
          </button>
        ))}
      </div>
      <RoomsPending rooms={rooms} />
      {rooms.isSuccess && counts.all === 0 && <p className={styles.empty}>{es.games.none}</p>}
      {rooms.isSuccess && counts.all > 0 && (
        <>
          {filter !== 'playing' && (
            <LookingRooms
              rooms={looking}
              entry={entry}
              title={es.games.looking}
              empty={es.games.noneLooking}
            />
          )}
          {filter !== 'looking' && (
            <PlayingRooms
              rooms={playing}
              entry={entry}
              title={es.games.playing}
              empty={es.games.nonePlaying}
            />
          )}
        </>
      )}
      <p className={styles.hint}>{es.games.privateHint}</p>
    </>
  );

  if (desktop) {
    return (
      <div className={styles.desktop}>
        <main className={styles.main}>
          <h1 className={styles.title}>{es.games.title}</h1>
          <p className={styles.subtitle}>{es.games.subtitle}</p>
          {list}
        </main>
        <aside aria-label={es.create.title} className={styles.panel}>
          <div className={styles.panelBody}>
            <CreateRoomForm entry={entry} />
            <hr className={styles.separator} />
            <JoinByCodeForm entry={entry} />
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className={styles.mobile}>
      <header className={styles.topBar}>
        <Link to={HOME_PATH} className={styles.brand}>
          {es.brand}
        </Link>
      </header>
      <main className={cx(styles.content, styles.withFooter)}>
        <h1 className={styles.title}>{es.games.title}</h1>
        <p className={styles.subtitle}>{es.games.subtitle}</p>
        {list}
      </main>
      <div className={styles.dock}>
        <section aria-label={es.games.actions} className={styles.footer}>
          <Button
            size="L"
            onClick={() => {
              void navigate(CASUAL_PATH);
            }}
          >
            {es.create.submit}
          </Button>
          <Button
            variant="secondary"
            size="L"
            onClick={() => {
              void navigate(CASUAL_PATH, { state: FOCUS_CODE_STATE });
            }}
          >
            {es.games.haveCode}
          </Button>
        </section>
        <MobileNav />
      </div>
    </div>
  );
}

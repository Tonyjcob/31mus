// Ruta `/` (Penpot: `Inicio — Escritorio (1440)` y `— Móvil (390)`): el tapete de bienvenida con
// «Crear sala» y «Contra bots», unirse con código, la Clasificatoria que llega con la temporada y
// las partidas en curso. En Inicio ningún elemento de la navegación está activo.
import type { Card as CardId } from '@31mus/engine';
import { Link, useNavigate } from 'react-router';

import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { MobileNav } from '../../app/MobileNav';
import { BOTS_PATH, CASUAL_PATH, GAMES_PATH, HOME_PATH } from '../../app/paths';
import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Icon } from '../../ui/icons';
import styles from './HomePage.module.css';
import { isPlaying } from './room-model';
import { PlayingRooms, RoomsPending } from './RoomLists';
import { JoinByCodeForm } from './RoomForms';
import layout from './RoomsLayout.module.css';
import { useRoomEntry } from './use-room-entry';
import { useRooms } from './use-rooms';

/** Partidas en juego que caben en Inicio; el resto, en «Ver todas». */
const LIVE_ON_HOME = 3;
const HERO_CARDS: readonly CardId[] = ['oros-12', 'copas-12', 'espadas-12', 'bastos-1'];

export function HomePage() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const navigate = useNavigate();
  const entry = useRoomEntry();
  const rooms = useRooms();
  const live = (rooms.data ?? []).filter(isPlaying).slice(0, LIVE_ON_HOME);

  const hero = (
    <section className={styles.hero} aria-labelledby="inicio-titulo">
      <div className={styles.fan} aria-hidden="true">
        {HERO_CARDS.map((card) => (
          <span key={card} className={styles.fanCard}>
            <Card card={card} size={desktop ? 'L' : 'M'} />
          </span>
        ))}
      </div>
      <div className={styles.heroText}>
        <h1 id="inicio-titulo" className={styles.heroTitle}>
          {es.home.hero}
        </h1>
        <p className={styles.heroLine}>{es.home.heroLine}</p>
        <div className={styles.heroActions}>
          <Button
            size="L"
            onClick={() => {
              void navigate(CASUAL_PATH);
            }}
          >
            {es.home.createRoom}
          </Button>
          <Button
            variant="secondary"
            size="L"
            onClick={() => {
              void navigate(BOTS_PATH);
            }}
          >
            {es.home.bots}
          </Button>
        </div>
      </div>
    </section>
  );

  const code = (
    <section className={styles.card}>
      <JoinByCodeForm
        entry={entry}
        title={es.home.codeTitle}
        titleClass={styles.cardTitle}
        note={false}
      />
    </section>
  );

  const ranked = (
    <section className={styles.card} aria-labelledby="inicio-clasificatoria">
      <h2 id="inicio-clasificatoria" className={styles.rankedTitle}>
        <span className={styles.rankedIcon}>
          <Icon name="clasificacion" />
        </span>
        {es.home.rankedTitle}
      </h2>
      <p className={styles.rankedLine}>{es.home.rankedLine}</p>
      <p className={styles.soon}>{es.home.rankedSoon}</p>
    </section>
  );

  const liveList = (
    <section className={styles.live} aria-labelledby="inicio-en-curso">
      <div className={styles.liveHeader}>
        <h2 id="inicio-en-curso" className={styles.liveTitle}>
          {es.home.live}
        </h2>
        <Link to={GAMES_PATH} className={styles.seeAll}>
          {es.home.seeAll}
        </Link>
      </div>
      <RoomsPending rooms={rooms} />
      {rooms.isSuccess && (
        <PlayingRooms
          rooms={live}
          entry={entry}
          title={es.home.live}
          empty={es.home.noLive}
          heading={false}
        />
      )}
    </section>
  );

  if (desktop) {
    return (
      <div className={layout.desktop}>
        <main className={layout.main}>
          {hero}
          {liveList}
        </main>
        <aside aria-label={es.home.more} className={layout.aside}>
          {code}
          {ranked}
        </aside>
      </div>
    );
  }

  return (
    <div className={layout.mobile}>
      <header className={layout.topBar}>
        <Link to={HOME_PATH} className={layout.brand} aria-current="page">
          {es.brand}
        </Link>
      </header>
      <main className={layout.content}>
        {hero}
        {code}
        {liveList}
      </main>
      <div className={layout.dock}>
        <MobileNav />
      </div>
    </div>
  );
}

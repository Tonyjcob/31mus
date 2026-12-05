// Ruta `/jugar/casual` (Penpot: `Jugar, casual — Escritorio (1440)` y `— Móvil (390)`): crear una
// sala (quién juega y quién puede entrar), unirse con código y las salas que buscan gente.
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';

import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { MobileNav } from '../../app/MobileNav';
import { HOME_PATH } from '../../app/paths';
import { es } from '../../i18n/es';
import { ModeTabs } from '../bot-picker/ModeTabs';
import { isLooking } from './room-model';
import { LookingRooms, RoomsPending } from './RoomLists';
import { CreateRoomForm, JoinByCodeForm } from './RoomForms';
import styles from './RoomsLayout.module.css';
import { useRoomEntry } from './use-room-entry';
import { useRooms } from './use-rooms';

export function CasualPage() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const entry = useRoomEntry();
  const rooms = useRooms();
  const looking = (rooms.data ?? []).filter(isLooking);
  // «Tengo un código» (Partidas en móvil) llega aquí con el foco en el código.
  const focusCode = (useLocation().state as { focusCode?: boolean } | null)?.focusCode === true;
  const { codeRef } = entry;
  useEffect(() => {
    if (focusCode) codeRef.current?.focus();
  }, [focusCode, codeRef]);

  const list = (
    <>
      <RoomsPending rooms={rooms} />
      {rooms.isSuccess && (
        <LookingRooms
          rooms={looking}
          entry={entry}
          title={es.casual.looking}
          empty={es.casual.noneLooking}
        />
      )}
      <p className={styles.hint}>{es.casual.privateHint}</p>
    </>
  );
  const forms = (
    <>
      <CreateRoomForm entry={entry} />
      <hr className={styles.separator} />
      <JoinByCodeForm entry={entry} />
    </>
  );

  if (desktop) {
    return (
      <div className={styles.desktop}>
        <main className={styles.main}>
          <h1 className={styles.title}>{es.casual.title}</h1>
          <p className={styles.subtitle}>{es.casual.subtitleDesktop}</p>
          {list}
        </main>
        <aside aria-label={es.play.modes.casual} className={styles.panel}>
          <ModeTabs active="casual" />
          <div className={styles.panelBody}>{forms}</div>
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
      <ModeTabs active="casual" />
      <main className={styles.content}>
        <h1 className={styles.title}>{es.casual.title}</h1>
        <p className={styles.subtitle}>{es.casual.subtitleMobile}</p>
        {forms}
        <section className={styles.mobileSection}>{list}</section>
      </main>
      <div className={styles.dock}>
        <MobileNav />
      </div>
    </div>
  );
}

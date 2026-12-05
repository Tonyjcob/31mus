// Ruta `/jugar/bots`: selector Contra bots (Penpot, `Contra bots — Escritorio (1440)` y `— Móvil
// (390)`). Se elige un hueco (compañero o rival) y se toca un personaje; lo que queda «al azar» lo
// sortea el servidor (D22). Los personajes llegan de `GET /personas` (ADR-0006 §4).
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { MobileNav } from '../../app/MobileNav';
import { tablePath } from '../../app/paths';
import { useGameSession } from '../../app/session-context';
import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import styles from './BotPickerPage.module.css';
import { ModeTabs } from './ModeTabs';
import { PersonaList } from './PersonaList';
import { INITIAL_PICKER, chooseSlot, pick, toBotChoice } from './picker-model';
import { SeatSlots } from './SeatSlots';

export const PERSONAS_QUERY_KEY = ['personas'] as const;

type StartState = 'idle' | 'starting' | 'failed';

export function BotPickerPage() {
  const session = useGameSession();
  const navigate = useNavigate();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const personas = useQuery({
    queryKey: PERSONAS_QUERY_KEY,
    queryFn: () => session.loadPersonas(),
  });
  const [state, setState] = useState(INITIAL_PICKER);
  const [start, setStart] = useState<StartState>('idle');

  const catalog = personas.data ?? [];
  const begin = async () => {
    setStart('starting');
    try {
      const roomId = await session.startSolo(toBotChoice(state));
      await navigate(tablePath(roomId));
    } catch {
      setStart('failed');
    }
  };

  const slots = (
    <SeatSlots
      state={state}
      personas={catalog}
      compact={!desktop}
      onChoose={(slot) => {
        setState((current) => chooseSlot(current, slot));
      }}
    />
  );

  let list: ReactNode;
  if (personas.isSuccess) {
    list = (
      <PersonaList
        state={state}
        personas={catalog}
        onPick={(value) => {
          setState((current) => pick(current, value));
        }}
      />
    );
  } else if (personas.isError) {
    list = (
      <div role="alert" className={styles.problem}>
        <p>{es.play.loadFailed}</p>
        <Button
          variant="secondary"
          onClick={() => {
            void personas.refetch();
          }}
        >
          {es.play.retry}
        </Button>
      </div>
    );
  } else {
    list = (
      <p role="status" className={styles.loading}>
        {es.play.loading}
      </p>
    );
  }

  const startButton = (
    <>
      <Button
        size="L"
        wide
        disabled={!personas.isSuccess || start === 'starting'}
        onClick={() => {
          void begin();
        }}
      >
        {es.play.start}
      </Button>
      <p role="status" className={styles.status}>
        {start === 'starting' ? es.play.starting : start === 'failed' ? es.play.failed : ''}
      </p>
    </>
  );

  const heading = (
    <>
      <h1 className={styles.title}>{es.play.title}</h1>
      <p className={styles.subtitle}>{es.play.subtitle}</p>
    </>
  );

  if (desktop) {
    return (
      <div className={styles.desktop}>
        <main className={styles.main}>
          {heading}
          {list}
        </main>
        <aside aria-label={es.play.modes.bots} className={styles.panel}>
          <ModeTabs active="bots" />
          <div className={styles.panelBody}>
            {slots}
            <p className={styles.note}>{es.play.noteDesktop}</p>
            <div className={styles.footer}>{startButton}</div>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className={styles.mobile}>
      <header className={styles.topBar}>
        <p className={styles.brand}>{es.brand}</p>
      </header>
      <ModeTabs active="bots" />
      <main className={styles.content}>
        {heading}
        {slots}
        <p className={styles.note}>{es.play.noteMobile}</p>
        {list}
      </main>
      <div className={styles.dock}>
        <div className={styles.mobileFooter}>{startButton}</div>
        <MobileNav />
      </div>
    </div>
  );
}

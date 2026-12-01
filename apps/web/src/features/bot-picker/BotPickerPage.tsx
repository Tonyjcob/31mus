// Ruta `/jugar/bots`. PROVISIONAL hasta la tarea del selector (ADR-0006, tarea 6): de momento
// solo crea una mesa `solo` con los personajes sorteados por el servidor.
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { tablePath } from '../../app/paths';
import { useGameSession } from '../../app/session-context';
import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import styles from './BotPickerPage.module.css';

export function BotPickerPage() {
  const session = useGameSession();
  const navigate = useNavigate();
  const [state, setState] = useState<'idle' | 'starting' | 'failed'>('idle');

  const start = async () => {
    setState('starting');
    try {
      const roomId = await session.startSolo();
      await navigate(tablePath(roomId));
    } catch {
      setState('failed');
    }
  };

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{es.play.title}</h1>
      <Button
        size="L"
        icon="jugar"
        disabled={state === 'starting'}
        onClick={() => {
          void start();
        }}
      >
        {es.play.start}
      </Button>
      <p role="status" className={styles.status}>
        {state === 'starting' ? es.play.starting : state === 'failed' ? es.play.failed : ''}
      </p>
    </main>
  );
}

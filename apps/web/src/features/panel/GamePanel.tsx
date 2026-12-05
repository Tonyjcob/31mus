// Panel de partida de escritorio (Penpot: `Panel de partida`, 380 px). Pestañas arriba; el marcador
// y el pie (Sonido, Abandonar y reacciones) se quedan en todas las pestañas (aprobado en la tarea 0).
import { useEffect, useId, useRef, useState } from 'react';

import { useSoundOn } from '../../app/sound-pref';
import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { Button } from '../../ui/Button';
import { Scoreboard } from '../../ui/Scoreboard';
import { ReactionButton, ReactionPicker } from '../reactions/Reactions';
import { useRecount } from '../recount/RecountContext';
import { gamesAt, scoreAt } from '../recount/recount-sequence';
import { bySide } from '../table/seating';
import type { TableView } from '../table/use-table-view';
import { ChatTab } from './ChatTab';
import styles from './GamePanel.module.css';
import { History, LancesList, Recount } from './MatchSections';
import { PanelTabs, tabId, tabPanelId, type PanelTab } from './PanelTabs';
import { SpectatorsTab } from './SpectatorsTab';
import { useLeave } from './use-leave';

/** Abre y cierra el chat en el store, para contar los no leídos (ADR-0006 §2). */
export function useChatOpen(open: boolean): void {
  const dispatch = useTable((s) => s.dispatch);
  useEffect(() => {
    dispatch({ type: 'ui:chatOpen', payload: { open } });
    return () => {
      dispatch({ type: 'ui:chatOpen', payload: { open: false } });
    };
  }, [open, dispatch]);
}

export function PanelScoreboard({
  table,
  compact = false,
}: {
  readonly table: TableView;
  readonly compact?: boolean;
}) {
  const { view, room, anchor } = table;
  // Durante el recuento paso a paso (D28), el marcador sube con cada paso.
  const { steps, stage } = useRecount();
  return (
    <Scoreboard
      scores={bySide(scoreAt(view.scores, steps, stage), anchor)}
      gamesWon={bySide(gamesAt(view.gamesWon, steps, stage), anchor)}
      gameNumber={view.gameNumber}
      mode={es.table.modes[room?.mode ?? 'solo']}
      compact={compact}
    />
  );
}

export function SoundButton() {
  const [on, setOn] = useSoundOn();
  return (
    <Button
      variant="secondary"
      size="M"
      icon="sonido"
      aria-pressed={on}
      onClick={() => {
        setOn(!on);
      }}
    >
      <span className={styles.label}>{on ? es.panel.sound : es.panel.soundOff}</span>
    </Button>
  );
}

export function LeaveButton({ spectator }: { readonly spectator: boolean }) {
  const leave = useLeave();
  return (
    <Button variant="secondary" size="M" icon="abandonar" onClick={leave}>
      <span className={styles.label}>{spectator ? es.panel.stopWatching : es.panel.leave}</span>
    </Button>
  );
}

export function GamePanel({ table }: { readonly table: TableView }) {
  const prefix = useId();
  const pickerId = useId();
  const [tab, setTab] = useState<PanelTab>('match');
  const [picking, setPicking] = useState(false);
  const reactionButton = useRef<HTMLButtonElement>(null);
  const unread = useTable((s) => s.unread);
  useChatOpen(tab === 'chat');
  const { view, room, you } = table;
  const handOver = view.phase.kind === 'handOver';

  return (
    <aside aria-label={es.table.panel} className={styles.panel}>
      <PanelTabs
        idPrefix={prefix}
        selected={tab}
        unread={unread}
        spectators={room?.spectators ?? 0}
        layout="desktop"
        onSelect={setTab}
      />
      <div
        role="tabpanel"
        id={tabPanelId(prefix, tab)}
        aria-labelledby={tabId(prefix, tab)}
        className={styles.content}
      >
        {tab === 'match' && handOver && <Recount {...table} />}
        <PanelScoreboard table={table} />
        {tab === 'match' && !handOver && <LancesList {...table} />}
        {tab === 'match' && <History {...table} />}
        {tab === 'chat' && <ChatTab anchor={table.anchor} />}
        {tab === 'spectators' && <SpectatorsTab watchers={room?.watchers ?? []} />}
      </div>
      <footer className={styles.footer}>
        {picking && (
          <ReactionPicker
            id={pickerId}
            onClose={() => {
              reactionButton.current?.focus();
              setPicking(false);
            }}
          />
        )}
        <div className={styles.buttons}>
          <SoundButton />
          <LeaveButton spectator={you?.role === 'spectator'} />
          <ReactionButton
            ref={reactionButton}
            open={picking}
            controls={pickerId}
            onToggle={() => {
              setPicking(!picking);
            }}
          />
        </div>
      </footer>
    </aside>
  );
}

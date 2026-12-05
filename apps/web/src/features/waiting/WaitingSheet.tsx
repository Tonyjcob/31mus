// Móvil: la hoja inferior de la sala de espera (Sala · Chat · Espectadores) y el menú de la
// cabecera (Sonido y Salir de la sala). Reutilizan la hoja y las pestañas de la mesa.
import type { PublicSpectator } from '@31mus/shared';
import { useId, useRef, useState } from 'react';

import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/icons';
import { ChatTab } from '../panel/ChatTab';
import { SoundButton, useChatOpen } from '../panel/GamePanel';
import { Sheet } from '../panel/MobilePanel';
import sheetStyles from '../panel/MobilePanel.module.css';
import { PanelTabs, tabId, tabPanelId, type PanelTab } from '../panel/PanelTabs';
import { SpectatorsTab } from '../panel/SpectatorsTab';
import { useLeave } from '../panel/use-leave';
import { RoomFacts } from './RoomDetails';
import type { WaitingModel } from './waiting-model';

const NO_WATCHERS: readonly PublicSpectator[] = [];
import styles from './WaitingRoom.module.css';

function LeaveRoom() {
  const leave = useLeave();
  return (
    <Button variant="secondary" size="M" icon="abandonar" onClick={leave}>
      {es.waiting.leave}
    </Button>
  );
}

export function WaitingMenu() {
  const menuId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div
      className={styles.menuWrap}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={es.waiting.menu}
        aria-expanded={open}
        aria-controls={menuId}
        className={styles.menuButton}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Icon name="menu" size={24} />
      </button>
      {open && (
        <div id={menuId} role="group" aria-label={es.panel.menu} className={styles.menu}>
          <SoundButton />
          <LeaveRoom />
        </div>
      )}
    </div>
  );
}

function OpenSheet({
  model,
  initial,
  onClose,
}: {
  readonly model: WaitingModel;
  readonly initial: PanelTab;
  readonly onClose: () => void;
}) {
  const prefix = useId();
  const [tab, setTab] = useState(initial);
  const unread = useTable((s) => s.unread);
  const spectators = useTable((s) => s.room?.spectators ?? 0);
  const watchers = useTable((s) => s.room?.watchers ?? NO_WATCHERS);
  useChatOpen(tab === 'chat');
  return (
    <Sheet label={es.waiting.title} onClose={onClose}>
      <PanelTabs
        idPrefix={prefix}
        selected={tab}
        unread={unread}
        spectators={spectators}
        layout="mobile"
        matchLabel={es.waiting.room}
        onSelect={setTab}
      />
      <div
        role="tabpanel"
        id={tabPanelId(prefix, tab)}
        aria-labelledby={tabId(prefix, tab)}
        className={sheetStyles.content}
      >
        {tab === 'match' && (
          <>
            <RoomFacts model={model} />
            <LeaveRoom />
          </>
        )}
        {tab === 'chat' && <ChatTab anchor={model.seats.bottom.seat} />}
        {tab === 'spectators' && <SpectatorsTab watchers={watchers} />}
      </div>
    </Sheet>
  );
}

export function WaitingSheet({ model }: { readonly model: WaitingModel }) {
  const [open, setOpen] = useState<PanelTab | null>(null);
  const unread = useTable((s) => s.unread);
  const spectators = useTable((s) => s.room?.spectators ?? 0);
  return (
    <>
      <div className={sheetStyles.bar}>
        <span className={sheetStyles.grip} aria-hidden="true" />
        <PanelTabs
          idPrefix="sala-cerrada"
          selected="match"
          unread={unread}
          spectators={spectators}
          layout="mobile"
          matchLabel={es.waiting.room}
          openers
          onSelect={setOpen}
        />
      </div>
      {open !== null && (
        <OpenSheet
          model={model}
          initial={open}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

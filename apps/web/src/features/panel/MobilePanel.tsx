// Panel en móvil (Penpot: hoja inferior cerrada y `Mesa — Móvil, hoja abierta`). Cerrada es una
// barra con las tres pestañas; al tocar una se abre la hoja en esa pestaña, modal, con velo.
import { useId, useRef, useState } from 'react';

import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { useDialog } from '../../ui/use-dialog';
import type { TableView } from '../table/use-table-view';
import { ChatTab } from './ChatTab';
import { PanelScoreboard, useChatOpen } from './GamePanel';
import { History, LancesList, Recount } from './MatchSections';
import styles from './MobilePanel.module.css';
import { PanelTabs, tabId, tabPanelId, type PanelTab } from './PanelTabs';
import { SpectatorsTab } from './SpectatorsTab';

/** Hoja inferior modal: asa para cerrar, Esc y foco atrapado (ADR-0006 §9). */
export function Sheet({
  label,
  onClose,
  children,
}: {
  readonly label: string;
  readonly onClose: () => void;
  readonly children: React.ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  useDialog(sheet, onClose);
  return (
    <div className={styles.veil} onClick={onClose}>
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={styles.sheet}
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <button
          type="button"
          aria-label={es.panel.close}
          className={styles.handle}
          onClick={onClose}
        >
          <span aria-hidden="true" />
        </button>
        {children}
      </div>
    </div>
  );
}

function OpenPanel({
  table,
  initial,
  onClose,
}: {
  readonly table: TableView;
  readonly initial: PanelTab;
  readonly onClose: () => void;
}) {
  const prefix = useId();
  const [tab, setTab] = useState(initial);
  const unread = useTable((s) => s.unread);
  useChatOpen(tab === 'chat');
  const spectators = table.room?.spectators ?? 0;
  const handOver = table.view.phase.kind === 'handOver';
  return (
    <Sheet label={es.table.panel} onClose={onClose}>
      <PanelTabs
        idPrefix={prefix}
        selected={tab}
        unread={unread}
        spectators={spectators}
        layout="mobile"
        onSelect={setTab}
      />
      <div
        role="tabpanel"
        id={tabPanelId(prefix, tab)}
        aria-labelledby={tabId(prefix, tab)}
        className={styles.content}
      >
        {tab === 'match' && (
          <>
            <PanelScoreboard table={table} />
            {handOver ? <Recount {...table} /> : <LancesList {...table} />}
            <History {...table} />
          </>
        )}
        {tab === 'chat' && <ChatTab anchor={table.anchor} />}
        {tab === 'spectators' && <SpectatorsTab watchers={table.room?.watchers ?? []} />}
      </div>
    </Sheet>
  );
}

export function MobilePanel({ table }: { readonly table: TableView }) {
  const [open, setOpen] = useState<PanelTab | null>(null);
  const unread = useTable((s) => s.unread);
  return (
    <>
      <div className={styles.bar}>
        <span className={styles.grip} aria-hidden="true" />
        <PanelTabs
          idPrefix="cerrado"
          selected="match"
          unread={unread}
          spectators={table.room?.spectators ?? 0}
          layout="mobile"
          openers
          onSelect={setOpen}
        />
      </div>
      {open !== null && (
        <OpenPanel
          table={table}
          initial={open}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

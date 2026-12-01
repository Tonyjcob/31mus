// Barra de arriba de la mesa móvil (Penpot): marcador compacto, botón de reacciones y menú.
// El menú lleva Sonido y Abandonar, que en escritorio van en el pie del panel.
import { useId, useState } from 'react';

import { es } from '../../i18n/es';
import { Icon } from '../../ui/icons';
import { LeaveButton, PanelScoreboard, SoundButton } from '../panel/GamePanel';
import { ReactionButton, ReactionPicker } from '../reactions/Reactions';
import styles from './MobileTopBar.module.css';
import type { TableView } from './use-table-view';

export function MobileTopBar({ table }: { readonly table: TableView }) {
  const pickerId = useId();
  const menuId = useId();
  const [open, setOpen] = useState<'reactions' | 'menu' | null>(null);
  const toggle = (what: 'reactions' | 'menu') => {
    setOpen(open === what ? null : what);
  };
  const close = () => {
    setOpen(null);
  };
  return (
    <header className={styles.bar}>
      <PanelScoreboard table={table} compact />
      <div className={styles.buttons}>
        <ReactionButton
          open={open === 'reactions'}
          controls={pickerId}
          onToggle={() => {
            toggle('reactions');
          }}
        />
        <button
          type="button"
          aria-label={es.panel.menu}
          aria-expanded={open === 'menu'}
          aria-controls={menuId}
          className={styles.menuButton}
          onClick={() => {
            toggle('menu');
          }}
        >
          <Icon name="menu" size={24} />
        </button>
      </div>
      {open === 'reactions' && (
        <div className={styles.popover}>
          <ReactionPicker id={pickerId} onClose={close} />
        </div>
      )}
      {open === 'menu' && (
        <div
          id={menuId}
          role="group"
          aria-label={es.panel.menu}
          className={styles.menu}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
          }}
        >
          <SoundButton />
          <LeaveButton spectator={table.you?.role === 'spectator'} />
        </div>
      )}
    </header>
  );
}

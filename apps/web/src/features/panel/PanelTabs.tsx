// Pestañas Partida · Chat · Espectadores (Penpot: `Pestañas` del panel). Patrón de pestañas de
// WAI-ARIA: las flechas, Inicio y Fin cambian de pestaña y solo la elegida entra en el orden de Tab.
import { useRef, type KeyboardEvent } from 'react';

import { es } from '../../i18n/es';
import { cx } from '../../ui/cx';
import styles from './PanelTabs.module.css';

export const PANEL_TABS = ['match', 'chat', 'spectators'] as const;
export type PanelTab = (typeof PANEL_TABS)[number];

export const tabId = (prefix: string, tab: PanelTab) => `${prefix}-tab-${tab}`;
export const tabPanelId = (prefix: string, tab: PanelTab) => `${prefix}-panel-${tab}`;

export interface PanelTabsProps {
  readonly idPrefix: string;
  readonly selected: PanelTab;
  readonly unread: number;
  readonly spectators: number;
  readonly layout: 'desktop' | 'mobile';
  /** Barra de la hoja cerrada: botones que abren la hoja en esa pestaña, sin semántica de pestañas. */
  readonly openers?: boolean;
  /** Nombre de la primera pestaña: «Partida» en la mesa, «Sala» en la sala de espera. */
  readonly matchLabel?: string;
  readonly onSelect: (tab: PanelTab) => void;
}

const KEY_STEP: Partial<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

export function PanelTabs({
  idPrefix,
  selected,
  unread,
  spectators,
  layout,
  openers = false,
  matchLabel = es.panel.match,
  onSelect,
}: PanelTabsProps) {
  const refs = useRef(new Map<PanelTab, HTMLButtonElement>());

  const go = (tab: PanelTab) => {
    onSelect(tab);
    refs.current.get(tab)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const index = PANEL_TABS.indexOf(selected);
    const step = KEY_STEP[event.key];
    let next: PanelTab | undefined;
    if (step !== undefined) {
      next = PANEL_TABS[(index + step + PANEL_TABS.length) % PANEL_TABS.length];
    } else if (event.key === 'Home') {
      next = PANEL_TABS[0];
    } else if (event.key === 'End') {
      next = PANEL_TABS.at(-1);
    }
    if (next === undefined) return;
    event.preventDefault();
    go(next);
  };

  const labels: Record<PanelTab, { text: string; count: number; name: string }> = {
    match: { text: matchLabel, count: 0, name: matchLabel },
    chat: { text: es.panel.chat, count: unread, name: es.panel.chatTab(unread) },
    spectators: {
      text: es.panel.spectators,
      count: spectators,
      name: es.panel.spectatorsTab(spectators),
    },
  };

  return (
    <div
      role={openers ? 'group' : 'tablist'}
      aria-label={es.panel.tabs}
      className={cx(styles.tabs, styles[layout])}
      onKeyDown={openers ? undefined : onKeyDown}
    >
      {PANEL_TABS.map((tab) => {
        const { text, count, name } = labels[tab];
        const active = tab === selected;
        return (
          <button
            key={tab}
            ref={(node) => {
              if (node === null) refs.current.delete(tab);
              else refs.current.set(tab, node);
            }}
            type="button"
            {...(openers
              ? { 'aria-haspopup': 'dialog' as const }
              : {
                  role: 'tab',
                  id: tabId(idPrefix, tab),
                  'aria-selected': active,
                  'aria-controls': tabPanelId(idPrefix, tab),
                  tabIndex: active ? 0 : -1,
                })}
            aria-label={name}
            className={cx(styles.tab, active && styles.active)}
            onClick={() => {
              onSelect(tab);
            }}
          >
            {text}
            {count > 0 && (
              <span className={cx(styles.count, tab === 'chat' && styles.unread)}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Modo espectador (H5): la barra «Estás mirando», quién mira y la partida en pausa (D20).
import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { es } from '../../i18n/es';
import { INITIAL_TABLE_STATE } from '../../store/table-state';
import { useTable } from '../../store/table-store';
import { roomState } from '../../testing/fixtures';
import { desktop } from '../../testing/mount-app';
import { openTable } from '../../testing/open-table';

/** Hora del servidor de `viewMessage` (fixtures). */
const SERVER_NOW = 100_000;
const WATCHERS = [
  { nickname: 'Pepe', kind: 'guest' },
  { nickname: 'Rosa', kind: 'user' },
] as const;

/** Lo que recibe un espectador antes del fin de mano: ninguna carta (D17). */
const SPECTATOR = { spectator: true, view: { viewer: 'spectator', ownCards: null } };

/** Mesa de la que se han ido todos: la mano 0 está desconectada y se cierra en 9:41. */
function pausedState() {
  const state = roomState('paused');
  return {
    ...state,
    seats: [{ ...state.seats[0], connected: false }, ...state.seats.slice(1)],
    spectators: 2,
    watchers: WATCHERS,
    closesAt: SERVER_NOW + 581_000,
  };
}

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('quien mira', () => {
  it('ve la barra «Estás mirando»; quien juega, no', async () => {
    desktop();
    await openTable(SPECTATOR);
    expect(screen.getByText(es.spectators.watching)).toBeTruthy();
    cleanup();
    useTable.setState(INITIAL_TABLE_STATE);
    await openTable();
    expect(screen.queryByText(es.spectators.watching)).toBeNull();
  });

  it('la pestaña Espectadores dice quiénes miran y si son invitados', async () => {
    desktop();
    const { room } = await openTable(SPECTATOR);
    act(() => {
      room.state({ ...roomState(), spectators: 2, watchers: WATCHERS });
    });
    await userEvent.click(screen.getByRole('tab', { name: es.panel.spectatorsTab(2) }));
    expect(screen.getByText(es.spectators.count(2, 5))).toBeTruthy();
    const list = screen.getByRole('list', { name: es.spectators.list });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    const pepe = within(list).getByText('Pepe').closest('li');
    expect(pepe?.textContent).toContain(es.spectators.guest);
    const rosa = within(list).getByText('Rosa').closest('li');
    expect(rosa?.textContent).not.toContain(es.spectators.guest);
  });
});

describe('partida en pausa (D20)', () => {
  it('en el centro del tapete: sin nadie conectado y cuándo se cierra', async () => {
    desktop();
    const { room } = await openTable(SPECTATOR);
    act(() => {
      room.state(pausedState());
    });
    const felt = screen.getByRole('region', { name: es.table.felt });
    expect(within(felt).getByText(es.pause.title)).toBeTruthy();
    expect(within(felt).getByText(es.pause.detail)).toBeTruthy();
    const timer = within(felt).getByRole('timer', { name: es.pause.closesInLabel(10) });
    expect(timer.textContent).toMatch(/^9:4[01]$/);
  });

  it('las placas de los que se fueron dicen «Desconectado», sin bot que juegue', async () => {
    desktop();
    const { room } = await openTable(SPECTATOR);
    act(() => {
      room.state(pausedState());
    });
    const plate = screen.getByRole('group', { name: 'Invitado 0042' });
    expect(within(plate).getByText(es.plate.disconnected)).toBeTruthy();
    expect(within(plate).queryByText(es.tags.bot)).toBeNull();
    // El aviso «se ha desconectado · juega un bot» no sale: en pausa no juega nadie.
    expect(screen.queryByText(es.plate.botSubtitle)).toBeNull();
  });

  it('en móvil va en el centro del tapete', async () => {
    const { room } = await openTable(SPECTATOR);
    act(() => {
      room.state(pausedState());
    });
    const felt = screen.getByRole('region', { name: es.table.felt });
    expect(within(felt).getByText(es.pause.title)).toBeTruthy();
    expect(screen.getByText(es.spectators.watching)).toBeTruthy();
  });
});

import { CLIENT_MESSAGES, SERVER_MESSAGES } from '@31mus/shared';
import { act, cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { es } from './i18n/es';
import { INITIAL_TABLE_STATE } from './store/table-state';
import { useTable } from './store/table-store';
import { roomState, viewMessage } from './testing/fixtures';
import { desktop, mount } from './testing/mount-app';

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('rutas', () => {
  it('la portada lleva a Jugar contra bots', () => {
    const { router } = mount('/');
    expect(router.state.location.pathname).toBe('/jugar/bots');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(es.play.title);
  });

  it('una ruta desconocida también', () => {
    const { router } = mount('/no-existe');
    expect(router.state.location.pathname).toBe('/jugar/bots');
  });

  it('una mesa que no se puede recuperar vuelve a Jugar', async () => {
    const { router } = mount('/mesa/sala-1', { joinError: 'no existe' });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/jugar/bots');
    });
  });
});

describe('navegación de escritorio', () => {
  it('solo Jugar funciona; el resto avisa de que llega pronto', () => {
    desktop();
    mount('/jugar/bots');
    const nav = screen.getByRole('navigation', { name: es.nav.title });
    const play = screen.getByRole('link', { name: es.nav.play });
    expect(nav.contains(play)).toBe(true);
    expect(play.getAttribute('aria-current')).toBe('page');
    const soon = screen.getByRole('link', { name: `${es.nav.games}. ${es.nav.soon}` });
    expect(soon.getAttribute('aria-disabled')).toBe('true');
  });

  it('en la mesa de móvil no hay navegación', async () => {
    mount('/mesa/sala-1');
    await waitFor(() => {
      expect(screen.queryByRole('navigation', { name: es.nav.title })).toBeNull();
    });
  });
});

describe('jugar una mesa', () => {
  it('crea la mesa, la pinta con lo que manda el servidor y envía la jugada', async () => {
    desktop();
    const { room, router } = mount('/jugar/bots');
    await screen.findByRole('button', { name: 'El Abuelo' });
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    act(() => {
      room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
      room.state(roomState());
      room.message(SERVER_MESSAGES.view, viewMessage({ view: { mano: 0 } }));
    });
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Mesa: Contra bots' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: es.table.mus })).toBeTruthy();
    expect(screen.getByRole('group', { name: es.table.yourHand })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Marcador' })).toBeTruthy();
    expect(screen.getByText(es.table.situation.mano)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: es.table.actions.mus }));
    expect(room.sent.at(-1)).toMatchObject({
      type: CLIENT_MESSAGES.action,
      payload: { action: { type: 'mus' } },
    });
  });

  it('si el servidor cierra la sala, vuelve a Jugar', async () => {
    const { room, router } = mount('/jugar/bots');
    await screen.findByRole('button', { name: 'El Abuelo' });
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    act(() => {
      room.serverLeave(4000);
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/jugar/bots');
    });
  });
});

import { CLIENT_MESSAGES, SERVER_MESSAGES } from '@31mus/shared';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App, createQueryClient } from './App';
import { GameSession } from './app/game-session';
import { routes } from './app/routes';
import { es } from './i18n/es';
import { memoryStore } from './net/storage';
import { INITIAL_TABLE_STATE } from './store/table-state';
import { useTable } from './store/table-store';
import { FakeRoom, fakeMatchmaker } from './testing/fake-room';
import { roomState, viewMessage } from './testing/fixtures';

/** `matchMedia` que cumple todas las consultas: escritorio ancho. */
function desktop() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

function mount(path: string, options: { joinError?: string } = {}) {
  const room = new FakeRoom();
  const session = new GameSession({
    matchmaker: fakeMatchmaker(room, options),
    session: memoryStore(),
    identity: () => ({ userId: 'u-42', nickname: 'Invitado 0042' }),
    dispatch: (event, receivedAt) => {
      useTable.getState().dispatch(event, receivedAt);
    },
    warn: () => undefined,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App session={session} router={router} queryClient={createQueryClient()} />);
  return { room, router };
}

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

  it('en móvil no hay barra lateral', () => {
    mount('/jugar/bots');
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});

describe('jugar una mesa', () => {
  it('crea la mesa, la pinta con lo que manda el servidor y envía la jugada', async () => {
    desktop();
    const { room, router } = mount('/jugar/bots');
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    act(() => {
      room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
      room.state(roomState());
      room.message(SERVER_MESSAGES.view, viewMessage({ view: { mano: 0 } }));
    });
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

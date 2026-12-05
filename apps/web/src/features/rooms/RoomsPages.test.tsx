import { MAX_SPECTATORS } from '@31mus/shared';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { es } from '../../i18n/es';
import { INITIAL_TABLE_STATE } from '../../store/table-state';
import { useTable } from '../../store/table-store';
import { desktop, mount } from '../../testing/mount-app';
import { fakeRoomsApi } from '../../testing/fake-rooms';
import { listedRoom, playingRoom } from '../../testing/rooms';

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
  desktop();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sitIn = (nickname: string) =>
  screen.findByRole('button', { name: es.list.sitIn(es.list.roomOf(nickname)) });

describe('Jugar → Casual', () => {
  it('lista las salas que buscan gente y sentarse lleva a la sala', async () => {
    const rooms = fakeRoomsApi([listedRoom({ roomId: 'sala-1' }), playingRoom()]);
    const { router, matchmaker } = mount('/jugar/casual', { rooms });
    await userEvent.click(await sitIn('Maite'));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    expect(matchmaker.calls).toContainEqual({
      kind: 'joinById',
      arg: expect.objectContaining({ roomId: 'sala-1', role: 'player' }) as unknown,
    });
    // La partida en juego no sale en Casual.
    expect(screen.queryByRole('button', { name: /^Mirar/ })).toBeNull();
  });

  it('sentarse en una sala privada pide su código', async () => {
    const rooms = fakeRoomsApi([listedRoom({ visibility: 'private' })]);
    const { router, matchmaker } = mount('/jugar/casual', { rooms });
    await userEvent.click(await sitIn('Maite'));
    const code = screen.getByLabelText(es.join.title);
    expect(document.activeElement).toBe(code);
    expect(screen.getByText(es.join.needCode)).toBeTruthy();
    expect(matchmaker.calls).toEqual([]);
    expect(router.state.location.pathname).toBe('/jugar/casual');
  });

  it('sin salas lo dice y anima a crear una', async () => {
    mount('/jugar/casual');
    expect(await screen.findByText(es.casual.noneLooking)).toBeTruthy();
  });

  it('crea una sala privada de cuatro personas y lleva a la sala', async () => {
    const { router, matchmaker } = mount('/jugar/casual');
    await userEvent.click(screen.getByRole('radio', { name: es.create.private }));
    expect(screen.getByText(es.create.privateNote)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: es.create.submit }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    expect(matchmaker.calls[0]).toEqual({
      kind: 'create',
      arg: expect.objectContaining({ mode: '2v2', visibility: 'private' }) as unknown,
    });
  });
});

describe('unirse con código', () => {
  const codes = { K7M4QX: { roomId: 'sala-7', status: 'playing' as const } };

  it('avisa si faltan letras y no pregunta al servidor', async () => {
    const rooms = fakeRoomsApi([], codes);
    mount('/jugar/casual', { rooms });
    await userEvent.type(screen.getByLabelText(es.join.title), 'k7m');
    await userEvent.click(screen.getByRole('button', { name: es.join.submit }));
    expect(screen.getByText(es.join.incomplete)).toBeTruthy();
    expect(rooms.lookups).toEqual([]);
  });

  it('un código que no es de ninguna sala lo dice', async () => {
    mount('/jugar/casual', { rooms: fakeRoomsApi([], codes) });
    await userEvent.type(screen.getByLabelText(es.join.title), 'AAAAAA');
    await userEvent.click(screen.getByRole('button', { name: es.join.submit }));
    expect(await screen.findByText(es.join.errors.WRONG_CODE)).toBeTruthy();
  });

  it('limpia lo escrito y entra a mirar si la partida ya ha empezado', async () => {
    const rooms = fakeRoomsApi([], codes);
    const { router, matchmaker } = mount('/jugar/casual', { rooms });
    const field = screen.getByLabelText(es.join.title);
    await userEvent.type(field, 'k7-m4 qx');
    expect((field as HTMLInputElement).value).toBe('K7M4QX');
    await userEvent.click(screen.getByRole('button', { name: es.join.submit }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    expect(matchmaker.calls).toContainEqual({
      kind: 'joinById',
      arg: expect.objectContaining({
        roomId: 'sala-7',
        role: 'spectator',
        code: 'K7M4QX',
      }) as unknown,
    });
  });
});

describe('Partidas en curso', () => {
  const rooms = () =>
    fakeRoomsApi([
      listedRoom(),
      playingRoom(),
      playingRoom({ roomId: 'sala-8', spectators: MAX_SPECTATORS }),
    ]);

  it('filtra por estado', async () => {
    mount('/partidas', { rooms: rooms() });
    const filters = screen.getByRole('group', { name: es.games.filters });
    expect(await sitIn('Maite')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Mirar/ })).toHaveLength(2);

    await userEvent.click(within(filters).getByRole('button', { name: /En juego/ }));
    expect(
      within(filters)
        .getByRole('button', { name: /En juego/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen.queryByRole('button', { name: es.list.sitIn(es.list.roomOf('Maite')) }),
    ).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Mirar/ })).toHaveLength(2);

    await userEvent.click(within(filters).getByRole('button', { name: /Buscan gente/ }));
    expect(screen.queryByRole('button', { name: /^Mirar/ })).toBeNull();
  });

  it('mirar entra como espectador; si ya hay cinco mirando, no se puede', async () => {
    const { router, matchmaker } = mount('/partidas', { rooms: rooms() });
    const [open, full] = await screen.findAllByRole('button', {
      name: es.list.watchMatch(es.list.pair('Maite', 'Iñaki'), es.list.pair('Ane', 'Jon')),
    });
    expect((full as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(open as HTMLButtonElement);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    expect(matchmaker.calls).toContainEqual({
      kind: 'joinById',
      arg: expect.objectContaining({ roomId: 'sala-9', role: 'spectator' }) as unknown,
    });
  });
});

describe('Inicio', () => {
  it('enseña como mucho tres partidas en juego y lleva a verlas todas', async () => {
    const live = ['a', 'b', 'c', 'd'].map((id) => playingRoom({ roomId: `sala-${id}` }));
    const { router } = mount('/', { rooms: fakeRoomsApi(live) });
    expect(await screen.findAllByRole('button', { name: /^Mirar/ })).toHaveLength(3);
    await userEvent.click(screen.getByRole('link', { name: es.home.seeAll }));
    expect(router.state.location.pathname).toBe('/partidas');
  });

  it('sin partidas lo dice; «Crear sala» y «Contra bots» llevan a Jugar', async () => {
    const { router } = mount('/');
    expect(await screen.findByText(es.home.noLive)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: es.home.createRoom }));
    expect(router.state.location.pathname).toBe('/jugar/casual');
    await router.navigate('/');
    await userEvent.click(await screen.findByRole('button', { name: es.home.bots }));
    expect(router.state.location.pathname).toBe('/jugar/bots');
  });

  it('se puede entrar con un código', async () => {
    const codes = { K7M4QX: { roomId: 'sala-7', status: 'lobby' as const } };
    const { matchmaker } = mount('/', { rooms: fakeRoomsApi([], codes) });
    // El código y la clasificatoria van en la columna lateral, con nombre propio.
    const aside = screen.getByRole('complementary', { name: es.home.more });
    await userEvent.type(within(aside).getByLabelText(es.home.codeTitle), 'K7M4QX');
    await userEvent.click(screen.getByRole('button', { name: es.join.submit }));
    await waitFor(() => {
      expect(matchmaker.calls).toContainEqual({
        kind: 'joinById',
        arg: expect.objectContaining({ roomId: 'sala-7', role: 'player' }) as unknown,
      });
    });
  });
});

describe('en móvil', () => {
  it('«Tengo un código» de Partidas lleva a Casual con el foco en el código', async () => {
    vi.unstubAllGlobals();
    const { router } = mount('/partidas');
    const actions = screen.getByRole('region', { name: es.games.actions });
    await userEvent.click(within(actions).getByRole('button', { name: es.games.haveCode }));
    expect(router.state.location.pathname).toBe('/jugar/casual');
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText(es.join.title));
    });
  });
});

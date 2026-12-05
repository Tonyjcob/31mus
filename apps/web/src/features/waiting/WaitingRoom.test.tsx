import { CLIENT_MESSAGES, SERVER_MESSAGES, type PublicSeat } from '@31mus/shared';
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { es } from '../../i18n/es';
import { INITIAL_TABLE_STATE } from '../../store/table-state';
import { useTable } from '../../store/table-store';
import { roomState, viewMessage } from '../../testing/fixtures';
import { desktop, mount } from '../../testing/mount-app';

const EMPTY: PublicSeat = { kind: 'empty', nickname: '', personaId: '', connected: false };
const human = (nickname: string): PublicSeat => ({
  kind: 'human',
  nickname,
  personaId: '',
  connected: true,
});

/** Sala privada de cuatro con Iñaki (tú) en el 0 y Maite en el 3. */
function lobby(overrides: Record<string, unknown> = {}) {
  return {
    mode: '2v2',
    visibility: 'private',
    status: 'lobby',
    seats: [human('Iñaki'), EMPTY, EMPTY, human('Maite')],
    spectators: 0,
    watchers: [],
    closesAt: 0,
    ...overrides,
  };
}

async function openWaiting(
  state = lobby(),
  you: unknown = { role: 'player', seat: 0, code: 'K7M4QX' },
) {
  const mounted = mount('/mesa/sala-1');
  await waitFor(() => {
    expect(mounted.matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
  });
  act(() => {
    mounted.room.message(SERVER_MESSAGES.you, you);
    mounted.room.state(state);
  });
  return mounted;
}

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('sala de espera en escritorio', () => {
  beforeEach(() => {
    desktop();
  });

  it('dice cuántos faltan y deja sentarse en un asiento libre', async () => {
    const { room } = await openWaiting();
    expect(screen.getByText(es.waiting.missing(2))).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Maite' })).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: es.waiting.sitAt(es.waiting.pairOf('Iñaki')) }),
    );
    expect(room.sent.at(-1)).toEqual({ type: CLIENT_MESSAGES.takeSeat, payload: { seat: 2 } });
    expect(
      screen.getByRole('button', { name: es.waiting.sitAt(es.waiting.pairOf('Maite')) }),
    ).toBeTruthy();
  });

  it('enseña el código y lo copia', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await openWaiting();
    const panel = screen.getByRole('complementary', { name: es.waiting.title });
    expect(within(panel).getByText('K7M4QX')).toBeTruthy();
    expect(within(panel).getByText(es.waiting.private)).toBeTruthy();
    await userEvent.click(within(panel).getByRole('button', { name: es.waiting.copy }));
    expect(writeText).toHaveBeenCalledWith('K7M4QX');
    expect(await within(panel).findByRole('button', { name: es.waiting.copied })).toBeTruthy();
  });

  it('una sala pública no enseña código', async () => {
    await openWaiting(lobby({ visibility: 'public' }), { role: 'player', seat: 0, code: null });
    expect(screen.queryByText(es.waiting.code)).toBeNull();
    expect(screen.getByText(es.waiting.public)).toBeTruthy();
  });

  it('avisa si el asiento ya estaba cogido', async () => {
    const { room } = await openWaiting();
    act(() => {
      room.message(SERVER_MESSAGES.error, { code: 'SEAT_TAKEN' });
    });
    expect(screen.getByRole('alert').textContent).toBe(es.waiting.errors.SEAT_TAKEN);
  });

  it('«Salir de la sala» vuelve a Inicio', async () => {
    const { room, router } = await openWaiting();
    await userEvent.click(screen.getByRole('button', { name: es.waiting.leave }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(room.left).toBe(true);
  });

  it('en «Tú y un amigo» la pareja rival ya sale como bots', async () => {
    await openWaiting(lobby({ mode: 'duo_vs_bots', seats: [human('Iñaki'), EMPTY, EMPTY, EMPTY] }));
    expect(screen.getAllByRole('group', { name: es.waiting.rivalPair })).toHaveLength(2);
    expect(screen.getByText(es.waiting.missing(1))).toBeTruthy();
  });

  it('cuando empieza la partida, pasa a la mesa', async () => {
    const { room } = await openWaiting();
    act(() => {
      room.state(roomState());
      room.message(SERVER_MESSAGES.view, viewMessage());
    });
    expect(screen.queryByText(es.waiting.missing(2))).toBeNull();
    expect(screen.getByRole('region', { name: es.table.felt })).toBeTruthy();
  });
});

describe('sala de espera en móvil', () => {
  it('cabecera con el modo, el código y la hoja con los datos de la sala', async () => {
    await openWaiting();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(es.waiting.title);
    expect(screen.getByText(es.waiting.summary('2v2', true))).toBeTruthy();
    expect(screen.getByText(es.waiting.missingShort(2))).toBeTruthy();
    expect(screen.getByText('K7M4QX')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: es.waiting.room }));
    const sheet = screen.getByRole('dialog', { name: es.waiting.title });
    expect(within(sheet).getByRole('tab', { name: es.waiting.room })).toBeTruthy();
    expect(within(sheet).getByText(es.waiting.modeName('2v2'))).toBeTruthy();
    expect(within(sheet).getByRole('button', { name: es.waiting.leave })).toBeTruthy();
  });

  it('el hueco libre entero es el botón de sentarse', async () => {
    const { room } = await openWaiting();
    await userEvent.click(
      screen.getByRole('button', { name: es.waiting.sitAt(es.waiting.pairOf('Maite')) }),
    );
    expect(room.sent.at(-1)).toEqual({ type: CLIENT_MESSAGES.takeSeat, payload: { seat: 1 } });
  });

  it('todo va en el contenido principal y los huecos sin compañero dicen dónde están', async () => {
    await openWaiting(lobby({ seats: [human('Iñaki'), EMPTY, EMPTY, EMPTY] }));
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1 }).textContent).toBe(es.waiting.title);
    expect(within(main).getByRole('button', { name: es.waiting.menu })).toBeTruthy();
    for (const name of [
      es.waiting.sitAt(es.waiting.pairOf('Iñaki')),
      es.waiting.sitAt(es.waiting.freeAt('right')),
      es.waiting.sitAt(es.waiting.freeAt('left')),
    ]) {
      expect(within(main).getByRole('button', { name })).toBeTruthy();
    }
  });
});

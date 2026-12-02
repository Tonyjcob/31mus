// La mesa entera con una sala falsa: panel, chat, reacciones, fin de mano y fin de partida.
import { CLIENT_MESSAGES, SERVER_MESSAGES, handPauseMs } from '@31mus/shared';
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SOUND_KEY, writeSoundOn } from '../../app/sound-pref';
import { es } from '../../i18n/es';
import { INITIAL_TABLE_STATE } from '../../store/table-state';
import { useTable } from '../../store/table-store';
import type { FakeRoom } from '../../testing/fake-room';
import { AUTHOR, roomState, viewMessage } from '../../testing/fixtures';
import { desktop, mount } from '../../testing/mount-app';

const HANDS = [
  ['copas-12', 'oros-12', 'espadas-1', 'bastos-7'],
  ['oros-10', 'copas-11', 'espadas-7', 'bastos-6'],
  ['oros-1', 'copas-1', 'bastos-5', 'espadas-4'],
  ['oros-5', 'copas-4', 'espadas-6', 'bastos-2'],
];

async function openTable(
  options: { spectator?: boolean; view?: Record<string, unknown>; events?: unknown[] } = {},
) {
  const mounted = mount('/mesa/sala-1');
  await waitFor(() => {
    expect(mounted.matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
  });
  act(() => {
    const { room } = mounted;
    room.message(
      SERVER_MESSAGES.you,
      options.spectator === true
        ? { role: 'spectator', seat: null, code: null }
        : { role: 'player', seat: 0, code: null },
    );
    room.state(roomState());
    if (options.events !== undefined) {
      room.message(SERVER_MESSAGES.events, { version: 1, events: options.events });
    }
    room.message(SERVER_MESSAGES.view, viewMessage({ view: options.view ?? {} }));
  });
  return mounted;
}

function lastSent(room: FakeRoom) {
  return room.sent.at(-1);
}

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
  localStorage.clear();
  writeSoundOn(true);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('panel de escritorio', () => {
  it('las pestañas se recorren con las flechas, Inicio y Fin', async () => {
    desktop();
    await openTable();
    const match = screen.getByRole('tab', { name: es.panel.match });
    expect(match.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: es.panel.lances })).toBeTruthy();
    match.focus();
    await userEvent.keyboard('{ArrowRight}');
    const chat = screen.getByRole('tab', { name: es.panel.chat });
    expect(chat.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(chat);
    await userEvent.keyboard('{End}');
    expect(document.activeElement?.getAttribute('aria-label')).toBe(es.panel.spectatorsTab(0));
    expect(screen.getByText(es.spectators.none)).toBeTruthy();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(match);
    await userEvent.keyboard('{ArrowLeft}{Home}');
    expect(match.getAttribute('aria-selected')).toBe('true');
  });

  it('cuenta los mensajes sin leer mientras el chat está cerrado', async () => {
    desktop();
    const { room } = await openTable();
    act(() => {
      room.message(SERVER_MESSAGES.chat, { id: 'm1', from: AUTHOR, text: '¡Buena!', at: 1 });
    });
    const chat = screen.getByRole('tab', { name: es.panel.chatTab(1) });
    await userEvent.click(chat);
    expect(screen.getByRole('tab', { name: es.panel.chat })).toBeTruthy();
    const log = screen.getByRole('log', { name: es.chat.title });
    expect(within(log).getByText('¡Buena!')).toBeTruthy();
    expect(within(log).getByText(AUTHOR.nickname)).toBeTruthy();
  });

  it('envía el mensaje del chat y limpia el campo', async () => {
    desktop();
    const { room } = await openTable();
    await userEvent.click(screen.getByRole('tab', { name: es.panel.chat }));
    expect(screen.getByText(es.chat.empty)).toBeTruthy();
    const input = screen.getByRole('textbox', { name: es.chat.label });
    const send = screen.getByRole('button', { name: es.chat.send });
    expect(input.getAttribute('maxlength')).toBe('200');
    expect(send.hasAttribute('disabled')).toBe(true);
    await userEvent.type(input, '  Hola mesa  ');
    await userEvent.click(send);
    expect(lastSent(room)).toEqual({ type: CLIENT_MESSAGES.chat, payload: { text: 'Hola mesa' } });
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('las reacciones se eligen en una lista y flotan sobre la placa de quien las manda', async () => {
    desktop();
    const { room } = await openTable();
    const open = screen.getByRole('button', { name: es.reactions.open });
    await userEvent.click(open);
    expect(open.getAttribute('aria-expanded')).toBe('true');
    const picker = screen.getByRole('group', { name: es.reactions.picker });
    expect(document.activeElement?.getAttribute('aria-label')).toBe(es.reactions.names['👏']);
    await userEvent.click(within(picker).getByRole('button', { name: es.reactions.names['😂'] }));
    expect(lastSent(room)).toEqual({ type: CLIENT_MESSAGES.reaction, payload: { emoji: '😂' } });
    expect(screen.queryByRole('group', { name: es.reactions.picker })).toBeNull();
    act(() => {
      room.message(SERVER_MESSAGES.reaction, { from: AUTHOR, emoji: '🔥', at: 1 });
    });
    expect(
      screen.getByRole('img', { name: `${AUTHOR.nickname}: ${es.reactions.names['🔥']}` }),
    ).toBeTruthy();
  });

  it('Esc cierra la lista de reacciones y el foco vuelve a su botón', async () => {
    desktop();
    await openTable();
    const open = screen.getByRole('button', { name: es.reactions.open });
    await userEvent.click(open);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: es.reactions.picker })).toBeNull();
    expect(document.activeElement).toBe(open);
  });

  it('el sonido se apaga y se recuerda', async () => {
    desktop();
    await openTable();
    const sound = screen.getByRole('button', { name: es.panel.sound });
    expect(sound.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(sound);
    expect(
      screen.getByRole('button', { name: es.panel.soundOff }).getAttribute('aria-pressed'),
    ).toBe('false');
    expect(localStorage.getItem(SOUND_KEY)).toBe('off');
  });

  it('un espectador deja de mirar y vuelve a Jugar', async () => {
    desktop();
    const { room, router } = await openTable({ spectator: true });
    expect(screen.queryByRole('button', { name: es.panel.leave })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: es.panel.stopWatching }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/jugar/bots');
    });
    expect(room.left).toBe(true);
  });
});

describe('fin de mano', () => {
  const handOver = {
    phase: { kind: 'handOver', gameWinner: null },
    pendingSeats: [],
    revealedHands: HANDS,
    lances: [{ lance: 'grande', outcome: { kind: 'paso' } }],
  };
  // Como los manda el servidor desde H4.1: se enseñan las manos y va un paso por lance (D28).
  const events = [
    { type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 1 },
    { type: 'handRevealed', hands: HANDS },
    { type: 'lanceCounted', lance: 'grande', team: 0, cards: [HANDS[0], [], [], []] },
    { type: 'pointsScored', team: 0, points: 1, lance: 'grande', reason: 'recuento' },
    { type: 'handEnded' },
  ];
  // Un paso de recuento: la pausa es la de D29 (o un segundo menos si el reloj ya ha corrido).
  const pause = handPauseMs(1) / 1000;
  const nextHand = new RegExp(
    `^Siguiente mano en [${String(pause - 1)}${String(pause)}] segundos$`,
  );

  it('con movimiento reducido avisa en el tapete y pone el recuento en el panel', async () => {
    // Sin animar el recuento se ve todo a la vez: el fin de mano de siempre (D28).
    desktop({ reducedMotion: true });
    await openTable({ view: handOver, events });
    expect(screen.queryByRole('region', { name: es.recountStep.region })).toBeNull();
    expect(screen.getByText(es.table.handOver)).toBeTruthy();
    expect(screen.getByRole('timer', { name: nextHand })).toBeTruthy();
    expect(screen.getByRole('heading', { name: es.panel.recount })).toBeTruthy();
    expect(screen.getByText(es.recount.points(1, es.score.us))).toBeTruthy();
    // Las cartas de todos se ven junto a su placa, con su jugada.
    expect(screen.getByText('Pareja de ases · sin juego')).toBeTruthy();
  });

  it('en escritorio cuenta paso a paso y «Ver todo» salta al final', async () => {
    desktop();
    const twoSteps = {
      ...handOver,
      scores: [1, 1],
      lances: [
        { lance: 'grande', outcome: { kind: 'paso' } },
        { lance: 'chica', outcome: { kind: 'paso' } },
      ],
    };
    await openTable({
      view: twoSteps,
      events: [
        ...events.slice(0, -1),
        { type: 'lanceCounted', lance: 'chica', team: 1, cards: [[], [], [], HANDS[3]] },
        { type: 'pointsScored', team: 1, points: 1, lance: 'chica', reason: 'recuento' },
        { type: 'handEnded' },
      ],
    });
    const card = screen.getByRole('region', { name: es.recountStep.region });
    expect(within(card).getByRole('heading', { name: 'Grande' })).toBeTruthy();
    expect(within(card).getByText('+1 Nosotros')).toBeTruthy();
    expect(within(card).getByText('Tu mano gana a la grande.')).toBeTruthy();
    // Lo que aún no se ha contado queda pendiente y fuera del marcador.
    expect(screen.getByText(es.recountStep.pending)).toBeTruthy();
    expect(document.body.textContent).toContain(es.score.summary(1, 0));
    await userEvent.click(within(card).getByRole('button', { name: es.recountStep.seeAll }));
    expect(screen.queryByRole('region', { name: es.recountStep.region })).toBeNull();
    expect(screen.getByText(es.table.handOver)).toBeTruthy();
    // El foco no se pierde: se queda en el centro del tapete, donde está el fin de mano.
    await waitFor(() => {
      expect(document.activeElement?.textContent).toContain(es.table.handOver);
    });
    expect(screen.queryByText(es.recountStep.pending)).toBeNull();
    expect(document.body.textContent).toContain(es.score.summary(1, 1));
  });

  it('en móvil saca la hoja con las cartas de los cuatro desde la mano', async () => {
    await openTable({ view: handOver, events });
    const sheet = screen.getByRole('region', { name: es.table.handOver });
    const names = within(sheet)
      .getAllByRole('listitem')
      .slice(0, 4)
      .map((item) => item.textContent);
    expect(names[0]).toContain('El Pollo');
    expect(names[1]).toContain('El Abuelo');
    expect(names[3]).toContain(es.table.you);
    await userEvent.click(within(sheet).getByRole('button', { name: es.panel.close }));
    expect(screen.queryByRole('region', { name: es.table.handOver })).toBeNull();
  });

  it('en móvil la hoja cuenta paso a paso con la frase y «Ver todo»', async () => {
    await openTable({ view: handOver, events });
    const sheet = screen.getByRole('region', { name: es.table.handOver });
    expect(within(sheet).getByText('Tu mano gana a la grande.')).toBeTruthy();
    const current = within(sheet)
      .getAllByRole('listitem')
      .find((item) => item.getAttribute('aria-current') === 'step');
    expect(current?.textContent).toContain('Grande');
    await userEvent.click(within(sheet).getByRole('button', { name: es.recountStep.seeAll }));
    expect(within(sheet).queryByText('Tu mano gana a la grande.')).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(
        within(sheet).getByRole('heading', { name: es.panel.recount }),
      );
    });
    expect(within(sheet).queryByRole('button', { name: es.recountStep.seeAll })).toBeNull();
  });

  it('en móvil, el paso que cierra el juego lo dice bajo su frase', async () => {
    await openTable({
      view: { ...handOver, phase: { kind: 'handOver', gameWinner: 0 }, scores: [40, 3] },
      events: [
        ...events.slice(0, -1),
        { type: 'gameWon', team: 0, gameNumber: 1 },
        { type: 'handEnded' },
      ],
    });
    const sheet = screen.getByRole('region', { name: es.table.handOver });
    expect(within(sheet).getByText(es.recountStep.gameWon(es.score.us))).toBeTruthy();
    expect(within(sheet).getByText(es.recountStep.closedUs, { exact: false })).toBeTruthy();
  });
});

describe('panel móvil', () => {
  it('cada pestaña abre la hoja inferior; Esc la cierra y devuelve el foco', async () => {
    await openTable();
    const opener = screen.getByRole('button', { name: es.panel.chat });
    await userEvent.click(opener);
    const sheet = screen.getByRole('dialog', { name: es.table.panel });
    expect(within(sheet).getByRole('textbox', { name: es.chat.label })).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('el menú de arriba tiene el sonido y abandonar', async () => {
    await openTable();
    await userEvent.click(screen.getByRole('button', { name: es.panel.menu }));
    expect(screen.getByRole('button', { name: es.panel.sound })).toBeTruthy();
    expect(screen.getByRole('button', { name: es.panel.leave })).toBeTruthy();
  });

  it('Esc cierra el menú de arriba aunque el foco siga en su botón', async () => {
    await openTable();
    const menu = screen.getByRole('button', { name: es.panel.menu });
    await userEvent.click(menu);
    expect(document.activeElement).toBe(menu);
    await userEvent.keyboard('{Escape}');
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: es.panel.leave })).toBeNull();
    expect(document.activeElement).toBe(menu);
  });
});

describe('fin de partida', () => {
  const won = {
    phase: { kind: 'handOver', gameWinner: 0 },
    pendingSeats: [],
    matchWinner: 0,
    gamesWon: [2, 1],
    gameNumber: 3,
    scores: [40, 31],
  };

  it('dice quién gana y «Otra partida» repite los personajes', async () => {
    desktop();
    const { matchmaker } = await openTable({ view: won });
    const dialog = screen.getByRole('dialog', { name: es.matchOver.won });
    expect(within(dialog).getByText(es.matchOver.wonDetail('El Abuelo', 2, 1))).toBeTruthy();
    expect(within(dialog).getByText(es.matchOver.noElo)).toBeTruthy();
    expect(document.activeElement?.textContent).toBe(es.matchOver.again);
    await userEvent.click(within(dialog).getByRole('button', { name: es.matchOver.again }));
    await waitFor(() => {
      expect(matchmaker.calls.filter((call) => call.kind === 'create')).toHaveLength(1);
    });
    expect(matchmaker.calls.find((call) => call.kind === 'create')?.arg).toMatchObject({
      mode: 'solo',
      bots: { partner: 'abuelo', rivals: ['pollo', 'faraona'] },
    });
  });

  it('la tarjeta espera a que acabe el recuento paso a paso', async () => {
    desktop();
    await openTable({
      view: {
        ...won,
        revealedHands: HANDS,
        lances: [{ lance: 'grande', outcome: { kind: 'paso' } }],
      },
      events: [
        { type: 'handStarted', handNumber: 9, gameNumber: 3, mano: 1 },
        { type: 'handRevealed', hands: HANDS },
        { type: 'lanceCounted', lance: 'grande', team: 0, cards: [HANDS[0], [], [], []] },
        { type: 'pointsScored', team: 0, points: 2, lance: 'grande', reason: 'recuento' },
        { type: 'gameWon', team: 0, gameNumber: 3 },
        { type: 'matchWon', team: 0 },
        { type: 'handEnded' },
      ],
    });
    const card = screen.getByRole('region', { name: es.recountStep.region });
    expect(within(card).getByText(es.recountStep.gameWon(es.score.us))).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(within(card).getByRole('button', { name: es.recountStep.seeAll }));
    expect(screen.getByRole('dialog', { name: es.matchOver.won })).toBeTruthy();
  });

  it('Esc cierra la tarjeta y deja ver la mesa', async () => {
    desktop();
    await openTable({ view: won });
    expect(screen.getByRole('dialog')).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('«Volver al inicio» sale de la mesa', async () => {
    desktop();
    const { room, router } = await openTable({ view: won });
    await userEvent.click(screen.getByRole('button', { name: es.matchOver.home }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/jugar/bots');
    });
    expect(room.left).toBe(true);
  });
});

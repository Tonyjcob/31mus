// Anuncios `aria-live` de la mesa: textos (función pura) y el Announcer montado con la sala falsa.
import { SERVER_MESSAGES } from '@31mus/shared';
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { es } from '../i18n/es';
import { INITIAL_TABLE_STATE, type TimelineItem } from '../store/table-state';
import { useTable } from '../store/table-store';
import { event, roomState, viewMessage } from '../testing/fixtures';
import { mount } from '../testing/mount-app';
import { announcements } from './announcements';

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
});

afterEach(() => {
  cleanup();
});

function items(raws: readonly Record<string, unknown>[]): TimelineItem[] {
  return raws.map((raw, i) => ({ id: i + 1, version: 1, event: event(raw), at: 0 }));
}

const HAND_START = { type: 'handStarted', handNumber: 1, mano: 1, gameNumber: 1 };

describe('textos de los anuncios', () => {
  const room = roomState();

  it('lo que se dice en la mesa, con quién lo dice; y el lance que empieza', () => {
    const timeline = items([
      HAND_START,
      { type: 'musSpoken', seat: 1, choice: 'corto' },
      { type: 'lanceStarted', lance: 'grande', speakers: [1, 2, 3, 0], declarations: null },
      { type: 'betSpoken', seat: 2, action: { type: 'envido', amount: 2 } },
    ]);
    expect(announcements(timeline, room, 0, 1, 1).map((a) => [a.text, a.urgent])).toEqual([
      ['El Pollo: No hay mus.', false],
      [es.a11y.lance('grande'), false],
      ['El Abuelo: Envido 2 a la grande.', false],
    ]);
  });

  it('solo lo nuevo; las líneas de la mesa van sin nombre', () => {
    const timeline = items([
      HAND_START,
      { type: 'discardsRevealed', counts: [1, 2, 3, 4] },
      { type: 'discardsReshuffled' },
    ]);
    expect(announcements(timeline, room, 0, 1, 2).map((a) => a.text)).toEqual([
      `${es.history.reshuffled}.`,
    ]);
    expect(announcements(timeline, room, 0, 1, 3)).toEqual([]);
  });

  it('fin de mano, juego para cada pareja y fin de partida urgente', () => {
    const timeline = items([
      HAND_START,
      { type: 'handEnded' },
      { type: 'gameWon', team: 1, gameNumber: 1 },
      { type: 'matchWon', team: 0 },
    ]);
    expect(announcements(timeline, room, 0, 1, 1).map((a) => [a.text, a.urgent])).toEqual([
      [es.a11y.handOver, false],
      [es.a11y.gameWon(es.score.them, 1), false],
      [es.matchOver.won, true],
    ]);
    // Si la mano se cuenta paso a paso, el juego lo anuncia el paso que lo cierra y la partida, el
    // diálogo que se abre al acabar el recuento: nada se adelanta a los pasos.
    const counted = items([
      HAND_START,
      { type: 'lanceCounted', lance: 'grande', team: 1, cards: [[], [], [], []] },
      { type: 'gameWon', team: 1, gameNumber: 1 },
      { type: 'matchWon', team: 1 },
      { type: 'handEnded' },
    ]);
    expect(announcements(counted, room, 0, 1, 1).map((a) => a.text)).toEqual([es.a11y.handOver]);
    // Desde el otro lado de la mesa, la partida se ha perdido.
    expect(announcements(timeline, room, 1, 1, 3).map((a) => a.text)).toEqual([es.matchOver.lost]);
  });
});

describe('Announcer en la mesa', () => {
  it('avisa de «Te toca» en la región urgente y anuncia lo nuevo, no lo de antes', async () => {
    const { room, matchmaker } = mount('/mesa/sala-1');
    await waitFor(() => {
      expect(matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
    });
    act(() => {
      room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
      room.state(roomState());
      room.message(SERVER_MESSAGES.events, {
        version: 1,
        events: [HAND_START, { type: 'musSpoken', seat: 1, choice: 'mus' }],
      });
      room.message(SERVER_MESSAGES.view, viewMessage({ legal: [] }));
    });
    const polite = screen.getByRole('log', { name: es.a11y.regions.polite });
    const urgent = screen.getByRole('log', { name: es.a11y.regions.urgent });
    expect(polite.textContent).toBe('');
    expect(urgent.textContent).toBe('');

    act(() => {
      room.message(SERVER_MESSAGES.events, {
        version: 2,
        events: [{ type: 'musSpoken', seat: 2, choice: 'mus' }],
      });
      room.message(SERVER_MESSAGES.view, viewMessage({ version: 2 }));
    });
    expect(within(polite).getByText('El Abuelo: Mus.')).toBeTruthy();
    expect(within(urgent).getByText(es.a11y.yourTurn)).toBeTruthy();
    expect(within(polite).queryByText('El Pollo: Mus.')).toBeNull();
  });

  it('anuncia cada paso del recuento según se enseña; «Ver todo», el resto en orden', async () => {
    const HANDS = [
      ['copas-12', 'oros-12', 'espadas-1', 'bastos-7'],
      ['oros-10', 'copas-11', 'espadas-7', 'bastos-6'],
      ['oros-1', 'copas-1', 'bastos-5', 'espadas-4'],
      ['oros-5', 'copas-4', 'espadas-6', 'bastos-2'],
    ];
    const { room, matchmaker } = mount('/mesa/sala-1');
    await waitFor(() => {
      expect(matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
    });
    act(() => {
      room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
      room.state(roomState());
      room.message(SERVER_MESSAGES.events, { version: 1, events: [HAND_START] });
      room.message(SERVER_MESSAGES.view, viewMessage({ legal: [] }));
    });
    act(() => {
      room.message(SERVER_MESSAGES.events, {
        version: 2,
        events: [
          { type: 'handRevealed', hands: HANDS },
          { type: 'lanceCounted', lance: 'grande', team: 0, cards: [HANDS[0], [], [], []] },
          { type: 'pointsScored', team: 0, points: 1, lance: 'grande', reason: 'recuento' },
          { type: 'lanceCounted', lance: 'chica', team: 1, cards: [[], [], [], HANDS[3]] },
          { type: 'pointsScored', team: 1, points: 1, lance: 'chica', reason: 'recuento' },
          { type: 'handEnded' },
        ],
      });
    });
    // La vista llega después que los eventos: entre medias no se anuncia nada del recuento.
    act(() => {
      room.message(
        SERVER_MESSAGES.view,
        viewMessage({
          version: 2,
          legal: [],
          view: {
            phase: { kind: 'handOver', gameWinner: null },
            pendingSeats: [],
            revealedHands: HANDS,
            scores: [1, 1],
            lances: [
              { lance: 'grande', outcome: { kind: 'paso' } },
              { lance: 'chica', outcome: { kind: 'paso' } },
            ],
          },
        }),
      );
    });
    const polite = screen.getByRole('log', { name: es.a11y.regions.polite });
    const grande = 'Grande: +1 Nosotros. Tu mano gana a la grande.';
    const chica = 'Chica: +1 Ellos. La mano de La Faraona gana a la chica. El 2 vale como as.';
    expect(within(polite).getByText(es.a11y.handOver)).toBeTruthy();
    expect(within(polite).getByText(grande)).toBeTruthy();
    expect(within(polite).queryByText(chica)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: es.recountStep.seeAll }));
    expect(within(polite).getByText(chica)).toBeTruthy();
    expect(within(polite).getAllByText(grande)).toHaveLength(1);
  });
});

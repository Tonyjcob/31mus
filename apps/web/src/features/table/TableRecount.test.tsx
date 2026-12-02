// El recuento paso a paso en la mesa entera (D28): tarjeta del tapete, hoja de móvil, «Ver todo»
// con el foco y el fin de partida, que espera a que acabe el recuento.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { writeSoundOn } from '../../app/sound-pref';
import { es } from '../../i18n/es';
import { INITIAL_TABLE_STATE } from '../../store/table-state';
import { useTable } from '../../store/table-store';
import { desktop } from '../../testing/mount-app';
import { HAND_OVER_EVENTS, HAND_OVER_VIEW, HANDS, openTable } from '../../testing/open-table';

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
  localStorage.clear();
  writeSoundOn(true);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('recuento paso a paso', () => {
  const WON = {
    phase: { kind: 'handOver', gameWinner: 0 },
    pendingSeats: [],
    matchWinner: 0,
    gamesWon: [2, 1],
    gameNumber: 3,
    scores: [40, 31],
  };

  it('en escritorio cuenta paso a paso y «Ver todo» salta al final', async () => {
    desktop();
    const twoSteps = {
      ...HAND_OVER_VIEW,
      scores: [1, 1],
      lances: [
        { lance: 'grande', outcome: { kind: 'paso' } },
        { lance: 'chica', outcome: { kind: 'paso' } },
      ],
    };
    await openTable({
      view: twoSteps,
      events: [
        ...HAND_OVER_EVENTS.slice(0, -1),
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

  it('en móvil la hoja cuenta paso a paso con la frase y «Ver todo»', async () => {
    await openTable({ view: HAND_OVER_VIEW, events: HAND_OVER_EVENTS });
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
      view: {
        ...HAND_OVER_VIEW,
        phase: { kind: 'handOver', gameWinner: 0 },
        scores: [40, 3],
      },
      events: [
        ...HAND_OVER_EVENTS.slice(0, -1),
        { type: 'gameWon', team: 0, gameNumber: 1 },
        { type: 'handEnded' },
      ],
    });
    const sheet = screen.getByRole('region', { name: es.table.handOver });
    expect(within(sheet).getByText(es.recountStep.gameWon(es.score.us))).toBeTruthy();
    expect(within(sheet).getByText(es.recountStep.closedUs, { exact: false })).toBeTruthy();
  });

  it('la tarjeta espera a que acabe el recuento paso a paso', async () => {
    desktop();
    await openTable({
      view: {
        ...WON,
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
});

import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { es } from '../../i18n/es';
import { desktop, mount } from '../../testing/mount-app';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const slot = (role: string, name: string) =>
  screen.getByRole('button', { name: `${role}: ${name}` });
const pressed = (element: HTMLElement) => element.getAttribute('aria-pressed') === 'true';

/** Hueco de rival `index` (0 o 1) que sigue al azar. */
function randomRival(index: number): HTMLElement {
  const found = screen.getAllByRole('button', { name: `${es.bots.rival}: ${es.bots.random}` })[
    index
  ];
  if (found === undefined) throw new Error(`No hay hueco de rival al azar ${String(index)}`);
  return found;
}

const startButton = () => screen.getByRole<HTMLButtonElement>('button', { name: es.play.start });

async function ready() {
  return screen.findByRole('button', { name: 'El Abuelo' });
}

function created(matchmaker: ReturnType<typeof mount>['matchmaker']) {
  const call = matchmaker.calls.find((c) => c.kind === 'create');
  return (call?.arg as { bots?: unknown } | undefined)?.bots;
}

describe('selector Contra bots', () => {
  it('empieza con todo al azar y el compañero eligiéndose; sin tocar nada no elige personajes', async () => {
    desktop();
    const { matchmaker, router } = mount('/jugar/bots');
    await ready();
    expect(pressed(slot(es.bots.partner, es.bots.random))).toBe(true);
    expect(
      screen.getAllByRole('button', { name: `${es.bots.rival}: ${es.bots.random}` }),
    ).toHaveLength(2);
    expect(pressed(screen.getByRole('button', { name: es.bots.random }))).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/mesa/sala-1');
    });
    expect(created(matchmaker)).toEqual({});
  });

  it('cada personaje va al hueco marcado y se salta al siguiente que siga al azar', async () => {
    desktop();
    const { matchmaker } = mount('/jugar/bots');
    await userEvent.click(await ready());
    expect(slot(es.bots.partner, 'El Abuelo')).toBeTruthy();
    expect(pressed(randomRival(0))).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'La Faraona' }));
    expect(slot(es.bots.rival, 'La Faraona')).toBeTruthy();
    // El Abuelo ya está en la mesa: atenuado, con su papel.
    const abuelo = screen.getByRole('button', { name: 'El Abuelo' });
    expect(abuelo.getAttribute('aria-describedby')).toMatch(/-seat/);
    expect(within(abuelo).getByText(es.bots.partner)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    await waitFor(() => {
      expect(created(matchmaker)).toEqual({ partner: 'abuelo', rivals: ['faraona', null] });
    });
  });

  it('tocar un personaje sentado en otro hueco los intercambia', async () => {
    desktop();
    mount('/jugar/bots');
    await userEvent.click(await ready());
    await userEvent.click(screen.getByRole('button', { name: 'La Faraona' }));
    await userEvent.click(slot(es.bots.partner, 'El Abuelo'));
    expect(pressed(screen.getByRole('button', { name: 'El Abuelo' }))).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'La Faraona' }));
    expect(slot(es.bots.partner, 'La Faraona')).toBeTruthy();
    expect(slot(es.bots.rival, 'El Abuelo')).toBeTruthy();
  });

  it('el bot neutro se puede elegir y «Al azar» devuelve el hueco al sorteo', async () => {
    desktop();
    const { matchmaker } = mount('/jugar/bots');
    await ready();
    await userEvent.click(slot(es.bots.partner, es.bots.random));
    await userEvent.click(screen.getByRole('button', { name: 'Bot' }));
    expect(slot(es.bots.partner, 'Bot')).toBeTruthy();
    await userEvent.click(slot(es.bots.partner, 'Bot'));
    await userEvent.click(screen.getByRole('button', { name: es.bots.random }));
    expect(slot(es.bots.partner, es.bots.random)).toBeTruthy();
    await userEvent.click(randomRival(1));
    await userEvent.click(screen.getByRole('button', { name: 'Bot' }));
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    await waitFor(() => {
      expect(created(matchmaker)).toEqual({ rivals: [null, 'neutro'] });
    });
  });

  it('mientras cargan los personajes no se puede empezar; si fallan, se puede reintentar', async () => {
    desktop();
    const personas = vi
      .fn<() => Promise<never[]>>()
      .mockRejectedValueOnce(new Error('caído'))
      .mockRejectedValueOnce(new Error('caído'))
      .mockResolvedValue([]);
    mount('/jugar/bots', { personas });
    expect(screen.getByText(es.play.loading).getAttribute('role')).toBe('status');
    expect(startButton().disabled).toBe(true);
    // Query reintenta una vez (createQueryClient) con ~1 s de espera antes de dar el error.
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert.textContent).toContain(es.play.loadFailed);
    await userEvent.click(within(alert).getByRole('button', { name: es.play.retry }));
    await waitFor(() => {
      expect(startButton().disabled).toBe(false);
    });
  });

  it('si no se puede crear la mesa, lo dice y deja volver a intentarlo', async () => {
    desktop();
    const { matchmaker } = mount('/jugar/bots');
    await ready();
    matchmaker.create = () => Promise.reject(new Error('sin servidor'));
    await userEvent.click(screen.getByRole('button', { name: es.play.start }));
    expect(await screen.findByText(es.play.failed)).toBeTruthy();
    expect(startButton().disabled).toBe(false);
  });

  it('solo Contra bots está activo entre los modos', async () => {
    desktop();
    mount('/jugar/bots');
    await ready();
    const modes = screen.getByRole('navigation', { name: es.play.modes.title });
    expect(within(modes).getByText(es.play.modes.bots).getAttribute('aria-current')).toBe('page');
    expect(
      within(modes)
        .getByRole('link', { name: `${es.play.modes.ranked}. ${es.nav.soon}` })
        .getAttribute('aria-disabled'),
    ).toBe('true');
  });

  it('en móvil lleva los huecos compactos y la navegación inferior', async () => {
    mount('/jugar/bots');
    await ready();
    expect(screen.getByText(es.play.noteMobile)).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: es.nav.title });
    expect(within(nav).getByRole('link', { name: es.nav.play }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(
      within(nav)
        .getByRole('link', { name: `${es.nav.profile}. ${es.nav.soon}` })
        .getAttribute('aria-disabled'),
    ).toBe('true');
  });
});

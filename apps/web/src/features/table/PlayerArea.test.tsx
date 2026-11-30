import type { Action, Card, PlayerView } from '@31mus/engine';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { es } from '../../i18n/es';
import { viewMessage } from '../../testing/fixtures';
import { actionsModel } from './actions-model';
import { PlayerArea } from './PlayerArea';

afterEach(cleanup);

const CARDS: Card[] = ['oros-1', 'copas-12', 'espadas-3', 'bastos-7'];
const t = es.table.actions;

function view(patch: Record<string, unknown> = {}): PlayerView {
  return viewMessage({ view: patch }).view;
}

function setup(legal: Action[], { mano = 1, pending = false } = {}) {
  const onAct = vi.fn<(action: Action) => void>();
  const onCortoEnvido = vi.fn<(amount: number) => void>();
  render(
    <PlayerArea
      cards={CARDS}
      legal={legal}
      version={1}
      model={actionsModel(legal, view({ mano }), 0)}
      layout="desktop"
      cardSize="L"
      pending={pending}
      situation="Te toca hablar."
      onAct={onAct}
      onCortoEnvido={onCortoEnvido}
    />,
  );
  return { onAct, onCortoEnvido, user: userEvent.setup() };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('PlayerArea', () => {
  it('en el mus sale lo legal; «Corto y envido» solo si eres mano', async () => {
    const { onAct } = setup([{ type: 'mus' }, { type: 'corto' }]);
    expect(screen.queryByRole('button', { name: t.cortoEnvido(2) })).toBeNull();
    await userEvent.click(button(t.mus));
    expect(onAct).toHaveBeenCalledWith({ type: 'mus' });
    cleanup();

    const mano = setup([{ type: 'mus' }, { type: 'corto' }], { mano: 0 });
    await mano.user.click(button('Subir'));
    await mano.user.click(button(t.cortoEnvido(3)));
    expect(mano.onCortoEnvido).toHaveBeenCalledWith(3);
  });

  it('descarte: se marcan cartas con clic o espacio y el botón cuenta las marcadas', async () => {
    const legal: Action[] = [
      { type: 'discard', cards: ['oros-1'] },
      { type: 'discard', cards: ['oros-1', 'copas-12'] },
    ];
    const { onAct, user } = setup(legal);
    expect(button(t.discard(0))).toHaveProperty('disabled', true);
    const as = screen.getByRole('checkbox', { name: 'As de oros' });
    await user.click(as);
    expect(as.getAttribute('aria-checked')).toBe('true');
    await user.tab();
    await user.keyboard(' ');
    expect(
      screen.getByRole('checkbox', { name: 'Rey de copas' }).getAttribute('aria-checked'),
    ).toBe('true');
    await user.click(button(t.discard(2)));
    expect(onAct).toHaveBeenCalledWith(legal[1]);
  });

  it('envite y respuesta con el selector de tantos', async () => {
    const legal: Action[] = [
      { type: 'quiero' },
      { type: 'noQuiero' },
      { type: 'reenvido', amount: 1 },
      { type: 'reenvido', amount: 2 },
      { type: 'ordago' },
    ];
    const { onAct, user } = setup(legal);
    expect(screen.getByRole('group', { name: t.title })).toBeTruthy();
    await user.click(button(t.raise(2)));
    expect(onAct).toHaveBeenLastCalledWith({ type: 'reenvido', amount: 2 });
    await user.click(button(t.noQuiero));
    await user.click(button(t.ordago));
    expect(onAct).toHaveBeenLastCalledWith({ type: 'ordago' });
  });

  it('con una acción sin respuesta, todo queda desactivado', () => {
    setup([{ type: 'paso' }, { type: 'envido', amount: 2 }], { pending: true });
    expect(button(t.paso)).toHaveProperty('disabled', true);
    expect(button(t.envido(2))).toHaveProperty('disabled', true);
  });

  it('sin turno no hay grupo de acciones, solo la frase', () => {
    setup([]);
    expect(screen.queryByRole('group', { name: t.title })).toBeNull();
    expect(screen.getByText('Te toca hablar.')).toBeTruthy();
  });
});

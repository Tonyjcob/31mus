import { MAX_BET, MIN_ENVIDO, type Action, type PlayerView } from '@31mus/engine';
import { describe, expect, it } from 'vitest';

import { viewMessage } from '../../testing/fixtures';
import { actionsModel, defaultAmount, discardAction } from './actions-model';

function view(patch: Record<string, unknown> = {}): PlayerView {
  return viewMessage({ view: patch }).view;
}

const MUS: Action[] = [{ type: 'mus' }, { type: 'corto' }];

describe('actionsModel', () => {
  it('nada si no hay acciones legales o se mira como espectador', () => {
    expect(actionsModel([], view(), 0)).toEqual({ kind: 'none' });
    expect(actionsModel(MUS, view(), null)).toEqual({ kind: 'none' });
  });

  it('«Corto y envido» solo para la mano', () => {
    expect(actionsModel(MUS, view({ mano: 0 }), 0)).toEqual({
      kind: 'mus',
      mus: true,
      corto: true,
      cortoEnvido: { min: MIN_ENVIDO, max: MAX_BET },
    });
    expect(actionsModel(MUS, view({ mano: 1 }), 0)).toMatchObject({ cortoEnvido: null });
  });

  it('descarte', () => {
    const legal: Action[] = [{ type: 'discard', cards: ['oros-1'] }];
    expect(actionsModel(legal, view(), 0)).toEqual({ kind: 'discard' });
  });

  it('envite con el rango de lo legal; si no, la subida', () => {
    const envido: Action[] = [
      { type: 'paso' },
      { type: 'envido', amount: 2 },
      { type: 'envido', amount: 40 },
      { type: 'ordago' },
    ];
    expect(actionsModel(envido, view(), 0)).toEqual({
      kind: 'bet',
      paso: true,
      quiero: false,
      noQuiero: false,
      ordago: true,
      raise: { type: 'envido', min: 2, max: 40 },
    });
    const respond: Action[] = [
      { type: 'quiero' },
      { type: 'noQuiero' },
      { type: 'reenvido', amount: 1 },
      { type: 'reenvido', amount: 38 },
    ];
    expect(actionsModel(respond, view(), 0)).toMatchObject({
      quiero: true,
      noQuiero: true,
      raise: { type: 'reenvido', min: 1, max: 38 },
    });
    expect(actionsModel([{ type: 'quiero' }], view(), 0)).toMatchObject({ raise: null });
  });

  it('el selector empieza en 2, dentro de lo legal', () => {
    expect(defaultAmount({ min: 1, max: 38 })).toBe(2);
    expect(defaultAmount({ min: 1, max: 1 })).toBe(1);
    expect(defaultAmount({ min: 5, max: 40 })).toBe(5);
  });
});

describe('discardAction', () => {
  const legal: Action[] = [
    { type: 'discard', cards: ['oros-1'] },
    { type: 'discard', cards: ['oros-1', 'copas-12'] },
  ];

  it('busca el descarte legal con esas cartas, en cualquier orden', () => {
    expect(discardAction(legal, ['copas-12', 'oros-1'])).toEqual(legal[1]);
    expect(discardAction(legal, [])).toBeNull();
    expect(discardAction(legal, ['bastos-7'])).toBeNull();
  });
});

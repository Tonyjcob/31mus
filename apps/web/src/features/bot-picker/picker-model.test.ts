import { botChoiceSchema } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import { INITIAL_PICKER, chooseSlot, pick, slotOf, toBotChoice } from './picker-model';

describe('selector Contra bots', () => {
  it('empieza con todo al azar y eligiendo compañero; sin elegir nada no se manda nada', () => {
    expect(INITIAL_PICKER.choosing).toBe('partner');
    expect(toBotChoice(INITIAL_PICKER)).toEqual({});
  });

  it('elegir un personaje lo sienta y pasa al siguiente hueco al azar', () => {
    const state = pick(INITIAL_PICKER, 'abuelo');
    expect(state.picks.partner).toBe('abuelo');
    expect(state.choosing).toBe('rival1');
    const full = pick(pick(state, 'pollo'), 'faraona');
    expect(full.picks).toEqual({ partner: 'abuelo', rival1: 'pollo', rival2: 'faraona' });
    expect(full.choosing).toBe('rival2');
    expect(toBotChoice(full)).toEqual({ partner: 'abuelo', rivals: ['pollo', 'faraona'] });
  });

  it('un personaje ya sentado cambia de hueco con el que se está eligiendo', () => {
    const full = pick(pick(pick(INITIAL_PICKER, 'abuelo'), 'pollo'), 'faraona');
    const swapped = pick(chooseSlot(full, 'partner'), 'faraona');
    expect(swapped.picks).toEqual({ partner: 'faraona', rival1: 'pollo', rival2: 'abuelo' });
    expect(slotOf(swapped, 'abuelo')).toBe('rival2');
    expect(slotOf(swapped, 'rosario')).toBeNull();
  });

  it('«Al azar» se puede repetir; un solo rival elegido manda el otro a null', () => {
    const state = pick(chooseSlot(INITIAL_PICKER, 'rival2'), 'neutro');
    expect(state.choosing).toBe('partner');
    const choice = toBotChoice(state);
    expect(choice).toEqual({ rivals: [null, 'neutro'] });
    expect(botChoiceSchema.safeParse(choice).success).toBe(true);
    const back = pick(chooseSlot(state, 'rival2'), null);
    expect(toBotChoice(back)).toEqual({});
  });

  it('volver a elegir el mismo personaje en su hueco no cambia nada', () => {
    const state = pick(INITIAL_PICKER, 'abuelo');
    const again = pick(chooseSlot(state, 'partner'), 'abuelo');
    expect(again.picks).toEqual(state.picks);
  });
});

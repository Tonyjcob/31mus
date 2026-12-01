// Estado del selector Contra bots (DISENO, D22): tres huecos (compañero y dos rivales), uno de
// ellos «eligiendo». Tocar un personaje lo sienta en ese hueco; si ya estaba en otro, los dos
// huecos se intercambian lo que tenían, porque un personaje no se repite en la mesa. «Al azar» se
// puede poner en varios huecos: el sorteo lo hace el servidor (solo entre los personajes con
// nombre, D22).
import type { BotChoice } from '@31mus/shared';

export const SLOTS = ['partner', 'rival1', 'rival2'] as const;
export type Slot = (typeof SLOTS)[number];

/** Un id de personaje, o `null` = al azar. */
export type PersonaPick = string | null;

export interface PickerState {
  readonly picks: Readonly<Record<Slot, PersonaPick>>;
  readonly choosing: Slot;
}

export const INITIAL_PICKER: PickerState = {
  picks: { partner: null, rival1: null, rival2: null },
  choosing: 'partner',
};

export function chooseSlot(state: PickerState, slot: Slot): PickerState {
  return { ...state, choosing: slot };
}

/** Hueco donde está sentado `id`, o `null`. */
export function slotOf(state: PickerState, id: string): Slot | null {
  return SLOTS.find((slot) => state.picks[slot] === id) ?? null;
}

/**
 * Pone `pick` en el hueco que se está eligiendo y pasa al siguiente hueco que siga al azar (si
 * no queda ninguno, se queda donde está).
 */
export function pick(state: PickerState, value: PersonaPick): PickerState {
  const target = state.choosing;
  const previous = state.picks[target];
  const other = value === null ? null : slotOf(state, value);
  const picks = { ...state.picks, [target]: value };
  if (other !== null && other !== target) picks[other] = previous;
  const next = nextRandom(picks, target);
  return { picks, choosing: next ?? target };
}

function nextRandom(picks: Readonly<Record<Slot, PersonaPick>>, from: Slot): Slot | null {
  const start = SLOTS.indexOf(from);
  for (let step = 1; step < SLOTS.length; step++) {
    const slot = SLOTS[(start + step) % SLOTS.length];
    if (slot !== undefined && picks[slot] === null) return slot;
  }
  return null;
}

/** Lo que se manda al crear la sala: lo que queda al azar no se manda. */
export function toBotChoice({ picks }: PickerState): BotChoice {
  const choice: { partner?: string; rivals?: [PersonaPick, PersonaPick] } = {};
  if (picks.partner !== null) choice.partner = picks.partner;
  if (picks.rival1 !== null || picks.rival2 !== null) choice.rivals = [picks.rival1, picks.rival2];
  return choice;
}

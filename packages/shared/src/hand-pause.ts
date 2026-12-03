// Pausa entre manos según el recuento paso a paso (D29). La usan el servidor, para repartir la
// siguiente mano, y la web, para la cuenta atrás: así las dos cuentas coinciden.
import type { GameEvent } from '@31mus/engine';

import { HAND_PAUSE_BASE_MS, HAND_PAUSE_MAX_MS, HAND_PAUSE_PER_STEP_MS } from './constants.js';

export interface HandPause {
  readonly baseMs: number;
  readonly perStepMs: number;
  readonly maxMs: number;
}

export const DEFAULT_HAND_PAUSE: HandPause = {
  baseMs: HAND_PAUSE_BASE_MS,
  perStepMs: HAND_PAUSE_PER_STEP_MS,
  maxMs: HAND_PAUSE_MAX_MS,
};

/** Pasos del recuento entre unos eventos: un `lanceCounted` por lance que cobra (D28). */
export function recountSteps(events: readonly GameEvent[]): number {
  return events.filter((event) => event.type === 'lanceCounted').length;
}

/** Milisegundos de pausa tras una mano con `steps` pasos de recuento. */
export function handPauseMs(steps: number, pause: HandPause = DEFAULT_HAND_PAUSE): number {
  return Math.min(pause.baseMs + pause.perStepMs * steps, pause.maxMs);
}

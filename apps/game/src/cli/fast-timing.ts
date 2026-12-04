// Tiempos cortos para las herramientas de desarrollo: la partida dura segundos y el flujo es el
// mismo de producción (turnos, retardos de bot, pausa entre manos y cierre de la sala).
import { DEFAULT_TABLE_TIMING, type TableTiming } from '../table/table-session.js';

export const FAST_TIMING: TableTiming = {
  turnMs: 5_000,
  botDelayMinMs: 1,
  botDelayMaxMs: 5,
  handPause: { baseMs: 20, perStepMs: 5, maxMs: 40 },
  emptyRoomMs: 5_000,
  finishedLingerMs: 200,
};

/**
 * Para las pruebas E2E con navegador (`pnpm test:e2e`): bots rápidos, pero el turno, el fin de mano
 * (D29) y la pausa sin jugadores (D20) duran lo de producción, para que se vean en pantalla.
 */
export const E2E_TIMING: TableTiming = {
  ...DEFAULT_TABLE_TIMING,
  botDelayMinMs: 50,
  botDelayMaxMs: 150,
};

export const TIMINGS = { fast: FAST_TIMING, e2e: E2E_TIMING } as const;

export function isTimingName(name: string): name is keyof typeof TIMINGS {
  return Object.hasOwn(TIMINGS, name);
}

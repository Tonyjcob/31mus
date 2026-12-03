// Tiempos cortos para las herramientas de desarrollo: la partida dura segundos y el flujo es el
// mismo de producción (turnos, retardos de bot, pausa entre manos y cierre de la sala).
import type { TableTiming } from '../table/table-session.js';

export const FAST_TIMING: TableTiming = {
  turnMs: 5_000,
  botDelayMinMs: 1,
  botDelayMaxMs: 5,
  handPause: { baseMs: 20, perStepMs: 5, maxMs: 40 },
  emptyRoomMs: 5_000,
  finishedLingerMs: 200,
};

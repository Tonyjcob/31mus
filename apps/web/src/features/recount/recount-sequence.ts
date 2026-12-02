// Recuento paso a paso del fin de mano (D28, D29). Los pasos salen de los eventos del servidor
// (`lanceCounted` y los `pointsScored` que lo siguen): quién se lleva cada lance y con qué cartas
// lo dice el servidor; la web solo lo enseña. Cada paso se ve 2 s y después queda el fin de mano
// de siempre; «Ver todo» y `prefers-reduced-motion` lo enseñan todo a la vez.
import type { Card, Lance, PerSeat, Score, Seat, Team } from '@31mus/engine';
import { HAND_PAUSE_PER_STEP_MS } from '@31mus/shared';

import type { TimelineItem } from '../../store/table-state';
import type { CardMark } from '../../ui/Card';
import { handItems, teamSide } from '../panel/panel-model';

export interface RecountStep {
  /** Id del `lanceCounted` en el historial: clave estable del paso. */
  readonly id: number;
  readonly lance: Lance;
  readonly team: Team;
  /** Tantos que suben al marcador con este paso (ya topados en 40 por el servidor). */
  readonly points: number;
  /** Por asiento, las cartas que deciden el lance (vacío en los demás). */
  readonly cards: PerSeat<readonly Card[]>;
  /** El paso es un órdago querido. */
  readonly ordago: boolean;
  /** Con este paso una pareja llega a 40 y el juego se cierra: no hay más pasos. */
  readonly closesGame: boolean;
}

/** Los pasos del recuento de la mano en curso, en orden; vacío si no hay o no se sabe. */
export function recountSequence(timeline: readonly TimelineItem[]): readonly RecountStep[] {
  const steps: RecountStep[] = [];
  let ordago = false;
  let open = false;
  for (const { id, event } of handItems(timeline)) {
    const last = steps.at(-1);
    switch (event.type) {
      case 'ordagoResolved':
        ordago = true;
        break;
      case 'lanceCounted':
        steps.push({
          id,
          lance: event.lance,
          team: event.team,
          points: 0,
          cards: event.cards,
          ordago,
          closesGame: false,
        });
        ordago = false;
        open = true;
        break;
      case 'pointsScored':
        // Solo los tantos de ese lance que van tras el paso; las negadas de la mano no.
        if (open && last?.lance === event.lance && last.team === event.team) {
          steps[steps.length - 1] = { ...last, points: last.points + event.points };
        }
        break;
      case 'gameWon':
        if (open && last !== undefined) steps[steps.length - 1] = { ...last, closesGame: true };
        break;
      case 'handEnded':
        open = false;
        break;
      default:
        break;
    }
  }
  return steps;
}

export type RecountStage =
  { readonly kind: 'step'; readonly index: number } | { readonly kind: 'done' };

export const RECOUNT_DONE: RecountStage = { kind: 'done' };

/** Cuándo terminó la mano según el reloj local (`handEnded`), o `null` si no se sabe. */
export function handEndedAt(timeline: readonly TimelineItem[]): number | null {
  return handItems(timeline).findLast((item) => item.event.type === 'handEnded')?.at ?? null;
}

/**
 * El paso que toca enseñar `now`: uno cada 2 s desde el fin de la mano, el mismo ritmo con el que
 * el servidor alarga la pausa (D29). Con `showAll`, sin pasos o sin saber cuándo acabó: todo.
 */
export function recountStage(
  steps: readonly RecountStep[],
  endedAt: number | null,
  now: number,
  showAll: boolean,
): RecountStage {
  if (showAll || endedAt === null || steps.length === 0) return RECOUNT_DONE;
  const index = Math.floor(Math.max(0, now - endedAt) / HAND_PAUSE_PER_STEP_MS);
  return index < steps.length ? { kind: 'step', index } : RECOUNT_DONE;
}

/** El paso que se enseña ahora, o `null` si ya se ve todo. */
export function currentStep(
  steps: readonly RecountStep[],
  stage: RecountStage,
): RecountStep | null {
  return stage.kind === 'step' ? (steps[stage.index] ?? null) : null;
}

/** Marcador por pareja en este momento: el final menos lo de los pasos que aún no se han visto. */
export function scoreAt(final: Score, steps: readonly RecountStep[], stage: RecountStage): Score {
  if (stage.kind === 'done') return final;
  const score: [number, number] = [final[0], final[1]];
  for (const step of steps.slice(stage.index + 1)) score[step.team] -= step.points;
  return score;
}

/** Juegos ganados en este momento: el que cierra un paso aún no visto no cuenta todavía. */
export function gamesAt(final: Score, steps: readonly RecountStep[], stage: RecountStage): Score {
  if (stage.kind === 'done') return final;
  const games: [number, number] = [final[0], final[1]];
  for (const step of steps.slice(stage.index + 1)) if (step.closesGame) games[step.team] -= 1;
  return games;
}

/** Cómo se pinta una carta enseñada: resaltada con el color de quien cobra, o apagada. */
export type { CardMark };

export function cardMark(
  step: RecountStep | null,
  anchor: Seat,
  seat: Seat,
  card: Card,
): CardMark | undefined {
  if (step === null) return undefined;
  return step.cards[seat].includes(card) ? teamSide(step.team, anchor) : 'dim';
}

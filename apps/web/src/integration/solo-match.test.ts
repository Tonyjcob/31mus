// Partida `solo` completa con el cliente y el store reales contra el servidor de juego real
// (ADR-0006 §11). El jugador humano juega siempre la primera acción legal que le manda el servidor.
import type { GameEvent, PlayerView } from '@31mus/engine';
import { describe, expect, inject, it } from 'vitest';

import {
  gamesAt,
  recountSequence,
  scoreAt,
  type RecountStage,
} from '../features/recount/recount-sequence';
import { GameClient, type ClientDeps } from '../net/game-client';
import { colyseusMatchmaker } from '../net/room-port';
import { memoryStore, type KeyValueStore } from '../net/storage';
import type { TimelineItem } from '../store/table-state';
import { createTableStore } from '../store/table-store';

declare module 'vitest' {
  interface ProvidedContext {
    gameUrl: string;
  }
}

type TableStore = ReturnType<typeof createTableStore>;

interface Player {
  readonly store: TableStore;
  readonly warnings: string[];
  readonly deps: ClientDeps;
}

function player(session: KeyValueStore = memoryStore()): Player {
  const store = createTableStore();
  const warnings: string[] = [];
  return {
    store,
    warnings,
    deps: {
      matchmaker: colyseusMatchmaker(inject('gameUrl')),
      session,
      onEvent: (event, receivedAt) => {
        store.getState().dispatch(event, receivedAt);
      },
      warn: (message) => warnings.push(message),
    },
  };
}

/** Juega la primera acción legal cada vez que le toca, hasta que `until` se cumple. */
function playUntil(
  client: GameClient,
  store: TableStore,
  until: () => boolean,
  timeoutMs = 90_000,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      unsubscribe();
      reject(new Error('La partida no avanzó a tiempo'));
    }, timeoutMs);
    const step = (): void => {
      if (until()) {
        clearTimeout(timer);
        unsubscribe();
        resolve();
        return;
      }
      const { match, pendingAction } = store.getState();
      const action = match?.legal[0];
      if (match !== null && action !== undefined && pendingAction === null) {
        client.act(action, match.version);
      }
    };
    const unsubscribe = store.subscribe(step);
    step();
  });
}

/** Lo último que dijo el servidor de una mano antes de acabarla. */
interface BeforeEnd {
  readonly hand: number;
  readonly version: number;
  readonly scores: PlayerView['scores'];
  readonly gamesWon: PlayerView['gamesWon'];
}

const FIRST_STEP: RecountStage = { kind: 'step', index: 0 };
const TEAMS = [0, 1] as const;

function pointsOf(
  events: readonly GameEvent[],
  keep: (e: GameEvent & { type: 'pointsScored' }) => boolean,
) {
  const total: [number, number] = [0, 0];
  for (const e of events) if (e.type === 'pointsScored' && keep(e)) total[e.team] += e.points;
  return total;
}

/**
 * Lo que cuenta la web al acabar la mano (D28) frente a lo que mandó el servidor: un paso por lance
 * contado, con sus tantos, y el marcador y los juegos de antes del recuento.
 */
interface HandEnd {
  readonly before: BeforeEnd;
  readonly view: PlayerView;
  readonly timeline: readonly TimelineItem[];
}

function checkRecount({ before, view, timeline }: HandEnd): number {
  // La primera mano empieza antes de que el cliente escuche: entonces es toda la línea de tiempo.
  const start = Math.max(0, timeline.map((t) => t.event.type).lastIndexOf('handStarted'));
  const hand = timeline.slice(start).map((t) => t.event);
  const steps = recountSequence(timeline);
  expect(steps.map((s) => [s.lance, s.team])).toEqual(
    hand.flatMap((e) => (e.type === 'lanceCounted' ? [[e.lance, e.team]] : [])),
  );
  for (const step of steps) {
    const scored = pointsOf(
      hand,
      (e) => (e.reason === 'recuento' || e.reason === 'ordago') && e.lance === step.lance,
    );
    expect(step.points).toBe(scored[step.team]);
  }
  const first = steps[0];
  if (first === undefined) return 0;
  // Antes del primer paso: el marcador de la última vista más lo apostado en la última jugada.
  const last = timeline.filter((t) => t.version > before.version).map((t) => t.event);
  const betting = pointsOf(last, (e) => e.reason === 'negada' || e.reason === 'deje');
  const shown = scoreAt(view.scores, steps, FIRST_STEP);
  const games = gamesAt(view.gamesWon, steps, FIRST_STEP);
  const own = (team: number, n: number) => (first.team === team ? n : 0);
  expect(TEAMS.map((t) => shown[t] - own(t, first.points))).toEqual(
    TEAMS.map((t) => before.scores[t] + betting[t]),
  );
  expect(TEAMS.map((t) => games[t] - own(t, first.closesGame ? 1 : 0))).toEqual([
    ...before.gamesWon,
  ]);
  return steps.length;
}

/** Guarda cada fin de mano con lo último que dijo el servidor antes, para comprobarlo después. */
function watchHandEnds(store: TableStore) {
  const ends: HandEnd[] = [];
  let before: BeforeEnd | null = null;
  const stop = store.subscribe(({ match, timeline }) => {
    if (match === null) return;
    const { view, version } = match;
    if (view.phase.kind !== 'handOver') {
      before = { hand: view.handNumber, version, scores: view.scores, gamesWon: view.gamesWon };
      return;
    }
    if (before?.hand !== view.handNumber) return;
    ends.push({ before, view, timeline });
    before = null;
  });
  return { ends, stop };
}

const IDENTITY = { userId: 'integracion-1', nickname: 'Integración' };

describe('partida solo contra el servidor real', () => {
  it('se juega de principio a fin y la vista final cuadra con los eventos', async () => {
    const { store, warnings, deps } = player();
    const handEnds = watchHandEnds(store);
    const client = await GameClient.createSolo(deps, IDENTITY, {
      partner: 'abuelo',
      rivals: ['pollo', 'faraona'],
    });

    await playUntil(
      client,
      store,
      () => (store.getState().match?.view.matchWinner ?? null) !== null,
    );

    const { match, timeline, room, you, pendingAction } = store.getState();
    expect(you).toEqual({ role: 'player', seat: 0, code: null });
    expect(room?.seats.map((s) => s.personaId)).toEqual(['', 'pollo', 'abuelo', 'faraona']);
    const events = timeline.map((t) => t.event);
    const matchWon = events.find((e) => e.type === 'matchWon');
    expect(matchWon?.type === 'matchWon' && matchWon.team).toBe(match?.view.matchWinner);
    const gamesWon = [0, 1].map(
      (team) => events.filter((e) => e.type === 'gameWon' && e.team === team).length,
    );
    expect(match?.view.gamesWon).toEqual(gamesWon);
    expect(pendingAction).toBeNull();
    expect(warnings).toEqual([]);
    // Cada mano se ha contado paso a paso igual que la contó el servidor.
    handEnds.stop();
    const stepsPerHand = handEnds.ends.map(checkRecount);
    expect(stepsPerHand.length).toBeGreaterThan(0);
    expect(stepsPerHand.some((n) => n > 0)).toBe(true);
    await client.leave();
  });

  it('al recargar a mitad de mano se recupera el asiento y se puede seguir jugando', async () => {
    const session = memoryStore();
    const first = player(session);
    const client = await GameClient.createSolo(first.deps, {
      ...IDENTITY,
      userId: 'integracion-2',
    });
    await playUntil(client, first.store, () => (first.store.getState().match?.version ?? 0) >= 5);

    // Una pestaña nueva con la misma sesión: el token o, si no vale, la entrada por userId.
    const second = player(session);
    const resumed = await GameClient.resume(second.deps, client.roomId, {
      ...IDENTITY,
      userId: 'integracion-2',
    });
    const reached = (first.store.getState().match?.version ?? 0) + 5;
    await playUntil(resumed, second.store, () => {
      const { match } = second.store.getState();
      return match !== null && (match.version >= reached || match.view.matchWinner !== null);
    });
    expect(second.store.getState().you?.seat).toBe(0);
    expect(second.warnings).toEqual([]);
    await resumed.leave();
  });
});

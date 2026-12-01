// Partida `solo` completa con el cliente y el store reales contra el servidor de juego real
// (ADR-0006 §11). El jugador humano juega siempre la primera acción legal que le manda el servidor.
import { describe, expect, inject, it } from 'vitest';

import { GameClient, type ClientDeps } from '../net/game-client';
import { colyseusMatchmaker } from '../net/room-port';
import { memoryStore, type KeyValueStore } from '../net/storage';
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

const IDENTITY = { userId: 'integracion-1', nickname: 'Integración' };

describe('partida solo contra el servidor real', () => {
  it('se juega de principio a fin y la vista final cuadra con los eventos', async () => {
    const { store, warnings, deps } = player();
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

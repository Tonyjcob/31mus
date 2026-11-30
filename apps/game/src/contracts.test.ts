// Contratos entre `shared` (lo que se acepta del cliente) y el motor (lo que es legal). `shared` no
// puede importar valores de `engine` (CLAUDE.md §4), así que la coherencia se comprueba aquí, donde
// se usan los dos.
import {
  FULL_DECK,
  MAX_BET,
  MIN_ENVIDO,
  SEATS,
  applyAction,
  createMatch,
  createSeededRng,
  getEventView,
  getLegalActions,
  getView,
  pendingSeats,
  startNextHand,
  type MatchState,
  type Viewer,
} from '@31mus/engine';
import {
  MAX_ACTION_AMOUNT,
  actionSchema,
  cardSchema,
  gameEventSchema,
  gameViewMessageSchema,
} from '@31mus/shared';
import { describe, expect, it } from 'vitest';

describe('contratos shared ↔ engine', () => {
  it('el tope de cantidades del protocolo es el MAX_BET del motor', () => {
    expect(MAX_ACTION_AMOUNT).toBe(MAX_BET);
  });

  it('el esquema admite todos los envites legales y nada por encima', () => {
    for (let amount = MIN_ENVIDO; amount <= MAX_BET; amount++) {
      expect(actionSchema.safeParse({ type: 'envido', amount }).success).toBe(true);
    }
    expect(actionSchema.safeParse({ type: 'envido', amount: MAX_BET + 1 }).success).toBe(false);
  });

  it('el esquema de cartas es exactamente la baraja del motor', () => {
    expect(cardSchema.options).toEqual([...FULL_DECK]);
    expect(cardSchema.safeParse('oros-8').success).toBe(false);
  });
});

const VIEWERS: readonly Viewer[] = [...SEATS, 'spectator'];

/** Juega una partida con acciones legales al azar y devuelve cada estado y sus eventos. */
function* randomMatch(seed: number) {
  const rng = createSeededRng(seed);
  let state: MatchState = createMatch({}, rng);
  yield { state, events: [] as const };
  while (state.matchWinner === null) {
    const step =
      state.hand.phase.kind === 'handOver'
        ? startNextHand(state, { rng })
        : (() => {
            const seats = pendingSeats(state);
            const seat = seats[rng.nextInt(seats.length)] ?? 0;
            const legal = getLegalActions(state, seat);
            const action = legal[rng.nextInt(legal.length)];
            if (action === undefined) throw new Error('sin acciones legales');
            return applyAction(state, seat, action, { rng });
          })();
    if (!step.ok) throw new Error(step.error.code);
    state = step.value.state;
    yield step.value;
  }
}

describe('lo que envía el servidor cumple los esquemas del cliente (ADR-0006 §1)', () => {
  it('todas las vistas y eventos de diez partidas completas, para cada destinatario', () => {
    let checked = 0;
    for (let seed = 1; seed <= 10; seed++) {
      for (const { state, events } of randomMatch(seed)) {
        for (const viewer of VIEWERS) {
          const message = {
            version: checked,
            view: getView(state, viewer),
            legal: viewer === 'spectator' ? [] : getLegalActions(state, viewer),
            deadline: null,
            serverNow: 0,
          };
          const view = gameViewMessageSchema.safeParse(message);
          expect(view.error).toBeUndefined();
          for (const event of events) {
            const visible = getEventView(event, viewer);
            if (visible !== null) expect(gameEventSchema.safeParse(visible).error).toBeUndefined();
          }
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });
});

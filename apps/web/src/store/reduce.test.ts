import { SERVER_MESSAGES } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import type { ClientEvent } from '../net/game-client';
import { AUTHOR, event, roomState, viewMessage } from '../testing/fixtures';
import { reduce, type TableAction } from './reduce';
import { createTableStore } from './table-store';
import {
  CHAT_LIMIT,
  INITIAL_TABLE_STATE,
  REACTION_TTL_MS,
  TIMELINE_LIMIT,
  type TableState,
} from './table-state';

function run(
  actions: readonly TableAction[],
  start: TableState = INITIAL_TABLE_STATE,
  now = 1_000,
) {
  return actions.reduce((state, action) => reduce(state, action, now), start);
}

const connection = (status: 'connecting' | 'open' | 'reconnecting' | 'closed'): ClientEvent => ({
  type: 'connection',
  payload: { status },
});
const view = (patch: Parameters<typeof viewMessage>[0] = {}): ClientEvent => ({
  type: SERVER_MESSAGES.view,
  payload: viewMessage(patch),
});
const sent = (actionId: string): ClientEvent => ({ type: 'action:sent', payload: { actionId } });

describe('conexión', () => {
  it('una mesa nueva empieza de cero y la reconexión conserva la partida', () => {
    const playing = run([connection('connecting'), connection('open'), view()]);
    expect(playing.connection).toBe('open');
    const dropped = run([connection('reconnecting'), connection('open')], playing);
    expect(dropped.match).toEqual(playing.match);
    const fresh = run([connection('closed'), connection('connecting')], playing);
    expect(fresh).toEqual({ ...INITIAL_TABLE_STATE, connection: 'connecting' });
  });

  it('al reconectar o cerrarse, la acción pendiente se olvida; al caerse, no', () => {
    const pending = run([connection('open'), sent('a')]);
    expect(run([connection('reconnecting')], pending).pendingAction).toBe('a');
    expect(run([connection('open')], pending).pendingAction).toBeNull();
    expect(run([connection('closed')], pending).pendingAction).toBeNull();
  });
});

describe('game:view', () => {
  it('sustituye vista, acciones legales y turno, y calcula el desfase del reloj', () => {
    const state = reduce(INITIAL_TABLE_STATE, view({ serverNow: 105_000 }), 100_000);
    expect(state.match).toMatchObject({ version: 1, deadline: 130_000 });
    expect(state.match?.legal).toEqual([{ type: 'mus' }, { type: 'corto' }]);
    expect(state.clockOffset).toBe(5_000);
  });

  it('ignora una vista con versión menor que la actual', () => {
    const v3 = run([view({ version: 3 })]);
    expect(run([view({ version: 2, legal: [] })], v3)).toBe(v3);
    expect(run([view({ version: 4, legal: [] })], v3).match?.legal).toEqual([]);
  });

  it('una vista con la misma versión refresca el plazo (reanudar tras una desconexión)', () => {
    const v3 = run([view({ version: 3, deadline: 130_000 })]);
    const resumed = run([view({ version: 3, deadline: 190_000 })], v3);
    expect(resumed.match).toMatchObject({ version: 3, deadline: 190_000 });
  });

  it('una vista nueva borra el error de sala', () => {
    const failed = run([{ type: SERVER_MESSAGES.error, payload: { code: 'SEAT_TAKEN' } }]);
    expect(failed.error).toBe('SEAT_TAKEN');
    expect(run([view()], failed).error).toBeNull();
  });
});

describe('game:events', () => {
  const events = (version: number, raws: Record<string, unknown>[]): ClientEvent => ({
    type: SERVER_MESSAGES.events,
    payload: { version, events: raws.map(event) },
  });

  it('añade al historial en orden, con id y versión, e ignora los repetidos', () => {
    const state = run([
      events(1, [{ type: 'musSpoken', seat: 1, choice: 'mus' }]),
      events(2, [
        { type: 'musSpoken', seat: 2, choice: 'corto' },
        { type: 'lanceStarted', lance: 'grande', speakers: [1, 2, 3, 0], declarations: null },
      ]),
      events(2, [{ type: 'handEnded' }]),
    ]);
    expect(state.timeline.map((t) => [t.id, t.version, t.event.type])).toEqual([
      [1, 1, 'musSpoken'],
      [2, 2, 'musSpoken'],
      [3, 2, 'lanceStarted'],
    ]);
    expect(state.eventsVersion).toBe(2);
  });

  it(`guarda como mucho los ${String(TIMELINE_LIMIT)} últimos eventos`, () => {
    const many = Array.from({ length: TIMELINE_LIMIT + 5 }, (_, i) =>
      events(i, [{ type: 'musSpoken', seat: 0, choice: 'mus' }]),
    );
    const state = run(many);
    expect(state.timeline).toHaveLength(TIMELINE_LIMIT);
    expect(state.timeline[0]?.version).toBe(5);
  });
});

describe('acciones propias', () => {
  const result = (payload: Record<string, unknown>): ClientEvent =>
    ({ type: SERVER_MESSAGES.actionResult, payload }) as ClientEvent;

  it('la respuesta a la pendiente la libera; la de otra no cambia nada', () => {
    const pending = run([sent('a')]);
    expect(run([result({ actionId: 'b', ok: true })], pending)).toBe(pending);
    expect(run([result({ actionId: 'a', ok: true })], pending).pendingAction).toBeNull();
  });

  it('STALE_VERSION no se enseña; NOT_YOUR_TURN e ILLEGAL_ACTION sí', () => {
    const pending = run([sent('a')]);
    const stale = run([result({ actionId: 'a', ok: false, code: 'STALE_VERSION' })], pending);
    expect(stale.actionError).toBeNull();
    for (const code of ['NOT_YOUR_TURN', 'ILLEGAL_ACTION']) {
      const failed = run([result({ actionId: 'a', ok: false, code })], pending);
      expect(failed.actionError).toBe(code);
      expect(run([{ type: 'ui:dismissError' }], failed).actionError).toBeNull();
    }
  });
});

describe('sala, asiento y espectadores', () => {
  it('room:you y la copia del estado de la sala', () => {
    const you = { role: 'spectator', seat: null, code: 'ABCDEF' } as const;
    const state = run([
      { type: SERVER_MESSAGES.you, payload: you },
      { type: 'room:state', payload: roomState('paused') },
    ]);
    expect(state.you).toEqual(you);
    expect(state.room?.status).toBe('paused');
    expect(state.room?.seats.map((s) => s.kind)).toEqual(['human', 'bot', 'bot', 'bot']);
  });
});

describe('chat', () => {
  const chat = (id: string): ClientEvent => ({
    type: SERVER_MESSAGES.chat,
    payload: { id, from: AUTHOR, text: `hola ${id}`, at: 1 },
  });

  it('suma no leídos solo con la pestaña cerrada; abrirla los pone a cero', () => {
    const closed = run([chat('1'), chat('2')]);
    expect(closed.unread).toBe(2);
    const open = run([{ type: 'ui:chatOpen', payload: { open: true } }, chat('3')], closed);
    expect(open.unread).toBe(0);
    expect(run([{ type: 'ui:chatOpen', payload: { open: false } }, chat('4')], open).unread).toBe(
      1,
    );
  });

  it(`guarda los ${String(CHAT_LIMIT)} últimos mensajes`, () => {
    const state = run(Array.from({ length: CHAT_LIMIT + 1 }, (_, i) => chat(String(i))));
    expect(state.chat).toHaveLength(CHAT_LIMIT);
    expect(state.chat[0]?.id).toBe('1');
  });
});

describe('reacciones', () => {
  it('cada reacción flota un tiempo y después se limpia', () => {
    const reaction: ClientEvent = {
      type: SERVER_MESSAGES.reaction,
      payload: { from: AUTHOR, emoji: '😂', at: 1 },
    };
    const shown = reduce(INITIAL_TABLE_STATE, reaction, 1_000);
    expect(shown.reactions).toEqual([
      { id: 1, from: AUTHOR, emoji: '😂', expiresAt: 1_000 + REACTION_TTL_MS },
    ]);
    expect(reduce(shown, { type: 'ui:pruneReactions' }, 2_000)).toBe(shown);
    expect(reduce(shown, { type: 'ui:pruneReactions' }, 1_000 + REACTION_TTL_MS).reactions).toEqual(
      [],
    );
  });
});

describe('store de Zustand', () => {
  it('pasa cada acción por el reductor y se puede reiniciar', () => {
    const store = createTableStore();
    store.getState().dispatch(view({ serverNow: 2_000 }), 1_000);
    expect(store.getState().clockOffset).toBe(1_000);
    store.getState().dispatch({ type: 'ui:reset' });
    expect(store.getState().match).toBeNull();
    expect(typeof store.getState().dispatch).toBe('function');
  });
});

describe('resultados de cada juego', () => {
  const gameOver = (
    version: number,
    gameNumber: number,
    scores: [number, number],
    gameWinner: 0 | 1 | null,
  ) => view({ version, view: { gameNumber, scores, phase: { kind: 'handOver', gameWinner } } });

  it('guarda el marcador final de cada juego una sola vez', () => {
    const state = run([
      gameOver(1, 1, [12, 8], null),
      gameOver(2, 1, [40, 22], 0),
      gameOver(3, 1, [40, 22], 0),
      view({ version: 4, view: { gameNumber: 2, scores: [0, 0] } }),
      gameOver(5, 2, [31, 40], 1),
    ]);
    expect(state.games).toEqual([
      { gameNumber: 1, scores: [40, 22], winner: 0 },
      { gameNumber: 2, scores: [31, 40], winner: 1 },
    ]);
  });
});

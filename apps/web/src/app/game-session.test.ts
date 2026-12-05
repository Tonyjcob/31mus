import { CLIENT_MESSAGES, SERVER_MESSAGES } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import type { ClientEvent } from '../net/game-client';
import { memoryStore } from '../net/storage';
import { FakeRoom, fakeMatchmaker } from '../testing/fake-room';
import { fakeRoomsApi } from '../testing/fake-rooms';
import { viewMessage } from '../testing/fixtures';
import { GameSession } from './game-session';

const IDENTITY = { userId: 'u-42', nickname: 'Invitado 0042' };

function setup(room = new FakeRoom(), rooms = fakeRoomsApi()) {
  const matchmaker = fakeMatchmaker(room);
  const events: ClientEvent[] = [];
  const session = new GameSession({
    matchmaker,
    session: memoryStore(),
    identity: () => IDENTITY,
    dispatch: (event) => events.push(event),
    personas: () => Promise.resolve([]),
    rooms,
    now: () => 1_000,
    warn: () => undefined,
  });
  return { room, matchmaker, events, session, rooms };
}

function actions(room: FakeRoom): unknown[] {
  return room.sent
    .filter((m) => m.type === CLIENT_MESSAGES.action)
    .map((m) => (m.payload as { action: unknown }).action);
}

function answer(room: FakeRoom, index: number, ok = true) {
  const sent = room.sent.filter((m) => m.type === CLIENT_MESSAGES.action)[index];
  const { actionId } = sent?.payload as { actionId: string };
  room.message(
    SERVER_MESSAGES.actionResult,
    ok ? { actionId, ok: true } : { actionId, ok: false, code: 'ILLEGAL_ACTION' },
  );
}

describe('GameSession', () => {
  it('crea la mesa solo y entrega los mensajes al store', async () => {
    const { session, events, room } = setup();
    expect(session.roomId).toBeNull();
    expect(await session.startSolo()).toBe('sala-1');
    expect(session.roomId).toBe('sala-1');
    room.message(SERVER_MESSAGES.view, viewMessage());
    expect(events.map((e) => e.type)).toContain(SERVER_MESSAGES.view);
  });

  it('sin mesa no envía nada', () => {
    const { session } = setup();
    expect(session.act({ type: 'mus' }, 1)).toBe(false);
    expect(session.cortoAndEnvido(2, 1)).toBe(false);
    expect(session.sendChat('hola')).toBe(false);
  });

  it('una mesa nueva cierra la anterior', async () => {
    const { session, room } = setup();
    await session.startSolo();
    await session.startSolo();
    expect(room.left).toBe(true);
  });

  it('recuperar la mesa abierta no hace nada; dos intentos seguidos comparten el mismo', async () => {
    const { session, matchmaker } = setup();
    await Promise.all([session.resume('sala-1'), session.resume('sala-1')]);
    expect(matchmaker.calls.filter((c) => c.kind === 'joinById')).toHaveLength(1);
    await session.resume('sala-1');
    expect(matchmaker.calls.filter((c) => c.kind === 'joinById')).toHaveLength(1);
  });

  it('recuperar otra mesa sale de la actual', async () => {
    const { session, room } = setup(new FakeRoom('sala-9', 'sala-9:token'));
    await session.startSolo();
    await session.resume('sala-1');
    expect(room.left).toBe(true);
  });

  describe('corto y envido (D11)', () => {
    it('manda el corte y, cuando la vista nueva lo trae, el envite', async () => {
      const { session, room } = setup();
      await session.startSolo();
      room.message(SERVER_MESSAGES.view, viewMessage({ version: 3 }));
      expect(session.cortoAndEnvido(5, 3)).toBe(true);
      answer(room, 0);
      // Aún no es legal: se espera.
      room.message(SERVER_MESSAGES.view, viewMessage({ version: 3 }));
      expect(actions(room)).toEqual([{ type: 'corto' }]);
      room.message(
        SERVER_MESSAGES.view,
        viewMessage({ version: 4, legal: [{ type: 'paso' }, { type: 'envido', amount: 5 }] }),
      );
      expect(actions(room)).toEqual([{ type: 'corto' }, { type: 'envido', amount: 5 }]);
    });

    it('si la vista llega antes de la respuesta, el envite sale con la respuesta', async () => {
      const { session, room } = setup();
      await session.startSolo();
      session.cortoAndEnvido(2, 3);
      room.message(
        SERVER_MESSAGES.view,
        viewMessage({ version: 4, legal: [{ type: 'envido', amount: 2 }] }),
      );
      expect(actions(room)).toHaveLength(1);
      answer(room, 0);
      expect(actions(room)).toEqual([{ type: 'corto' }, { type: 'envido', amount: 2 }]);
    });

    it('se pierde si el corte falla o la vista nueva no trae el envite', async () => {
      const { session, room } = setup();
      await session.startSolo();
      session.cortoAndEnvido(2, 3);
      answer(room, 0, false);
      room.message(
        SERVER_MESSAGES.view,
        viewMessage({ version: 4, legal: [{ type: 'envido', amount: 2 }] }),
      );
      expect(actions(room)).toEqual([{ type: 'corto' }]);

      session.cortoAndEnvido(2, 4);
      answer(room, 1);
      room.message(SERVER_MESSAGES.view, viewMessage({ version: 5, legal: [{ type: 'mus' }] }));
      room.message(
        SERVER_MESSAGES.view,
        viewMessage({ version: 6, legal: [{ type: 'envido', amount: 2 }] }),
      );
      expect(actions(room)).toEqual([{ type: 'corto' }, { type: 'corto' }]);
    });
  });

  it('envía el chat de la mesa abierta', async () => {
    const { session, room } = setup();
    await session.startSolo();
    expect(session.sendChat('hola')).toBe(true);
    expect(room.sent.at(-1)).toEqual({ type: CLIENT_MESSAGES.chat, payload: { text: 'hola' } });
  });

  describe('salas casuales', () => {
    it('crea la sala y sienta al creador en el 0; en solo no hace falta', async () => {
      const { room, matchmaker, session } = setup();
      await expect(session.createRoom({ mode: '2v2', visibility: 'private' })).resolves.toBe(
        'sala-1',
      );
      expect(matchmaker.calls[0]).toEqual({
        kind: 'create',
        arg: { ...IDENTITY, mode: '2v2', visibility: 'private' },
      });
      expect(room.sent).toContainEqual({ type: CLIENT_MESSAGES.takeSeat, payload: { seat: 0 } });
      const solo = setup();
      await solo.session.createRoom({ mode: 'solo' });
      expect(solo.room.sent.filter((m) => m.type === CLIENT_MESSAGES.takeSeat)).toEqual([]);
    });

    it('entra como jugador si la sala del código espera gente y a mirar si ya se juega', async () => {
      const rooms = fakeRoomsApi([], {
        K7M4QX: { roomId: 'espera', status: 'lobby' },
        ABC234: { roomId: 'juego', status: 'playing' },
      });
      const { matchmaker, session } = setup(new FakeRoom(), rooms);
      await expect(session.joinByCode('k7m4qx')).resolves.toMatchObject({ ok: true });
      await session.joinByCode('ABC234');
      expect(matchmaker.calls.map((c) => c.arg)).toEqual([
        { roomId: 'espera', ...IDENTITY, role: 'player', code: 'K7M4QX' },
        { roomId: 'juego', ...IDENTITY, role: 'spectator', code: 'ABC234' },
      ]);
      await expect(session.joinByCode('ZZZZZZ')).resolves.toEqual({
        ok: false,
        code: 'WRONG_CODE',
      });
      expect(matchmaker.calls).toHaveLength(2);
    });

    it('cambia de asiento, se levanta y lista las salas', async () => {
      const rooms = fakeRoomsApi([]);
      const { room, session } = setup(new FakeRoom(), rooms);
      await session.joinRoom('sala-1', { role: 'player', code: null });
      session.takeSeat(2);
      session.leaveSeat();
      expect(room.sent.map((m) => m.type)).toEqual([
        CLIENT_MESSAGES.takeSeat,
        CLIENT_MESSAGES.leaveSeat,
      ]);
      await expect(session.loadRooms()).resolves.toEqual([]);
    });
  });
});

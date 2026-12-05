import { CLIENT_MESSAGES, SERVER_MESSAGES } from '@31mus/shared';
import { describe, expect, it, vi } from 'vitest';

import { FakeRoom, fakeMatchmaker } from '../testing/fake-room';
import { roomState, viewMessage } from '../testing/fixtures';
import {
  GameClient,
  TABLE_SESSION_KEY,
  roomErrorCode,
  type ClientDeps,
  type ClientEvent,
} from './game-client';
import { memoryStore, type KeyValueStore } from './storage';

const IDENTITY = { userId: 'u-42', nickname: 'Invitado 0042' };
const UUIDS = ['3f1c2a8e-6b7d-4e0f-9a1b-2c3d4e5f6a7b', '9d2b6c1a-1111-4e0f-8a1b-2c3d4e5f6a7c'];

function setup(options: Parameters<typeof fakeMatchmaker>[1] = {}, session = memoryStore()) {
  const room = new FakeRoom();
  const events: ClientEvent[] = [];
  const warnings: string[] = [];
  let next = 0;
  const deps: ClientDeps = {
    matchmaker: fakeMatchmaker(room, options),
    session,
    onEvent: (event) => events.push(event),
    now: () => 1_000,
    uuid: () => UUIDS[next++] ?? 'sin-uuid',
    warn: (message) => warnings.push(message),
  };
  return { room, events, warnings, deps, session };
}

function types(events: readonly ClientEvent[]): string[] {
  return events.map((e) => (e.type === 'connection' ? `connection:${e.payload.status}` : e.type));
}

describe('crear una mesa solo', () => {
  it('pide la sala solo con la identidad y los personajes, y guarda el token en la sesión', async () => {
    const { deps, events, session } = setup();
    const client = await GameClient.createSolo(deps, IDENTITY, { partner: 'abuelo' });
    expect(client.roomId).toBe('sala-1');
    expect((deps.matchmaker as ReturnType<typeof fakeMatchmaker>).calls).toEqual([
      { kind: 'create', arg: { ...IDENTITY, mode: 'solo', bots: { partner: 'abuelo' } } },
    ]);
    expect(types(events)).toEqual(['connection:connecting', 'connection:open']);
    expect(JSON.parse(session.get(TABLE_SESSION_KEY) ?? '')).toEqual({
      roomId: 'sala-1',
      token: 'sala-1:token',
      role: 'player',
      code: null,
    });
  });
});

describe('salas casuales', () => {
  it('el creador de una privada guarda el código que le llega en room:you', async () => {
    const { deps, room, session } = setup();
    await GameClient.create(deps, IDENTITY, { mode: '2v2', visibility: 'private' });
    room.message(SERVER_MESSAGES.you, { role: 'player', seat: null, code: 'K7M4QX' });
    expect(JSON.parse(session.get(TABLE_SESSION_KEY) ?? '')).toMatchObject({
      role: 'player',
      code: 'K7M4QX',
    });
  });

  it('quien entra a mirar con código vuelve igual si su token ya no vale', async () => {
    const { deps, session } = setup();
    await GameClient.join(deps, 'sala-1', IDENTITY, { role: 'spectator', code: 'K7M4QX' });
    const matchmaker = deps.matchmaker as ReturnType<typeof fakeMatchmaker>;
    await GameClient.resume(deps, 'sala-1', IDENTITY);
    expect(matchmaker.calls.map((c) => c.kind)).toEqual(['joinById', 'reconnect', 'joinById']);
    expect(matchmaker.calls[2]?.arg).toEqual({
      roomId: 'sala-1',
      ...IDENTITY,
      role: 'spectator',
      code: 'K7M4QX',
    });
    expect(session.get(TABLE_SESSION_KEY)).toContain('spectator');
  });

  it('se levanta del asiento', async () => {
    const { deps, room } = setup();
    const client = await GameClient.join(deps, 'sala-1', IDENTITY, { role: 'player', code: null });
    client.leaveSeat();
    expect(room.sent).toContainEqual({ type: CLIENT_MESSAGES.leaveSeat, payload: {} });
  });
});

describe('mensajes del servidor', () => {
  it('entrega los mensajes válidos y el estado de la sala', async () => {
    const { deps, room, events } = setup();
    await GameClient.createSolo(deps, IDENTITY);
    room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
    room.message(SERVER_MESSAGES.view, viewMessage());
    room.state(roomState());
    expect(types(events).slice(2)).toEqual(['room:you', 'game:view', 'room:state']);
  });

  it('descarta lo que no cumple el esquema o no conoce, y lo registra una vez', async () => {
    const { deps, room, events, warnings } = setup();
    await GameClient.createSolo(deps, IDENTITY);
    room.message(SERVER_MESSAGES.view, { ...viewMessage(), legal: [{ type: 'trampa' }] });
    room.message('cartas:de-todos', {});
    room.state({ mode: 'solo' });
    expect(types(events)).toEqual(['connection:connecting', 'connection:open']);
    expect(warnings).toHaveLength(3);
    expect(warnings[0]).toContain('game:view');
    expect(warnings[1]).toContain('cartas:de-todos');
  });
});

describe('acciones', () => {
  it('manda actionId y versión; una segunda acción sin respuesta no sale', async () => {
    const { deps, room, events } = setup();
    const client = await GameClient.createSolo(deps, IDENTITY);
    expect(client.act({ type: 'mus' }, 4)).toBe(UUIDS[0]);
    expect(client.act({ type: 'corto' }, 4)).toBeNull();
    expect(room.sent).toEqual([
      {
        type: CLIENT_MESSAGES.action,
        payload: { actionId: UUIDS[0], version: 4, action: { type: 'mus' } },
      },
    ]);
    expect(types(events)).toContain('action:sent');
  });

  it('la respuesta a la acción pendiente libera el envío; la de otra no', async () => {
    const { deps, room } = setup();
    const client = await GameClient.createSolo(deps, IDENTITY);
    client.act({ type: 'mus' }, 4);
    room.message(SERVER_MESSAGES.actionResult, { actionId: 'otra', ok: true });
    expect(client.act({ type: 'corto' }, 4)).toBeNull();
    room.message(SERVER_MESSAGES.actionResult, {
      actionId: UUIDS[0],
      ok: false,
      code: 'STALE_VERSION',
    });
    expect(client.act({ type: 'corto' }, 5)).toBe(UUIDS[1]);
  });

  it('valida asiento, chat y reacciones antes de enviarlos', async () => {
    const { deps, room } = setup();
    const client = await GameClient.createSolo(deps, IDENTITY);
    client.takeSeat(2);
    expect(client.sendChat('  hola  ')).toBe(true);
    expect(client.sendChat('')).toBe(false);
    expect(client.sendChat('x'.repeat(201))).toBe(false);
    client.react('🔥');
    expect(room.sent).toEqual([
      { type: CLIENT_MESSAGES.takeSeat, payload: { seat: 2 } },
      { type: CLIENT_MESSAGES.chat, payload: { text: 'hola' } },
      { type: CLIENT_MESSAGES.reaction, payload: { emoji: '🔥' } },
    ]);
  });
});

describe('conexión', () => {
  it('caída, reconexión y fin de la sala; al reconectar se puede volver a actuar', async () => {
    const { deps, room, events, session } = setup();
    const client = await GameClient.createSolo(deps, IDENTITY);
    client.act({ type: 'mus' }, 1);
    room.drop();
    room.reconnect();
    expect(client.act({ type: 'corto' }, 2)).toBe(UUIDS[1]);
    room.serverLeave(4000);
    expect(types(events).filter((t) => t.startsWith('connection'))).toEqual([
      'connection:connecting',
      'connection:open',
      'connection:reconnecting',
      'connection:open',
      'connection:closed',
    ]);
    expect(session.get(TABLE_SESSION_KEY)).toBeNull();
  });

  it('salir olvida la mesa', async () => {
    const { deps, room, session } = setup();
    const client = await GameClient.createSolo(deps, IDENTITY);
    await client.leave();
    expect(room.left).toBe(true);
    expect(session.get(TABLE_SESSION_KEY)).toBeNull();
  });
});

describe('volver a una mesa tras recargar', () => {
  function savedSession(roomId: string, token: string): KeyValueStore {
    const session = memoryStore();
    session.set(TABLE_SESSION_KEY, JSON.stringify({ roomId, token }));
    return session;
  }

  it('con el token guardado de esa sala, reconecta', async () => {
    const { deps } = setup({ validToken: 'sala-1:token' }, savedSession('sala-1', 'sala-1:token'));
    await GameClient.resume(deps, 'sala-1', IDENTITY);
    const calls = (deps.matchmaker as ReturnType<typeof fakeMatchmaker>).calls;
    expect(calls.map((c) => c.kind)).toEqual(['reconnect']);
  });

  it('si el token ya no vale, o es de otra sala, entra otra vez por userId', async () => {
    for (const session of [
      savedSession('sala-1', 'viejo'),
      savedSession('otra', 'x'),
      memoryStore(),
    ]) {
      const { deps } = setup({}, session);
      await GameClient.resume(deps, 'sala-1', IDENTITY);
      const calls = (deps.matchmaker as ReturnType<typeof fakeMatchmaker>).calls;
      expect(calls.at(-1)).toEqual({
        kind: 'joinById',
        arg: { roomId: 'sala-1', ...IDENTITY, role: 'player' },
      });
    }
  });

  it('un dato de sesión corrupto cuenta como vacío', async () => {
    const session = memoryStore();
    session.set(TABLE_SESSION_KEY, '{roto');
    const { deps } = setup({}, session);
    await GameClient.resume(deps, 'sala-1', IDENTITY);
    const calls = (deps.matchmaker as ReturnType<typeof fakeMatchmaker>).calls;
    expect(calls.map((c) => c.kind)).toEqual(['joinById']);
  });

  it('si la sala ya no admite la entrada, el error lleva el código del servidor', async () => {
    const { deps } = setup({ joinError: 'NOT_IN_LOBBY' });
    const failure = await GameClient.resume(deps, 'sala-1', IDENTITY).catch((e: unknown) => e);
    expect(roomErrorCode(failure)).toBe('NOT_IN_LOBBY');
    expect(roomErrorCode(new Error('otra cosa'))).toBeNull();
  });
});

describe('valores por defecto', () => {
  it('usa el reloj, los UUID y la consola del navegador si no se inyectan', async () => {
    const room = new FakeRoom();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const received: number[] = [];
    const client = await GameClient.createSolo(
      {
        matchmaker: fakeMatchmaker(room),
        session: memoryStore(),
        onEvent: (_, at) => received.push(at),
      },
      IDENTITY,
    );
    expect(client.act({ type: 'mus' }, 0)).toMatch(/^[0-9a-f-]{36}$/);
    room.message('desconocido', {});
    expect(warn).toHaveBeenCalledOnce();
    expect(received.every((at) => at > 1_600_000_000_000)).toBe(true);
  });
});

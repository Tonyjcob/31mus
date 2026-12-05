// Buscar una sala privada por su código (`POST /rooms/code`) y límite de fallos por IP.
import {
  PRIVATE_CODE_MAX_FAILS,
  ROOM_BY_CODE_PATH,
  SERVER_MESSAGES,
  roomByCodeErrorSchema,
  roomByCodeResponseSchema,
} from '@31mus/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  TestClient,
  as,
  startTestServer,
  waitUntil,
  type TestBench,
} from '../testing/test-server.js';
import { requestIp } from './code-directory.js';

let bench: TestBench;

beforeAll(async () => {
  bench = await startTestServer();
});

afterEach(async () => {
  await bench.colyseus.cleanup();
});

afterAll(async () => {
  await bench.shutdown();
});

function lookup(body: unknown, ip: string) {
  return fetch(`http://127.0.0.1:${String(bench.port)}${ROOM_BY_CODE_PATH}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

async function privateRoom(): Promise<{ ana: TestClient; code: string }> {
  const ana = await TestClient.create(bench, as('ana', { mode: '2v2', visibility: 'private' }));
  const you = await ana.waitFor<{ code: string | null }>(SERVER_MESSAGES.you);
  return { ana, code: you.code ?? '' };
}

function otherCode(code: string): string {
  return code === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA';
}

describe('POST /rooms/code', () => {
  it('encuentra la sala con su código, también en minúsculas', async () => {
    const { ana, code } = await privateRoom();
    const res = await lookup({ code: code.toLowerCase() }, '10.0.0.1');
    expect(res.status).toBe(200);
    expect(roomByCodeResponseSchema.parse(await res.json())).toEqual({
      roomId: ana.roomId,
      status: 'lobby',
    });
  });

  it('responde 404 a un código que no es de ninguna sala y 400 a uno mal formado', async () => {
    const { code } = await privateRoom();
    const wrong = await lookup({ code: otherCode(code) }, '10.0.0.2');
    expect(wrong.status).toBe(404);
    expect(roomByCodeErrorSchema.parse(await wrong.json())).toEqual({ code: 'WRONG_CODE' });
    const bad = await lookup({ code: '¿?' }, '10.0.0.2');
    expect(bad.status).toBe(400);
  });

  it('tras el límite de fallos de una IP, rechaza incluso el código bueno', async () => {
    const { code } = await privateRoom();
    for (let i = 0; i < PRIVATE_CODE_MAX_FAILS.max; i++) {
      expect((await lookup({ code: otherCode(code) }, '10.0.0.3')).status).toBe(404);
    }
    const blocked = await lookup({ code }, '10.0.0.3');
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({ code: 'TOO_MANY_ATTEMPTS' });
    expect((await lookup({ code }, '10.0.0.4')).status).toBe(200);
  });

  it('el código deja de encontrarse cuando la sala se cierra', async () => {
    const { ana, code } = await privateRoom();
    await ana.leave();
    // Sin nadie, la sala se cierra sola; `getRoomById` no avisa en sus tipos de que puede faltar.
    const open = (): unknown => bench.colyseus.getRoomById(ana.roomId);
    await waitUntil(() => (open() === undefined ? true : undefined));
    expect((await lookup({ code }, '10.0.0.5')).status).toBe(404);
  });

  it('las salas públicas no tienen código que buscar', async () => {
    await TestClient.create(bench, as('ana', { mode: '2v2' }));
    expect((await lookup({ code: 'AAAAAA' }, '10.0.0.6')).status).toBe(404);
  });
});

describe('requestIp', () => {
  it('usa la primera IP de las cabeceras de proxy y, sin ellas, una clave común', () => {
    expect(requestIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }))).toBe('1.2.3.4');
    expect(requestIp(new Headers({ 'x-real-ip': '9.9.9.9' }))).toBe('9.9.9.9');
    expect(requestIp(new Headers())).toBe('desconocida');
  });
});

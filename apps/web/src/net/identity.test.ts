import { describe, expect, it } from 'vitest';

import { clockOffset, remainingMs, remainingSeconds } from './clock';
import { IDENTITY_KEY, loadIdentity, type IdentityRandom } from './identity';
import { browserLocal, browserSession, memoryStore, safeStore } from './storage';

const RANDOM: IdentityRandom = {
  randomUUID: () => '3f1c2a8e-6b7d-4e0f-9a1b-2c3d4e5f6a7b',
  randomInt: () => 42,
};

describe('identidad de desarrollo', () => {
  it('la primera visita crea un id y el apodo «Invitado NNNN»; la segunda lee lo mismo', () => {
    const store = memoryStore();
    const first = loadIdentity(store, RANDOM);
    expect(first).toEqual({
      userId: '3f1c2a8e-6b7d-4e0f-9a1b-2c3d4e5f6a7b',
      nickname: 'Invitado 0042',
    });
    const other: IdentityRandom = { randomUUID: () => 'otro', randomInt: () => 7 };
    expect(loadIdentity(store, other)).toEqual(first);
  });

  it('un dato corrupto o inválido se sustituye por uno nuevo', () => {
    for (const raw of ['{roto', JSON.stringify({ userId: 'con espacios', nickname: 'x' })]) {
      const store = memoryStore();
      store.set(IDENTITY_KEY, raw);
      expect(loadIdentity(store, RANDOM).nickname).toBe('Invitado 0042');
    }
  });

  it('el generador real da un UUID y un número de 4 cifras', () => {
    const identity = loadIdentity(memoryStore());
    expect(identity.userId).toMatch(/^[0-9a-f-]{36}$/);
    expect(identity.nickname).toMatch(/^Invitado \d{4}$/);
  });
});

describe('almacenamiento seguro', () => {
  it('si el navegador lanza, guarda en memoria para esta pestaña', () => {
    const store = safeStore(() => {
      throw new Error('SecurityError');
    });
    expect(store.get('k')).toBeNull();
    store.set('k', 'v');
    expect(store.get('k')).toBe('v');
    store.remove('k');
    expect(store.get('k')).toBeNull();
  });

  it('los almacenes del navegador usan localStorage y sessionStorage', () => {
    browserLocal.set('31mus.k', 'local');
    browserSession.set('31mus.k', 'sesión');
    expect(window.localStorage.getItem('31mus.k')).toBe('local');
    expect(window.sessionStorage.getItem('31mus.k')).toBe('sesión');
    browserLocal.remove('31mus.k');
    browserSession.remove('31mus.k');
    expect(browserLocal.get('31mus.k')).toBeNull();
  });

  it('si el navegador pierde un dato (otra pestaña lo borró), lo recuerda en memoria', () => {
    const store = safeStore(() => window.localStorage);
    store.set('31mus.borrado', 'v');
    window.localStorage.removeItem('31mus.borrado');
    expect(store.get('31mus.borrado')).toBe('v');
    store.remove('31mus.borrado');
  });

  it('si el navegador funciona, usa su almacenamiento', () => {
    const store = safeStore(() => window.localStorage);
    store.set('31mus.prueba', 'sí');
    expect(window.localStorage.getItem('31mus.prueba')).toBe('sí');
    store.remove('31mus.prueba');
    expect(window.localStorage.getItem('31mus.prueba')).toBeNull();
  });
});

describe('reloj del turno', () => {
  it('con el servidor adelantado o atrasado 5 s, los segundos que quedan son los correctos', () => {
    // El turno acaba 30 s después de `serverNow`; el cliente lo recibe en su instante 1000.
    for (const skew of [5_000, -5_000, 0]) {
      const serverNow = 1_000 + skew;
      const offset = clockOffset(serverNow, 1_000);
      const deadline = serverNow + 30_000;
      expect(remainingSeconds(deadline, offset, 1_000)).toBe(30);
      expect(remainingSeconds(deadline, offset, 11_000)).toBe(20);
      expect(remainingSeconds(deadline, offset, 30_500)).toBe(1);
      expect(remainingMs(deadline, offset, 40_000)).toBe(0);
    }
  });

  it('sin turno no hay cuenta atrás', () => {
    expect(remainingMs(null, 0, 0)).toBeNull();
    expect(remainingSeconds(null, 0, 0)).toBeNull();
  });
});

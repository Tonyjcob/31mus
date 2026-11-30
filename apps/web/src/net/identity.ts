// Identidad de desarrollo (ADR-0004 §3, ADR-0006 §8). Hasta H6 el cliente dice quién es: un id al
// azar y el apodo «Invitado 1234», guardados en este navegador. En H6 este módulo se sustituye por
// el ticket de juego de la API; el resto del cliente solo usa `loadIdentity`.
import { devIdentitySchema, type DevIdentity } from '@31mus/shared';

import type { KeyValueStore } from './storage';

export const IDENTITY_KEY = '31mus.identity';

export interface IdentityRandom {
  randomUUID(): string;
  /** Entero en [0, max). */
  randomInt(max: number): number;
}

export const cryptoRandom: IdentityRandom = {
  randomUUID: () => crypto.randomUUID(),
  randomInt: (max) => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % max,
};

function read(store: KeyValueStore): DevIdentity | null {
  const raw = store.get(IDENTITY_KEY);
  if (raw === null) return null;
  try {
    const parsed = devIdentitySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** La identidad guardada o, si no hay una válida, una nueva que se guarda. */
export function loadIdentity(
  store: KeyValueStore,
  random: IdentityRandom = cryptoRandom,
): DevIdentity {
  const saved = read(store);
  if (saved !== null) return saved;
  const number = String(random.randomInt(10_000)).padStart(4, '0');
  const identity = devIdentitySchema.parse({
    userId: random.randomUUID(),
    nickname: `Invitado ${number}`,
  });
  store.set(IDENTITY_KEY, JSON.stringify(identity));
  return identity;
}

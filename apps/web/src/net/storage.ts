// Almacenamiento del navegador que nunca rompe la app (ADR-0006 §1 y §8). `localStorage` y
// `sessionStorage` pueden lanzar (modo privado, cuota llena, cookies bloqueadas): entonces se guarda
// en memoria y solo dura lo que dure la pestaña.

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

/** Envuelve un `Storage` del navegador. `getStorage` se llama en cada uso (puede lanzar). */
export function safeStore(getStorage: () => Storage): KeyValueStore {
  const memory = new Map<string, string>();
  return {
    get(key) {
      try {
        return getStorage().getItem(key) ?? memory.get(key) ?? null;
      } catch {
        return memory.get(key) ?? null;
      }
    },
    set(key, value) {
      memory.set(key, value);
      try {
        getStorage().setItem(key, value);
      } catch {
        // Se queda en memoria.
      }
    },
    remove(key) {
      memory.delete(key);
      try {
        getStorage().removeItem(key);
      } catch {
        // Nada que borrar fuera de la memoria.
      }
    },
  };
}

/** Almacén en memoria, para tests. */
export function memoryStore(): KeyValueStore {
  const memory = new Map<string, string>();
  return {
    get: (key) => memory.get(key) ?? null,
    set: (key, value) => {
      memory.set(key, value);
    },
    remove: (key) => {
      memory.delete(key);
    },
  };
}

export const browserLocal: KeyValueStore = safeStore(() => window.localStorage);
export const browserSession: KeyValueStore = safeStore(() => window.sessionStorage);

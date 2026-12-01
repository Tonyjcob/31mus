// Preferencia de sonido (CLAUDE.md §10): persistente en `localStorage`, que puede fallar sin romper
// nada (`safeStore`). Los sonidos llegan en la tarea de sonidos; aquí solo el interruptor.
import { useSyncExternalStore } from 'react';

import { browserLocal, type KeyValueStore } from '../net/storage';

export const SOUND_KEY = '31mus:sonido';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readSoundOn(store: KeyValueStore = browserLocal): boolean {
  return store.get(SOUND_KEY) !== 'off';
}

export function writeSoundOn(on: boolean, store: KeyValueStore = browserLocal): void {
  store.set(SOUND_KEY, on ? 'on' : 'off');
  for (const listener of listeners) listener();
}

export function useSoundOn(): readonly [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, () => readSoundOn());
  return [on, writeSoundOn];
}

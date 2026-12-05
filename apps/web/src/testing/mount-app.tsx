// Monta la app entera con una sala falsa y un router en memoria (tests de pantallas).
import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { vi } from 'vitest';

import { App, createQueryClient } from '../App';
import { GameSession } from '../app/game-session';
import { routes } from '../app/routes';
import type { SoundName, SoundPlayer } from '../audio/sound';
import type { PersonasLoader } from '../net/personas';
import type { RoomsApi } from '../net/rooms';
import { memoryStore } from '../net/storage';
import { useTable } from '../store/table-store';
import { FakeRoom, fakeMatchmaker } from './fake-room';
import { fakeRoomsApi } from './fake-rooms';
import { PERSONAS } from './fixtures';

/**
 * `matchMedia` de escritorio ancho: cumple todas las consultas de anchura. `prefers-reduced-motion`
 * solo si se pide.
 */
export function desktop({ reducedMotion = false }: { readonly reducedMotion?: boolean } = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reducedMotion || !query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

export interface MountOptions {
  readonly joinError?: string;
  /** `GET /personas` simulado; por defecto, el catálogo de las fixtures. */
  readonly personas?: PersonasLoader;
  /** `GET /rooms` y `POST /rooms/code` simulados; por defecto, sin salas. */
  readonly rooms?: RoomsApi;
  /** Sonidos que se piden (por defecto se apuntan en `played`). */
  readonly sounds?: SoundPlayer;
}

export function mount(path: string, options: MountOptions = {}) {
  const room = new FakeRoom();
  const matchmaker = fakeMatchmaker(room, options);
  const session = new GameSession({
    matchmaker,
    session: memoryStore(),
    identity: () => ({ userId: 'u-42', nickname: 'Invitado 0042' }),
    dispatch: (event, receivedAt) => {
      useTable.getState().dispatch(event, receivedAt);
    },
    personas: options.personas ?? (() => Promise.resolve(PERSONAS)),
    rooms: options.rooms ?? fakeRoomsApi(),
    warn: () => undefined,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const played: SoundName[] = [];
  const sounds = options.sounds ?? { play: (name: SoundName) => played.push(name) };
  render(
    <App session={session} router={router} queryClient={createQueryClient()} sounds={sounds} />,
  );
  return { room, router, matchmaker, played };
}

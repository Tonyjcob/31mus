// Monta la app entera con una sala falsa y un router en memoria (tests de pantallas).
import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { vi } from 'vitest';

import { App, createQueryClient } from '../App';
import { GameSession } from '../app/game-session';
import { routes } from '../app/routes';
import { memoryStore } from '../net/storage';
import { useTable } from '../store/table-store';
import { FakeRoom, fakeMatchmaker } from './fake-room';

/** `matchMedia` que cumple todas las consultas: escritorio ancho. */
export function desktop() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

export function mount(path: string, options: { joinError?: string } = {}) {
  const room = new FakeRoom();
  const matchmaker = fakeMatchmaker(room, options);
  const session = new GameSession({
    matchmaker,
    session: memoryStore(),
    identity: () => ({ userId: 'u-42', nickname: 'Invitado 0042' }),
    dispatch: (event, receivedAt) => {
      useTable.getState().dispatch(event, receivedAt);
    },
    warn: () => undefined,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App session={session} router={router} queryClient={createQueryClient()} />);
  return { room, router, matchmaker };
}

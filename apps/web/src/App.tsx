// Raíz de la web: sesión de juego, caché de TanStack Query (para `GET /personas`) y rutas.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { RouterProvider, createBrowserRouter, type DataRouter } from 'react-router';

import type { GameSession } from './app/game-session';
import type { SoundPlayer } from './audio/sound';
import { tableSoundPlayer } from './audio/sound-files';
import { SoundContext } from './audio/use-table-sounds';
import { routes } from './app/routes';
import { SessionProvider, createBrowserSession } from './app/session-context';

/** Los personajes no cambian durante la sesión: se piden una vez (ADR-0006 §4). */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: 1 } },
  });
}

export interface AppProps {
  readonly session?: GameSession;
  readonly router?: DataRouter;
  readonly queryClient?: QueryClient;
  /** Sonidos de la mesa (por defecto, los de `assets/sounds`); `null` = sin sonido. */
  readonly sounds?: SoundPlayer | null;
}

export function App(props: AppProps) {
  const [session] = useState(() => props.session ?? createBrowserSession());
  const [router] = useState(() => props.router ?? createBrowserRouter(routes));
  const [queryClient] = useState(() => props.queryClient ?? createQueryClient());
  const [sounds] = useState(() => (props.sounds === undefined ? tableSoundPlayer() : props.sounds));
  return (
    <SessionProvider session={session}>
      <QueryClientProvider client={queryClient}>
        <SoundContext value={sounds}>
          <RouterProvider router={router} />
        </SoundContext>
      </QueryClientProvider>
    </SessionProvider>
  );
}

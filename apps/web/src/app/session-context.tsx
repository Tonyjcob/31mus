// Acceso a la sesión de juego desde los componentes. La app crea una con el SDK de Colyseus; los
// tests pasan otra con una sala falsa.
import { createContext, useContext, type ReactNode } from 'react';

import { readConfig } from '../net/config';
import { loadIdentity } from '../net/identity';
import { personasLoader } from '../net/personas';
import { colyseusMatchmaker } from '../net/room-port';
import { roomsApi } from '../net/rooms';
import { browserLocal, browserSession } from '../net/storage';
import { useTable } from '../store/table-store';
import { GameSession } from './game-session';

const SessionContext = createContext<GameSession | null>(null);

/** La sesión de verdad: servidor de `VITE_GAME_URL` (salas, listado y personajes), identidad de `localStorage`, store global. */
export function createBrowserSession(): GameSession {
  const { gameUrl } = readConfig(import.meta.env);
  return new GameSession({
    matchmaker: colyseusMatchmaker(gameUrl),
    personas: personasLoader(gameUrl),
    rooms: roomsApi(gameUrl),
    session: browserSession,
    identity: () => loadIdentity(browserLocal),
    dispatch: (event, receivedAt) => {
      useTable.getState().dispatch(event, receivedAt);
    },
  });
}

export function SessionProvider({
  session,
  children,
}: {
  readonly session: GameSession;
  readonly children: ReactNode;
}) {
  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useGameSession(): GameSession {
  const session = useContext(SessionContext);
  if (session === null) throw new Error('Falta SessionProvider');
  return session;
}

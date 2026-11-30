// Ruta `/mesa/:roomId` (ADR-0006 §7). Si la mesa abierta no es esta (recarga, enlace), intenta
// recuperarla: token guardado o, si no vale, entrar otra vez por `userId`. Si no se puede o la
// sala se cierra, vuelve a Jugar.
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { useGameSession } from '../../app/session-context';
import { useTable } from '../../store/table-store';
import { TableScreen } from './TableScreen';

export const PLAY_PATH = '/jugar/bots';

export function TablePage() {
  const { roomId = '' } = useParams();
  const session = useGameSession();
  const navigate = useNavigate();
  const connection = useTable((s) => s.connection);

  useEffect(() => {
    let active = true;
    session.resume(roomId).catch(() => {
      if (active) void navigate(PLAY_PATH, { replace: true });
    });
    return () => {
      active = false;
    };
  }, [roomId, session, navigate]);

  useEffect(() => {
    if (connection === 'closed') void navigate(PLAY_PATH, { replace: true });
  }, [connection, navigate]);

  return <TableScreen />;
}

// Ruta `/mesa/:roomId` (ADR-0006 §7). Si la mesa abierta no es esta (recarga, enlace), intenta
// recuperarla: token guardado o, si no vale, entrar otra vez por `userId`. Si no se puede o la
// sala se cierra, vuelve a Inicio. Mientras la sala está en el lobby, es la sala de espera.
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { Announcer } from '../../a11y/Announcer';
import { HOME_PATH } from '../../app/paths';
import { useTableSounds } from '../../audio/use-table-sounds';
import { useGameSession } from '../../app/session-context';
import { useTable } from '../../store/table-store';
import { RecountProvider } from '../recount/RecountContext';
import { WaitingRoom } from '../waiting/WaitingRoom';
import { TableScreen } from './TableScreen';

export function TablePage() {
  const { roomId = '' } = useParams();
  const session = useGameSession();
  const navigate = useNavigate();
  const connection = useTable((s) => s.connection);
  const lobby = useTable((s) => s.room?.status === 'lobby');
  useTableSounds();

  useEffect(() => {
    let active = true;
    session.resume(roomId).catch(() => {
      if (active) void navigate(HOME_PATH, { replace: true });
    });
    return () => {
      active = false;
    };
  }, [roomId, session, navigate]);

  useEffect(() => {
    if (connection === 'closed' && !session.starting) void navigate(HOME_PATH, { replace: true });
  }, [connection, navigate, session]);

  return (
    <RecountProvider>
      {lobby ? <WaitingRoom /> : <TableScreen />}
      <Announcer />
    </RecountProvider>
  );
}

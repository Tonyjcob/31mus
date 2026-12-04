// Salir de la mesa (Abandonar o Dejar de mirar) y volver a Jugar.
import { useNavigate } from 'react-router';

import { HOME_PATH } from '../../app/paths';
import { useGameSession } from '../../app/session-context';

export function useLeave(): () => void {
  const session = useGameSession();
  const navigate = useNavigate();
  return () => {
    void session.leave().then(() => navigate(HOME_PATH, { replace: true }));
  };
}

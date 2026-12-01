// Rutas de H4 (ADR-0006 §7, D27). Se exportan como objetos para que los tests monten el mismo
// árbol con un router en memoria.
import { Navigate, type RouteObject } from 'react-router';

import { BotPickerPage } from '../features/bot-picker/BotPickerPage';
import { TablePage } from '../features/table/TablePage';
import { AppShell } from './AppShell';
import { PLAY_PATH } from './paths';

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to={PLAY_PATH} replace /> },
      { path: PLAY_PATH, element: <BotPickerPage /> },
      { path: '/mesa/:roomId', element: <TablePage /> },
      { path: '*', element: <Navigate to={PLAY_PATH} replace /> },
    ],
  },
];

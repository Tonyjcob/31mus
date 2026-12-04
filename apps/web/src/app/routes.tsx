// Rutas (ADR-0006 §7, D27; H5 añade Inicio, Jugar → Casual y Partidas). Se exportan como objetos
// para que los tests monten el mismo árbol con un router en memoria.
import { Navigate, type RouteObject } from 'react-router';

import { BotPickerPage } from '../features/bot-picker/BotPickerPage';
import { CasualPage } from '../features/rooms/CasualPage';
import { GamesPage } from '../features/rooms/GamesPage';
import { HomePage } from '../features/rooms/HomePage';
import { TablePage } from '../features/table/TablePage';
import { AppShell } from './AppShell';
import { BOTS_PATH, CASUAL_PATH, GAMES_PATH, HOME_PATH } from './paths';

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: '/jugar', element: <Navigate to={CASUAL_PATH} replace /> },
      { path: CASUAL_PATH, element: <CasualPage /> },
      { path: BOTS_PATH, element: <BotPickerPage /> },
      { path: GAMES_PATH, element: <GamesPage /> },
      { path: '/mesa/:roomId', element: <TablePage /> },
      { path: '*', element: <Navigate to={HOME_PATH} replace /> },
    ],
  },
];

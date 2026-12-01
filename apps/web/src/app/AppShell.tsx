// Armazón de las pantallas: navegación lateral en escritorio y la pantalla de la ruta al lado.
// En móvil no hay barra lateral (la mesa lleva su propia cabecera).
import { Outlet } from 'react-router';

import styles from './AppShell.module.css';
import { DESKTOP_QUERY, useMediaQuery } from './media';
import { Nav } from './Nav';

export function AppShell() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  return (
    <div className={styles.shell}>
      {desktop && <Nav />}
      <div className={styles.content}>
        <Outlet />
      </div>
    </div>
  );
}

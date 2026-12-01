// Navegación inferior de móvil (Penpot: `Navegación móvil`): cinco pestañas con icono y nombre.
// Como la lateral de escritorio, en H4 solo funciona Jugar (D27). La mesa no la lleva.
import { NavLink } from 'react-router';

import { es } from '../i18n/es';
import { cx } from '../ui/cx';
import { Icon, type IconName } from '../ui/icons';
import styles from './MobileNav.module.css';
import { PLAY_PATH } from './paths';

const SOON: readonly { readonly icon: IconName; readonly label: string }[] = [
  { icon: 'partidas', label: es.nav.games },
  { icon: 'clasificacion', label: es.nav.ranking },
  { icon: 'aprender', label: es.nav.learn },
  { icon: 'perfil', label: es.nav.profile },
];

export function MobileNav() {
  return (
    <nav aria-label={es.nav.title} className={styles.nav}>
      <ul className={styles.list}>
        <li>
          <NavLink
            to={PLAY_PATH}
            aria-label={es.nav.play}
            className={({ isActive }) => cx(styles.item, isActive && styles.active)}
          >
            <span className={styles.indicator}>
              <Icon name="jugar" />
            </span>
            <span className={styles.label} aria-hidden="true">
              {es.nav.play}
            </span>
          </NavLink>
        </li>
        {SOON.map(({ icon, label }) => (
          <li key={label}>
            <span
              role="link"
              aria-disabled="true"
              aria-label={`${label}. ${es.nav.soon}`}
              title={es.nav.soon}
              className={styles.item}
            >
              <span className={styles.indicator}>
                <Icon name={icon} />
              </span>
              <span className={styles.label} aria-hidden="true">
                {label}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}

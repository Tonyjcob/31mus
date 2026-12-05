// Navegación inferior de móvil (Penpot: `Navegación móvil`): cinco pestañas con icono y nombre.
// Como la lateral de escritorio, funcionan Jugar y Partidas (H5). La mesa no la lleva.
import { Link, useLocation } from 'react-router';

import { es } from '../i18n/es';
import { cx } from '../ui/cx';
import { Icon, type IconName } from '../ui/icons';
import styles from './MobileNav.module.css';
import { GAMES_PATH, PLAY_PATH } from './paths';

const SOON: readonly { readonly icon: IconName; readonly label: string }[] = [
  { icon: 'clasificacion', label: es.nav.ranking },
  { icon: 'aprender', label: es.nav.learn },
  { icon: 'perfil', label: es.nav.profile },
];

function Item({
  to,
  match,
  icon,
  label,
}: {
  readonly to: string;
  readonly match: string;
  readonly icon: IconName;
  readonly label: string;
}) {
  const active = useLocation().pathname.startsWith(match);
  return (
    <li>
      <Link
        to={to}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        className={cx(styles.item, active && styles.active)}
      >
        <span className={styles.indicator}>
          <Icon name={icon} />
        </span>
        <span className={styles.label} aria-hidden="true">
          {label}
        </span>
      </Link>
    </li>
  );
}

export function MobileNav() {
  return (
    <nav aria-label={es.nav.title} className={styles.nav}>
      <ul className={styles.list}>
        <Item to={PLAY_PATH} match="/jugar" icon="jugar" label={es.nav.play} />
        <Item to={GAMES_PATH} match={GAMES_PATH} icon="partidas" label={es.nav.games} />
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

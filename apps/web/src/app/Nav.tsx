// Navegación lateral de escritorio (Penpot: `Navegación` de las pantallas de 1440). En H4 solo
// funciona Jugar (D27); el resto se ve pero está desactivado, con el aviso «Llega pronto».
// Entre 1024 y 1279 px se queda en iconos (ADR-0006 §6); el nombre sigue siendo accesible.
import { NavLink } from 'react-router';

import { es } from '../i18n/es';
import { cx } from '../ui/cx';
import { Icon, type IconName } from '../ui/icons';
import styles from './Nav.module.css';

interface SoonItem {
  readonly icon: IconName;
  readonly label: string;
}

const SOON: readonly SoonItem[] = [
  { icon: 'partidas', label: es.nav.games },
  { icon: 'clasificacion', label: es.nav.ranking },
  { icon: 'aprender', label: es.nav.learn },
  { icon: 'perfil', label: es.nav.profile },
];

function Soon({ icon, label }: SoonItem) {
  return (
    <li>
      <span
        role="link"
        aria-disabled="true"
        aria-label={`${label}. ${es.nav.soon}`}
        title={es.nav.soon}
        className={cx(styles.item, styles.disabled)}
      >
        <Icon name={icon} />
        <span className={styles.label} aria-hidden="true">
          {label}
        </span>
      </span>
    </li>
  );
}

export function Nav() {
  return (
    <nav aria-label={es.nav.title} className={styles.nav}>
      <p className={styles.brand} aria-label={es.brand}>
        <span className={styles.brandFull} aria-hidden="true">
          {es.brand}
        </span>
        <span className={styles.brandShort} aria-hidden="true">
          31
        </span>
      </p>
      <ul className={styles.list}>
        <li>
          <NavLink
            to="/jugar/bots"
            aria-label={es.nav.play}
            className={({ isActive }) => cx(styles.item, isActive && styles.active)}
          >
            <Icon name="jugar" />
            <span className={styles.label} aria-hidden="true">
              {es.nav.play}
            </span>
          </NavLink>
        </li>
        {SOON.map((item) => (
          <Soon key={item.label} {...item} />
        ))}
      </ul>
      <ul className={cx(styles.list, styles.bottom)}>
        <Soon icon="ajustes" label={es.nav.settings} />
      </ul>
    </nav>
  );
}

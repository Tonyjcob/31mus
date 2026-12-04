// Navegación lateral de escritorio (Penpot: `Navegación` de las pantallas de 1440). Funcionan Jugar
// y Partidas (H5); el resto se ve pero está desactivado, con el aviso «Llega pronto». La marca
// lleva a Inicio, donde ningún elemento está activo.
// Entre 1024 y 1279 px se queda en iconos (ADR-0006 §6); el nombre sigue siendo accesible.
import { Link, useLocation } from 'react-router';

import { es } from '../i18n/es';
import { cx } from '../ui/cx';
import { Icon, type IconName } from '../ui/icons';
import styles from './Nav.module.css';
import { GAMES_PATH, HOME_PATH, PLAY_PATH } from './paths';

interface SoonItem {
  readonly icon: IconName;
  readonly label: string;
}

const SOON: readonly SoonItem[] = [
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

/** Entrada activa: Jugar lo está en Casual y en Contra bots. */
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
        <Icon name={icon} />
        <span className={styles.label} aria-hidden="true">
          {label}
        </span>
      </Link>
    </li>
  );
}

export function Nav() {
  return (
    <nav aria-label={es.nav.title} className={styles.nav}>
      <Link to={HOME_PATH} className={styles.brand} aria-label={es.brand}>
        <span className={styles.brandFull} aria-hidden="true">
          {es.brand}
        </span>
        <span className={styles.brandShort} aria-hidden="true">
          31
        </span>
      </Link>
      <ul className={styles.list}>
        <Item to={PLAY_PATH} match="/jugar" icon="jugar" label={es.nav.play} />
        <Item to={GAMES_PATH} match={GAMES_PATH} icon="partidas" label={es.nav.games} />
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

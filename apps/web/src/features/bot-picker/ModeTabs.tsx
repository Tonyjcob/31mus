// Pestañas de modo de la pantalla Jugar (Penpot: `Pestañas` del panel en escritorio y bajo la
// barra superior en móvil). Casual y Contra bots son enlaces; Clasificatoria se ve desactivada
// con el aviso «Llega pronto» hasta H7.
import { Link } from 'react-router';

import { BOTS_PATH, CASUAL_PATH } from '../../app/paths';
import { es } from '../../i18n/es';
import { cx } from '../../ui/cx';
import styles from './ModeTabs.module.css';

const TABS = [
  { id: 'casual', label: es.play.modes.casual, to: CASUAL_PATH },
  { id: 'bots', label: es.play.modes.bots, to: BOTS_PATH },
] as const;

export function ModeTabs({ active }: { readonly active: 'casual' | 'bots' }) {
  return (
    <nav aria-label={es.play.modes.title} className={styles.tabs}>
      <span
        role="link"
        aria-disabled="true"
        aria-label={`${es.play.modes.ranked}. ${es.nav.soon}`}
        title={es.nav.soon}
        className={styles.tab}
      >
        {es.play.modes.ranked}
      </span>
      {TABS.map(({ id, label, to }) => (
        <Link
          key={id}
          to={to}
          aria-current={active === id ? 'page' : undefined}
          className={cx(styles.tab, styles.link, active === id && styles.active)}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

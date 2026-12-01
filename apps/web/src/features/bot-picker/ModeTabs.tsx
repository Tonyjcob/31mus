// Pestañas de modo de la pantalla Jugar (Penpot: `Pestañas` del panel en escritorio y bajo la
// barra superior en móvil). En H4 solo existe Contra bots (D27): las otras dos se ven
// desactivadas con el aviso «Llega pronto».
import { es } from '../../i18n/es';
import { cx } from '../../ui/cx';
import styles from './ModeTabs.module.css';

const SOON = [es.play.modes.ranked, es.play.modes.casual] as const;

export function ModeTabs() {
  return (
    <nav aria-label={es.play.modes.title} className={styles.tabs}>
      {SOON.map((label) => (
        <span
          key={label}
          role="link"
          aria-disabled="true"
          aria-label={`${label}. ${es.nav.soon}`}
          title={es.nav.soon}
          className={styles.tab}
        >
          {label}
        </span>
      ))}
      <span aria-current="page" className={cx(styles.tab, styles.active)}>
        {es.play.modes.bots}
      </span>
    </nav>
  );
}

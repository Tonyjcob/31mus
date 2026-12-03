// Fin de la mano en móvil (Penpot: `Mesa — Móvil, fin de mano`): hoja con las cartas de los cuatro
// y su jugada, el recuento por lance y el marcador antes y después. Se abre sola al acabar la mano
// sin quitar el foco (no es modal) y se puede cerrar con el asa.
import { anyJuego, seatsFrom } from '@31mus/engine';
import { useId, useState } from 'react';

import { es } from '../../../i18n/es';
import { Card } from '../../../ui/Card';
import { ManoTag } from '../../../ui/Chip';
import { cx } from '../../../ui/cx';
import { HandScore } from '../../../ui/Scoreboard';
import { handLine } from '../../panel/jugadas';
import { listName, Recount } from '../../panel/MatchSections';
import { handTally } from '../../panel/recount-model';
import { useRecount } from '../../recount/RecountContext';
import { sideOf } from '../seating';
import type { TableView } from '../use-table-view';
import { NextHandChip, useNextHandSeconds } from './HandOverBanner';
import styles from './Moments.module.css';

function HandsList({ table }: { readonly table: TableView }) {
  const { view, anchor } = table;
  const { markOf } = useRecount();
  const hands = view.revealedHands;
  if (hands === null) return null;
  const punto = !anyJuego(hands);
  return (
    <ul className={styles.hands}>
      {seatsFrom(view.mano).map((seat) => (
        <li key={seat} className={styles.handRow}>
          <span className={styles.handWho}>
            <span className={styles.handName}>
              <span
                className={cx(styles.teamDot, styles[sideOf(seat, anchor)])}
                aria-hidden="true"
              />
              {listName(table, seat)}
              {seat === view.mano && <ManoTag />}
            </span>
            <span className={styles.handLine}>{handLine(hands[seat], punto)}</span>
          </span>
          <span className={styles.handCards}>
            {hands[seat].map((card) => (
              <Card key={card} card={card} size="S" mark={markOf(seat, card)} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function HandOverSheet({ table }: { readonly table: TableView }) {
  const titleId = useId();
  const [open, setOpen] = useState(true);
  const seconds = useNextHandSeconds(table);
  const { stage } = useRecount();
  if (!open) return null;
  const tally = handTally(table.view, table.timeline, table.anchor, stage);
  return (
    <section aria-labelledby={titleId} className={styles.handSheet}>
      <button
        type="button"
        aria-label={es.panel.close}
        className={styles.handle}
        onClick={() => {
          setOpen(false);
        }}
      >
        <span aria-hidden="true" />
      </button>
      <header className={styles.handHeader}>
        <h2 id={titleId} className={styles.handTitle}>
          {es.table.handOver}
        </h2>
        {seconds !== null && <NextHandChip seconds={seconds} long />}
      </header>
      <h3 className={styles.subtitle}>{es.panel.cards}</h3>
      <HandsList table={table} />
      <Recount {...table} withTally={false} withStep />
      {tally !== null && <HandScore before={tally.before} after={tally.after} />}
    </section>
  );
}

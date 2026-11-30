// La mesa (Penpot: `Mesa — Escritorio (1440)` y `Mesa — Móvil (390)`). Lee el store y reparte:
// compañero arriba, rivales a los lados, tú abajo con tu mano y tus acciones. Desde 1024 px va el
// diseño de escritorio con el panel de partida a la derecha; por debajo, el móvil.
import type { Action, PlayerView, Seat } from '@31mus/engine';

import { useGameSession } from '../../app/session-context';
import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { es } from '../../i18n/es';
import { remainingSeconds } from '../../net/clock';
import { useTable } from '../../store/table-store';
import { Canto } from '../../ui/Canto';
import { cx } from '../../ui/cx';
import { Scoreboard } from '../../ui/Scoreboard';
import { actionsModel } from './actions-model';
import { LanceInfo } from './LanceInfo';
import { PlayerArea } from './PlayerArea';
import { SeatPlate, SeatSpot } from './SeatSpot';
import { bySide, seatAt, sideOf, type Position } from './seating';
import styles from './TableScreen.module.css';
import {
  anchorOf,
  currentCanto,
  lanceModel,
  seatModel,
  situation as situationText,
  type SeatModel,
} from './table-model';
import { useNow } from './use-now';

type Seats = Record<Position, SeatModel>;

function handKey(view: PlayerView): string {
  return `${String(view.handNumber)}:${view.phase.kind}:${(view.ownCards ?? []).join(',')}`;
}

export function TableScreen() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const session = useGameSession();
  const match = useTable((s) => s.match);
  const room = useTable((s) => s.room);
  const you = useTable((s) => s.you);
  const timeline = useTable((s) => s.timeline);
  const pendingAction = useTable((s) => s.pendingAction);
  const actionError = useTable((s) => s.actionError);
  const connection = useTable((s) => s.connection);
  const clockOffset = useTable((s) => s.clockOffset);
  const deadline = match?.deadline ?? null;
  const now = useNow(deadline !== null);

  if (match === null) {
    return (
      <p role="status" className={styles.status}>
        {es.table.connecting}
      </p>
    );
  }

  const { view, legal, version } = match;
  const anchor = anchorOf({ you, match });
  const yourSeat: Seat | null = you?.role === 'player' ? (you.seat ?? null) : null;
  const seats = Object.fromEntries(
    (['bottom', 'right', 'top', 'left'] as const).map((p) => [
      p,
      seatModel(room, view, seatAt(anchor, p), anchor),
    ]),
  ) as Seats;
  const showCanto = view.phase.kind === 'mus' || view.phase.kind === 'lance';
  const canto = showCanto ? currentCanto(timeline) : null;
  const cantoFor = (p: Position) =>
    canto !== null && canto.seat === seats[p].seat ? canto.text : null;
  const lance = lanceModel(view, timeline);
  const reshuffleDeck = view.reshuffleWarning ? view.deckCount : null;
  const situation =
    connection === 'reconnecting'
      ? es.table.reconnecting
      : actionError !== null
        ? es.table.actionError
        : situationText(view, room, timeline, yourSeat);
  const model = actionsModel(legal, view, yourSeat);
  const seconds = remainingSeconds(deadline, clockOffset, now);
  const ownSeconds = seconds ?? undefined;
  const scores = bySide(view.scores, anchor);
  const gamesWon = bySide(view.gamesWon, anchor);
  const mode = es.table.modes[room?.mode ?? 'solo'];
  const layout = desktop ? 'desktop' : 'mobile';

  const spot = (p: Position, plate: 'desktop' | 'mobile' | 'side' | null) => (
    <SeatSpot
      model={seats[p]}
      position={p}
      plate={plate}
      backSize={desktop ? 'S' : 'XS'}
      cardCount={view.cardCounts[seats[p].seat]}
      revealed={view.revealedHands?.[seats[p].seat] ?? null}
      canto={desktop ? cantoFor(p) : null}
    />
  );

  const player =
    view.ownCards === null ? (
      spot('bottom', null)
    ) : (
      <PlayerArea
        key={handKey(view)}
        cards={view.ownCards}
        legal={legal}
        version={version}
        model={model}
        layout={layout}
        cardSize={desktop ? 'L' : 'M'}
        pending={pendingAction !== null}
        situation={desktop ? situation : null}
        onAct={(action: Action) => {
          session.act(action, version);
        }}
        onCortoEnvido={(amount) => {
          session.cortoAndEnvido(amount, version);
        }}
      />
    );

  if (desktop) {
    return (
      <div className={styles.desktop}>
        <div className={styles.center}>
          <div className={styles.plateRow}>
            <SeatPlate model={seats.top} layout="desktop" />
          </div>
          <section aria-label={es.table.felt} className={cx(styles.felt, styles.feltDesktop)}>
            <div className={styles.top}>{spot('top', null)}</div>
            <div className={styles.lance}>
              <LanceInfo lance={lance} reshuffleDeck={reshuffleDeck} />
            </div>
            <div className={styles.left}>{spot('left', 'desktop')}</div>
            <div className={styles.right}>{spot('right', 'desktop')}</div>
            <div className={styles.player}>
              {cantoFor('bottom') !== null && (
                <div className={styles.ownCanto}>
                  <Canto side="nosotros" text={cantoFor('bottom') ?? ''} />
                </div>
              )}
              {player}
            </div>
          </section>
          <div className={styles.plateRow}>
            <SeatPlate model={seats.bottom} layout="desktop" {...secondsProp(ownSeconds)} />
          </div>
        </div>
        <aside aria-label={es.table.panel} className={styles.panel}>
          <Scoreboard
            scores={scores}
            gamesWon={gamesWon}
            gameNumber={view.gameNumber}
            mode={mode}
          />
        </aside>
      </div>
    );
  }

  return (
    <div className={styles.mobile}>
      <header className={styles.topBar}>
        <Scoreboard
          scores={scores}
          gamesWon={gamesWon}
          gameNumber={view.gameNumber}
          mode={mode}
          compact
        />
      </header>
      <section aria-label={es.table.felt} className={cx(styles.felt, styles.feltMobile)}>
        <div className={styles.top}>{spot('top', 'mobile')}</div>
        <div className={styles.left}>{spot('left', 'side')}</div>
        <div className={styles.middle}>
          {canto !== null && <Canto side={sideOf(canto.seat, anchor)} text={canto.text} />}
          <LanceInfo lance={lance} reshuffleDeck={reshuffleDeck} situation={situation} />
        </div>
        <div className={styles.right}>{spot('right', 'side')}</div>
      </section>
      <SeatPlate model={seats.bottom} layout="mobile" {...secondsProp(ownSeconds)} />
      <div className={styles.playerMobile}>{player}</div>
    </div>
  );
}

function secondsProp(seconds: number | undefined): { seconds?: number } {
  return seconds === undefined ? {} : { seconds };
}

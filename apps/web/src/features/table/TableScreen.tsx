// La mesa (Penpot: `Mesa — Escritorio (1440)` y `Mesa — Móvil (390)`). Lee el store y prepara lo
// que se pinta: placas, cantos, lance, frase de situación y acciones. Desde 1024 px va el diseño de
// escritorio con el panel a la derecha; por debajo, el móvil con su hoja inferior.
import { anyJuego, type Action, type Card as CardId, type PlayerView } from '@31mus/engine';

import { useGameSession } from '../../app/session-context';
import { DESKTOP_QUERY, useMediaQuery } from '../../app/media';
import { es } from '../../i18n/es';
import { remainingSeconds } from '../../net/clock';
import { useTable } from '../../store/table-store';
import { handLine } from '../panel/jugadas';
import { FloatingReaction, usePruneReactions } from '../reactions/Reactions';
import { useRecount } from '../recount/RecountContext';
import { actionsModel } from './actions-model';
import { MatchOverDialog } from './moments/MatchOverDialog';
import { WatchingBar } from './moments/PauseNotice';
import { PlayerArea } from './PlayerArea';
import { SeatSpot } from './SeatSpot';
import { seatAt, type Position } from './seating';
import { DesktopTable, MobileTable, type Seats, type TableParts } from './TableLayouts';
import styles from './TableScreen.module.css';
import { currentCanto, lanceModel, seatModel, situation as situationText } from './table-model';
import { useNow } from './use-now';
import { useTableView } from './use-table-view';

function handKey(view: PlayerView): string {
  return `${String(view.handNumber)}:${view.phase.kind}:${(view.ownCards ?? []).join(',')}`;
}

export function TableScreen() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const session = useGameSession();
  const table = useTableView();
  const legal = useTable((s) => s.match?.legal ?? null);
  const version = useTable((s) => s.match?.version ?? 0);
  const deadline = useTable((s) => s.match?.deadline ?? null);
  const pendingAction = useTable((s) => s.pendingAction);
  const actionError = useTable((s) => s.actionError);
  const connection = useTable((s) => s.connection);
  const clockOffset = useTable((s) => s.clockOffset);
  const now = useNow(deadline !== null);
  const recount = useRecount();
  usePruneReactions();

  if (table === null || legal === null) {
    return (
      <main>
        <p role="status" className={styles.status}>
          {es.table.connecting}
        </p>
      </main>
    );
  }

  const { view, room, timeline, anchor, yourSeat } = table;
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
  const hands = view.revealedHands;
  const punto = hands !== null && !anyJuego(hands);
  const lineOf = (p: Position) => (hands === null ? null : handLine(hands[seats[p].seat], punto));
  const situation =
    connection === 'reconnecting'
      ? es.table.reconnecting
      : actionError !== null
        ? es.table.actionError
        : view.phase.kind === 'handOver' && desktop
          ? (lineOf('bottom') ?? es.table.situation.handOver)
          : situationText(view, room, timeline, yourSeat);
  const seconds = remainingSeconds(deadline, clockOffset, now);
  const layout = desktop ? 'desktop' : 'mobile';

  // En móvil las manos reveladas van en la hoja de fin de mano: en los lados del tapete no caben.
  const spot = (p: Position, plate: 'desktop' | 'mobile' | 'side' | null) => (
    <SeatSpot
      model={seats[p]}
      position={p}
      plate={plate}
      backSize={desktop ? 'S' : 'XS'}
      cardCount={view.cardCounts[seats[p].seat]}
      revealed={desktop ? (hands?.[seats[p].seat] ?? null) : null}
      revealedLine={desktop ? lineOf(p) : null}
      canto={desktop ? cantoFor(p) : null}
      reaction={<FloatingReaction seat={seats[p].seat} />}
    />
  );

  // Quien mira ve las cartas tapadas del asiento de abajo y la barra «Estás mirando».
  const player =
    view.ownCards === null ? (
      <>
        {spot('bottom', null)}
        {table.you?.role === 'spectator' && <WatchingBar />}
      </>
    ) : (
      <PlayerArea
        key={handKey(view)}
        cards={view.ownCards}
        legal={legal}
        version={version}
        model={actionsModel(legal, view, yourSeat)}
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
        {...(yourSeat === null ? {} : { markOf: (card: CardId) => recount.markOf(yourSeat, card) })}
      />
    );

  const parts: TableParts = {
    table,
    seats,
    spot,
    player,
    canto,
    ownCanto: cantoFor('bottom'),
    lance: lanceModel(view, timeline),
    reshuffleDeck: view.reshuffleWarning ? view.deckCount : null,
    situation,
    ownSeconds: seconds ?? undefined,
  };

  // La mesa no tiene título visible en Penpot: el h1 es para quien navega por encabezados.
  return (
    <main>
      <h1 className="visually-hidden">
        {es.table.title}: {es.table.modes[room?.mode ?? 'solo']}
      </h1>
      {desktop ? <DesktopTable {...parts} /> : <MobileTable {...parts} />}
      {/* La tarjeta de fin de partida espera a que acabe el recuento paso a paso (D28). */}
      {view.matchWinner !== null && recount.step === null && (
        <MatchOverDialog key={view.gameNumber} table={table} winner={view.matchWinner} />
      )}
    </main>
  );
}

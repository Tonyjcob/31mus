// Fin de la partida (Penpot: `Mesa — … fin de partida`): tarjeta modal con el resultado de cada
// juego, «Otra partida» con los mismos personajes y «Volver al inicio». Esc la cierra y deja ver
// la mesa.
import { partnerOf, teamOf, teamSeats, type Seat, type Team } from '@31mus/engine';
import type { BotChoice, PublicRoomState } from '@31mus/shared';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { tablePath } from '../../../app/paths';
import { useGameSession } from '../../../app/session-context';
import { es } from '../../../i18n/es';
import type { GameResult } from '../../../store/table-state';
import { useTable } from '../../../store/table-store';
import { Button } from '../../../ui/Button';
import { cx } from '../../../ui/cx';
import { Icon } from '../../../ui/icons';
import { useDialog } from '../../../ui/use-dialog';
import { teamSide } from '../../panel/panel-model';
import { useLeave } from '../../panel/use-leave';
import { seatName } from '../table-model';
import type { TableView } from '../use-table-view';
import styles from './Moments.module.css';

/** Los mismos personajes para la revancha (solo en `solo`). */
export function sameBots(room: PublicRoomState | null, you: Seat): BotChoice {
  if (room === null) return {};
  const persona = (seat: Seat) => room.seats[seat].personaId;
  const rivals = teamSeats(teamOf(you) === 0 ? 1 : 0).map(persona);
  const partner = persona(partnerOf(you));
  const [a, b] = rivals;
  return {
    ...(partner === '' ? {} : { partner }),
    ...(a === undefined || b === undefined || a === '' || b === '' ? {} : { rivals: [a, b] }),
  };
}

function title(winner: Team, anchor: Seat, player: boolean): string {
  if (!player) return es.matchOver.over;
  return teamOf(anchor) === winner ? es.matchOver.won : es.matchOver.lost;
}

function detail(table: TableView, winner: Team): string {
  const { view, room, anchor, yourSeat } = table;
  const won = view.gamesWon[winner];
  const lost = view.gamesWon[winner === 0 ? 1 : 0];
  if (yourSeat === null) {
    return es.matchOver.teamDetail(
      es.score[teamSide(winner, anchor) === 'nosotros' ? 'us' : 'them'],
      won,
      lost,
    );
  }
  if (teamOf(yourSeat) === winner) {
    return es.matchOver.wonDetail(seatName(room, partnerOf(yourSeat)), won, lost);
  }
  const [a, b] = teamSeats(winner);
  return es.matchOver.lostDetail(seatName(room, a), seatName(room, b), lost, won);
}

function GameRow({ game, anchor }: { readonly game: GameResult; readonly anchor: Seat }) {
  const us = teamOf(anchor);
  const them: Team = us === 0 ? 1 : 0;
  const side = teamSide(game.winner, anchor);
  const winnerName = es.score[side === 'nosotros' ? 'us' : 'them'];
  return (
    <li className={styles.gameRow}>
      <span className="visually-hidden">
        {es.matchOver.gameScore(game.gameNumber, game.scores[us], game.scores[them], winnerName)}
      </span>
      <span aria-hidden="true">{es.matchOver.game(game.gameNumber)}</span>
      <span aria-hidden="true" className={styles.gameScore}>
        <span className={cx(game.winner === us && styles.nosotros)}>{game.scores[us]}</span>
        {' – '}
        <span className={cx(game.winner === them && styles.ellos)}>{game.scores[them]}</span>
      </span>
      <span aria-hidden="true" className={cx(styles.gameWinner, styles[side])}>
        {winnerName}
      </span>
    </li>
  );
}

interface MatchOverProps {
  readonly table: TableView;
  readonly winner: Team;
}

export function MatchOverDialog(props: MatchOverProps) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <MatchOverCard
      {...props}
      onClose={() => {
        setOpen(false);
      }}
    />
  );
}

function MatchOverCard({
  table,
  winner,
  onClose,
}: MatchOverProps & { readonly onClose: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const [starting, setStarting] = useState(false);
  const games = useTable((s) => s.games);
  const session = useGameSession();
  const navigate = useNavigate();
  const leave = useLeave();
  const { room, anchor, yourSeat } = table;
  const solo = room?.mode === 'solo';
  useDialog(card, onClose);

  const again = async () => {
    if (yourSeat === null) return;
    setStarting(true);
    try {
      const roomId = await session.startSolo(sameBots(room, yourSeat));
      await navigate(tablePath(roomId), { replace: true });
    } catch {
      setStarting(false);
    }
  };

  return (
    <div className={styles.veil}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="match-over-title"
        aria-describedby="match-over-detail"
        tabIndex={-1}
        className={styles.matchCard}
      >
        <span className={styles.trophy} aria-hidden="true">
          <Icon name="clasificacion" size={28} />
        </span>
        <h2 id="match-over-title" className={styles.matchTitle}>
          {title(winner, anchor, yourSeat !== null)}
        </h2>
        <p id="match-over-detail" className={styles.matchDetail}>
          {detail(table, winner)}
        </p>
        {games.length > 0 && (
          <ol className={styles.games}>
            {games.map((game) => (
              <GameRow key={game.gameNumber} game={game} anchor={anchor} />
            ))}
          </ol>
        )}
        <div className={styles.matchActions}>
          {solo && yourSeat !== null && (
            <Button
              size="L"
              wide
              disabled={starting}
              onClick={() => {
                void again();
              }}
            >
              {starting ? es.matchOver.starting : es.matchOver.again}
            </Button>
          )}
          <Button variant="secondary" size="L" wide onClick={leave}>
            {es.matchOver.home}
          </Button>
        </div>
        {solo && <p className={styles.matchNote}>{es.matchOver.noElo}</p>}
      </div>
    </div>
  );
}

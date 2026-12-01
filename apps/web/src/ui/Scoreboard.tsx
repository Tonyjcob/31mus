// Marcador de la mesa (Penpot: `Marcador` en escritorio y en la hoja móvil, `Marcador compacto`
// en la cabecera móvil y `Marcador tras la mano` en el fin de mano). Los amarracos y los puntos
// de juego son decorativos: el lector de pantalla oye «Nosotros 27, ellos 35».
import { GAMES_TO_WIN_MATCH, POINTS_TO_WIN_GAME } from '@31mus/engine';

import { es } from '../i18n/es';
import { cx } from './cx';
import styles from './Scoreboard.module.css';
import type { Side } from './side';

/** Tantos de [nosotros, ellos], ya vistos desde quien mira. */
export type SideScore = readonly [number, number];

const POINTS_PER_AMARRACO = 5;
const TOTAL_GAMES = 2 * GAMES_TO_WIN_MATCH - 1;
const SIDES = ['nosotros', 'ellos'] as const satisfies readonly Side[];
const SIDE_NAMES: Record<Side, string> = { nosotros: es.score.us, ellos: es.score.them };

/** 27 tantos → 5 amarracos (de 5) y 2 piedras (de 1). */
export function amarracosOf(points: number): { amarracos: number; piedras: number } {
  return {
    amarracos: Math.floor(points / POINTS_PER_AMARRACO),
    piedras: points % POINTS_PER_AMARRACO,
  };
}

function Amarracos({ points, side }: { readonly points: number; readonly side: Side }) {
  const { amarracos, piedras } = amarracosOf(points);
  return (
    <span className={styles.amarracos} aria-hidden="true">
      {Array.from({ length: amarracos }, (_, i) => (
        <span key={`a${String(i)}`} className={cx(styles.amarraco, styles[side])} />
      ))}
      {amarracos > 0 && piedras > 0 && <span className={styles.gap} />}
      {Array.from({ length: piedras }, (_, i) => (
        <span key={`p${String(i)}`} className={cx(styles.piedra, styles[side])} />
      ))}
    </span>
  );
}

function GameDots({ won }: { readonly won: number }) {
  return (
    <span className={styles.games} aria-hidden="true">
      {Array.from({ length: GAMES_TO_WIN_MATCH }, (_, i) => (
        <span key={i} className={cx(styles.game, i < won && styles.gameWon)} />
      ))}
    </span>
  );
}

function SideName({ side }: { readonly side: Side }) {
  return (
    <span className={styles.sideName}>
      <span className={cx(styles.dot, styles[side])} />
      {SIDE_NAMES[side]}
    </span>
  );
}

export interface ScoreboardProps {
  readonly scores: SideScore;
  readonly gamesWon: SideScore;
  /** Número de juego, desde 1. */
  readonly gameNumber: number;
  /** «Contra bots», «Clasificatoria»… */
  readonly mode: string;
  readonly compact?: boolean;
}

export function Scoreboard({
  scores,
  gamesWon,
  gameNumber,
  mode,
  compact = false,
}: ScoreboardProps) {
  const summary = es.score.summary(scores[0], scores[1]);
  if (compact) {
    return (
      <section aria-label={es.score.title} className={styles.compact}>
        <p className="visually-hidden">{summary}</p>
        <div className={styles.compactRow} aria-hidden="true">
          <SideName side="nosotros" />
          <span className={styles.points}>{scores[0]}</span>
          <span className={styles.separator}>–</span>
          <span className={styles.points}>{scores[1]}</span>
          <span className={styles.sideName}>
            {es.score.them}
            <span className={cx(styles.dot, styles.ellos)} />
          </span>
        </div>
        <p className={styles.caption}>
          {es.score.gameShort(gameNumber, TOTAL_GAMES, POINTS_TO_WIN_GAME)}
        </p>
      </section>
    );
  }
  return (
    <section aria-label={es.score.title} className={styles.full}>
      <div className={styles.header}>
        <span className={styles.mode}>{mode}</span>
        <span className={styles.caption}>
          {es.score.game(gameNumber, TOTAL_GAMES, POINTS_TO_WIN_GAME)}
        </span>
      </div>
      <p className="visually-hidden">
        {summary}. {es.score.games(gamesWon[0], gamesWon[1])}.
      </p>
      {SIDES.map((side, i) => (
        <div key={side} className={styles.sideRow} aria-hidden="true">
          <div className={styles.pareja}>
            <span className={styles.nameRow}>
              <SideName side={side} />
              <GameDots won={gamesWon[i] ?? 0} />
            </span>
            <Amarracos points={scores[i] ?? 0} side={side} />
          </div>
          <span className={styles.points}>{scores[i]}</span>
        </div>
      ))}
    </section>
  );
}

/** `Marcador tras la mano`: «Nosotros 27 → 35». */
export function HandScore({
  before,
  after,
}: {
  readonly before: SideScore;
  readonly after: SideScore;
}) {
  return (
    <section aria-label={es.score.handTitle} className={styles.hand}>
      {SIDES.map((side, i) => (
        <p key={side} className={styles.handSide}>
          <span className="visually-hidden">
            {es.score.change(SIDE_NAMES[side], before[i] ?? 0, after[i] ?? 0)}
          </span>
          <span className={styles.handVisual} aria-hidden="true">
            <SideName side={side} />
            <span className={styles.before}>{before[i]} →</span>
            <span className={styles.points}>{after[i]}</span>
          </span>
        </p>
      ))}
    </section>
  );
}

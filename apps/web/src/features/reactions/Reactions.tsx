// Reacciones (D21, Penpot: `Mesa — … reacciones`): botón que abre la fila de 8 emojis y la reacción
// que flota junto a la placa de quien la manda durante unos segundos.
import { REACTIONS, type Reaction } from '@31mus/shared';
import { useEffect, useRef, type Ref } from 'react';

import { useGameSession } from '../../app/session-context';
import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { cx } from '../../ui/cx';
import { Icon } from '../../ui/icons';
import styles from './Reactions.module.css';

const PRUNE_EVERY_MS = 500;

export function ReactionButton({
  open,
  onToggle,
  controls,
  ref,
}: {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly controls: string;
  /** Para devolverle el foco al cerrar la fila de emojis. */
  readonly ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={es.reactions.open}
      aria-expanded={open}
      aria-controls={controls}
      className={cx(styles.button, open && styles.open)}
      onClick={onToggle}
    >
      <Icon name="reaccion" size={24} />
    </button>
  );
}

export function ReactionPicker({
  id,
  onClose,
}: {
  readonly id: string;
  readonly onClose: () => void;
}) {
  const session = useGameSession();
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    first.current?.focus();
  }, []);

  const pick = (emoji: Reaction) => {
    session.react(emoji);
    onClose();
  };

  return (
    <div
      id={id}
      role="group"
      aria-label={es.reactions.picker}
      className={styles.picker}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      {REACTIONS.map((emoji, i) => (
        <button
          key={emoji}
          ref={i === 0 ? first : undefined}
          type="button"
          aria-label={es.reactions.names[emoji]}
          className={styles.emoji}
          onClick={() => {
            pick(emoji);
          }}
        >
          <span aria-hidden="true">{emoji}</span>
        </button>
      ))}
    </div>
  );
}

/** La última reacción viva de un asiento (o de los espectadores, con `seat === null`). */
export function useReactionOf(
  seat: number | null,
): { id: number; emoji: Reaction; name: string } | null {
  const reactions = useTable((s) => s.reactions);
  const mine = reactions.filter((r) => (r.from.role === 'player' ? r.from.seat : null) === seat);
  const last = mine.at(-1);
  return last === undefined ? null : { id: last.id, emoji: last.emoji, name: last.from.nickname };
}

export function FloatingReaction({ seat }: { readonly seat: number | null }) {
  const reaction = useReactionOf(seat);
  if (reaction === null) return null;
  return (
    <span
      key={reaction.id}
      role="img"
      aria-label={es.reactions.from(reaction.name, es.reactions.names[reaction.emoji])}
      className={styles.float}
    >
      {reaction.emoji}
    </span>
  );
}

/** Quita las reacciones caducadas mientras haya alguna en pantalla. */
export function usePruneReactions(): void {
  const count = useTable((s) => s.reactions.length);
  const dispatch = useTable((s) => s.dispatch);
  useEffect(() => {
    if (count === 0) return;
    const timer = setInterval(() => {
      dispatch({ type: 'ui:pruneReactions' });
    }, PRUNE_EVERY_MS);
    return () => {
      clearInterval(timer);
    };
  }, [count, dispatch]);
}

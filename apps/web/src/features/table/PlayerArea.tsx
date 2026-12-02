// Mano propia y acciones, juntas porque comparten las cartas marcadas para el descarte. Se monta
// de nuevo con cada mano o reparto (la `key` la pone la mesa), así lo marcado no se arrastra.
import { useState } from 'react';

import type { Action, Card as CardId } from '@31mus/engine';

import type { CardMark, CardSize } from '../../ui/Card';
import { ActionBar } from './ActionBar';
import { discardAction, type ActionsModel } from './actions-model';
import { OwnHand } from './OwnHand';

export interface PlayerAreaProps {
  readonly cards: readonly CardId[];
  readonly legal: readonly Action[];
  readonly version: number;
  readonly model: ActionsModel;
  readonly layout: 'desktop' | 'mobile';
  readonly cardSize: CardSize;
  readonly pending: boolean;
  readonly situation: string | null;
  readonly onAct: (action: Action) => void;
  readonly onCortoEnvido: (amount: number) => void;
  readonly markOf?: (card: CardId) => CardMark | undefined;
}

export function PlayerArea({
  cards,
  legal,
  version,
  model,
  layout,
  cardSize,
  pending,
  situation,
  onAct,
  onCortoEnvido,
  markOf,
}: PlayerAreaProps) {
  const [selected, setSelected] = useState<ReadonlySet<CardId>>(() => new Set());
  const discarding = model.kind === 'discard';
  const marked = discarding ? cards.filter((card) => selected.has(card)) : [];
  const discard = discardAction(legal, marked);
  return (
    <>
      <OwnHand
        cards={cards}
        size={cardSize}
        selectable={discarding}
        selected={selected}
        disabled={pending}
        {...(markOf === undefined ? {} : { markOf })}
        onToggle={(card) => {
          setSelected((current) => {
            const next = new Set(current);
            if (!next.delete(card)) next.add(card);
            return next;
          });
        }}
      />
      <ActionBar
        key={version}
        model={model}
        layout={layout}
        disabled={pending}
        discard={{ count: marked.length, valid: discard !== null }}
        situation={situation}
        onAct={onAct}
        onCortoEnvido={onCortoEnvido}
        onDiscard={() => {
          if (discard !== null) onAct(discard);
        }}
      />
    </>
  );
}

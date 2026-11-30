// Qué botones salen, a partir de `legal` (lo manda el servidor; aquí no se calcula ninguna regla).
// El único añadido es el atajo «Corto y envido» de la mano en el mus (D11), que la sesión
// convierte en dos acciones.
import {
  MAX_BET,
  MIN_ENVIDO,
  type Action,
  type Card,
  type PlayerView,
  type Seat,
} from '@31mus/engine';

export interface AmountRange {
  readonly min: number;
  readonly max: number;
}

export type ActionsModel =
  | { readonly kind: 'none' }
  | {
      readonly kind: 'mus';
      readonly mus: boolean;
      readonly corto: boolean;
      readonly cortoEnvido: AmountRange | null;
    }
  | { readonly kind: 'discard' }
  | {
      readonly kind: 'bet';
      readonly paso: boolean;
      readonly quiero: boolean;
      readonly noQuiero: boolean;
      readonly ordago: boolean;
      /** Envite (sin apuesta en la mesa) o subida, con sus cantidades legales. */
      readonly raise: ({ readonly type: 'envido' | 'reenvido' } & AmountRange) | null;
    };

function range(legal: readonly Action[], type: 'envido' | 'reenvido'): AmountRange | null {
  const amounts = legal.flatMap((a) => (a.type === type ? [a.amount] : []));
  if (amounts.length === 0) return null;
  return { min: Math.min(...amounts), max: Math.max(...amounts) };
}

export function actionsModel(
  legal: readonly Action[],
  view: PlayerView,
  you: Seat | null,
): ActionsModel {
  if (legal.length === 0 || you === null) return { kind: 'none' };
  const has = (type: Action['type']) => legal.some((a) => a.type === type);
  if (has('discard')) return { kind: 'discard' };
  if (has('mus') || has('corto')) {
    const mano = view.phase.kind === 'mus' && view.mano === you;
    return {
      kind: 'mus',
      mus: has('mus'),
      corto: has('corto'),
      cortoEnvido: mano && has('corto') ? { min: MIN_ENVIDO, max: MAX_BET } : null,
    };
  }
  const envido = range(legal, 'envido');
  const reenvido = range(legal, 'reenvido');
  return {
    kind: 'bet',
    paso: has('paso'),
    quiero: has('quiero'),
    noQuiero: has('noQuiero'),
    ordago: has('ordago'),
    raise:
      envido !== null
        ? { type: 'envido', ...envido }
        : reenvido !== null
          ? { type: 'reenvido', ...reenvido }
          : null,
  };
}

/** Cantidad con la que arranca el selector: el envido mínimo (2), dentro de lo legal. */
export function defaultAmount({ min, max }: AmountRange): number {
  return Math.min(max, Math.max(min, MIN_ENVIDO));
}

/** El descarte de esas cartas, si es una de las acciones legales. */
export function discardAction(legal: readonly Action[], cards: readonly Card[]): Action | null {
  if (cards.length === 0) return null;
  const wanted = new Set(cards);
  const match = legal.find(
    (a) =>
      a.type === 'discard' &&
      a.cards.length === wanted.size &&
      a.cards.every((card) => wanted.has(card)),
  );
  return match ?? null;
}

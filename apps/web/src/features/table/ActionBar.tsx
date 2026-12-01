// Botones de la jugada (Penpot: `Acciones`). Salen exactamente los que permite `legal`; con una
// acción sin respuesta quedan desactivados. En escritorio van en una fila; en móvil, en dos:
// responder arriba y subir abajo.
import { useState } from 'react';

import type { Action } from '@31mus/engine';

import { es } from '../../i18n/es';
import { AmountPicker } from '../../ui/AmountPicker';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { defaultAmount, type ActionsModel, type AmountRange } from './actions-model';
import styles from './ActionBar.module.css';

export interface ActionBarProps {
  readonly model: ActionsModel;
  readonly layout: 'desktop' | 'mobile';
  readonly disabled: boolean;
  /** Cartas marcadas para el descarte y si forman un descarte legal. */
  readonly discard: { readonly count: number; readonly valid: boolean };
  readonly situation: string | null;
  readonly onAct: (action: Action) => void;
  readonly onCortoEnvido: (amount: number) => void;
  readonly onDiscard: () => void;
}

function Raise({
  range,
  label,
  disabled,
  onRaise,
}: {
  readonly range: AmountRange;
  readonly label: (amount: number) => string;
  readonly disabled: boolean;
  readonly onRaise: (amount: number) => void;
}) {
  const [amount, setAmount] = useState(() => defaultAmount(range));
  const value = Math.min(range.max, Math.max(range.min, amount));
  return (
    <>
      <AmountPicker
        label={es.table.actions.amount}
        value={value}
        min={range.min}
        max={range.max}
        onChange={setAmount}
        disabled={disabled}
      />
      <Button
        variant="secondary"
        size="L"
        disabled={disabled}
        onClick={() => {
          onRaise(value);
        }}
      >
        {label(value)}
      </Button>
    </>
  );
}

export function ActionBar({
  model,
  layout,
  disabled,
  discard,
  situation,
  onAct,
  onCortoEnvido,
  onDiscard,
}: ActionBarProps) {
  const t = es.table.actions;
  const act = (action: Action) => () => {
    onAct(action);
  };
  let respond: React.ReactNode = null;
  let raise: React.ReactNode = null;
  switch (model.kind) {
    case 'none':
      break;
    case 'mus':
      respond = (
        <>
          {model.mus && (
            <Button size="L" disabled={disabled} onClick={act({ type: 'mus' })}>
              {t.mus}
            </Button>
          )}
          {model.corto && (
            <Button
              variant="secondary"
              size="L"
              disabled={disabled}
              onClick={act({ type: 'corto' })}
            >
              {t.corto}
            </Button>
          )}
        </>
      );
      if (model.cortoEnvido !== null) {
        raise = (
          <Raise
            range={model.cortoEnvido}
            label={t.cortoEnvido}
            disabled={disabled}
            onRaise={onCortoEnvido}
          />
        );
      }
      break;
    case 'discard':
      respond = (
        <Button size="L" disabled={disabled || !discard.valid} onClick={onDiscard}>
          {t.discard(discard.count)}
        </Button>
      );
      break;
    case 'bet': {
      respond = (
        <>
          {model.quiero && (
            <Button size="L" disabled={disabled} onClick={act({ type: 'quiero' })}>
              {t.quiero}
            </Button>
          )}
          {model.noQuiero && (
            <Button
              variant="secondary"
              size="L"
              disabled={disabled}
              onClick={act({ type: 'noQuiero' })}
            >
              {t.noQuiero}
            </Button>
          )}
          {model.paso && (
            <Button size="L" disabled={disabled} onClick={act({ type: 'paso' })}>
              {t.paso}
            </Button>
          )}
        </>
      );
      const { raise: range } = model;
      raise = (
        <>
          {range !== null && (
            <Raise
              range={range}
              label={range.type === 'envido' ? t.envido : t.raise}
              disabled={disabled}
              onRaise={(amount) => {
                onAct({ type: range.type, amount });
              }}
            />
          )}
          {model.ordago && (
            <Button variant="ordago" size="L" disabled={disabled} onClick={act({ type: 'ordago' })}>
              {t.ordago}
            </Button>
          )}
        </>
      );
      break;
    }
  }
  const hasActions = respond !== null || raise !== null;
  return (
    <div className={cx(styles.bar, styles[layout])}>
      {/* Siempre está, aunque no toque actuar: en escritorio guarda su alto en el tapete. */}
      <div
        role={hasActions ? 'group' : undefined}
        aria-label={hasActions ? t.title : undefined}
        className={styles.rows}
      >
        {respond !== null && <div className={styles.row}>{respond}</div>}
        {raise !== null && <div className={cx(styles.row, styles.raise)}>{raise}</div>}
      </div>
      {situation !== null && <p className={styles.situation}>{situation}</p>}
    </div>
  );
}

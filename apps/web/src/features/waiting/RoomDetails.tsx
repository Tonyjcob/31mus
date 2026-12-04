// Piezas de la sala de espera: el estado del centro del tapete («Faltan 2 para empezar»), la
// tarjeta del código con «Copiar» y los datos de la sala (Modo y Entrada).
import { useEffect, useId, useState } from 'react';

import { useTable } from '../../store/table-store';
import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import styles from './RoomDetails.module.css';
import type { WaitingModel } from './waiting-model';

/** Lo que dura «Copiado» en el botón. */
const COPIED_MS = 2_000;

export function WaitingStatus({
  missing,
  compact = false,
}: {
  readonly missing: number;
  readonly compact?: boolean;
}) {
  const error = useTable((s) => s.error);
  const errors: Partial<Record<string, string>> = es.waiting.errors;
  const problem = error === null ? undefined : errors[error];
  let title = compact ? es.waiting.missingShort(missing) : es.waiting.missing(missing);
  if (missing === 0) title = es.waiting.starting;
  return (
    <div className={cx(styles.status, compact && styles.compact)}>
      {/* Al sentarse alguien cambia la cuenta: se anuncia. */}
      <p role="status" className={styles.missing}>
        {title}
      </p>
      <p className={styles.explain}>
        {compact ? es.waiting.startsAloneShort : es.waiting.startsAlone}
      </p>
      {problem !== undefined && (
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      )}
    </div>
  );
}

export function CodeCard({
  code,
  mobile = false,
}: {
  readonly code: string;
  readonly mobile?: boolean;
}) {
  const titleId = useId();
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (copy !== 'copied') return undefined;
    const timer = setTimeout(() => {
      setCopy('idle');
    }, COPIED_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [copy]);
  const onCopy = () => {
    navigator.clipboard.writeText(code).then(
      () => {
        setCopy('copied');
      },
      () => {
        setCopy('failed');
      },
    );
  };
  return (
    <section aria-labelledby={titleId} className={cx(styles.card, mobile && styles.cardMobile)}>
      <h2 id={titleId} className={styles.cardTitle}>
        {es.waiting.code}
      </h2>
      <div className={styles.codeRow}>
        <p className={styles.code}>{code}</p>
        <Button variant="secondary" size="M" onClick={onCopy}>
          {copy === 'copied' ? es.waiting.copied : es.waiting.copy}
        </Button>
      </div>
      <p className={styles.note}>{es.waiting.codeNote}</p>
      <p role="status" className={copy === 'failed' ? styles.problem : 'visually-hidden'}>
        {copy === 'failed' ? es.waiting.copyFailed : copy === 'copied' ? es.waiting.copied : ''}
      </p>
    </section>
  );
}

export function RoomFacts({ model }: { readonly model: WaitingModel }) {
  return (
    <dl aria-label={es.waiting.details} className={styles.facts}>
      <div className={styles.fact}>
        <dt>{es.waiting.mode}</dt>
        <dd>{es.waiting.modeName(model.mode)}</dd>
      </div>
      <div className={styles.fact}>
        <dt>{es.waiting.entry}</dt>
        <dd>{model.isPrivate ? es.waiting.private : es.waiting.public}</dd>
      </div>
    </dl>
  );
}

// Tarjeta de personaje del selector Contra bots (componente `Tarjeta de bot` de Penpot).
// Estados: Normal, Elegida (borde oro) y En la mesa (atenuada, con su papel: «Rival»). Es un
// botón que se puede marcar; su nombre es el del personaje y la descripción y los rasgos lo
// describen.
import { useId } from 'react';

import { PERSONA_BAR_MAX, type PersonaCard } from '@31mus/shared';

import { es } from '../i18n/es';
import { Avatar } from './Avatar';
import styles from './BotCard.module.css';
import { Chip } from './Chip';
import { cx } from './cx';

export type Trait = keyof PersonaCard['bars'];
const TRAITS = ['faroles', 'envites', 'ordagos'] as const satisfies readonly Trait[];

/** Lo que el selector pinta de un personaje: retrato, estilo y texto (Penpot, D22). */
export interface PersonaLook {
  readonly initials: string;
  /** Variable de token del retrato, p. ej. `var(--suit-bastos)`. */
  readonly color: string;
  readonly style: string;
  readonly description: string;
}

export interface BotCardProps {
  readonly name: string;
  readonly look: PersonaLook;
  readonly bars: PersonaCard['bars'];
  readonly chosen?: boolean;
  /** Si ya está sentado en la mesa, su papel: «Rival» o «Compañero». */
  readonly seatedAs?: string;
  readonly onSelect?: () => void;
}

function TraitBars({
  value,
  empty,
}: {
  readonly value: number;
  readonly empty: string | undefined;
}) {
  return (
    <span className={styles.bars} aria-hidden="true">
      {Array.from({ length: PERSONA_BAR_MAX }, (_, i) => (
        <span key={i} className={cx(styles.bar, i < value ? styles.full : empty)} />
      ))}
    </span>
  );
}

export function BotCard({ name, look, bars, chosen = false, seatedAs, onSelect }: BotCardProps) {
  const id = useId();
  const seated = seatedAs !== undefined;
  return (
    <button
      type="button"
      aria-pressed={chosen}
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-desc ${id}-traits${seated ? ` ${id}-seat` : ''}`}
      className={cx(styles.card, chosen && styles.chosen, seated && styles.seated)}
      onClick={onSelect}
    >
      {seated && (
        <span id={`${id}-seat`} className={styles.seat}>
          <Chip size="L">{seatedAs}</Chip>
        </span>
      )}
      <span className={cx(styles.head, styles.dim)}>
        <Avatar size={72} initials={look.initials} color={look.color} />
        <span className={styles.title}>
          <span id={`${id}-name`} className={styles.name}>
            {name}
          </span>
          <Chip size="M" sunken={chosen}>
            {look.style}
          </Chip>
        </span>
      </span>
      <span id={`${id}-desc`} className={cx(styles.description, styles.dim)}>
        {look.description}
      </span>
      <span id={`${id}-traits`} className={cx(styles.traits, styles.dim)}>
        {TRAITS.map((trait) => (
          <span key={trait} className={styles.trait}>
            <span className={styles.traitLabel}>{es.bots.traits[trait]}</span>
            <span className="visually-hidden">
              : {es.bots.level(bars[trait], PERSONA_BAR_MAX)}.
            </span>
            <TraitBars value={bars[trait]} empty={chosen ? styles.emptyChosen : styles.empty} />
          </span>
        ))}
      </span>
    </button>
  );
}

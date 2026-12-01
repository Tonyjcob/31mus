// Los tres huecos de bot de la mesa: en escritorio, en el panel con las secciones «Tu compañero» y
// «Rivales»; en móvil, la fila «Tu mesa» con los huecos compactos (Penpot).
import type { PersonaCard } from '@31mus/shared';

import { es } from '../../i18n/es';
import { SeatSlot, type SeatSlotProps } from '../../ui/SeatSlot';
import { lookOf } from './persona-looks';
import type { PersonaPick, PickerState, Slot } from './picker-model';
import styles from './SeatSlots.module.css';

export interface SeatSlotsProps {
  readonly state: PickerState;
  readonly personas: readonly PersonaCard[];
  readonly compact: boolean;
  readonly onChoose: (slot: Slot) => void;
}

export function roleOf(slot: Slot): string {
  return slot === 'partner' ? es.bots.partner : es.bots.rival;
}

function occupant(
  pick: PersonaPick,
  personas: readonly PersonaCard[],
): Pick<SeatSlotProps, 'name' | 'portrait'> {
  const persona = pick === null ? undefined : personas.find((p) => p.id === pick);
  if (persona === undefined) return { name: es.bots.random, portrait: { icon: 'azar' } };
  if (persona.neutral) return { name: persona.name, portrait: { icon: 'bot' } };
  const { initials, color, ink } = lookOf(persona);
  return { name: persona.name, portrait: { initials, color, ink } };
}

export function SeatSlots({ state, personas, compact, onChoose }: SeatSlotsProps) {
  const slot = (key: Slot) => (
    <SeatSlot
      key={key}
      seatRole={roleOf(key)}
      {...occupant(state.picks[key], personas)}
      choosing={state.choosing === key}
      compact={compact}
      onSelect={() => {
        onChoose(key);
      }}
    />
  );

  if (compact) {
    return (
      <section aria-label={es.play.table} className={styles.row}>
        {slot('partner')}
        {slot('rival1')}
        {slot('rival2')}
      </section>
    );
  }
  return (
    <section aria-label={es.play.table} className={styles.sections}>
      <h2 className={styles.heading}>{es.play.yourPartner}</h2>
      {slot('partner')}
      <h2 className={styles.heading}>{es.play.rivals}</h2>
      {slot('rival1')}
      {slot('rival2')}
    </section>
  );
}

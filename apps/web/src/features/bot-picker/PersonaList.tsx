// Personajes del selector (Penpot: `Personajes`): las cuatro tarjetas y, debajo, el bot neutro y
// «Al azar» en filas compactas (D22). Elegida = la que está en el hueco que se está eligiendo; los
// que están en otro hueco salen atenuados con su papel.
import type { PersonaCard } from '@31mus/shared';

import { es } from '../../i18n/es';
import { BotCard } from '../../ui/BotCard';
import { BotOption } from '../../ui/BotOption';
import { lookOf } from './persona-looks';
import { slotOf, type PersonaPick, type PickerState } from './picker-model';
import styles from './PersonaList.module.css';
import { roleOf } from './SeatSlots';

export interface PersonaListProps {
  readonly state: PickerState;
  readonly personas: readonly PersonaCard[];
  readonly onPick: (pick: PersonaPick) => void;
}

export function PersonaList({ state, personas, onPick }: PersonaListProps) {
  const current = state.picks[state.choosing];
  const named = personas.filter((persona) => !persona.neutral);
  const neutral = personas.find((persona) => persona.neutral);
  const seatedAs = (id: string) => {
    const slot = slotOf(state, id);
    return slot === null || slot === state.choosing ? undefined : roleOf(slot);
  };

  return (
    <section aria-label={es.play.characters} className={styles.grid}>
      {named.map((persona) => {
        const role = seatedAs(persona.id);
        return (
          <BotCard
            key={persona.id}
            name={persona.name}
            look={lookOf(persona)}
            bars={persona.bars}
            chosen={current === persona.id}
            {...(role === undefined ? {} : { seatedAs: role })}
            onSelect={() => {
              onPick(persona.id);
            }}
          />
        );
      })}
      {neutral !== undefined && (
        <BotOption
          icon="bot"
          name={neutral.name}
          description={es.bots.neutralDescription}
          chosen={current === neutral.id}
          onSelect={() => {
            onPick(neutral.id);
          }}
        />
      )}
      <BotOption
        icon="azar"
        name={es.bots.random}
        description={es.bots.randomDescription}
        chosen={current === null}
        onSelect={() => {
          onPick(null);
        }}
      />
    </section>
  );
}

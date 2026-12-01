// Cómo se pinta cada personaje en el selector (Penpot, `Tarjeta de bot`): iniciales y color del
// retrato, estilo y frase. El servidor solo manda id, nombre, descripción y barras; si llega un
// personaje que aquí no está, se pinta con sus iniciales, un color neutro y su descripción.
import type { PersonaCard } from '@31mus/shared';

import { es } from '../../i18n/es';
import type { Portrait } from '../../ui/Avatar';
import type { PersonaLook } from '../../ui/BotCard';

const PORTRAITS: Record<string, Portrait | undefined> = {
  abuelo: { initials: 'EA', color: 'var(--suit-bastos)', ink: 'light' },
  faraona: { initials: 'LF', color: 'var(--suit-copas)', ink: 'light' },
  // Sobre el oro claro, las iniciales van en tinta (Penpot: #1B1F1C).
  pollo: { initials: 'EP', color: 'var(--suit-oros)', ink: 'dark' },
  rosario: { initials: 'DR', color: 'var(--suit-espadas)', ink: 'light' },
};

/** «Doña Rosario» → «DR». */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase('es'))
    .join('');
}

export function lookOf(persona: PersonaCard): PersonaLook {
  const portrait = PORTRAITS[persona.id];
  const text = es.bots.personas[persona.id];
  return {
    initials: portrait?.initials ?? initialsOf(persona.name),
    color: portrait?.color ?? 'var(--action-secondary)',
    ink: portrait?.ink ?? 'light',
    style: text?.style ?? '',
    description: text?.description ?? persona.description,
  };
}

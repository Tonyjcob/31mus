// Cómo se pinta cada personaje en el selector (Penpot, `Tarjeta de bot`): iniciales y color del
// retrato, estilo y frase. El servidor solo manda id, nombre, descripción y barras; si llega un
// personaje que aquí no está, se pinta con sus iniciales, un color neutro y su descripción.
import type { PersonaCard } from '@31mus/shared';

import { es } from '../../i18n/es';
import type { PersonaLook } from '../../ui/BotCard';

const PORTRAITS: Record<string, { readonly initials: string; readonly color: string } | undefined> =
  {
    abuelo: { initials: 'EA', color: 'var(--suit-bastos)' },
    faraona: { initials: 'LF', color: 'var(--suit-copas)' },
    pollo: { initials: 'EP', color: 'var(--suit-oros)' },
    rosario: { initials: 'DR', color: 'var(--suit-espadas)' },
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
    style: text?.style ?? '',
    description: text?.description ?? persona.description,
  };
}

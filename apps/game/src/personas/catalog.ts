// Catálogo de personajes para el selector Contra bots (`GET /personas`, ADR-0006 §4). Solo sale lo
// que pinta la tarjeta: los parámetros del bot se quedan en el servidor.
import { BOT_PERSONAS, NEUTRAL_PERSONA, type BotPersona } from '@31mus/bots';
import { PERSONA_BAR_MAX, type PersonaCard, type PersonasResponse } from '@31mus/shared';

/** Rasgo de 0 a 1 → barras de 0 a 5, redondeando hacia arriba (DISENO, selector Contra bots). */
function bars(trait: number): number {
  return Math.min(PERSONA_BAR_MAX, Math.ceil(trait * PERSONA_BAR_MAX));
}

export function personaCard(persona: BotPersona): PersonaCard {
  const { style } = persona;
  return {
    id: persona.id,
    name: persona.name,
    description: persona.description,
    neutral: persona.id === NEUTRAL_PERSONA.id,
    bars: {
      faroles: bars(style.bluffRate),
      envites: bars(style.aggression),
      ordagos: bars(style.ordagoPropensity),
    },
  };
}

export function personasResponse(): PersonasResponse {
  return { personas: BOT_PERSONAS.map(personaCard) };
}

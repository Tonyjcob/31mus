// Catálogo de personajes del selector Contra bots (`GET /personas`, ADR-0006 §4). La respuesta se
// valida con el esquema de `shared`; el `fetch` se inyecta para los tests.
import { PERSONAS_PATH, personasResponseSchema, type PersonaCard } from '@31mus/shared';

export type PersonasLoader = () => Promise<readonly PersonaCard[]>;

export function personasLoader(gameUrl: string, fetchFn: typeof fetch = fetch): PersonasLoader {
  const url = new URL(PERSONAS_PATH, gameUrl).toString();
  return async () => {
    const response = await fetchFn(url, { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`GET ${PERSONAS_PATH}: ${String(response.status)}`);
    return personasResponseSchema.parse(await response.json()).personas;
  };
}

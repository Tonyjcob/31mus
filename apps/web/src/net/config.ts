// Configuración del cliente a partir de las variables `VITE_*` (ADR-0006 §1), validada con el
// esquema de `shared` como el resto del entorno (CLAUDE.md §5).
import { parseEnv, webClientEnvSchema, type EnvSource } from '@31mus/shared';

export interface ClientConfig {
  /** Servidor de juego (emparejamiento HTTP y WebSocket de Colyseus). */
  readonly gameUrl: string;
}

export function readConfig(env: EnvSource): ClientConfig {
  return { gameUrl: parseEnv(webClientEnvSchema, env).VITE_GAME_URL };
}

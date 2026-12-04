// Rutas de la web (ADR-0006 §7, D27; H5 añade Inicio, Casual y Partidas), en un sitio para no
// importar páginas entre sí.
export const HOME_PATH = '/';
export const CASUAL_PATH = '/jugar/casual';
export const BOTS_PATH = '/jugar/bots';
export const GAMES_PATH = '/partidas';
/** Entrada de Jugar en la navegación. */
export const PLAY_PATH = CASUAL_PATH;

export function tablePath(roomId: string): string {
  return `/mesa/${roomId}`;
}

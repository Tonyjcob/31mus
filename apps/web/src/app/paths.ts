// Rutas de la web (ADR-0006 §7, D27), en un sitio para no importar páginas entre sí.
export const PLAY_PATH = '/jugar/bots';

export function tablePath(roomId: string): string {
  return `/mesa/${roomId}`;
}

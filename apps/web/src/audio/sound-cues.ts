// Qué sonido toca con cada evento nuevo: barajar al empezar la mano y repartir cuando llegan tus
// cartas (en el reparto y tras el descarte). El aviso de turno lo decide el hook, como «Te toca».
import type { Seat } from '@31mus/engine';

import type { TimelineItem } from '../store/table-state';
import type { SoundName } from './sound';

export function soundCues(items: readonly TimelineItem[], yourSeat: Seat | null): SoundName[] {
  const cues = new Set<SoundName>();
  for (const { event } of items) {
    if (event.type === 'handStarted') cues.add('shuffle');
    if (
      (event.type === 'cardsDealt' || event.type === 'cardsDrawn') &&
      event.seat === yourSeat &&
      event.cards !== null &&
      event.cards.length > 0
    ) {
      cues.add('deal');
    }
  }
  return [...cues];
}

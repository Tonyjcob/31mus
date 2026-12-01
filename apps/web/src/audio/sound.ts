// Sonidos de la mesa (CLAUDE.md §10, ADR-0006 §9, D26): barajar, repartir y aviso de turno.
// Envuelve Howler; los sonidos se crean la primera vez que se piden (siempre después de un gesto:
// «Empezar partida» o entrar en la mesa), y si el usuario ha silenciado no suena nada.
import { Howl } from 'howler';

import { readSoundOn } from '../app/sound-pref';

export const SOUND_NAMES = ['shuffle', 'deal', 'turn'] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

/** Lo mínimo de un `Howl` que se usa: así los tests pasan uno falso. */
export interface Playable {
  play(): unknown;
}

export type SoundFactory = (src: readonly string[], volume: number) => Playable;

export interface SoundSource {
  /** Formatos alternativos del mismo sonido; Howler usa el primero que el navegador sepa tocar. */
  readonly src: readonly string[];
  readonly volume: number;
}

export interface SoundPlayer {
  play(name: SoundName): void;
}

const howl: SoundFactory = (src, volume) => new Howl({ src: [...src], volume, preload: true });

export function createSoundPlayer(
  sources: Readonly<Record<SoundName, SoundSource>>,
  options: { readonly factory?: SoundFactory; readonly enabled?: () => boolean } = {},
): SoundPlayer {
  const { factory = howl, enabled = () => readSoundOn() } = options;
  const loaded = new Map<SoundName, Playable>();
  return {
    play(name) {
      if (!enabled()) return;
      let sound = loaded.get(name);
      if (sound === undefined) {
        const { src, volume } = sources[name];
        sound = factory(src, volume);
        loaded.set(name, sound);
      }
      sound.play();
    },
  };
}

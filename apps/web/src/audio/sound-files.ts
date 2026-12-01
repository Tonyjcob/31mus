// Archivos de los sonidos (assets/sounds, Casino Audio de Kenney, CC0: ver su LICENSE.md). Cada uno
// en Ogg y en MP3 para Safari. Volúmenes a oído: el aviso de turno se tiene que notar sin molestar.
import fanMp3 from '../../../../assets/sounds/card-fan-1.mp3?url';
import fanOgg from '../../../../assets/sounds/card-fan-1.ogg?url';
import shuffleMp3 from '../../../../assets/sounds/card-shuffle.mp3?url';
import shuffleOgg from '../../../../assets/sounds/card-shuffle.ogg?url';
import chipMp3 from '../../../../assets/sounds/chip-lay-1.mp3?url';
import chipOgg from '../../../../assets/sounds/chip-lay-1.ogg?url';
import { createSoundPlayer, type SoundName, type SoundPlayer, type SoundSource } from './sound';

export const TABLE_SOUNDS: Readonly<Record<SoundName, SoundSource>> = {
  shuffle: { src: [shuffleOgg, shuffleMp3], volume: 0.5 },
  deal: { src: [fanOgg, fanMp3], volume: 0.6 },
  turn: { src: [chipOgg, chipMp3], volume: 0.8 },
};

export function tableSoundPlayer(): SoundPlayer {
  return createSoundPlayer(TABLE_SOUNDS);
}

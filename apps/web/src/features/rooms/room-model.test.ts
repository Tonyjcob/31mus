import { MAX_SPECTATORS } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import { es } from '../../i18n/es';
import { EMPTY_SEAT, human, listedRoom, playingRoom } from '../../testing/rooms';
import {
  isLooking,
  isPlaying,
  missingPlayers,
  pairName,
  roomDetail,
  roomTitle,
  seatDots,
  spectatorsFull,
} from './room-model';

describe('qué salas salen en cada lista', () => {
  it('buscan gente las del lobby, salvo solo y clasificatoria', () => {
    expect(isLooking(listedRoom())).toBe(true);
    expect(isLooking(listedRoom({ mode: 'duo_vs_bots' }))).toBe(true);
    expect(isLooking(listedRoom({ mode: 'solo' }))).toBe(false);
    expect(isLooking(listedRoom({ mode: 'ranked' }))).toBe(false);
    expect(isLooking(playingRoom())).toBe(false);
  });

  it('en juego cuentan también las pausadas', () => {
    expect(isPlaying(playingRoom())).toBe(true);
    expect(isPlaying(playingRoom({ status: 'paused' }))).toBe(true);
    expect(isPlaying(listedRoom())).toBe(false);
    expect(isPlaying(playingRoom({ status: 'finished' }))).toBe(false);
  });
});

describe('fila de una sala que busca gente', () => {
  it('se llama como el primer humano sentado y dice cuántos faltan', () => {
    const room = listedRoom({ seats: [EMPTY_SEAT, human('Iñaki'), human('Maite'), EMPTY_SEAT] });
    expect(roomTitle(room)).toBe(es.list.roomOf('Iñaki'));
    expect(missingPlayers(room)).toBe(2);
    expect(roomDetail(room)).toBe(es.list.detail('2v2', 2));
    expect(roomTitle(listedRoom({ seats: [EMPTY_SEAT, EMPTY_SEAT, EMPTY_SEAT, EMPTY_SEAT] }))).toBe(
      es.list.emptyRoom,
    );
  });

  it('pinta los asientos por parejas: 0 y 2, luego 1 y 3', () => {
    const room = listedRoom({ seats: [human('Maite'), human('Ane'), EMPTY_SEAT, EMPTY_SEAT] });
    expect(seatDots(room)).toEqual([
      { pair: 0, taken: true },
      { pair: 0, taken: false },
      { pair: 1, taken: true },
      { pair: 1, taken: false },
    ]);
  });

  it('en «Tú y un amigo» la pareja rival la juegan bots: sale ocupada', () => {
    const room = listedRoom({
      mode: 'duo_vs_bots',
      seats: [EMPTY_SEAT, human('Ane'), EMPTY_SEAT, EMPTY_SEAT],
    });
    expect(missingPlayers(room)).toBe(1);
    expect(seatDots(room).map((dot) => dot.taken)).toEqual([true, true, true, false]);
  });
});

describe('fila de una partida en juego', () => {
  it('nombra las parejas y avisa cuando no caben más espectadores', () => {
    const room = playingRoom();
    expect(pairName(room, 0)).toBe(es.list.pair('Maite', 'Iñaki'));
    expect(pairName(room, 1)).toBe(es.list.pair('Ane', 'Jon'));
    expect(spectatorsFull(room)).toBe(false);
    expect(spectatorsFull(playingRoom({ spectators: MAX_SPECTATORS }))).toBe(true);
  });
});

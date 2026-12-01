import { SERVER_MESSAGES } from '@31mus/shared';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { INITIAL_TABLE_STATE } from '../store/table-state';
import { useTable } from '../store/table-store';
import { event, roomState, viewMessage } from '../testing/fixtures';
import { mount } from '../testing/mount-app';
import { createSoundPlayer, type SoundSource } from './sound';
import { soundCues } from './sound-cues';

const SOURCES: Record<'shuffle' | 'deal' | 'turn', SoundSource> = {
  shuffle: { src: ['/s.ogg', '/s.mp3'], volume: 0.5 },
  deal: { src: ['/d.ogg'], volume: 0.6 },
  turn: { src: ['/t.ogg'], volume: 0.7 },
};

beforeEach(() => {
  useTable.setState(INITIAL_TABLE_STATE);
});

afterEach(() => {
  cleanup();
});

describe('reproductor', () => {
  it('crea cada sonido la primera vez que se pide y luego lo reutiliza', () => {
    const play = vi.fn();
    const factory = vi.fn(() => ({ play }));
    const player = createSoundPlayer(SOURCES, { factory, enabled: () => true });
    player.play('turn');
    player.play('turn');
    player.play('deal');
    expect(factory.mock.calls).toEqual([
      [['/t.ogg'], 0.7],
      [['/d.ogg'], 0.6],
    ]);
    expect(play).toHaveBeenCalledTimes(3);
  });

  it('en silencio no crea ni suena nada', () => {
    const factory = vi.fn(() => ({ play: vi.fn() }));
    createSoundPlayer(SOURCES, { factory, enabled: () => false }).play('shuffle');
    expect(factory).not.toHaveBeenCalled();
  });
});

describe('qué suena con cada evento', () => {
  const item = (raw: Record<string, unknown>, id: number) => ({
    id,
    version: 1,
    event: event(raw),
    at: 0,
  });

  it('barajar al empezar la mano y repartir cuando llegan tus cartas, una vez cada uno', () => {
    const items = [
      item({ type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 1 }, 1),
      item({ type: 'cardsDealt', seat: 1, cards: null }, 2),
      item({ type: 'cardsDealt', seat: 0, cards: ['oros-1', 'oros-2', 'oros-3', 'oros-4'] }, 3),
      item({ type: 'cardsDrawn', seat: 0, cards: ['copas-1'] }, 4),
    ];
    expect(soundCues(items, 0)).toEqual(['shuffle', 'deal']);
    expect(soundCues(items.slice(1, 2), 0)).toEqual([]);
    expect(soundCues(items, null)).toEqual(['shuffle']);
  });
});

describe('sonidos en la mesa', () => {
  it('suena el reparto recién llegado y el aviso cuando te toca', async () => {
    const { room, matchmaker, played } = mount('/mesa/sala-1');
    await waitFor(() => {
      expect(matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
    });
    act(() => {
      room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
      room.state(roomState());
      room.message(SERVER_MESSAGES.events, {
        version: 1,
        events: [
          { type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 1 },
          { type: 'cardsDealt', seat: 0, cards: ['oros-1', 'copas-12', 'espadas-3', 'bastos-7'] },
        ],
      });
      room.message(SERVER_MESSAGES.view, viewMessage({ legal: [] }));
    });
    expect(played).toEqual(['shuffle', 'deal']);
    act(() => {
      room.message(SERVER_MESSAGES.view, viewMessage({ version: 2 }));
    });
    expect(played).toEqual(['shuffle', 'deal', 'turn']);
  });

  it('en la revancha vuelve a sonar el primer reparto, aunque sus ids empiecen otra vez en 1', async () => {
    const { room, matchmaker, played } = mount('/mesa/sala-1');
    await waitFor(() => {
      expect(matchmaker.calls.some((call) => call.kind === 'joinById')).toBe(true);
    });
    const deal = () => {
      room.message(SERVER_MESSAGES.you, { role: 'player', seat: 0, code: null });
      room.state(roomState());
      room.message(SERVER_MESSAGES.events, {
        version: 1,
        events: [
          { type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 1 },
          { type: 'cardsDealt', seat: 0, cards: ['oros-1', 'copas-12', 'espadas-3', 'bastos-7'] },
        ],
      });
      room.message(SERVER_MESSAGES.view, viewMessage({ legal: [] }));
    };
    act(deal);
    // «Otra partida»: la sala nueva vacía el store y la mesa sigue montada.
    act(() => {
      useTable.setState(INITIAL_TABLE_STATE);
    });
    act(deal);
    expect(played).toEqual(['shuffle', 'deal', 'shuffle', 'deal']);
  });
});

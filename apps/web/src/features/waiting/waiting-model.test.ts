import type { PublicRoomState, PublicSeat, YouMessage } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import { waitingModel } from './waiting-model';

const EMPTY: PublicSeat = { kind: 'empty', nickname: '', personaId: '', connected: false };
const human = (nickname: string): PublicSeat => ({
  kind: 'human',
  nickname,
  personaId: '',
  connected: true,
});

function room(
  seats: PublicRoomState['seats'],
  mode: PublicRoomState['mode'] = '2v2',
): PublicRoomState {
  return {
    mode,
    visibility: 'private',
    status: 'lobby',
    seats,
    spectators: 0,
    watchers: [],
    closesAt: 0,
  };
}

const player = (seat: YouMessage['seat']): YouMessage => ({ role: 'player', seat, code: 'K7M4QX' });

describe('sala de espera', () => {
  it('quien mira va abajo; los demás, en su sitio de la mesa', () => {
    const model = waitingModel(room([EMPTY, human('Iñaki'), EMPTY, human('Maite')]), player(1));
    expect(model.seats.bottom).toMatchObject({ kind: 'player', seat: 1, name: 'Iñaki' });
    expect(model.seats.top).toMatchObject({ kind: 'player', seat: 3, side: 'nosotros' });
    expect(model.seats.right).toMatchObject({ kind: 'free', seat: 2, side: 'ellos' });
    expect(model.seats.left).toMatchObject({ kind: 'free', seat: 0, partner: null });
    expect(model.missing).toBe(2);
    expect(model.code).toBe('K7M4QX');
    expect(model.isPrivate).toBe(true);
  });

  it('un asiento libre dice de quién es pareja', () => {
    const model = waitingModel(room([human('Iñaki'), EMPTY, EMPTY, EMPTY]), player(0));
    expect(model.seats.top).toMatchObject({ kind: 'free', partner: 'Iñaki', canSit: true });
  });

  it('quien aún no se ha sentado mira desde el 0 y puede sentarse en cualquier libre', () => {
    const model = waitingModel(room([human('Iñaki'), EMPTY, EMPTY, EMPTY]), player(null));
    expect(model.seats.bottom).toMatchObject({ kind: 'player', seat: 0 });
    expect(model.seats.right).toMatchObject({ kind: 'free', canSit: true });
  });

  it('un espectador no puede sentarse', () => {
    const spectator: YouMessage = { role: 'spectator', seat: null, code: null };
    const model = waitingModel(room([human('Iñaki'), EMPTY, EMPTY, EMPTY]), spectator);
    expect(model.spectator).toBe(true);
    expect(model.seats.top).toMatchObject({ kind: 'free', canSit: false });
  });

  it('en «Tú y un amigo» la pareja rival es de bots y faltan dos humanos como mucho', () => {
    const duo = room([EMPTY, human('Ane'), EMPTY, EMPTY], 'duo_vs_bots');
    const model = waitingModel(duo, player(null));
    expect(model.mode).toBe('duo_vs_bots');
    expect(model.missing).toBe(1);
    expect(model.seats.bottom).toMatchObject({ kind: 'bot', seat: 0 });
    expect(model.seats.top).toMatchObject({ kind: 'bot', seat: 2 });
    expect(model.seats.left).toMatchObject({ kind: 'free', seat: 3, partner: 'Ane', canSit: true });
  });

  it('en «Tú y un amigo», solo y sin nadie más, uno se puede cambiar de pareja', () => {
    const duo = room([human('Ane'), EMPTY, EMPTY, EMPTY], 'duo_vs_bots');
    const model = waitingModel(duo, player(0));
    // La otra pareja sale de bots, pero el servidor deja cambiarse: aquí se pinta como bots.
    expect(model.seats.right).toMatchObject({ kind: 'bot' });
    expect(model.seats.top).toMatchObject({ kind: 'free', canSit: true });
  });
});

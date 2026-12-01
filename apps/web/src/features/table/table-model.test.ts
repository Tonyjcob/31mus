import type { PlayerView } from '@31mus/engine';
import { describe, expect, it } from 'vitest';

import { es } from '../../i18n/es';
import type { TimelineItem } from '../../store/table-state';
import { event, roomState, viewMessage } from '../../testing/fixtures';
import { bySide, seatAt, sideOf } from './seating';
import {
  anchorOf,
  currentCanto,
  lanceModel,
  musRound,
  seatModel,
  seatName,
  situation,
} from './table-model';

const room = roomState();

function view(patch: Record<string, unknown> = {}): PlayerView {
  return viewMessage({ view: patch }).view;
}

function timeline(...raw: Record<string, unknown>[]): TimelineItem[] {
  return raw.map((e, i) => ({ id: i, version: i, event: event(e), at: 0 }));
}

const HAND = { type: 'handStarted', handNumber: 1, gameNumber: 1, mano: 1 };
const GRANDE = {
  type: 'lanceStarted',
  lance: 'grande',
  speakers: [1, 2, 3, 0],
  declarations: null,
};

function bet(patch: Record<string, unknown> = {}) {
  return {
    team: 1,
    total: 2,
    onReject: 1,
    raised: false,
    ordago: false,
    responders: [0, 2],
    firstResponse: null,
    ...patch,
  };
}

function lance(turn: number, betPatch: Record<string, unknown> | null) {
  return view({
    phase: {
      kind: 'lance',
      lance: 'grande',
      speakers: [1, 2, 3, 0],
      turn,
      bet: betPatch === null ? null : bet(betPatch),
    },
  });
}

describe('asientos en pantalla', () => {
  it('quien mira va abajo, el siguiente a su derecha y el compañero enfrente', () => {
    expect(seatAt(1, 'bottom')).toBe(1);
    expect(seatAt(1, 'right')).toBe(2);
    expect(seatAt(1, 'top')).toBe(3);
    expect(seatAt(1, 'left')).toBe(0);
    expect(sideOf(3, 1)).toBe('nosotros');
    expect(sideOf(0, 1)).toBe('ellos');
  });

  it('ordena el par de parejas como [nosotros, ellos]', () => {
    expect(bySide([10, 20], 2)).toEqual([10, 20]);
    expect(bySide([10, 20], 3)).toEqual([20, 10]);
  });

  it('un espectador mira desde el asiento 0', () => {
    expect(anchorOf({ you: { role: 'player', seat: 3, code: null }, match: null })).toBe(3);
    expect(anchorOf({ you: { role: 'spectator', seat: null, code: null }, match: null })).toBe(0);
    const match = { version: 1, view: view({ viewer: 2 }), legal: [], deadline: null };
    expect(anchorOf({ you: null, match })).toBe(2);
  });
});

describe('placas', () => {
  it('nombre de la sala o «Asiento N» si no hay', () => {
    expect(seatName(room, 1)).toBe('El Pollo');
    expect(seatName(null, 1)).toBe(es.table.seat(1));
  });

  it('marca turno, mano, bot y descarte hecho', () => {
    const playing = seatModel(room, view({ pendingSeats: [1] }), 1, 0);
    expect(playing).toMatchObject({ side: 'ellos', persona: true, state: 'turn', mano: true });
    const discard = view({
      phase: { kind: 'discard', done: [false, true, false, false] },
      pendingSeats: [0, 2, 3],
    });
    expect(seatModel(room, discard, 1, 0)).toMatchObject({ ready: true, state: 'normal' });
    const away = roomState();
    const [me, ...others] = away.seats;
    const seats = [{ ...me, connected: false }, ...others] as const;
    expect(seatModel({ ...away, seats }, view(), 0, 0).state).toBe('bot');
  });

  it('al acabar la mano nadie está en turno', () => {
    const over = view({ phase: { kind: 'handOver', gameWinner: null }, pendingSeats: [0] });
    expect(seatModel(room, over, 0, 0).state).toBe('normal');
  });
});

describe('cantos y lance', () => {
  it('el bocadillo es el último canto desde que empezó el lance', () => {
    const items = timeline(
      HAND,
      { type: 'musSpoken', seat: 1, choice: 'corto' },
      GRANDE,
      { type: 'betSpoken', seat: 1, action: { type: 'envido', amount: 3 } },
      { type: 'betSpoken', seat: 2, action: { type: 'reenvido', amount: 2 } },
    );
    expect(currentCanto(items)).toEqual({ seat: 2, text: es.table.speech.reenvido(2) });
    expect(currentCanto(items.slice(0, 2))).toEqual({ seat: 1, text: es.table.speech.corto });
    expect(currentCanto(items.slice(0, 3))).toBeNull();
  });

  it('cuenta las rondas de mus si el historial llega al reparto', () => {
    const reveal = { type: 'discardsRevealed', counts: [1, 1, 1, 1] };
    expect(musRound(timeline(HAND, reveal))).toBe(2);
    expect(musRound(timeline(reveal))).toBeNull();
    expect(lanceModel(view(), timeline(HAND))).toEqual({
      title: es.table.mus,
      detail: es.table.round(1),
    });
    expect(lanceModel(view(), [])).toEqual({ title: es.table.mus, detail: null });
  });

  it('título del lance con lo que hay en juego', () => {
    expect(lanceModel(lance(1, null), []).detail).toBeNull();
    expect(lanceModel(lance(0, {}), []).detail).toBe(es.table.stake(2));
    expect(lanceModel(lance(0, { ordago: true }), []).detail).toBe(es.table.ordagoStake);
    const over = view({ phase: { kind: 'handOver', gameWinner: null } });
    expect(lanceModel(over, []).title).toBe(es.table.handOver);
  });
});

describe('frase de situación', () => {
  const s = es.table.situation;

  it('en el mus: mano, cuántos dijeron mus o quién habla', () => {
    expect(situation(view({ mano: 0 }), room, [], 0)).toBe(s.mano);
    const third = view({ mano: 1, phase: { kind: 'mus', turn: 3 } });
    expect(situation(third, room, [], 3)).toBe(s.saidMus(2, 'El Pollo'));
    expect(situation(third, room, [], 0)).toBe(s.waiting('La Faraona'));
  });

  it('en el descarte, según si ya descartaste', () => {
    const discard = view({ phase: { kind: 'discard', done: [true, false, false, false] } });
    expect(situation(discard, room, [], 1)).toBe(s.discard);
    expect(situation(discard, room, [], 0)).toBe(s.discardWait);
    expect(situation(discard, room, [], null)).toBe(s.discardWait);
  });

  it('en un lance, con el nombre de quien apostó si se sabe', () => {
    const envido = timeline(GRANDE, {
      type: 'betSpoken',
      seat: 1,
      action: { type: 'envido', amount: 2 },
    });
    expect(situation(lance(0, null), room, [], 0)).toBe(s.speak);
    expect(situation(lance(0, { team: 0 }), room, [], 0)).toBe(s.speak);
    expect(situation(lance(0, {}), room, envido, 0)).toBe(s.envido('El Pollo', 2));
    expect(situation(lance(0, { raised: true, total: 5 }), room, envido, 0)).toBe(
      s.reenvido('El Pollo', 5),
    );
    expect(situation(lance(0, { ordago: true }), room, envido, 0)).toBe(s.ordago('El Pollo'));
    expect(situation(lance(0, {}), room, [], 0)).toBe(s.betAnon(2));
    expect(situation(lance(0, { ordago: true }), room, [], 0)).toBe(s.ordagoAnon);
    expect(situation(lance(3, {}), room, [], 0)).toBe(s.waiting('La Faraona'));
  });

  it('al acabar la mano', () => {
    const over = view({ phase: { kind: 'handOver', gameWinner: null } });
    expect(situation(over, room, [], 0)).toBe(s.handOver);
  });
});

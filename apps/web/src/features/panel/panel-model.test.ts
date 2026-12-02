import type { PlayerView } from '@31mus/engine';
import { handPauseMs } from '@31mus/shared';
import { describe, expect, it } from 'vitest';

import { es } from '../../i18n/es';
import type { TimelineItem } from '../../store/table-state';
import { event, roomState, viewMessage } from '../../testing/fixtures';
import { handLine, juegoText, paresText } from './jugadas';
import {
  handItems,
  historyLines,
  lanceRows,
  lastLance,
  nextHandSeconds,
  teamSide,
} from './panel-model';
import { handTally, recountRows } from './recount-model';

// Asientos del fixture: 0 tú (Invitado 0042), 1 El Pollo, 2 El Abuelo, 3 La Faraona.
const room = roomState();

function view(patch: Record<string, unknown> = {}): PlayerView {
  return viewMessage({ view: patch }).view;
}

function timeline(...raw: Record<string, unknown>[]): TimelineItem[] {
  return raw.map((e, i) => ({ id: i, version: i, event: event(e), at: i * 1000 }));
}

const HAND = { type: 'handStarted', handNumber: 2, gameNumber: 1, mano: 1 };
const GRANDE = {
  type: 'lanceStarted',
  lance: 'grande',
  speakers: [1, 2, 3, 0],
  declarations: null,
};

function grande(turn: number, bet: Record<string, unknown> | null = null) {
  return view({
    phase: {
      kind: 'lance',
      lance: 'grande',
      speakers: [1, 2, 3, 0],
      turn,
      bet:
        bet === null
          ? null
          : {
              team: 1,
              total: 2,
              onReject: 1,
              raised: false,
              ordago: false,
              responders: [0, 2],
              firstResponse: null,
              ...bet,
            },
    },
  });
}

/** Tú: pareja de reyes y 28; El Pollo: 33; El Abuelo: pareja de ases; La Faraona: nada. */
const HANDS = [
  ['copas-12', 'oros-12', 'espadas-1', 'bastos-7'],
  ['oros-10', 'copas-11', 'espadas-7', 'bastos-6'],
  ['oros-1', 'copas-1', 'bastos-5', 'espadas-4'],
  ['oros-5', 'copas-4', 'espadas-6', 'bastos-2'],
];

describe('jugadas enseñadas', () => {
  it('describe los pares con las figuras en plural', () => {
    expect(paresText(['copas-12', 'oros-12', 'espadas-1', 'bastos-7'])).toBe('pareja de reyes');
    expect(paresText(['oros-12', 'copas-12', 'espadas-3', 'bastos-1'])).toBe('medias de reyes');
    expect(paresText(['oros-12', 'copas-3', 'espadas-1', 'bastos-2'])).toBe(
      'duples de reyes y ases',
    );
    expect(paresText(['oros-12', 'copas-12', 'espadas-3', 'bastos-3'])).toBe('duples de reyes');
    expect(paresText(['oros-5', 'copas-4', 'espadas-6', 'bastos-2'])).toBe(es.jugada.noPares);
  });

  it('da el juego, «sin juego» o el punto si se jugó al punto', () => {
    expect(juegoText(['oros-10', 'copas-11', 'espadas-7', 'bastos-6'], false)).toBe('33');
    expect(juegoText(['oros-5', 'copas-4', 'espadas-6', 'bastos-2'], false)).toBe(
      es.jugada.noJuego,
    );
    expect(juegoText(['oros-5', 'copas-4', 'espadas-6', 'bastos-2'], true)).toBe('16 al punto');
  });

  it('junta los dos en una línea', () => {
    expect(handLine(['copas-12', 'oros-12', 'espadas-1', 'bastos-7'], false)).toBe(
      'Pareja de reyes · sin juego',
    );
  });
});

describe('lances de esta mano', () => {
  it('ve solo lo ocurrido desde el último reparto', () => {
    const items = timeline(HAND, { type: 'handEnded' }, HAND, GRANDE);
    expect(handItems(items).map((item) => item.id)).toEqual([2, 3]);
    expect(handItems(timeline(GRANDE))).toHaveLength(1);
  });

  it('el cuarto lance es el punto si nadie tiene juego', () => {
    expect(lastLance(view())).toBe('juego');
    expect(
      lastLance(view({ declarations: { pares: null, juego: [false, false, false, false] } })),
    ).toBe('punto');
    expect(lastLance(view({ lances: [{ lance: 'punto', outcome: { kind: 'paso' } }] }))).toBe(
      'punto',
    );
  });

  it('marca el lance en curso y quién habla; el resto, pendientes', () => {
    const rows = lanceRows(grande(0), room, timeline(HAND, GRANDE));
    expect(rows.map((row) => [row.lance, row.state])).toEqual([
      ['grande', 'current'],
      ['chica', 'pending'],
      ['pares', 'pending'],
      ['juego', 'pending'],
    ]);
    expect(rows[0]?.status).toBe(es.lanceStatus.yourTurn);
    expect(lanceRows(grande(1), room, [])[0]?.status).toBe('Habla El Pollo');
  });

  it('dice quién envida o sube, y el órdago', () => {
    const items = timeline(HAND, GRANDE, {
      type: 'betSpoken',
      seat: 3,
      action: { type: 'envido', amount: 2 },
    });
    expect(lanceRows(grande(0, {}), room, items)[0]?.status).toBe('La Faraona envida 2');
    expect(lanceRows(grande(0, { raised: true, total: 5 }), room, items)[0]?.status).toBe(
      'La Faraona sube a 5',
    );
    expect(lanceRows(grande(0, { ordago: true }), room, items)[0]?.status).toBe(
      'La Faraona echa órdago',
    );
    // Tras recargar no se sabe quién apostó: se dice la pareja.
    expect(lanceRows(grande(0, {}), room, [])[0]?.status).toBe('Envite de 2');
    expect(lanceRows(grande(0, { ordago: true }), room, [])[0]?.status).toBe(
      es.lanceStatus.unknownOrdago,
    );
  });

  it('resume los lances cerrados', () => {
    const closed = view({
      phase: { kind: 'handOver', gameWinner: null },
      lances: [
        { lance: 'grande', outcome: { kind: 'querido', amount: 5 } },
        { lance: 'chica', outcome: { kind: 'rechazado', team: 1 } },
        { lance: 'pares', outcome: { kind: 'noJugado' } },
        { lance: 'juego', outcome: { kind: 'querido', amount: 40 } },
      ],
    });
    const items = timeline(HAND, { type: 'ordagoResolved', lance: 'juego', winner: 1 });
    expect(lanceRows(closed, room, items).map((row) => [row.state, row.status])).toEqual([
      ['done', 'Querido a 5'],
      ['done', es.lanceStatus.rechazado],
      ['done', es.lanceStatus.noJugado],
      ['done', es.lanceStatus.ordagoQuerido],
    ]);
  });
});

describe('historial', () => {
  it('cuenta lo que dice cada uno con el lado de su pareja', () => {
    const items = timeline(
      HAND,
      { type: 'cardsDealt', seat: 0, cards: null },
      { type: 'musSpoken', seat: 1, choice: 'mus' },
      { type: 'discardsRevealed', counts: [1, 2, 3, 4] },
      { type: 'discardsReshuffled' },
      { type: 'musSpoken', seat: 1, choice: 'corto' },
      GRANDE,
      { type: 'betSpoken', seat: 2, action: { type: 'envido', amount: 2 } },
      { type: 'betSpoken', seat: 3, action: { type: 'reenvido', amount: 3 } },
      { type: 'betSpoken', seat: 0, action: { type: 'ordago' } },
      { type: 'betSpoken', seat: 1, action: { type: 'noQuiero' } },
    );
    const lines = historyLines(items, room, 0, 1);
    expect(
      lines.map((line) => [line.speaker?.name ?? null, line.speaker?.side ?? null, line.text]),
    ).toEqual([
      ['El Pollo', 'ellos', 'Mus'],
      // Descartes en orden de juego desde la mano (asiento 1).
      [null, null, 'Descartes: 2, 3, 4 y 1 cartas'],
      [null, null, es.history.reshuffled],
      ['El Pollo', 'ellos', 'No hay mus'],
      ['El Abuelo', 'nosotros', 'Envido 2 a la grande'],
      ['La Faraona', 'ellos', 'Sube 3 a la grande'],
      ['Invitado 0042', 'nosotros', 'Órdago a la grande'],
      ['El Pollo', 'ellos', 'No quiero'],
    ]);
  });

  it('cambia de lance al empezar el siguiente', () => {
    const items = timeline(
      HAND,
      { ...GRANDE, lance: 'chica' },
      { type: 'betSpoken', seat: 2, action: { type: 'envido', amount: 2 } },
    );
    expect(historyLines(items, room, 0, 1).at(-1)?.text).toBe('Envido 2 a la chica');
  });
});

describe('recuento', () => {
  const over = view({
    phase: { kind: 'handOver', gameWinner: null },
    scores: [5, 4],
    revealedHands: HANDS,
    lances: [
      { lance: 'grande', outcome: { kind: 'querido', amount: 2 } },
      { lance: 'chica', outcome: { kind: 'rechazado', team: 0 } },
      { lance: 'pares', outcome: { kind: 'sinEnvite', team: 0 } },
      { lance: 'juego', outcome: { kind: 'paso' } },
    ],
  });
  const scored = (team: number, points: number, lance: string, reason: string) => ({
    type: 'pointsScored',
    team,
    points,
    lance,
    reason,
  });
  const items = timeline(
    HAND,
    scored(0, 1, 'chica', 'negada'),
    scored(1, 2, 'grande', 'recuento'),
    scored(0, 2, 'pares', 'recuento'),
    scored(1, 2, 'juego', 'recuento'),
    { type: 'handEnded' },
  );

  it('explica cada lance y los tantos de cada pareja', () => {
    expect(recountRows(over, room, items, 0)).toEqual([
      {
        lance: 'grande',
        detail: 'Envite de 2 querido',
        points: [{ side: 'ellos', points: 2 }],
        state: 'done',
      },
      {
        lance: 'chica',
        detail: es.recount.rechazado,
        points: [{ side: 'nosotros', points: 1 }],
        state: 'done',
      },
      {
        lance: 'pares',
        detail: 'Pareja de reyes y pareja de ases',
        points: [{ side: 'nosotros', points: 2 }],
        state: 'done',
      },
      {
        lance: 'juego',
        detail: '33 de El Pollo',
        points: [{ side: 'ellos', points: 2 }],
        state: 'done',
      },
    ]);
  });

  it('al punto enseña el mejor punto de la pareja que cobra', () => {
    const punto = view({
      phase: { kind: 'handOver', gameWinner: null },
      revealedHands: HANDS,
      lances: [{ lance: 'punto', outcome: { kind: 'paso' } }],
    });
    const rows = recountRows(punto, room, timeline(HAND, scored(0, 1, 'punto', 'recuento')), 0);
    expect(rows[0]?.detail).toBe('28 al punto de Invitado 0042');
  });

  it('tras recargar no inventa tantos ni jugadas', () => {
    const rows = recountRows(over, room, [], 0);
    expect(rows.every((row) => row.points.length === 0)).toBe(true);
    expect(rows[3]?.detail).toBe(es.recount.paso);
  });

  it('da el marcador de antes y después de la mano por lado', () => {
    expect(handTally(over, items, 0)).toEqual({ before: [2, 0], after: [5, 4] });
    expect(handTally(over, items, 1)).toEqual({ before: [0, 2], after: [4, 5] });
    expect(handTally(over, [], 0)).toBeNull();
  });
});

describe('siguiente mano', () => {
  const over = view({ phase: { kind: 'handOver', gameWinner: null } });
  const items = timeline(HAND, { type: 'handEnded' });
  const ended = 1000;

  it('cuenta los segundos de la pausa, que crece con los pasos del recuento (D29)', () => {
    expect(nextHandSeconds(over, items, ended)).toBe(handPauseMs(0) / 1000);
    expect(nextHandSeconds(over, items, ended + 1500)).toBe(2);
    expect(nextHandSeconds(over, items, ended + 60_000)).toBe(0);
    const step = {
      type: 'lanceCounted',
      lance: 'grande',
      team: 0,
      cards: [[], [], [], []],
    } as const;
    const counted = timeline(HAND, step, { ...step, lance: 'chica' }, { type: 'handEnded' });
    // El fin de mano va en el cuarto evento (at = 3000).
    expect(nextHandSeconds(over, counted, 3000)).toBe(handPauseMs(2) / 1000);
  });

  it('no cuenta si no toca o no se sabe', () => {
    expect(nextHandSeconds(view(), items, ended)).toBeNull();
    expect(nextHandSeconds(view({ ...over, matchWinner: 0 }), items, ended)).toBeNull();
    expect(nextHandSeconds(over, timeline(HAND), ended)).toBeNull();
  });

  it('cada pareja tiene su lado según desde dónde se mira', () => {
    expect(teamSide(0, 2)).toBe('nosotros');
    expect(teamSide(0, 1)).toBe('ellos');
  });
});

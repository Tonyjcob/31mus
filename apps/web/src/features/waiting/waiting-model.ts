// Qué se pinta en la sala de espera (Penpot: `Sala de espera — Escritorio (1440)` y `— Móvil (390)`):
// quién va en cada asiento, dónde se puede sentar uno y cuántos faltan. Solo presentación: el
// servidor decide si el asiento vale (`SEAT_TAKEN`, `SEAT_NOT_ALLOWED`) y cuándo empieza.
import { SEATS, partnerOf, teamOf, type Seat } from '@31mus/engine';
import { HUMANS_REQUIRED, type PublicRoomState, type YouMessage } from '@31mus/shared';

import type { Side } from '../../ui/side';
import { POSITIONS, seatAt, sideOf, type Position } from '../table/seating';

/** Modos que pasan por la sala de espera (los demás empiezan sin esperar). */
export type WaitingMode = 'duo_vs_bots' | '2v2';

export type WaitingSeat =
  | { readonly kind: 'player'; readonly seat: Seat; readonly side: Side; readonly name: string }
  /** «Tú y un amigo»: la pareja rival la juegan bots en cuanto empiece. */
  | { readonly kind: 'bot'; readonly seat: Seat; readonly side: Side }
  | {
      readonly kind: 'free';
      readonly seat: Seat;
      readonly side: Side;
      /** Dónde está en la mesa: distingue los huecos libres que no tienen compañero. */
      readonly position: Position;
      /** Apodo del compañero de ese asiento, si ya está sentado. */
      readonly partner: string | null;
      /** Si quien mira puede sentarse ahí. */
      readonly canSit: boolean;
    };

export interface WaitingModel {
  readonly mode: WaitingMode;
  readonly isPrivate: boolean;
  /** Código de la sala privada (solo lo recibe quien ha entrado), o `null`. */
  readonly code: string | null;
  readonly spectator: boolean;
  readonly seats: Readonly<Record<Position, WaitingSeat>>;
  /** Humanos que faltan para que empiece. */
  readonly missing: number;
}

const isHuman = (room: PublicRoomState, seat: Seat) => room.seats[seat].kind === 'human';

export function waitingModel(room: PublicRoomState, you: YouMessage | null): WaitingModel {
  const mode: WaitingMode = room.mode === 'duo_vs_bots' ? 'duo_vs_bots' : '2v2';
  const yourSeat = you?.seat ?? null;
  const player = you?.role === 'player';
  const anchor = yourSeat ?? 0;
  const humans = SEATS.filter((seat) => isHuman(room, seat));
  // En «Tú y un amigo» los dos humanos van en la misma pareja (lo comprueba el servidor).
  const humanTeam = mode === 'duo_vs_bots' && humans[0] !== undefined ? teamOf(humans[0]) : null;
  const others = humans.filter((seat) => seat !== yourSeat);

  const allowed = (seat: Seat) =>
    mode !== 'duo_vs_bots' || others.every((other) => teamOf(other) === teamOf(seat));

  const seatModel = (seat: Seat, position: Position): WaitingSeat => {
    const side = sideOf(seat, anchor);
    const occupant = room.seats[seat];
    if (occupant.kind === 'human') return { kind: 'player', seat, side, name: occupant.nickname };
    if (humanTeam !== null && teamOf(seat) !== humanTeam) return { kind: 'bot', seat, side };
    const partner = room.seats[partnerOf(seat)];
    return {
      kind: 'free',
      seat,
      side,
      position,
      partner: partner.kind === 'human' ? partner.nickname : null,
      canSit: player && allowed(seat),
    };
  };

  return {
    mode,
    isPrivate: room.visibility === 'private',
    code: you?.code ?? null,
    spectator: you?.role === 'spectator',
    seats: Object.fromEntries(
      POSITIONS.map((position) => [position, seatModel(seatAt(anchor, position), position)]),
    ) as Record<Position, WaitingSeat>,
    missing: Math.max(0, HUMANS_REQUIRED[room.mode] - humans.length),
  };
}

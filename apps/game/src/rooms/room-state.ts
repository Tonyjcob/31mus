// Estado sincronizado de la sala (ADR-0004 §1): SOLO datos públicos de la mesa. Nada que salga de
// `MatchState` entra aquí; la partida viaja en mensajes por cliente (`table/outbound.ts`).
import type { PublicSpectator } from '@31mus/shared';
import { ArraySchema, schema, t, type SchemaType } from '@colyseus/schema';

import type { SeatOccupant } from '../table/lobby.js';
import type { Table } from '../table/table.js';

export const SeatState = schema(
  {
    /** `empty` | `human` | `bot`. */
    kind: t.string(),
    nickname: t.string(),
    /** Personaje si es un bot; vacío si no. */
    personaId: t.string(),
    /** Humano conectado. Si no, juega por él un bot neutro (D7). */
    connected: t.boolean(),
  },
  'SeatState',
);
export type SeatState = SchemaType<typeof SeatState>;

export const SpectatorState = schema(
  {
    nickname: t.string(),
    /** `user` | `guest`. */
    kind: t.string(),
  },
  'SpectatorState',
);
export type SpectatorState = SchemaType<typeof SpectatorState>;

export const MusRoomState = schema(
  {
    mode: t.string(),
    visibility: t.string(),
    /** `lobby` | `playing` | `paused` | `finished`. */
    status: t.string(),
    seats: t.array(SeatState),
    spectators: t.uint8(),
    /** Quiénes miran (apodo e invitado o no), por orden de llegada. */
    watchers: t.array(SpectatorState),
    /** En pausa (D20): hora del servidor a la que se cierra la mesa; 0 si no está en pausa. */
    closesAt: t.number(),
  },
  'MusRoomState',
);
export type MusRoomState = SchemaType<typeof MusRoomState>;

/** Campos públicos de un asiento: apodo o nombre del personaje, nunca nada de la partida. */
export function seatFields(occupant: SeatOccupant) {
  return {
    kind: occupant.kind,
    nickname:
      occupant.kind === 'human'
        ? occupant.nickname
        : occupant.kind === 'bot'
          ? occupant.persona.name
          : '',
    personaId: occupant.kind === 'bot' ? occupant.persona.id : '',
    connected: occupant.kind === 'human' ? occupant.connected : occupant.kind === 'bot',
  };
}

/** Refleja en el estado público los asientos, el estado, la pausa y quiénes miran. */
export function writePublicState(
  state: MusRoomState,
  table: Table,
  watchers: readonly PublicSpectator[],
): void {
  state.status = table.status;
  state.closesAt = table.closesAt ?? 0;
  state.spectators = watchers.length;
  table.lobby.occupants.forEach((occupant, seat) => {
    Object.assign(state.seats[seat] ?? {}, seatFields(occupant));
  });
  const same =
    state.watchers.length === watchers.length &&
    watchers.every((w, i) => {
      const current = state.watchers[i];
      return current?.nickname === w.nickname && current.kind === w.kind;
    });
  if (!same) state.watchers = new ArraySchema(...watchers.map((w) => new SpectatorState(w)));
}

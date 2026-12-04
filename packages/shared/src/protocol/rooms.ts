// Listado público de salas (`GET /rooms` del servidor de juego): lo que ven Partidas en curso y
// «Salas que buscan gente». Las salas privadas salen en el listado (CLAUDE.md §7), pero nunca su
// código: para entrar, como jugador o espectador, hay que escribirlo.
import { z } from 'zod';

import { ROOM_MODES, ROOM_STATUSES, ROOM_VISIBILITIES } from './messages.js';
import { SEAT_KINDS } from './server-messages.js';

export const ROOMS_PATH = '/rooms';

const count = z.number().int().min(0);
const perTeam = z.tuple([count, count]).readonly();

/** Un asiento visto desde el listado: quién lo ocupa, sin más detalle. */
export const listedSeatSchema = z.object({
  kind: z.enum(SEAT_KINDS),
  /** Apodo del humano o nombre del personaje; vacío si está libre. */
  nickname: z.string(),
});
export type ListedSeat = z.output<typeof listedSeatSchema>;

/** Marcador de una partida empezada, por pareja (0 = asientos 0 y 2; 1 = asientos 1 y 3). */
export const roomScoreSchema = z.object({
  /** Tantos del juego en curso. */
  points: perTeam,
  /** Juegos ganados. */
  games: perTeam,
});
export type RoomScore = z.output<typeof roomScoreSchema>;

export const roomSummarySchema = z.object({
  roomId: z.string().min(1),
  mode: z.enum(ROOM_MODES),
  visibility: z.enum(ROOM_VISIBILITIES),
  status: z.enum(ROOM_STATUSES),
  seats: z
    .tuple([listedSeatSchema, listedSeatSchema, listedSeatSchema, listedSeatSchema])
    .readonly(),
  spectators: count,
  /** `null` mientras la sala espera en el lobby. */
  score: roomScoreSchema.nullable(),
});
export type RoomSummary = z.output<typeof roomSummarySchema>;

export const roomsResponseSchema = z.object({ rooms: z.array(roomSummarySchema) });
export type RoomsResponse = z.output<typeof roomsResponseSchema>;

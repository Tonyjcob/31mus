// Listado público de salas (`GET /rooms` del servidor de juego): lo que ven Partidas en curso y
// «Salas que buscan gente». Las salas privadas salen en el listado (CLAUDE.md §7), pero nunca su
// código: para entrar, como jugador o espectador, hay que escribirlo.
import { z } from 'zod';

import { ROOM_MODES, ROOM_STATUSES, ROOM_VISIBILITIES, type RoomMode } from './messages.js';
import { SEAT_KINDS } from './server-messages.js';
import { privateCodeSchema } from './text.js';

export const ROOMS_PATH = '/rooms';

/** Humanos que tienen que sentarse para que empiece la partida (CLAUDE.md §7). */
export const HUMANS_REQUIRED: Readonly<Record<RoomMode, number>> = {
  solo: 1,
  duo_vs_bots: 2,
  '2v2': 4,
  ranked: 4,
};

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

// --- Buscar una sala privada por su código (`POST /rooms/code`) ---

/** Con un código válido se entra: como jugador si la sala espera gente, a mirar si ya se juega. */
export const ROOM_BY_CODE_PATH = '/rooms/code';

export const roomByCodeRequestSchema = z.object({ code: privateCodeSchema });
export type RoomByCodeRequest = z.input<typeof roomByCodeRequestSchema>;

export const roomByCodeResponseSchema = z.object({
  roomId: z.string().min(1),
  status: z.enum(ROOM_STATUSES),
});
export type RoomByCodeResponse = z.output<typeof roomByCodeResponseSchema>;

/** Respuesta de error de `POST /rooms/code` (400, 404 o 429). */
export const roomByCodeErrorSchema = z.object({
  code: z.enum(['INVALID_MESSAGE', 'WRONG_CODE', 'TOO_MANY_ATTEMPTS']),
});
export type RoomByCodeError = z.output<typeof roomByCodeErrorSchema>;

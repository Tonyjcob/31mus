// Códigos de las salas privadas abiertas en este proceso, para «Unirse con código» sin saber la
// sala (`POST /rooms/code`). Buscar un código es comprobarlo: los fallos de cada IP cuentan con el
// mismo límite que al unirse a una sala (D21). En memoria, como el resto de H3 (pasa a Redis con
// varios procesos, H7/H10).
import { PRIVATE_CODE_MAX_FAILS, roomByCodeRequestSchema, type RoomStatus } from '@31mus/shared';

import { RateLimiter } from '../infra/rate-limiter.js';
import type { Scheduler } from '../infra/scheduler.js';

export interface CodedRoom {
  readonly roomId: string;
  status(): RoomStatus;
}

export type CodeLookup =
  | { readonly ok: true; readonly roomId: string; readonly status: RoomStatus }
  | { readonly ok: false; readonly code: 'INVALID_MESSAGE' | 'WRONG_CODE' | 'TOO_MANY_ATTEMPTS' };

export class CodeDirectory {
  private readonly rooms = new Map<string, CodedRoom>();
  private readonly failures: RateLimiter;

  constructor(scheduler: Pick<Scheduler, 'now'>) {
    this.failures = new RateLimiter(PRIVATE_CODE_MAX_FAILS, scheduler);
  }

  has(code: string): boolean {
    return this.rooms.has(code);
  }

  register(code: string, room: CodedRoom): void {
    this.rooms.set(code, room);
  }

  unregister(code: string): void {
    this.rooms.delete(code);
  }

  /** Sala de un código. Pasado el límite de fallos de `ip`, se rechaza sin buscar. */
  find(ip: string, body: unknown): CodeLookup {
    const request = roomByCodeRequestSchema.safeParse(body);
    if (!request.success) return { ok: false, code: 'INVALID_MESSAGE' };
    if (this.failures.isLimited(ip)) return { ok: false, code: 'TOO_MANY_ATTEMPTS' };
    const room = this.rooms.get(request.data.code);
    const status = room?.status();
    if (room === undefined || status === undefined || status === 'finished') {
      this.failures.record(ip);
      return { ok: false, code: 'WRONG_CODE' };
    }
    return { ok: true, roomId: room.roomId, status };
  }
}

/**
 * IP del cliente de una petición HTTP, con las mismas cabeceras que usa Colyseus para la del
 * WebSocket (`x-real-ip`, `x-forwarded-for`, `x-client-ip`). Sin ellas, todas comparten clave.
 * En producción el proxy (Caddy, H10) debe fijar estas cabeceras y no dejar pasar las del cliente.
 */
export function requestIp(headers: Headers): string {
  for (const name of ['x-real-ip', 'x-forwarded-for', 'x-client-ip']) {
    const first = headers.get(name)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'desconocida';
}

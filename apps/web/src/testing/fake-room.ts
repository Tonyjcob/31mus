// Sala y emparejamiento falsos para probar `net/` sin sockets (ADR-0006 §11).
import type { MatchmakerPort, RoomPort } from '../net/room-port';

type Listener<A extends unknown[]> = (...args: A) => void;

export class FakeRoom implements RoomPort {
  readonly sent: { type: string; payload: unknown }[] = [];
  left = false;
  private readonly messageListeners: Listener<[string, unknown]>[] = [];
  private readonly stateListeners: Listener<[unknown]>[] = [];
  private readonly dropListeners: Listener<[]>[] = [];
  private readonly reconnectListeners: Listener<[]>[] = [];
  private readonly leaveListeners: Listener<[number]>[] = [];

  constructor(
    readonly roomId = 'sala-1',
    readonly reconnectionToken = 'sala-1:token',
  ) {}

  send(type: string, payload: unknown): void {
    this.sent.push({ type, payload });
  }
  onMessage(listener: Listener<[string, unknown]>): void {
    this.messageListeners.push(listener);
  }
  onState(listener: Listener<[unknown]>): void {
    this.stateListeners.push(listener);
  }
  onDrop(listener: Listener<[]>): void {
    this.dropListeners.push(listener);
  }
  onReconnect(listener: Listener<[]>): void {
    this.reconnectListeners.push(listener);
  }
  onLeave(listener: Listener<[number]>): void {
    this.leaveListeners.push(listener);
  }
  leave(): Promise<void> {
    this.left = true;
    this.serverLeave(1000);
    return Promise.resolve();
  }

  // --- Lo que haría el servidor ---
  message(type: string, payload: unknown): void {
    for (const listener of this.messageListeners) listener(type, payload);
  }
  state(state: unknown): void {
    for (const listener of this.stateListeners) listener(state);
  }
  drop(): void {
    for (const listener of this.dropListeners) listener();
  }
  reconnect(): void {
    for (const listener of this.reconnectListeners) listener();
  }
  serverLeave(code: number): void {
    for (const listener of this.leaveListeners) listener(code);
  }
}

export interface FakeMatchmaker extends MatchmakerPort {
  readonly calls: { kind: 'create' | 'joinById' | 'reconnect'; arg: unknown }[];
}

/** `reconnect` falla si `validToken` no coincide; `joinById` falla con `joinError` si se da. */
export function fakeMatchmaker(
  room: FakeRoom,
  options: { validToken?: string; joinError?: string } = {},
): FakeMatchmaker {
  const calls: FakeMatchmaker['calls'] = [];
  return {
    calls,
    create(opts) {
      calls.push({ kind: 'create', arg: opts });
      return Promise.resolve(room);
    },
    joinById(roomId, opts) {
      calls.push({ kind: 'joinById', arg: { roomId, ...opts } });
      return options.joinError === undefined
        ? Promise.resolve(room)
        : Promise.reject(new Error(options.joinError));
    },
    reconnect(token) {
      calls.push({ kind: 'reconnect', arg: token });
      return token === options.validToken
        ? Promise.resolve(room)
        : Promise.reject(new Error('token caducado'));
    },
  };
}

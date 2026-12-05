// Entrar en una sala desde Inicio, Jugar → Casual o Partidas: crearla, sentarse, mirar o usar un
// código. Al entrar se va a la mesa (`/mesa/:roomId`), que en el lobby es la sala de espera. Si la
// sala es privada, entrar pide su código: se lleva el foco al campo del código.
import type { RoomSummary } from '@31mus/shared';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { tablePath } from '../../app/paths';
import { useGameSession } from '../../app/session-context';
import { es } from '../../i18n/es';
import { roomErrorCode, type NewRoom } from '../../net/game-client';

export type EntryStatus =
  | { readonly kind: 'idle' }
  | { readonly kind: 'creating' }
  | { readonly kind: 'joining' }
  | { readonly kind: 'failed'; readonly message: string; readonly where: 'create' | 'join' };

const IDLE: EntryStatus = { kind: 'idle' };

function joinMessage(error: unknown): string {
  const code = roomErrorCode(error);
  const messages: Partial<Record<string, string>> = es.join.errors;
  return (code === null ? undefined : messages[code]) ?? es.join.errors.failed;
}

export function useRoomEntry() {
  const session = useGameSession();
  const navigate = useNavigate();
  const [status, setStatus] = useState<EntryStatus>(IDLE);
  /** Campo del código: recibe el foco cuando una sala privada lo pide. */
  const codeRef = useRef<HTMLInputElement>(null);
  const [needsCode, setNeedsCode] = useState(false);

  const enter = async (where: 'create' | 'join', open: () => Promise<string>) => {
    setStatus({ kind: where === 'create' ? 'creating' : 'joining' });
    try {
      await navigate(tablePath(await open()));
    } catch (error) {
      const message = where === 'create' ? es.create.failed : joinMessage(error);
      setStatus({ kind: 'failed', message, where });
    }
  };

  /** Sentarse o mirar una sala del listado; si es privada, primero el código. */
  const enterListed = (room: RoomSummary, role: 'player' | 'spectator') => {
    if (room.visibility === 'private') {
      setNeedsCode(true);
      codeRef.current?.focus();
      return;
    }
    void enter('join', () => session.joinRoom(room.roomId, { role, code: null }));
  };

  return {
    status,
    codeRef,
    needsCode,
    busy: status.kind === 'creating' || status.kind === 'joining',
    create: (room: NewRoom) => void enter('create', () => session.createRoom(room)),
    sit: (room: RoomSummary) => {
      enterListed(room, 'player');
    },
    watch: (room: RoomSummary) => {
      enterListed(room, 'spectator');
    },
    byCode: (code: string) =>
      void enter('join', async () => {
        const found = await session.joinByCode(code);
        if (!found.ok || found.roomId === undefined)
          throw new Error(found.ok ? 'sin sala' : found.code);
        return found.roomId;
      }),
  };
}

export type RoomEntry = ReturnType<typeof useRoomEntry>;

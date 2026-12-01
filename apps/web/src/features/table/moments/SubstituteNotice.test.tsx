import type { PublicRoomState } from '@31mus/shared';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { es } from '../../../i18n/es';
import { roomState } from '../../../testing/fixtures';
import { SUBSTITUTE_NOTICE_MS, SubstituteNotice } from './SubstituteNotice';

/** Mesa con Marta (asiento 2) como segunda humana; `spectators` sirve para forzar un parche. */
function room(martaConnected: boolean, spectators = 0): PublicRoomState {
  const base = roomState();
  return {
    ...base,
    spectators,
    seats: [
      base.seats[0],
      base.seats[1],
      { kind: 'human', nickname: 'Marta', personaId: '', connected: martaConnected },
      base.seats[3],
    ],
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('aviso de bot sustituto', () => {
  it('sale cuando alguien se desconecta y se va a los pocos segundos aunque llegue otro estado', () => {
    const { rerender } = render(<SubstituteNotice room={room(true)} yourSeat={0} />);
    expect(screen.queryByRole('status')).toBeNull();

    rerender(<SubstituteNotice room={room(false)} yourSeat={0} />);
    expect(screen.getByRole('status').textContent).toContain(es.table.substitute.title('Marta'));

    // Otro parche del estado (un espectador entra) antes de que acabe el plazo.
    act(() => {
      vi.advanceTimersByTime(SUBSTITUTE_NOTICE_MS / 2);
    });
    rerender(<SubstituteNotice room={room(false, 1)} yourSeat={0} />);
    expect(screen.getByRole('status')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(SUBSTITUTE_NOTICE_MS);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });
});

// Listado de salas (`GET /rooms`) con TanStack Query: se refresca solo mientras la pantalla está
// abierta (ADR-0006 §4).
import { ROOMS_REFRESH_MS } from '@31mus/shared';
import { useQuery } from '@tanstack/react-query';

import { useGameSession } from '../../app/session-context';

export const ROOMS_QUERY_KEY = ['rooms'] as const;

export function useRooms() {
  const session = useGameSession();
  return useQuery({
    queryKey: ROOMS_QUERY_KEY,
    queryFn: () => session.loadRooms(),
    staleTime: 0,
    refetchInterval: ROOMS_REFRESH_MS,
  });
}

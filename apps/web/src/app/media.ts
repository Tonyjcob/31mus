// Puntos de corte de ADR-0006 §6: menos de 1024 px, móvil; 1024–1279, escritorio con la
// navegación en iconos; desde 1280, escritorio completo. Los mismos valores están en los CSS.
import { useMemo, useSyncExternalStore } from 'react';

export const DESKTOP_QUERY = '(min-width: 1024px)';
export const WIDE_QUERY = '(min-width: 1280px)';

function subscribe(query: string) {
  return (onChange: () => void) => {
    if (typeof window.matchMedia !== 'function') return () => undefined;
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => {
      list.removeEventListener('change', onChange);
    };
  };
}

function matches(query: string): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}

/** Si la consulta se cumple ahora; sin `matchMedia` (jsdom) cuenta como móvil. */
export function useMediaQuery(query: string): boolean {
  const onChange = useMemo(() => subscribe(query), [query]);
  return useSyncExternalStore(onChange, () => matches(query));
}

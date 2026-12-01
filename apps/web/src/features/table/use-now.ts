import { useEffect, useState } from 'react';

const TICK_MS = 250;

/** `Date.now()` que se refresca mientras `active`, para la cuenta atrás del turno. */
export function useNow(active: boolean, now: () => number = Date.now): number {
  const [value, setValue] = useState(now);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => {
      setValue(now());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [active, now]);
  return active ? value : now();
}

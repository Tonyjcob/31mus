// Si un elemento con el foco desaparece (la tarjeta del paso al acabar el recuento, «Ver todo» al
// pulsarlo), el foco no se pierde en `body`: pasa a un elemento que sigue en pantalla (WCAG 2.4.3).
import { useLayoutEffect, useRef, type RefObject } from 'react';

export function useFocusFallback<T extends HTMLElement>(
  fallback: RefObject<HTMLElement | null>,
): RefObject<T | null> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    // El destino sigue en pantalla mientras este elemento exista: se toma al montar.
    const target = fallback.current;
    return () => {
      // Al desmontar, el nodo aún está en el documento: se mira si tenía el foco dentro.
      if (node?.contains(document.activeElement) !== true) return;
      queueMicrotask(() => {
        target?.focus();
      });
    };
  }, [fallback]);
  return ref;
}

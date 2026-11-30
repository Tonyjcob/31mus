// Reloj del turno (ADR-0006 §1). `deadline` es tiempo del servidor: con `serverNow` se calcula el
// desfase del reloj del cliente y la cuenta atrás se pinta con `Date.now() + offset`. El turno lo
// controla siempre el servidor (CLAUDE.md §7); esto solo es lo que se enseña.

/** Lo que va adelantado el servidor respecto a este navegador, en ms (negativo si va atrasado). */
export function clockOffset(serverNow: number, receivedAt: number): number {
  return serverNow - receivedAt;
}

/** Milisegundos que le quedan al turno, nunca negativos; `null` si no hay turno en marcha. */
export function remainingMs(deadline: number | null, offset: number, now: number): number | null {
  if (deadline === null) return null;
  return Math.max(0, deadline - (now + offset));
}

/** Segundos enteros que se enseñan en el reloj (redondeando hacia arriba: «1» hasta el final). */
export function remainingSeconds(
  deadline: number | null,
  offset: number,
  now: number,
): number | null {
  const ms = remainingMs(deadline, offset, now);
  return ms === null ? null : Math.ceil(ms / 1_000);
}

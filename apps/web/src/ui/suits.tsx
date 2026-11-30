// Pintas de la baraja propia de 31mus (D24): copiadas de los componentes `Carta` de Penpot y
// simplificadas. Los colores salen de los tokens `suit.*` y `card.*`. Decorativas: el nombre de
// la carta lo da quien las usa.
import type { Suit } from '@31mus/engine';

const INK = 'var(--card-ink)';
const SHINE = 'var(--card-face)';

function Oros() {
  return (
    <>
      <circle cx="22" cy="22" r="17.42" fill="var(--suit-oros)" />
      <circle cx="22" cy="22" r="16.5" stroke={INK} strokeOpacity="0.5" strokeWidth="2.5" />
      <circle cx="22" cy="22" r="10.54" stroke={INK} strokeOpacity="0.5" strokeWidth="1.6" />
      <path
        d="M22 12.38V9.63M22 34.38v-2.75M12.38 22H9.63M34.38 22h-2.75M15.22 15.22l-1.93-1.93M30.71 30.71l-1.93-1.93M28.78 15.22l1.93-1.93M13.29 30.71l1.93-1.93"
        stroke={INK}
        strokeOpacity="0.5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="22" cy="22" r="4.13" fill={INK} fillOpacity="0.45" />
    </>
  );
}

function Copas() {
  const fill = 'var(--suit-copas)';
  return (
    <>
      <path d="M10.08 6.88h23.84c0 8.7-4.59 14.2-11.92 14.2S10.08 15.58 10.08 6.88Z" fill={fill} />
      <rect x="8.71" y="3.67" width="26.58" height="3.21" rx="1.6" fill={fill} />
      <rect x="8.71" y="3.67" width="26.58" height="3.21" rx="1.6" fill={INK} fillOpacity="0.45" />
      <path d="M19.71 21.08h4.58l-.73 5.5h-3.12Z" fill={fill} />
      <ellipse cx="22" cy="27.5" rx="4.58" ry="2.11" fill={fill} />
      <path d="M14.67 37.58c1.37-5.04 4.12-7.79 7.33-7.79s5.96 2.75 7.33 7.79Z" fill={fill} />
      <rect x="12.83" y="37.13" width="18.33" height="3.21" rx="1.6" fill={fill} />
      <rect
        x="12.83"
        y="37.13"
        width="18.33"
        height="3.21"
        rx="1.6"
        fill={INK}
        fillOpacity="0.45"
      />
      <path
        d="M14.67 10.08c0 3.67 1.37 6.42 4.12 7.8"
        stroke={SHINE}
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  );
}

function Espadas() {
  const fill = 'var(--suit-espadas)';
  return (
    <>
      <path d="M20.53 2.75h2.94l1.1 25.67h-5.14Z" fill={fill} />
      <path
        d="M22 5.5v21.08"
        stroke={SHINE}
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <rect x="11.46" y="27.96" width="21.08" height="3.67" rx="1.83" fill={fill} />
      <circle cx="11" cy="29.79" r="2.57" fill={fill} />
      <circle cx="33" cy="29.79" r="2.57" fill={fill} />
      <rect x="20.17" y="31.63" width="3.67" height="6.42" rx="1" fill={fill} />
      <circle cx="22" cy="40.33" r="2.57" fill={fill} />
      <rect
        x="11.46"
        y="27.96"
        width="21.08"
        height="3.67"
        rx="1.83"
        fill={INK}
        fillOpacity="0.45"
      />
      <circle cx="22" cy="40.33" r="2.57" fill={INK} fillOpacity="0.45" />
    </>
  );
}

function Bastos() {
  return (
    <>
      <path
        d="M17.6 4.13c3.85-2.39 9.72-1.47 10.82 2.38.27 1.01.18 2.02 0 3.02L25.3 39.42c-.18 1.92-3.3 1.92-3.58 0L16.13 9.72c-.36-2.2.1-4.31 1.47-5.6Z"
        fill="var(--suit-bastos)"
      />
      <path
        d="m27.13 12.38 3.3-1.47M17.42 15.13l-3.12-1.29M26.22 22l2.93-.92M18.88 25.21l-2.75-1.1"
        stroke={INK}
        strokeOpacity="0.5"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="21.08" cy="10.08" r="1.74" fill={INK} fillOpacity="0.45" />
      <circle cx="24.38" cy="17.88" r="1.56" fill={INK} fillOpacity="0.45" />
      <circle cx="21.82" cy="27.5" r="1.47" fill={INK} fillOpacity="0.45" />
    </>
  );
}

const ART: Record<Suit, () => React.JSX.Element> = {
  oros: Oros,
  copas: Copas,
  espadas: Espadas,
  bastos: Bastos,
};

export function SuitIcon({ suit, size }: { readonly suit: Suit; readonly size: number }) {
  const Art = ART[suit];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <Art />
    </svg>
  );
}

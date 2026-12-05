// Iconos `icon/*` de Penpot (24×24, trazo de 2 px redondeado). Los trazos se copiaron con las
// coordenadas de la página de Componentes; `translate` los lleva al origen. Toman el color del
// texto (`currentColor`) y son decorativos: el nombre accesible lo pone el botón que los lleva.

export const ICON_NAMES = [
  'jugar',
  'partidas',
  'clasificacion',
  'aprender',
  'perfil',
  'ajustes',
  'sonido',
  'abandonar',
  'bot',
  'menu',
  'azar',
  'reaccion',
  'candado',
] as const;
export type IconName = (typeof ICON_NAMES)[number];

const PATHS: Record<
  IconName,
  { readonly origin: readonly [number, number]; readonly d: string[] }
> = {
  jugar: {
    origin: [712, 428],
    d: [
      'M720 431h9c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2h-9c-1.1 0-2-.9-2-2v-12c0-1.1.9-2 2-2',
      'M718 435.5l-1.4.5c-.51.18-.92.56-1.15 1.05-.22.49-.24 1.05-.05 1.55l3.4 9.6c.18.51.56.92 1.05 1.15.49.22 1.05.24 1.55.05l3.6-1.3',
    ],
  },
  partidas: {
    origin: [752, 428],
    d: ['M754 440s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7', 'M767 440a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
  },
  clasificacion: {
    origin: [792, 428],
    d: [
      'M798 437h-1.5a2.5 2.5 0 0 1 0-5h1.5M810 437h1.5a2.5 2.5 0 0 0 0-5H810M796 450h16M802 442.66V445c0 .55-.47.98-.97 1.21-1.18.54-2.03 2.03-2.03 3.79M806 442.66V445c0 .55.47.98.97 1.21 1.18.54 2.03 2.03 2.03 3.79M810 430h-12v7a6 6 0 0 0 12 0v-7',
    ],
  },
  aprender: {
    origin: [832, 428],
    d: [
      'M834 431h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3h-7v-15M854 431h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7v-15',
    ],
  },
  perfil: {
    origin: [872, 428],
    d: ['M891 449v-2a4 4 0 0 0-4-4h-6a4 4 0 0 0-4 4v2', 'M888 435a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  },
  ajustes: {
    origin: [712, 468],
    d: [
      'M733 472h-7M722 472h-7M733 480h-9M720 480h-5M733 488h-5M724 488h-9M726 470v4M720 478v4M728 486v4',
    ],
  },
  sonido: {
    origin: [752, 468],
    d: [
      'M763 473l-5 4h-4v6h4l5 4v-14',
      'M767.54 476.46a5 5 0 0 1 0 7.07M771.07 472.93a10 10 0 0 1 0 14.14',
    ],
  },
  abandonar: {
    origin: [792, 468],
    d: ['M796 483s1-1 4-1 5 2 8 2 4-1 4-1v-12s-1 1-4 1-5-2-8-2-4 1-4 1v12M796 490v-7'],
  },
  bot: {
    origin: [832, 468],
    d: [
      'M844 476v-4M841 481h.01M847 481h.01M841 485h6',
      'M839 476h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-10a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3',
    ],
  },
  menu: { origin: [872, 468], d: ['M876 474h16M876 480h16M876 486h16'] },
  candado: {
    origin: [1000, 468],
    d: [
      'M1006 479h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2',
      'M1008 479v-4a4 4 0 0 1 8 0v4',
    ],
  },
  azar: {
    origin: [912, 468],
    d: ['M917 471h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2'],
  },
  reaccion: {
    origin: [952, 468],
    d: ['M974 480a10 10 0 1 1-20 0 10 10 0 0 1 20 0', 'M960 482s1.5 2 4 2 4-2 4-2'],
  },
};

/** Puntos rellenos: los del dado y los ojos de la reacción. */
const DOTS: Partial<Record<IconName, readonly (readonly [number, number, number])[]>> = {
  azar: [
    [8, 8, 1.5],
    [16, 8, 1.5],
    [12, 12, 1.5],
    [8, 16, 1.5],
    [16, 16, 1.5],
  ],
  reaccion: [
    [9, 9.5, 1],
    [15, 9.5, 1],
  ],
};

export function Icon({ name, size = 24 }: { readonly name: IconName; readonly size?: number }) {
  const { origin, d } = PATHS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g
        transform={`translate(${String(-origin[0])} ${String(-origin[1])})`}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {d.map((path) => (
          <path key={path} d={path} />
        ))}
      </g>
      {DOTS[name]?.map(([cx, cy, r]) => (
        <circle key={`${String(cx)}-${String(cy)}`} cx={cx} cy={cy} r={r} fill="currentColor" />
      ))}
    </svg>
  );
}

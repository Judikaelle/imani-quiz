/**
 * Les icônes système, dessinées plutôt qu'écrites en emoji.
 *
 * Un emoji n'est pas recolorable, change de dessin d'une plateforme à l'autre,
 * et rend mal à petite taille. Ces tracés-là suivent la même grammaire que le
 * reste : trait épais, extrémités rondes, formes pleines — la ligne fine par
 * défaut jurerait avec des boutons à rebord de trois pixels.
 */
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function IconHome({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6.5 10.5V19a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-8.5" />
      <path d="M10 20v-4.5h4V20" />
    </svg>
  );
}

export function IconBack({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M14.5 5 8 12l6.5 7" />
    </svg>
  );
}

/** Trois états : muet, doux, fort — les ondes disent le niveau sans qu'on lise un chiffre. */
export function IconVolume({ level, size = 18 }: { level: number; size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M5 9.5h3L12 6v12l-4-3.5H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" fill="currentColor" stroke="none" />
      {level <= 0 ? (
        <path d="m16 9.5 4 5M20 9.5l-4 5" />
      ) : (
        <>
          <path d="M15.5 9.8a3.2 3.2 0 0 1 0 4.4" />
          {level > 0.5 && <path d="M18.2 7.6a6.6 6.6 0 0 1 0 8.8" />}
        </>
      )}
    </svg>
  );
}

export function IconExpand({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

export function IconCompress({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  );
}

/** Une roue crantée : huit dents, et le moyeu évidé. */
export function IconGear({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base} strokeWidth={2.1}>
      <path d="M10.33 4.79 L10.42 2.53 L13.58 2.53 L13.67 4.79 L15.92 5.72 L17.58 4.19 L19.81 6.42 L18.28 8.08 L19.21 10.33 L21.47 10.42 L21.47 13.58 L19.21 13.67 L18.28 15.92 L19.81 17.58 L17.58 19.81 L15.92 18.28 L13.67 19.21 L13.58 21.47 L10.42 21.47 L10.33 19.21 L8.08 18.28 L6.42 19.81 L4.19 17.58 L5.72 15.92 L4.79 13.67 L2.53 13.58 L2.53 10.42 L4.79 10.33 L5.72 8.08 L4.19 6.42 L6.42 4.19 L8.08 5.72Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** Une croix, pour refermer une fenêtre. */
export function IconClose({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

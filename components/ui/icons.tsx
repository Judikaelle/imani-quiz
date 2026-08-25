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

export function IconPause({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M9.5 5.5v13M14.5 5.5v13" />
    </svg>
  );
}

export function IconPlay({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M7.5 5.5 18.5 12l-11 6.5V5.5Z" fill="currentColor" />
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

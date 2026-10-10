// Shared shape for React's <ViewTransition enter={...} exit={...}> props,
// used identically across every page.tsx — see the "directional motion"
// pattern in node_modules/next/dist/docs/01-app/02-guides/view-transitions.md.
// Plain objects, no "use client": ViewTransition itself works directly in
// Server Component pages, same as in Next's own examples.

export const NAV_FORWARD = "nav-forward";
export const NAV_BACK = "nav-back";

/** La classe du fondu enchaîné (app/globals.css). */
export const NAV_FONDU = "nav-fondu";

/**
 * À étaler sur le <ViewTransition> d'une page. Toute navigation — en avant, en
 * arrière, ou sans type (un clic simple, le retour du navigateur) — fond d'un
 * écran dans l'autre : c'est le choix de Pierre du 10 octobre 2026. Les types
 * restent portés par les liens : ils pourront redonner un sens au mouvement.
 */
export const navTransition = {
  enter: { [NAV_FORWARD]: NAV_FONDU, [NAV_BACK]: NAV_FONDU, default: NAV_FONDU },
  exit: { [NAV_FORWARD]: NAV_FONDU, [NAV_BACK]: NAV_FONDU, default: NAV_FONDU },
  default: NAV_FONDU,
} as const;

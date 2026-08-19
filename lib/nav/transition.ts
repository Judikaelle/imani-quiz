// Shared shape for React's <ViewTransition enter={...} exit={...}> props,
// used identically across every page.tsx — see the "directional motion"
// pattern in node_modules/next/dist/docs/01-app/02-guides/view-transitions.md.
// Plain objects, no "use client": ViewTransition itself works directly in
// Server Component pages, same as in Next's own examples.

export const NAV_FORWARD = "nav-forward";
export const NAV_BACK = "nav-back";

/** Spread onto a page's <ViewTransition> — maps the transition type a Link/router.push carried to the matching CSS animation class (see app/globals.css). Untyped navigations (browser back/forward, a plain click) get no directional animation. */
export const navTransition = {
  enter: { [NAV_FORWARD]: NAV_FORWARD, [NAV_BACK]: NAV_BACK, default: "none" },
  exit: { [NAV_FORWARD]: NAV_FORWARD, [NAV_BACK]: NAV_BACK, default: "none" },
  default: "none",
} as const;

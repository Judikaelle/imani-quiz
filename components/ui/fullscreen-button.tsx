"use client";

import { toggleFullscreen, useIsFullscreen } from "@/lib/fullscreen";

/**
 * Le plein écran, atteignable de partout.
 *
 * Il existe aussi dans l'écran Options, mais un jeu ne fait pas descendre
 * dans un menu pour ça : le geste se fait au moment où l'on s'installe,
 * depuis n'importe quel écran. Posé dans le gabarit racine, donc présent dès
 * la connexion et pendant une partie.
 *
 * Coin haut-droit sans conflit : les barres de musique du menu et du duel
 * sont centrées dans un conteneur max-w-2xl, dont le bord droit s'arrête bien
 * avant celui de la fenêtre sur un écran large.
 */
function IconExpand() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

function IconCompress() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  );
}

export function FullscreenButton() {
  const active = useIsFullscreen();

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      aria-pressed={active}
      title={active ? "Quitter le plein écran" : "Passer en plein écran"}
      aria-label={active ? "Quitter le plein écran" : "Passer en plein écran"}
      className="fixed right-4 top-4 z-50 flex size-10 items-center justify-center rounded-xl border-[3px] border-border bg-card text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground"
      style={active ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)" } : undefined}
    >
      {active ? <IconCompress /> : <IconExpand />}
    </button>
  );
}

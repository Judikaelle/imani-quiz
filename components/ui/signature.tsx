"use client";

import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { estAdministration, isInGame } from "@/lib/nav/routes";

/**
 * La version qui tourne, discrète, dans un coin — pour nous seulement : le
 * layout ne la passe que sur l'administration et en local. Les joueurs ne
 * voient pas de numéro de version (Pierre, 14 décembre 2026).
 *
 * Posée sur tous les écrans sauf ceux d'une partie — salle de duel, Playoffs, séance d'entraînement.
 * `isInGame` (lib/nav/routes.ts) porte déjà cette distinction : c'est le même
 * prédicat qui retire le bouton retour de la barre système pendant un duel.
 * Au milieu d'une question, c'est une distraction dont personne n'a besoin.
 *
 * Rendue dans app/layout.tsx, à côté de la barre système. Le conteneur est
 * `pointer-events-none` : la signature ne doit jamais intercepter un clic
 * destiné à ce qu'il y a dessous, et `z-40` la tient sous les barres (z-50) et
 * les modales (z-60).
 *
 * En bas à droite : le haut est pris par la barre système (retour à gauche,
 * son et plein écran à droite), et le bas gauche par l'indicateur de `next dev`
 * et le débogueur de chrono. Ce coin-là reste libre.
 */
export function Signature({ version }: { version: string | null }) {
  const pathname = usePathname();
  const t = useT();
  // L'administration dit sa version elle-même, dans son tableau de bord.
  if (!version || isInGame(pathname) || estAdministration(pathname)) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 right-4 z-40 select-none">
      <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-semibold tracking-wide text-muted-foreground/70">
        <span aria-hidden="true" className="opacity-70">{t.signature.version(version)}</span>
      </p>
    </div>
  );
}

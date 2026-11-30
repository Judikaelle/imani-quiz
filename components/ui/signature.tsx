"use client";

import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { VERSION } from "@/lib/changelog";
import { isInGame } from "@/lib/nav/routes";

/**
 * La signature du studio, discrète, dans un coin.
 *
 * « La singerie grecque » et la version qui tourne, posées sur tous les écrans
 * sauf ceux d'une partie — salle de duel, Playoffs, séance d'entraînement.
 * `isInGame` (lib/nav/routes.ts) porte déjà cette distinction : c'est le même
 * prédicat qui retire le bouton retour de la barre système pendant un duel.
 * Au milieu d'une question, une mention de copyright est une distraction dont
 * personne n'a besoin.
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
export function Signature() {
  const pathname = usePathname();
  const t = useT();
  if (isInGame(pathname)) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 right-4 z-40 select-none">
      <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-semibold tracking-wide text-muted-foreground/70">
        {t.signature.studio}
        <span aria-hidden="true" className="opacity-70"> {t.signature.version(VERSION)}</span>
      </p>
    </div>
  );
}

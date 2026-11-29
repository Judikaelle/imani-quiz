"use client";

import { useLayoutEffect, useRef } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { rejoindreLAttente } from "@/components/ui/attente";

/**
 * L'attente, sans un mot à l'écran.
 *
 * Elle écrivait « Chargement » lettre à lettre, dans la typographie du jeu ;
 * Pierre l'a retiré le 10 octobre 2026 — « trop buggy » : le mot sautait d'un
 * écran d'attente à l'autre, et se voyait plus qu'il ne rassurait. Il reste le
 * décor, qui vit dans le gabarit et ne bouge pas, et le mot pour les lecteurs
 * d'écran seulement.
 *
 * L'ATTENTE SE MESURE TOUJOURS (`rejoindreLAttente`, components/ui/attente.ts) :
 * c'est elle qui décide si la fin passe sous le volet jaune horizontal de
 * `useFinDeChargement` — une attente qui s'est vue finit dessous, une
 * attente trop courte pour se voir finit d'un coup.
 */
export function LoadingScreen({ label }: { label?: string }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  // Avant la première image : calée après, l'attente partirait d'une frame en retard.
  useLayoutEffect(() => (ref.current ? rejoindreLAttente(ref.current) : undefined), []);

  return (
    <div ref={ref} data-chargement="" aria-busy="true" className="duel-load relative z-10 min-h-[60vh]">
      <span className="sr-only">{label ?? t.commun.chargement}…</span>
    </div>
  );
}

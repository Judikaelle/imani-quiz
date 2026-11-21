"use client";

import { useEffect } from "react";
import { reducedMotion } from "@/components/quiz/use-count-up";

/**
 * Amène dans la vue ce que la question demande maintenant : les propositions
 * quand le chrono part, la certitude quand on a choisi.
 *
 * Le clavier et la manette y étaient déjà menés — le focus fait défiler la
 * page (useFocusDEntree). La souris, non. Sur un écran bas ou zoomé — à
 * 200 %, 1280 × 720 n'offre que 640 × 360 —, la seconde rangée de
 * propositions arrivait sous le bas de l'écran au départ du chrono, et le
 * panneau de certitude, qui seul engage la réponse et arrête la saignée,
 * s'ouvrait plus bas encore (audit d'accessibilité du 20 novembre 2026).
 *
 * `block: "nearest"` : une cible déjà entière à l'écran ne bouge pas — à
 * 100 %, rien ne change.
 */
export function useDansLaVue(etape: "propositions" | "certitude" | null, cle: string): void {
  useEffect(() => {
    if (!etape) return;
    document.querySelector(`[data-dans-la-vue="${etape}"]`)?.scrollIntoView({
      block: "nearest",
      behavior: reducedMotion() ? "auto" : "smooth",
    });
  }, [etape, cle]);
}

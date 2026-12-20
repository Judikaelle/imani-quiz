"use client";

import { useEffect } from "react";
import { useLangue } from "@/components/i18n/fournisseur-de-langue";
import type { Etape } from "@/lib/arrivee/arrivee";
import type { Langue } from "@/lib/i18n/langues";

/**
 * Les envois, l'un après l'autre : la première réponse pose le cookie du
 * visiteur. Deux envois partis ensemble revenaient chacun avec le leur, et
 * une même personne comptait pour deux (20 décembre 2026).
 */
let envois: Promise<unknown> = Promise.resolve();

/**
 * Le tunnel d'arrivée, côté navigateur (lib/arrivee/arrivee.ts) : chaque
 * étape part UNE fois par navigateur — le stockage local s'en souvient —,
 * sans rien attendre ni rien dire. C'est la route qui décide si l'on compte.
 */
export function noterEtapeDArrivee(etape: Exclude<Etape, "pseudo">, langue: Langue): void {
  try {
    const cle = `tq-arrivee-${etape}`;
    if (localStorage.getItem(cle)) return;
    localStorage.setItem(cle, "1");
    const corps: Record<string, string> = { etape, langue };
    if (etape === "accueil") {
      // Le nom du site d'où l'on vient, jamais l'adresse entière.
      const referent = URL.parse(document.referrer)?.hostname;
      const utm = new URLSearchParams(location.search).get("utm_source");
      if (referent) corps.referent = referent;
      if (utm) corps.utm = utm.slice(0, 100);
    }
    envois = envois.then(() =>
      fetch("/api/arrivee", { method: "POST", body: JSON.stringify(corps), keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {}),
    );
  } catch {
    /* stockage refusé, navigateur ancien : on ne mesure pas, et c'est tout */
  }
}

/** Note l'étape dès que `quand` devient vrai. */
export function useEtapeDArrivee(etape: Exclude<Etape, "pseudo">, quand = true): void {
  const langue = useLangue();
  useEffect(() => {
    if (quand) noterEtapeDArrivee(etape, langue);
  }, [etape, quand, langue]);
}

/** La même chose, pour une page rendue au serveur. */
export function EtapeDArrivee({ etape }: { etape: Exclude<Etape, "pseudo"> }) {
  useEtapeDArrivee(etape);
  return null;
}

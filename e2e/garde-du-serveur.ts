import type { FullConfig } from "@playwright/test";
import { refusDuServeur, ROUTE_DE_LA_COPIE } from "../lib/depot/serveur-des-parcours";
import { COPIE_DES_PARCOURS } from "./env";

/**
 * Avant tout parcours : le serveur qui va les recevoir vient-il de cette copie
 * de travail ? Voir lib/depot/serveur-des-parcours.ts.
 *
 * Une préparation globale, parce que c'est le premier moment où la question a
 * une réponse : Playwright lève ou réutilise le serveur AVANT de l'appeler, et
 * ne laisse rien interroger celui qu'il réutilise.
 */
export default async function garderLeServeur(config: FullConfig): Promise<void> {
  const adresse = config.projects[0]?.use.baseURL;
  if (!adresse) throw new Error("Les parcours n'ont pas d'adresse (`use.baseURL`, playwright.config.ts).");

  let statut: number | null = null;
  let copie: string | null = null;
  try {
    // Sans suivre les redirections : un renvoi vers /login dit que la route
    // est repassée derrière la connexion, et le message le dira.
    const reponse = await fetch(new URL(ROUTE_DE_LA_COPIE, adresse), {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    statut = reponse.status;
    if (reponse.ok) {
      const corps = (await reponse.json().catch(() => null)) as { copie?: unknown } | null;
      copie = typeof corps?.copie === "string" ? corps.copie : null;
    }
  } catch {
    // Rien n'a répondu : `statut` reste nul, et le refus le dit.
  }

  const refus = refusDuServeur(adresse, COPIE_DES_PARCOURS, { statut, copie });
  if (refus) throw new Error(refus);
}

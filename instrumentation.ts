import type { Instrumentation } from "next";

/**
 * Chaque erreur que Next attrape côté serveur — page, route, action ou proxy —
 * part au journal du jeu, celui que montre l'onglet Système du mode debug.
 * Les redirections et les « introuvable » n'en sont pas : Next les écarte
 * avant d'appeler ce crochet.
 *
 * Seulement sur Node : la base de jeu ne se joint pas depuis l'edge, et le
 * module n'y est pas chargé. Voir lib/erreurs/serveur.ts.
 */
export const onRequestError: Instrumentation.onRequestError = async (erreur, requete, contexte) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { consignerErreurDuServeur } = await import("@/lib/erreurs/serveur");
  await consignerErreurDuServeur(erreur, requete, contexte);
};

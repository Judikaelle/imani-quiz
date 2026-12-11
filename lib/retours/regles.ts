/** Ce que le formulaire et le serveur partagent — sans la base, que le client n'a pas à charger. */
export const LONGUEUR_MAX_DU_RETOUR = 2_000;

export type Envoi = { ok: true } | { ok: false; erreur: "vide" | "trop-long" | "pseudo" | "trop-de-retours" };

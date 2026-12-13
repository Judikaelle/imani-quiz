/** Ce que le formulaire et le serveur partagent — sans la base, que le client n'a pas à charger. */
export const LONGUEUR_MAX_DU_RETOUR = 2_000;
/** Une phrase au moins : « nul » ou « bug » ne disent rien qu'on puisse corriger (Pierre, 13 décembre 2026). */
export const LONGUEUR_MIN_DU_RETOUR = 20;

/** Ce qu'il manque au message pour partir — le formulaire et le serveur comptent pareil, blancs ramassés. */
export const manqueAuRetour = (message: string) => Math.max(0, LONGUEUR_MIN_DU_RETOUR - message.replace(/\s+/g, " ").trim().length);

export type Envoi = { ok: true } | { ok: false; erreur: "vide" | "trop-long" | "pseudo" | "trop-de-retours" };

/**
 * Contre les robots, sans captcha ni service tiers : un champ piège que
 * personne ne voit, et un délai — personne n'écrit un retour en moins de
 * trois secondes. Un envoi pris au piège reçoit « ok » et ne s'écrit pas :
 * le robot n'apprend rien. La limite par adresse (RETOURS_PAR_ADRESSE) fait le reste.
 */
export const DELAI_MIN_MS = 3_000;

export function sentLeRobot(garde: unknown): boolean {
  if (!garde || typeof garde !== "object") return true;
  const { piege, ecouleMs } = garde as { piege?: unknown; ecouleMs?: unknown };
  return (typeof piege === "string" && piege !== "") || typeof ecouleMs !== "number" || ecouleMs < DELAI_MIN_MS;
}

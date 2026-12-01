import { estAdministrateur } from "@/lib/auth/roles";
import { getDuelDb } from "@/lib/duel/db";
import { compterUnEssai, CREATIONS_PAR_ADRESSE, CREATIONS_PAR_IDENTITE, limiteAtteinte } from "@/lib/securite/limites";

/**
 * Le quota de créations d'un compte de démonstration.
 *
 * Le mot de passe de démonstration est confié à qui teste, et suffisait à
 * créer des royales à quarante-neuf bots en boucle : cinquante et une lignes
 * par appel, sans limite, de quoi épuiser le quota de la base de jeu en une
 * journée — et arrêter le jeu pour tout le monde. Par identité, et surtout
 * par adresse : une identité de démonstration naît à chaque connexion, et
 * une limite par nom se contournait en se reconnectant.
 *
 * Les administrateurs n'en ont pas : ce sont les personnes qui font le jeu,
 * et les parcours créent des dizaines de parties à la minute sous leur nom.
 * Tous les autres l'ont, joueurs inscrits compris — l'exemption allait à tout
 * compte nommé, et l'inscription libre de la V1 l'aurait donnée à chacun.
 */
export const TROP_DE_CREATIONS = "trop-de-creations";

/**
 * Le refus se dit par code, jamais par phrase : chaque écran (Solo, Multijoueur,
 * Battle Royale) le met en mots dans la langue de qui joue.
 */
export type RefusDeQuota = typeof TROP_DE_CREATIONS;

/** Le code du refus à opposer à cette création, ou null — et la création est alors comptée. */
export async function refusDeCreation(username: string, adresse: string | null, maintenant = Date.now()): Promise<RefusDeQuota | null> {
  if (estAdministrateur(username)) return null;
  const db = getDuelDb();
  const cles = [
    adresse ? { cle: `creation:ip:${adresse}`, limite: CREATIONS_PAR_ADRESSE } : null,
    { cle: `creation:id:${username}`, limite: CREATIONS_PAR_IDENTITE },
  ].filter((c) => c !== null);
  for (const { cle, limite } of cles) {
    if (await limiteAtteinte(db, cle, limite, maintenant)) return TROP_DE_CREATIONS;
  }
  for (const { cle, limite } of cles) await compterUnEssai(db, cle, limite, maintenant);
  return null;
}

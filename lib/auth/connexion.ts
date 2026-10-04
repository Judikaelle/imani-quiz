import { DEMO_LOGIN_USERNAME, prenomDeDemoRefuse } from "@/lib/auth/demo";
import { type AuthUser, findUser, getAuthUsers, verifyPassword } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { compterUnEssai, CONNEXIONS_PAR_ADRESSE, CONNEXIONS_PAR_COMPTE, limiteAtteinte } from "@/lib/securite/limites";

/**
 * Qui peut se connecter, avant qu'aucun cookie ne soit posé.
 *
 * Sorti de l'action `login`, qui pose le cookie et redirige — deux gestes
 * qu'un test ne peut pas faire hors d'une requête. Ce qui décide est ici.
 */
export type VerdictDeConnexion = { ok: true; compte: AuthUser } | { ok: false; erreur: string };

export const TROP_D_ESSAIS = "Trop d'essais. Réessaie dans un quart d'heure.";
export const IDENTIFIANTS_INCORRECTS = "Identifiant ou mot de passe incorrect.";

/**
 * Un mot de passe haché pour personne, contre lequel vérifier quand le compte
 * n'existe pas : un identifiant inconnu répondait tout de suite, un connu
 * payait le scrypt, et le temps de réponse disait lequel était lequel.
 */
const LEURRE = `${"0".repeat(32)}:${"0".repeat(128)}`;

export async function verifierConnexion(
  saisie: { identifiant: string; motDePasse: string; adresse: string | null; prenom?: string },
  maintenant = Date.now(),
): Promise<VerdictDeConnexion> {
  const db = getDuelDb();
  const compte = findUser(saisie.identifiant);
  // Par adresse toujours ; par compte nommé seulement. Le compte de
  // démonstration est partagé par tous ceux qui testent : un inconnu qui le
  // viserait les enfermerait tous dehors, pour un mot de passe qu'on leur a
  // donné.
  const cles = [
    saisie.adresse ? { cle: `connexion:ip:${saisie.adresse}`, limite: CONNEXIONS_PAR_ADRESSE } : null,
    compte && compte.username !== DEMO_LOGIN_USERNAME
      ? { cle: `connexion:compte:${compte.username}`, limite: CONNEXIONS_PAR_COMPTE }
      : null,
  ].filter((c) => c !== null);

  for (const { cle, limite } of cles) {
    if (await limiteAtteinte(db, cle, limite, maintenant)) return { ok: false, erreur: TROP_D_ESSAIS };
  }

  const bon = verifyPassword(saisie.motDePasse, compte?.passwordHash ?? LEURRE) && compte !== undefined;
  if (!bon) {
    for (const { cle, limite } of cles) await compterUnEssai(db, cle, limite, maintenant);
    return { ok: false, erreur: IDENTIFIANTS_INCORRECTS };
  }

  if (compte.username === DEMO_LOGIN_USERNAME) {
    const prenom = (saisie.prenom ?? "").trim();
    if (!prenom) return { ok: false, erreur: "Choisis un prénom à afficher." };
    const refus = prenomDeDemoRefuse(
      prenom,
      getAuthUsers().map((u) => u.username),
    );
    if (refus) return { ok: false, erreur: refus };
  }
  return { ok: true, compte };
}

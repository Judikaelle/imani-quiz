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
export type VerdictDeConnexion = { ok: true; compte: AuthUser } | { ok: false; erreur: ErreurDeConnexion };

/**
 * Pourquoi la connexion est refusée : un code, que l'écran met en phrase dans
 * la langue de la personne. Le serveur ne compose rien dans une seule langue.
 */
export type ErreurDeConnexion =
  | "trop-d-essais"
  | "identifiants-incorrects"
  | "pseudo-manquant"
  | "pseudo-imite-un-bot"
  | "pseudo-d-un-compte";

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
    if (await limiteAtteinte(db, cle, limite, maintenant)) return { ok: false, erreur: "trop-d-essais" };
  }

  const bon = verifyPassword(saisie.motDePasse, compte?.passwordHash ?? LEURRE) && compte !== undefined;
  if (!bon) {
    for (const { cle, limite } of cles) await compterUnEssai(db, cle, limite, maintenant);
    return { ok: false, erreur: "identifiants-incorrects" };
  }

  if (compte.username === DEMO_LOGIN_USERNAME) {
    const prenom = (saisie.prenom ?? "").trim();
    if (!prenom) return { ok: false, erreur: "pseudo-manquant" };
    const refus = prenomDeDemoRefuse(
      prenom,
      getAuthUsers().map((u) => u.username),
    );
    if (refus) return { ok: false, erreur: refus };
  }
  return { ok: true, compte };
}

import { DEMO_LOGIN_USERNAME, prenomDeDemoRefuse } from "@/lib/auth/demo";
import { type AuthUser, findUser, getAuthUsers, verifyPassword } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { CONNEXIONS_PAR_ADRESSE, reserverSousToutes } from "@/lib/securite/limites";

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
  // Par adresse seulement. Une limite par compte nommé s'y ajoutait : trente
  // échecs, d'où qu'ils viennent, fermaient le compte à tout le monde — un
  // inconnu enfermait Pierre dehors, et le refus trahissait aussi quels
  // comptes existent. Décision de Pierre (audit, 2 décembre 2026) : la limite
  // vise l'adresse qui essaie ; dix essais par adresse protègent le mot de
  // passe, et une adresse IPv6 compte par son /64 (voir adresseDe).
  const cles = saisie.adresse ? [{ cle: `connexion:ip:${saisie.adresse}`, limite: CONNEXIONS_PAR_ADRESSE }] : [];

  // L'essai prend sa place AVANT la vérification, et la rend s'il réussit :
  // lu puis écrit plus loin, une rafale simultanée essayait autant de mots de
  // passe qu'elle comptait d'appels (voir reserverUnEssai).
  const place = await reserverSousToutes(db, cles, maintenant);
  if (!place.accepte) return { ok: false, erreur: "trop-d-essais" };

  const bon = verifyPassword(saisie.motDePasse, compte?.passwordHash ?? LEURRE) && compte !== undefined;
  if (!bon) return { ok: false, erreur: "identifiants-incorrects" };
  await place.rendre();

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

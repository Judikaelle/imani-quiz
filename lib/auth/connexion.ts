import { DEMO_LOGIN_USERNAME, prenomDeDemoRefuse, pseudoAffiche } from "@/lib/auth/demo";
import { estGrossier } from "@/lib/auth/grossierete";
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
  | "pseudo-d-un-compte"
  | "pseudo-grossier"
  | "invites-fermes";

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
    const pseudo = pseudoDInviteRefuse(saisie.prenom ?? "");
    if (pseudo) return { ok: false, erreur: pseudo };
  }
  return { ok: true, compte };
}

function pseudoDInviteRefuse(prenom: string): ErreurDeConnexion | null {
  if (!prenom.trim()) return "pseudo-manquant";
  // Ici et non dans lib/auth/demo.ts, que le formulaire de connexion importe : la liste resterait hors du navigateur.
  if (estGrossier(pseudoAffiche(prenom))) return "pseudo-grossier";
  return prenomDeDemoRefuse(
    prenom.trim(),
    getAuthUsers().map((u) => u.username),
  );
}

/**
 * Jouer sans compte : un pseudo suffit, sans mot de passe (décision de
 * Pierre, 9 décembre 2026, pour l'accueil public). Il ouvre la même session
 * d'invité que le mot de passe partagé « demo », et rien de plus — pas de
 * debug, des parties entre invités.
 *
 * Pas de limite d'essais : rien n'est deviné ni écrit, la session est un
 * cookie signé. Ce que l'invité crée ensuite passe par les quotas de création.
 *
 * Le compte « demo » du roster reste l'interrupteur : le retirer ferme cette
 * entrée, et invalide les sessions d'invité déjà ouvertes (compteDeSession).
 */
export function verifierInvite(prenom: string): { ok: true } | { ok: false; erreur: ErreurDeConnexion } {
  if (!findUser(DEMO_LOGIN_USERNAME)) return { ok: false, erreur: "invites-fermes" };
  const refus = pseudoDInviteRefuse(prenom);
  return refus ? { ok: false, erreur: refus } : { ok: true };
}

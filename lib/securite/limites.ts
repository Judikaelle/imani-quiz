import { and, count, eq, gt, lt } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { tentative } from "@/lib/db/schema";

/**
 * Les limites d'essais : connexions ratées, créations de parties, rapports
 * d'erreur.
 *
 * Rien n'en avait. La connexion vérifiait un mot de passe à chaque appel, sans
 * compteur ni délai, sur la seule adresse ouverte sans session ; et le mot de
 * passe de démonstration, confié à qui teste, suffisait à créer en boucle des
 * royales à quarante-neuf bots — cinquante et une lignes par appel.
 *
 * Une ligne par essai dans `tentative`, une clé qui dit de quoi et de qui, une
 * fenêtre glissante. On élague la clé à chaque écriture : la table ne garde
 * que la dernière fenêtre de chacune.
 *
 * ELLES CÈDENT EN CAS DE PANNE. Une base qui ne répond pas, une table absente
 * — la migration 0014 pas encore appliquée — et la limite laisse passer :
 * refuser toutes les connexions parce qu'un compteur est muet fermerait le jeu
 * à tout le monde pour se protéger d'un seul.
 */
export interface Limite {
  /** Combien d'essais la fenêtre admet ; le suivant est refusé. */
  max: number;
  fenetreMs: number;
}

/** Dix connexions ratées en un quart d'heure, par adresse. */
export const CONNEXIONS_PAR_ADRESSE: Limite = { max: 10, fenetreMs: 15 * 60_000 };
/**
 * Trente par compte nommé, d'où qu'elles viennent : assez pour qu'un essai
 * réparti sur plusieurs adresses bute aussi, pas assez bas pour qu'un
 * inconnu enferme Pierre dehors d'une poignée de requêtes.
 */
export const CONNEXIONS_PAR_COMPTE: Limite = { max: 30, fenetreMs: 15 * 60_000 };
/** Les créations d'un compte de démonstration : par adresse, et par identité. */
export const CREATIONS_PAR_ADRESSE: Limite = { max: 40, fenetreMs: 60 * 60_000 };
export const CREATIONS_PAR_IDENTITE: Limite = { max: 10, fenetreMs: 60 * 60_000 };
/** Les rapports d'erreur d'un navigateur. */
export const ERREURS_PAR_ADRESSE: Limite = { max: 60, fenetreMs: 10 * 60_000 };

/**
 * L'adresse de qui appelle, ou null quand on ne la connaît pas.
 *
 * Vercel écrit lui-même `x-forwarded-for`, première entrée, et écrase ce que
 * le client y aurait mis. Une adresse de boucle locale ne dit rien — c'est le
 * poste de développement et les parcours, qui créent des dizaines de parties
 * à la minute : elle compte comme inconnue.
 */
export function adresseDe(entetes: { get(nom: string): string | null }): string | null {
  const brute = entetes.get("x-forwarded-for")?.split(",")[0]?.trim() || entetes.get("x-real-ip")?.trim() || "";
  if (!brute) return null;
  if (brute === "::1" || brute.startsWith("127.") || brute.startsWith("::ffff:127.")) return null;
  return brute;
}

/** La limite est-elle atteinte pour cette clé ? Ne lève jamais : voir plus haut. */
export async function limiteAtteinte(db: DrizzleDb, cle: string, limite: Limite, maintenant = Date.now()): Promise<boolean> {
  try {
    const ligne = await db
      .select({ n: count() })
      .from(tentative)
      .where(and(eq(tentative.cle, cle), gt(tentative.quandMs, maintenant - limite.fenetreMs)))
      .get();
    return (ligne?.n ?? 0) >= limite.max;
  } catch (e) {
    console.error(`Limite « ${cle} » illisible, on laisse passer :`, e);
    return false;
  }
}

/** Compte un essai pour cette clé, et oublie ceux qui sont sortis de la fenêtre. Ne lève jamais. */
export async function compterUnEssai(db: DrizzleDb, cle: string, limite: Limite, maintenant = Date.now()): Promise<void> {
  try {
    await db.batch([
      db.insert(tentative).values({ cle, quandMs: maintenant }),
      db.delete(tentative).where(and(eq(tentative.cle, cle), lt(tentative.quandMs, maintenant - limite.fenetreMs))),
    ]);
  } catch (e) {
    console.error(`Essai « ${cle} » non compté :`, e);
  }
}

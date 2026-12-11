import { and, count, eq, gt, lt, lte } from "drizzle-orm";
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
/** Les créations d'un compte de démonstration : par adresse, et par identité. */
export const CREATIONS_PAR_ADRESSE: Limite = { max: 40, fenetreMs: 60 * 60_000 };
export const CREATIONS_PAR_IDENTITE: Limite = { max: 10, fenetreMs: 60 * 60_000 };
/**
 * Les signalements d'une adresse en un jour, toutes identités confondues : le
 * plafond par identité ne suffisait pas, une identité de démonstration naît à
 * chaque connexion. Deux fois le plafond d'une personne — une table qui
 * partage une connexion n'y bute pas.
 */
export const SIGNALEMENTS_PAR_ADRESSE: Limite = { max: 100, fenetreMs: 24 * 3600_000 };
/** Les rapports d'erreur d'un navigateur. */
/** Les retours des joueurs : de quoi tout dire, pas de quoi noyer la liste. */
export const RETOURS_PAR_ADRESSE: Limite = { max: 10, fenetreMs: 24 * 3600_000 };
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
  return brute.includes(":") ? prefixeV6(brute) ?? brute : brute;
}

/**
 * Le /64 d'une adresse IPv6 : un accès en reçoit un entier, 2⁶⁴ adresses.
 * Comptées une à une, chacune repartait de zéro et le quota par adresse ne
 * bornait rien (audit du 1er décembre 2026). Null si l'adresse ne se lit pas.
 */
function prefixeV6(adresse: string): string | null {
  const sansZone = adresse.split("%")[0].toLowerCase();
  if (sansZone.includes(".")) return null; // IPv4 encapsulée : laissée telle quelle.
  const [tete, queue, reste] = sansZone.split("::");
  if (reste !== undefined) return null;
  const debut = tete ? tete.split(":") : [];
  const fin = queue === undefined ? [] : queue ? queue.split(":") : [];
  const manquants = 8 - debut.length - fin.length;
  if (queue === undefined ? manquants !== 0 : manquants < 1) return null;
  const groupes = [...debut, ...Array(Math.max(0, manquants)).fill("0"), ...fin];
  if (groupes.length !== 8 || !groupes.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return `${groupes.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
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

/** Une place prise dans la fenêtre d'une clé : acceptée ou non, et rendable. */
export interface Reservation {
  accepte: boolean;
  /** Rend la place : l'essai ne compte plus (une connexion réussie, une création refusée ailleurs). */
  rendre(): Promise<void>;
}

/**
 * Prend une place dans la fenêtre, PUIS regarde si elle y tient.
 *
 * Lire le compteur puis écrire l'essai plus loin laissait passer toute une
 * rafale : chaque appel simultané lisait le même compte, sous la limite
 * (audit du 1er décembre 2026). Ici l'essai s'écrit d'abord, et chacun ne
 * compte que les essais écrits AVANT le sien — l'ordre des identifiants le
 * dit. Les `max` premiers passent, les autres sont refusés et rendent leur
 * place : un refus ne prolonge pas l'attente.
 *
 * Cède en cas de panne, comme le reste : voir plus haut.
 */
export async function reserverUnEssai(db: DrizzleDb, cle: string, limite: Limite, maintenant = Date.now()): Promise<Reservation> {
  const rien: Reservation = { accepte: true, rendre: async () => {} };
  try {
    const moi = await db.insert(tentative).values({ cle, quandMs: maintenant }).returning({ id: tentative.id }).get();
    const rendre = async () => {
      try {
        await db.delete(tentative).where(eq(tentative.id, moi.id)).run();
      } catch (e) {
        console.error(`Essai « ${cle} » non rendu :`, e);
      }
    };
    const avant = await db
      .select({ n: count() })
      .from(tentative)
      .where(and(eq(tentative.cle, cle), gt(tentative.quandMs, maintenant - limite.fenetreMs), lte(tentative.id, moi.id)))
      .get();
    await db.delete(tentative).where(and(eq(tentative.cle, cle), lt(tentative.quandMs, maintenant - limite.fenetreMs))).run();
    if ((avant?.n ?? 0) <= limite.max) return { accepte: true, rendre };
    await rendre();
    return { accepte: false, rendre: async () => {} };
  } catch (e) {
    console.error(`Limite « ${cle} » illisible, on laisse passer :`, e);
    return rien;
  }
}

/**
 * Prend une place sous chacune des clés, ou sous aucune : refusé par l'une,
 * on rend celles déjà prises.
 */
export async function reserverSousToutes(
  db: DrizzleDb,
  cles: readonly { cle: string; limite: Limite }[],
  maintenant = Date.now(),
): Promise<Reservation> {
  const prises: Reservation[] = [];
  for (const { cle, limite } of cles) {
    const r = await reserverUnEssai(db, cle, limite, maintenant);
    if (!r.accepte) {
      for (const p of prises) await p.rendre();
      return { accepte: false, rendre: async () => {} };
    }
    prises.push(r);
  }
  return {
    accepte: true,
    rendre: async () => {
      for (const p of prises) await p.rendre();
    },
  };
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

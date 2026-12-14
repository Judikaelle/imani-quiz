import { and, desc, gte, like, lte, notLike, sql } from "drizzle-orm";
import { appError } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";

/**
 * Le journal des erreurs, côté serveur.
 *
 * Elles allaient dans le journal de l'hébergeur, ce qui suppose d'aller le
 * consulter — donc de savoir qu'il s'est passé quelque chose. Elles sont ici
 * pour être sous les yeux dans l'onglet Système du mode debug, à côté du
 * reste. Le journal de l'hébergeur les reçoit toujours : c'est le filet quand
 * c'est la base elle-même qui ne répond plus.
 */

/** Au-delà, les plus anciennes s'effacent. Une boucle de rendu chez un joueur remplirait la base en une soirée. */
export const ERREURS_GARDEES = 300;

/** D'où vient une ligne : du serveur (`serveur · …`, lib/erreurs/serveur.ts) ou d'un navigateur. */
export function origineDe(ou: string): "serveur" | "navigateur" {
  return ou.startsWith(PREFIXE_SERVEUR) ? "serveur" : "navigateur";
}

/** Le début du « où » d'une panne du serveur — voir erreurDuServeur. */
export const PREFIXE_SERVEUR = "serveur · ";

export interface ErreurAEnregistrer {
  username: string;
  ou: string;
  message: string;
  digest?: string;
  pile?: string;
  agent?: string;
}

/**
 * Écrit une erreur, et élague dans la foulée.
 *
 * L'élagage garde les `ERREURS_GARDEES` plus récentes en s'appuyant sur
 * l'identifiant auto-incrémenté plutôt que sur la date : deux erreurs de la
 * même seconde sont indiscernables par `created_at`, qui est stocké à la
 * seconde — le même piège que le journal des fautes.
 *
 * Ne lève jamais : une erreur pendant l'enregistrement d'une erreur ne doit
 * pas devenir la panne qu'on remonte.
 */
export async function enregistrerErreur(erreur: ErreurAEnregistrer): Promise<void> {
  try {
    const db = getDuelDb();
    await db.insert(appError).values(erreur).run();
    // L'élagage par origine : les rapports des navigateurs et les pannes du
    // serveur ont chacun leurs trois cents lignes. Partagées, une session qui
    // envoyait trois cents rapports chassait les vraies pannes, et leur
    // « réf. » avec (audit du 1er décembre 2026).
    const memeOrigine =
      origineDe(erreur.ou) === "serveur" ? like(appError.ou, `${PREFIXE_SERVEUR}%`) : notLike(appError.ou, `${PREFIXE_SERVEUR}%`);
    const seuil = await db
      .select({ id: appError.id })
      .from(appError)
      .where(memeOrigine)
      .orderBy(desc(appError.id))
      .limit(1)
      .offset(ERREURS_GARDEES)
      .get();
    if (seuil) await db.delete(appError).where(and(memeOrigine, lte(appError.id, seuil.id))).run();
  } catch {
    /* le journal de l'hébergeur a déjà la ligne */
  }
}

export interface ErreurJournalisee {
  id: number;
  username: string;
  ou: string;
  message: string;
  digest: string | null;
  pile: string | null;
  agent: string | null;
  createdAt: Date;
}

export async function listerErreurs(limite = 40): Promise<ErreurJournalisee[]> {
  try {
    return await getDuelDb().select().from(appError).orderBy(desc(appError.id)).limit(limite).all();
  } catch {
    return [];
  }
}

/** Combien il y en a, et depuis quand — de quoi savoir si le silence est bon signe. */
export async function compterErreurs(): Promise<{ total: number; derniere: Date | null }> {
  try {
    const ligne = await getDuelDb()
      .select({ total: sql<number>`count(*)`, derniere: sql<number | null>`max(created_at)` })
      .from(appError)
      .get();
    return {
      total: ligne?.total ?? 0,
      derniere: ligne?.derniere ? new Date(ligne.derniere * 1000) : null,
    };
  } catch {
    return { total: 0, derniere: null };
  }
}

/**
 * Les pannes du serveur des dernières 24 heures, et la plus récente — la
 * pastille du menu de Debug et le bloc Système du tableau de bord. Le journal
 * tient en {@link ERREURS_GARDEES} lignes : la lecture reste petite.
 */
export async function pannesDuServeur(maintenant = new Date()): Promise<{ n: number; derniere: ErreurJournalisee | null }> {
  try {
    const depuis = new Date(maintenant.getTime() - 86_400_000);
    const ou = and(like(appError.ou, `${PREFIXE_SERVEUR}%`), gte(appError.createdAt, depuis));
    const [compte, derniere] = await Promise.all([
      getDuelDb().select({ n: sql<number>`count(*)` }).from(appError).where(ou).get(),
      getDuelDb().select().from(appError).where(ou).orderBy(desc(appError.id)).limit(1).get(),
    ]);
    return { n: compte?.n ?? 0, derniere: derniere ?? null };
  } catch {
    return { n: 0, derniere: null };
  }
}

export async function viderErreurs(): Promise<void> {
  try {
    await getDuelDb().delete(appError).run();
  } catch {
    /* rien à faire de plus */
  }
}

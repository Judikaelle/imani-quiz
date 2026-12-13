import { count, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { demoDisplayName, isDemoUsername, pseudoAffiche } from "@/lib/auth/demo";
import { retourJoueur } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { estLangue } from "@/lib/i18n/langues";
import { alerterNouveau } from "@/lib/surveillance/alerte";
import { LONGUEUR_MAX_DU_RETOUR, manqueAuRetour, sentLeRobot, type Envoi } from "@/lib/retours/regles";
import { reserverUnEssai, RETOURS_PAR_ADRESSE } from "@/lib/securite/limites";

/**
 * Les retours des joueurs (table `retour_joueur`) : écrits depuis le bouton
 * « Un retour ? », lus dans Debug › Retours.
 *
 * Tout ce qui arrive du navigateur est `unknown` et se vérifie ici. Le pseudo
 * d'une session fait foi ; sans session, on prend celui qu'on a tapé — c'est
 * une signature, pas une identité, et rien ne s'ouvre avec.
 */

/** Le pseudo qui signe : celui de la session, ou le tapé — nettoyé comme celui d'un invité. */
export function pseudoDuRetour(username: string | null, saisi: unknown): string | null {
  if (username) return isDemoUsername(username) ? (demoDisplayName(username) ?? "Anonyme") : username;
  const pseudo = typeof saisi === "string" ? pseudoAffiche(saisi) : "";
  return pseudo || null;
}

export async function envoyerRetour(entree: {
  username: string | null;
  pseudo: unknown;
  message: unknown;
  page: unknown;
  langue: unknown;
  version: string;
  /** adresseDe : null en local, où rien ne se compte. */
  adresse: string | null;
  /** Le champ piège et le temps passé, envoyés par le formulaire (sentLeRobot). */
  garde: unknown;
}): Promise<Envoi> {
  const message = typeof entree.message === "string" ? entree.message.trim() : "";
  if (manqueAuRetour(message) > 0) return { ok: false, erreur: "vide" };
  if (message.length > LONGUEUR_MAX_DU_RETOUR) return { ok: false, erreur: "trop-long" };
  const pseudo = pseudoDuRetour(entree.username, entree.pseudo);
  if (!pseudo) return { ok: false, erreur: "pseudo" };
  if (sentLeRobot(entree.garde)) return { ok: true };
  const db = getDuelDb();
  if (entree.adresse && !(await reserverUnEssai(db, `retour:ip:${entree.adresse}`, RETOURS_PAR_ADRESSE)).accepte) {
    return { ok: false, erreur: "trop-de-retours" };
  }
  const page = typeof entree.page === "string" && entree.page.startsWith("/") ? entree.page.slice(0, 200) : null;
  await db
    .insert(retourJoueur)
    .values({ pseudo, username: entree.username, message, page, langue: estLangue(entree.langue) ? entree.langue : null, version: entree.version })
    .run();
  await alerterNouveau("retour", compterRetoursATraiter, message);
  return { ok: true };
}

export type Retour = typeof retourJoueur.$inferSelect;

/** Les derniers retours, à traiter d'abord. */
export async function listerRetours(traites: boolean, limite = 200): Promise<Retour[]> {
  return getDuelDb()
    .select()
    .from(retourJoueur)
    .where(traites ? isNotNull(retourJoueur.traiteLe) : isNull(retourJoueur.traiteLe))
    .orderBy(desc(retourJoueur.createdAt), desc(retourJoueur.id))
    .limit(limite)
    .all();
}

export async function compterRetoursATraiter(): Promise<number> {
  const r = await getDuelDb().select({ n: count() }).from(retourJoueur).where(isNull(retourJoueur.traiteLe)).get();
  return r?.n ?? 0;
}

/** Traité, ou remis à traiter. */
export async function marquerRetour(id: unknown, traite: boolean): Promise<void> {
  if (typeof id !== "number" || !Number.isInteger(id)) return;
  await getDuelDb().update(retourJoueur).set({ traiteLe: traite ? new Date() : null }).where(eq(retourJoueur.id, id)).run();
}

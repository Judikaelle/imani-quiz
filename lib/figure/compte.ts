import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { figureJoueur } from "@/lib/db/schema";
import { encoderFigure, figureDe, lireFigure } from "./figure";

/**
 * La figure d'un compte, côté serveur : lue, et gardée.
 *
 * Elle suit le compte d'un appareil à l'autre (décision de Pierre du
 * 11 octobre 2026) : c'est d'ici que chaque partie prend la figure de qui s'y
 * assoit. Un compte qui n'en a jamais gardé a celle tirée de son nom — la
 * même partout, jamais un trou.
 */

/** La figure d'un compte, encodée : celle qu'il a gardée, ou celle tirée de son nom. */
export async function figureDuCompte(db: DrizzleDb, username: string): Promise<string> {
  const ligne = await db.select({ figure: figureJoueur.figure }).from(figureJoueur).where(eq(figureJoueur.username, username)).get();
  return ligne && lireFigure(ligne.figure) ? ligne.figure : encoderFigure(figureDe(null, username));
}

/** Garde la figure d'un compte. Faux — et rien d'écrit — si le texte n'en est pas une. */
export async function garderFigureDuCompte(db: DrizzleDb, username: string, texte: string): Promise<boolean> {
  if (!lireFigure(texte)) return false;
  const maintenant = new Date();
  await db
    .insert(figureJoueur)
    .values({ username, figure: texte, updatedAt: maintenant })
    .onConflictDoUpdate({ target: figureJoueur.username, set: { figure: texte, updatedAt: maintenant } })
    .run();
  return true;
}

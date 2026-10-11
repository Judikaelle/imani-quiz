"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { figureDuCompte, garderFigureDuCompte } from "@/lib/figure/compte";

/**
 * Ma figure, depuis n'importe quel écran : la barre système la montre, et
 * l'atelier part d'elle. Rien sans session — l'écran de connexion n'en a pas.
 */
export async function maFigureAction(): Promise<{ joueur: string; figure: string } | null> {
  const username = await getSessionUsername();
  if (!username) return null;
  return { joueur: username, figure: await figureDuCompte(getDuelDb(), username) };
}

/**
 * Garde ma figure, pour ce compte et sur tous ses appareils. La session est
 * relue ici : une action se rejoint sans l'écran qui l'expose. Le texte est
 * validé contre le catalogue avant toute écriture — voir `lireFigure`.
 */
export async function garderMaFigureAction(texte: string): Promise<boolean> {
  const username = await getSessionUsername();
  if (!username) return false;
  return garderFigureDuCompte(getDuelDb(), username, texte);
}

"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { adresseDe } from "@/lib/securite/limites";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import {
  expliquerSignalements,
  marquerQuestionTraitee,
  mesSignalements,
  type MonSignalement,
  retirerSignalement,
  signalerQuestion,
} from "@/lib/signalements/queries";

/**
 * Les gestes du signalement.
 *
 * Chacun lit la session lui-même : une action serveur est une adresse comme
 * une autre, et le nom qui signe un signalement ne vient jamais du
 * navigateur. Les arguments, eux, en viennent — d'où leur type `unknown`, que
 * lib/signalements/queries.ts vérifie avant d'écrire.
 */
async function joueur(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Aucune session ouverte.");
  return username;
}

export async function signalerQuestionAction(questionId: string, mode: string, partieId: string): Promise<boolean> {
  return signalerQuestion(await joueur(), questionId, mode, partieId, adresseDe(await headers()));
}

export async function retirerSignalementAction(questionId: string, partieId: string): Promise<void> {
  await retirerSignalement(await joueur(), questionId, partieId);
}

export async function mesSignalementsAction(partieId: string): Promise<MonSignalement[]> {
  return mesSignalements(await joueur(), partieId);
}

export async function expliquerSignalementsAction(
  partieId: string,
  raisons: { questionId: string; raison: string }[],
): Promise<void> {
  await expliquerSignalements(await joueur(), partieId, raisons);
}

/** Réservé au mode debug, comme l'écran qui l'appelle — la garde est ici, pas sur le bouton. */
export async function marquerTraiteeAction(questionId: string, traitee: boolean): Promise<void> {
  if (!peutDebugger(await getSessionUsername())) throw new Error("Réservé au mode debug.");
  await marquerQuestionTraitee(questionId, traitee);
  revalidatePath("/debug");
}

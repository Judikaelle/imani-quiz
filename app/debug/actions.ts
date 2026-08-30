"use server";

import { redirect } from "next/navigation";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import { createDuelSurQuestions } from "@/lib/duel/queries";

/**
 * Jouer une question précise, seule, contre le bot.
 *
 * La garde est refaite ici et pas seulement sur la page : une action serveur
 * est une adresse comme une autre, appelable sans passer par l'écran qui
 * l'expose. La vérifier au rendu et pas à l'appel laisserait la porte ouverte.
 */
export async function jouerCetteQuestion(questionId: string) {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const { id } = await createDuelSurQuestions(username!, [questionId]);
  redirect(`/duel/${id}`);
}

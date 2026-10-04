"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import { viderErreurs } from "@/lib/erreurs/journal";
import { creerSeanceSurQuestions } from "@/lib/solo/queries";

/**
 * Jouer une question précise, seule, en Entraînement.
 *
 * C'était un duel contre le bot jusqu'au retrait du duel, le 4 octobre 2026.
 * La séance est marquée `debug`, comme l'était ce duel : elle reste hors des
 * statistiques et de la liste des séances — on la joue pour voir la question
 * rendue, pas pour apprendre.
 *
 * La garde est refaite ici et pas seulement sur la page : une action serveur
 * est une adresse comme une autre, appelable sans passer par l'écran qui
 * l'expose. La vérifier au rendu et pas à l'appel laisserait la porte ouverte.
 */
export async function jouerCetteQuestion(questionId: string) {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const { id } = await creerSeanceSurQuestions(username!, [questionId], { debug: true });
  redirect(`/solo/${id}`);
}

/** Vide le journal des erreurs. Même garde que le reste du mode debug. */
export async function viderErreursAction() {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  await viderErreurs();
  revalidatePath("/debug");
}

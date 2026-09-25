"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import { viderErreurs } from "@/lib/erreurs/journal";
import { type ReglageQuestion, assainirReglages } from "@/lib/debug/reveal";
import { pickDuelQuestions } from "@/lib/duel/question-pool";
import { DUEL_TIMER_SECONDS, createDuelSurQuestions, creerDuelTermine } from "@/lib/duel/queries";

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
  // `?debug=1` allume le chrono de mise au point : c'est bien pour l'observer
  // qu'on joue une question depuis ici.
  redirect(`/duel/${id}?debug=1`);
}

/**
 * Fabrique une partie finie et ouvre son reveal.
 *
 * Même garde que ci-dessus, pour la même raison. Les réglages sont assainis
 * avant écriture : ils viennent du navigateur, et le barème n'a pas à se
 * défendre contre un temps de réponse négatif.
 */
export async function ouvrirRevealDeDebug(reglages: ReglageQuestion[]) {
  redirect(`/duel/${await fabriquerPartie(reglages)}`);
}

/**
 * La même partie, mais ouverte sur le récapitulatif.
 *
 * `?recap=1` saute le projecteur : c'est l'écran de fin qu'on vient regarder,
 * et le traverser à chaque essai coûtait une minute pour trois secondes
 * d'observation.
 */
export async function ouvrirRecapDeDebug(reglages: ReglageQuestion[]) {
  redirect(`/duel/${await fabriquerPartie(reglages)}?recap=1`);
}

async function fabriquerPartie(reglages: ReglageQuestion[], timerSeconds = DUEL_TIMER_SECONDS): Promise<string> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const propres = assainirReglages(reglages, timerSeconds * 1000);
  if (propres.length === 0) throw new Error("Aucune question à jouer.");
  const questionIds = await pickDuelQuestions(propres.length, "qcm", null);
  if (questionIds.length < propres.length) throw new Error("Pas assez de questions dans le corpus.");
  const { id } = await creerDuelTermine(
    username!,
    propres.map((r, i) => ({ questionId: questionIds[i], moi: r.moi, lui: r.lui, memeErreur: r.memeErreur })),
    timerSeconds,
  );
  return id;
}

/** Vide le journal des erreurs. Même garde que le reste du mode debug. */
export async function viderErreursAction() {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  await viderErreurs();
  revalidatePath("/debug");
}

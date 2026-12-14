"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUsername } from "@/lib/auth/session";
import type { Decision } from "@/lib/corpus/application";
import { trancher } from "@/lib/corpus/sort-des-astuces";
import { peutDebugger } from "@/lib/debug/acces";
import { leverSignalement, retoucherQuestion, verifierALaMain } from "@/lib/debug/retouche";
import { lireSaisie, type ResultatRetouche } from "@/lib/debug/retouche-regles";
import { viderErreurs } from "@/lib/erreurs/journal";
import { VERSION } from "@/lib/changelog";
import { envoyerSurDiscord } from "@/lib/surveillance/alerte";
import { effacerLePseudo } from "@/lib/db/conservation";
import { getDuelDb } from "@/lib/duel/db";
import { creerSeanceSurQuestions } from "@/lib/solo/queries";
import { langueDeLaRequete } from "@/lib/i18n/serveur";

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
  const { id } = await creerSeanceSurQuestions(username!, [questionId], { debug: true, langue: await langueDeLaRequete() });
  redirect(`/solo/${id}`);
}

/**
 * Retouche une question du corpus : énoncé, propositions, explication,
 * astuce, niveau, variantes.
 *
 * Ouvert aux comptes du mode debug, Pierre et Tony. La question s'écrit dans
 * la base de Hyphe, que les deux applications partagent, et la retouche se
 * consigne dans la base de jeu (lib/debug/retouche.ts). La garde est refaite
 * ici pour la même raison que plus haut : une action se rejoint sans l'écran.
 */
export async function retoucherQuestionAction(
  _precedent: ResultatRetouche | null,
  formulaire: FormData,
): Promise<ResultatRetouche> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const resultat = await retoucherQuestion(
    username!,
    String(formulaire.get("id") ?? ""),
    String(formulaire.get("version") ?? ""),
    lireSaisie(formulaire),
  );
  if (resultat.ok && resultat.champs.length > 0) revalidatePath("/debug");
  return resultat;
}

/**
 * Rend à la file des « à vérifier » une question que Hyphe avait signalée à
 * tort — voir leverSignalement. Même garde, et la trace part au journal des
 * retouches.
 */
export async function leverSignalementAction(questionId: string): Promise<{ ok: true } | { ok: false; erreurs: string[] }> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const resultat = await leverSignalement(username!, questionId);
  if (resultat.ok) revalidatePath("/debug");
  return resultat;
}

/**
 * Marque une question vérifiée à la main — voir verifierALaMain. Même garde,
 * et la trace part au journal des retouches. Une action de formulaire : rien
 * à rendre, la page se relit.
 */
export async function verifierALaMainAction(questionId: string): Promise<void> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const resultat = await verifierALaMain(username!, questionId);
  if (resultat.ok) revalidatePath("/debug");
}

/** Vide le journal des erreurs. Même garde que le reste du mode debug. */
export async function viderErreursAction() {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  await viderErreurs();
  revalidatePath("/debug");
}

/**
 * Tranche une entrée d'un lot d'astuces, dans Debug › Astuces : la garder, la
 * corriger ou l'écarter. N'écrit que la décision — la base de questions ne
 * change qu'au script d'application (lib/corpus/sort-des-astuces.ts). Même
 * garde que le reste du mode debug.
 */
export async function trancherAstuceAction(
  lot: number,
  questionId: string,
  decision: Decision,
  correction: { astuce: string; information: string } | null,
): Promise<{ ok: true } | { ok: false; erreurs: string[] }> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const resultat = await trancher(username!, lot, questionId, decision, correction);
  if (resultat.ok) revalidatePath("/debug");
  return resultat;
}

/** Debug › Surveillance : envoie un message d'essai sur le salon Discord des alertes. Rend vrai si Discord l'a accepté. */
export async function testerLAlerteAction(): Promise<boolean> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  const webhook = process.env.ALERTE_DISCORD_WEBHOOK;
  if (!webhook) return false;
  return envoyerSurDiscord(webhook, `✅ **Imani Quiz ${VERSION}** — essai de l'alerte depuis Debug › Surveillance. Les pannes du serveur arriveront ici.`);
}

/**
 * Efface un pseudo d'invité — injurieux, ou à la demande de la personne :
 * chacune de ses identités devient « Anonyme », comme le fait la purge d'un
 * an (lib/db/conservation.ts). Même garde que le reste du mode debug ; la
 * confirmation est à l'écran, avant l'appel.
 */
export async function effacerUnPseudoAction(pseudo: unknown): Promise<{ ok: true; identites: number } | { ok: false }> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  // Un pseudo s'écrit entre « demo: » et « | » : il ne peut pas en contenir.
  if (typeof pseudo !== "string" || !pseudo.trim() || pseudo.length > 80 || pseudo.includes("|")) return { ok: false };
  const identites = await effacerLePseudo(getDuelDb().$client, pseudo);
  revalidatePath("/debug");
  return { ok: true, identites };
}

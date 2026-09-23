"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { avancerReveal, miserMulti, repondreMulti } from "@/lib/multi/jeu";
import {
  ajouterBot,
  choisirAvatarMulti,
  creerEtLancerPartie,
  creerPartie,
  type CreerPartieOptions,
  lancerPartie,
  quitterPartie,
  rejoindreDernierePartie,
  rejoindrePartie,
  type RejoindrePartieResult,
  retirerBot,
} from "@/lib/multi/salle";
import type { Confidence } from "@/lib/quiz/confidence";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

export async function creerPartieAction(options?: CreerPartieOptions) {
  return creerPartie(await requireUsername(), options);
}

/** L'écran de création : les réglages d'abord, un seul bouton ensuite — voir creerEtLancerPartie. */
export async function creerEtLancerPartieAction(options?: CreerPartieOptions) {
  return creerEtLancerPartie(await requireUsername(), options);
}

/** Avec un code, cette salle-là ; sans, le dernier salon qui attend. */
export async function rejoindrePartieAction(code: string): Promise<RejoindrePartieResult> {
  const username = await requireUsername();
  return code.trim() ? rejoindrePartie(code, username) : rejoindreDernierePartie(username);
}

export async function choisirAvatarMultiAction(partieId: string, avatarId: string) {
  await choisirAvatarMulti(partieId, await requireUsername(), avatarId);
}

export async function lancerPartieAction(partieId: string) {
  await lancerPartie(partieId, await requireUsername());
}

export async function quitterPartieAction(partieId: string) {
  await quitterPartie(partieId, await requireUsername());
}

// Seul le choix passe : le serveur corrige et chronomètre (voir repondreMulti).
export async function repondreMultiAction(partieId: string, questionId: string, choice: string, annonceMs?: number) {
  await repondreMulti(partieId, await requireUsername(), questionId, choice, annonceMs);
}

export async function miserMultiAction(partieId: string, questionId: string, confidence: Confidence, annonceMs?: number) {
  await miserMulti(partieId, await requireUsername(), questionId, confidence, annonceMs);
}

export async function avancerRevealAction(partieId: string, depuis: number) {
  await avancerReveal(partieId, await requireUsername(), depuis);
}

export async function ajouterBotAction(partieId: string) {
  await ajouterBot(partieId, await requireUsername());
}

export async function retirerBotAction(partieId: string, bot: string) {
  await retirerBot(partieId, await requireUsername(), bot);
}

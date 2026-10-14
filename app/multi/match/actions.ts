"use server";

import { headers } from "next/headers";
import { getSessionUsername } from "@/lib/auth/session";
import { adresseDe } from "@/lib/securite/limites";
import { refusDeCreation } from "@/lib/securite/quota";
import {
  ajouterBotMatch,
  choisirAvatarMatch,
  creerPartieMatch,
  type CreerPartieMatchOptions,
  lancerMancheSuivante,
  lancerPartieMatch,
  modifierReglagesMatch,
  quitterPartieMatch,
  rejoindreDernierPartieMatch,
  rejoindrePartieMatch,
  type ReglagesDuMatch,
  type RejoindrePartieMatchResult,
  retirerBotMatch,
} from "@/lib/multi/match";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

export async function creerPartieMatchAction(options: CreerPartieMatchOptions) {
  const username = await requireUsername();
  // Voir lib/securite/quota.ts : un refus que l'écran affiche tel quel.
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus };
  return creerPartieMatch(username, options);
}

/** Avec un code, ce match-là ; sans, le dernier salon de Playoffs qui attend. */
export async function rejoindrePartieMatchAction(code: string): Promise<RejoindrePartieMatchResult> {
  const username = await requireUsername();
  return code.trim() ? rejoindrePartieMatch(code, username) : rejoindreDernierPartieMatch(username);
}

export async function choisirAvatarMatchAction(matchId: string, avatarId: string) {
  await choisirAvatarMatch(matchId, await requireUsername(), avatarId);
}

export async function lancerPartieMatchAction(matchId: string) {
  await lancerPartieMatch(matchId, await requireUsername());
}

export async function quitterPartieMatchAction(matchId: string) {
  await quitterPartieMatch(matchId, await requireUsername());
}

export async function ajouterBotMatchAction(matchId: string) {
  await ajouterBotMatch(matchId, await requireUsername());
}

export async function retirerBotMatchAction(matchId: string, bot: string) {
  await retirerBotMatch(matchId, await requireUsername(), bot);
}

/** Depuis le classement d'une manche — voir lancerMancheSuivante. */
export async function lancerMancheSuivanteAction(matchId: string) {
  await lancerMancheSuivante(matchId, await requireUsername());
}

/** L'hôte retouche format, questions par manche et temps — voir modifierReglagesMatch. */
export async function modifierReglagesMatchAction(matchId: string, reglages: ReglagesDuMatch) {
  await modifierReglagesMatch(matchId, await requireUsername(), reglages);
}

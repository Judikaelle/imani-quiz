"use server";

import { getSessionUsername } from "@/lib/auth/session";
import {
  ajouterBotMatch,
  choisirAvatarMatch,
  creerPartieMatch,
  type CreerPartieMatchOptions,
  lancerMancheSuivante,
  lancerPartieMatch,
  quitterPartieMatch,
  rejoindreDernierPartieMatch,
  rejoindrePartieMatch,
  type RejoindrePartieMatchResult,
  retirerBotMatch,
} from "@/lib/multi/match";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

export async function creerPartieMatchAction(options: CreerPartieMatchOptions) {
  return creerPartieMatch(await requireUsername(), options);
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

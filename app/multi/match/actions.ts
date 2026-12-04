"use server";

import { headers } from "next/headers";
import { getSessionUsername } from "@/lib/auth/session";
import { langueDeLaRequete } from "@/lib/i18n/serveur";
import { adresseDe } from "@/lib/securite/limites";
import { refusDeCreation } from "@/lib/securite/quota";
import {
  choisirAvatarMatch,
  creerPartieMatch,
  type CreerPartieMatchOptions,
  lancerMancheSuivante,
  lancerPartieMatch,
  modifierReglagesMatch,
  quitterPartieMatch,
  reglerLesBotsMatch,
  type ReglagesDuMatch,
  retirerBotMatch,
} from "@/lib/multi/match";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

export async function creerPartieMatchAction(options: CreerPartieMatchOptions) {
  const username = await requireUsername();
  // Voir lib/securite/quota.ts : un code de refus que l'écran met en phrase.
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus };
  // La langue de l'hôte, lue ici et non dans les options : tout le match y jouera.
  return creerPartieMatch(username, options, await langueDeLaRequete());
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

/** La tuile « Bots » du salon des Playoffs — voir reglerLesBotsMatch. */
export async function reglerLesBotsMatchAction(matchId: string, nombre: number) {
  await reglerLesBotsMatch(matchId, await requireUsername(), nombre);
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
